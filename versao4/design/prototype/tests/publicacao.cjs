const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.P02_URL||'http://localhost:3100/';
const shots=process.env.P02_SCREENSHOTS;
assert(process.env.P02_URL,'O teste exige um servidor com estado de teste isolado em P02_URL.');
if(shots)fs.mkdirSync(shots,{recursive:true});

(async()=>{
  const browser=process.env.CHROMIUM_CDP?await chromium.connectOverCDP(process.env.CHROMIUM_CDP):await chromium.launch();
  const viewer=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const cdl=await browser.newContext({viewport:{width:1440,height:1000}});
  const errors=[];
  try{
    const screen=await viewer.newPage(),admin=await cdl.newPage();
    for(const page of [screen,admin])page.on('pageerror',error=>errors.push(error.message));
    await screen.goto(base+'?preview=1&round=beta&version=gold-2#/publicacoes?ed=2025&rodada=alfa&gold=gold-1');
    await screen.getByRole('heading',{name:'Estudo de Carreiras em Tecnologia',exact:true}).waitFor();
    assert.equal(await screen.locator('main .page-intro .eyebrow').innerText(),'EDIÇÃO 2026');
    assert.equal(await screen.locator('[data-publication-choice]').count(),0);
    assert.equal(new URL(screen.url()).search,'');
    assert.equal(new URL(screen.url()).hash,'#/prototipo');
    assert.equal(await screen.getByRole('link',{name:/comparação histórica/i}).count(),0);

    for(const path of ['api/cdl/catalog','api/cdl/rounds/legado-2025?version=v3-arquivo',
      'api/cdl/rounds/alfa?version=gold-1','api/cdl/preview?round=beta&version=gold-1',
      'experimentos/legacy.js','fontes.js','mercado.js','P02-destaques.zip','homologacao/index.html','experimentos/review/workbench.js']){
      assert.equal((await viewer.request.get(base+path)).status(),403,path);
    }
    assert.equal((await viewer.request.get(base+'api/publication/current?version=gold-1')).status(),400);
    await screen.goto(base+'experimentos/#/p08');
    await screen.getByRole('heading',{name:'Estudo de Carreiras em Tecnologia',exact:true}).waitFor();
    const payload=()=>viewer.request.get(base+'api/publication/current').then(response=>response.json());
    assert.deepEqual((await payload()).changes,{});
    const denied=await viewer.request.post(base+'api/cdl/publish',{data:{round:'alfa',version:'gold-1'}});
    assert.equal(denied.status(),403);


    await admin.goto(base+'cdl/#/publicacoes');
    await admin.getByRole('heading',{name:'Gestão de publicações',exact:true}).waitFor();
    assert.equal(await admin.locator('#historico tbody tr').count(),3);
    assert.equal(await admin.getByRole('link',{name:'Pré-visualizar como Viewer'}).count(),3);
    for(const link of await admin.getByRole('link',{name:'Pré-visualizar como Viewer'}).all()){
      assert.equal(await link.getAttribute('target'),'_blank');
      assert.match(await link.getAttribute('rel'),/noopener/);
    }
    assert.equal(await admin.locator('#modes').getByText('Pré-visualizar como Viewer').count(),0);
    assert.equal(await admin.getByRole('columnheader',{name:'Versão Gold'}).count(),0);
    const candidate=await cdl.newPage();
    await candidate.goto(base+(await admin.getByRole('row',{name:/Em revisão/}).getByRole('link',{name:'Pré-visualizar como Viewer'}).getAttribute('href')).slice(1));
    await candidate.getByText('Prévia CDL · Alfa',{exact:true}).waitFor();
    assert.equal(await candidate.locator('[data-publication-choice]').count(),0);
    assert.equal((await payload()).edition,'2026');
    await candidate.goto(base+(await admin.getByRole('row',{name:/Rodada 2025/}).getByRole('link').getAttribute('href')).slice(1));
    await candidate.getByText('Prévia CDL · 2025 · legado',{exact:true}).waitFor();
    await candidate.locator('#areas .tree').waitFor();
    await candidate.close();
    assert.equal((await cdl.request.post(base+'cdl/api/cdl/publish',{data:{round:'alfa',version:'gold-2'}})).status(),409);
    if(shots)await admin.screenshot({path:shots+'/gestao-cdl.png',fullPage:true});

    // cura os bloqueadores iniciais: títulos sem cargo e termos ambíguos
    const resolveBlockers=async()=>{
      await admin.getByRole('button',{name:/^Cargos/}).click();
      await admin.locator('[data-wb-cargos-filter=status]').selectOption('pendente');
      const titles=admin.locator('[data-wb-title-select]');
      const total=await titles.count();
      assert.ok(total>0);
      for(let i=0;i<total;i++)await titles.nth(i).check();
      await admin.locator('[data-wb-group-target]').selectOption('Analista de Infraestrutura');
      await admin.getByRole('button',{name:'Agrupar em…'}).click();
      await admin.getByText(/títulos agrupados em Analista de Infraestrutura/).waitFor();
      await admin.getByRole('button',{name:/^Competências/}).click();
      await admin.getByRole('button',{name:'Ambíguos',exact:true}).click();
      const terms=admin.locator('[data-wb-term-select]');
      const n=await terms.count();
      assert.ok(n>0);
      for(let i=0;i<n;i++)await terms.nth(i).check();
      await admin.getByRole('button',{name:'Rejeitar selecionados'}).click();
      await admin.getByText('Termos rejeitados.',{exact:true}).waitFor();
    };

    for(const [round,edition] of [['alfa','Alfa'],['beta','Beta']]){
      const pending=admin.getByRole('row',{name:/Em revisão/});
      assert.match(await pending.innerText(),new RegExp(edition));
      await pending.getByRole('link',{name:'Revisar rodada'}).click();
      await admin.locator('.wb-tabs').waitFor();
      assert.match(admin.url(),new RegExp('/revisao/'+round+'$'));
      assert(await admin.getByRole('button',{name:'Marcar como revisada'}).isDisabled(),'bloqueadores impedem a revisão');
      const goldCount=Number((await admin.locator('.wb-facts div',{hasText:'Vagas na Gold'}).locator('dd').innerText()).replace(/\D/g,''));
      const downloadEvent=admin.waitForEvent('download');
      await admin.getByRole('button',{name:'Exportar Gold'}).click();
      const csv=await downloadEvent;
      assert.equal(csv.suggestedFilename(),round+'-gold-1.csv');
      const csvText=fs.readFileSync(await csv.path(),'utf8');
      assert.equal(csvText.split('\r\n').length,goldCount+1);
      assert.match(csvText,/dev fullstack";"Desenvolvedor Full-Stack/);
      await resolveBlockers();
      await admin.getByRole('button',{name:'Marcar como revisada'}).click();
      await admin.getByText('Versão marcada como revisada.',{exact:true}).waitFor();
      assert.equal(await admin.locator('.wb-steps [aria-current=step]').innerText(),'Revisada');
      assert.equal(await admin.getByRole('button',{name:'Publicar',exact:true}).count(),0,'só se publica depois de aprovar');
      await admin.getByRole('button',{name:'Aprovar',exact:true}).click();
      await admin.getByRole('dialog').getByText(/Alterações do CDL/).waitFor();
      await admin.getByRole('button',{name:'Aprovar versão'}).click();
      await admin.getByText(/Versão aprovada/).waitFor();
      assert.equal((await payload()).edition,round==='alfa'?'2026':'Alfa','aprovar não publica');
      await admin.getByRole('button',{name:'Publicar',exact:true}).click();
      await admin.getByRole('button',{name:'Publicar rodada'}).click();
      await admin.getByText(/Rodada publicada na simulação/).waitFor();
      assert.equal(await admin.locator('.wb-steps [aria-current=step]').innerText(),'Publicada');
      await admin.getByRole('link',{name:'← Publicações'}).click();
      await admin.getByRole('heading',{name:'Histórico de publicações'}).waitFor();
      await screen.bringToFront();
      await screen.getByText('EDIÇÃO '+edition+' · SIMULAÇÃO',{exact:true}).waitFor({timeout:10000});
      assert.equal(await screen.locator('[data-publication-choice]').count(),0);
    }

    const current=await payload();
    assert.equal(current.edition,'Beta');
    assert.equal(current.changes.areas.dev,2);
    assert.equal(current.changes.areas.infra,-2);
    assert.equal(current.changes.areas.testes,0);
    assert.equal(current.changes.population,1000);
    assert.equal(Object.hasOwn(current,'history'),false);
    assert.equal(Object.hasOwn(current,'version'),false);
    for(const direction of ['up','down','stable'])assert(await screen.locator('#areas [data-direction="'+direction+'"]').count()>0);
    assert.equal(await screen.evaluate(()=>document.documentElement.scrollWidth),390);
    if(shots)await screen.screenshot({path:shots+'/viewer-vigente-beta-mobile.png',fullPage:true});

    const all=await cdl.request.get(base+'cdl/api/cdl/catalog').then(r=>r.json());
    assert.deepEqual(all.history.map(row=>row.round),['legado-2025','estudo-2026','alfa','beta']);
    const old=await cdl.request.get(base+'cdl/api/cdl/rounds/estudo-2026?version=2026-publicado').then(r=>r.json());
    assert.equal(old.population,19655);
    assert.equal((await viewer.request.get(base+'api/cdl/rounds/alfa?version=gold-1')).status(),403);
    await admin.getByRole('link',{name:'Comparação histórica',exact:true}).click();
    await admin.getByRole('heading',{name:'Comparação histórica',exact:true}).waitFor();
    const hist=key=>admin.locator('[data-group=hist][data-key='+key+']');
    await hist('round0').selectOption('publication:alfa');
    await hist('round1').selectOption('publication:beta');
    await admin.locator('#hist-areas .history-bar-row').first().waitFor();
    assert.equal(await admin.locator('.prototype-tools').count(),0);
    // versão publicada: somente leitura, e o servidor recusa novas edições
    await admin.goto(base+'cdl/#/publicacoes/revisao/alfa');
    await admin.locator('.wb-tabs').waitFor();
    await admin.getByText('Versão publicada: somente leitura.').waitFor();
    assert.equal(await admin.getByRole('button',{name:/Marcar como revisada|Aprovar|Reabrir/}).count(),0);
    const edit=await cdl.request.post(base+'cdl/api/cdl/work',{data:{round:'alfa',version:'gold-1',curation:{},blockers:0}});
    assert.equal(edit.status(),409,'a revisão de uma rodada publicada é imutável');
    assert.deepEqual(errors,[]);
    console.log('Fluxo validado: ambientes separados por rota, prévia, duas publicações, ↑ ↓ →, dados antigos preservados e P08 com versões Gold.');
  }finally{await viewer.close();await cdl.close();await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
