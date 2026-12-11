const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.P02_URL||'http://localhost:3000/';
const shots=process.env.P02_SCREENSHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
// Usa a versão gold-2 da Rodada Alfa; a publicação.cjs usa gold-1, então os estados de trabalho não se misturam.
const REVIEW=base+'cdl/#/publicacoes/revisao/alfa';
const axePath=require.resolve('axe-core/axe.min.js',{paths:[process.cwd()]});

const tab=(page,name)=>page.getByRole('button',{name:new RegExp('^'+name)});
const fact=async(page,label)=>Number((await page.locator('.wb-facts div',{hasText:label}).locator('dd').innerText()).replace(/\D/g,''));
const shown=async page=>Number((await page.locator('.wb-bulk strong').first().innerText()).replace(/\D/g,''));
const status=page=>page.locator('.wb-steps [aria-current=step]').innerText();
const areaGold=async(page,name)=>Number(await page.locator('.wb-bars li',{hasText:name}).locator('strong').innerText());

async function open(page,version='gold-2'){
  await page.goto(REVIEW);
  await page.locator('.wb-tabs').waitFor({timeout:20000});
  if(await page.locator('[data-wb-version]').inputValue()!==version){
    await page.locator('[data-wb-version]').selectOption(version);
    await page.locator('.wb-facts').waitFor();
    await page.waitForFunction(v=>document.querySelector('[data-wb-version]').value===v,version);
  }
}

(async()=>{
  const browser=process.env.CHROMIUM_CDP?await chromium.connectOverCDP(process.env.CHROMIUM_CDP):await chromium.launch();
  const errors=[];
  try{
    const ctx=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    const viewer=await browser.newContext({viewport:{width:1440,height:900}});
    const publicBefore=await viewer.request.get(base+'api/publication/current').then(r=>r.json());

    // ---- visão geral ----
    await open(page);
    assert.equal(await fact(page,'Registros na Silver'),254);
    assert.equal(await fact(page,'Elegíveis'),230);
    assert.equal(await fact(page,'Excluídos'),24);
    assert.equal(await fact(page,'Vagas na Gold'),216);
    assert.equal(await status(page),'Em revisão');
    assert(await page.getByRole('button',{name:'Marcar como revisada'}).isDisabled());
    const blockerText=await page.locator('.wb-card',{hasText:'Pendências'}).first().innerText();
    assert.match(blockerText,/Títulos sem cargo canônico/);
    assert.match(blockerText,/Termos ambíguos sem decisão/);
    assert.doesNotMatch(blockerText.split('Informativo')[0],/salário/i,'a ausência de salário não é bloqueador');
    if(shots)await page.screenshot({path:shots+'/revisao-visao-geral-desktop.png',fullPage:true});
    await page.locator('.wb-card',{hasText:'Pendências'}).first().getByRole('button',{name:'Títulos sem cargo canônico'}).click();
    assert.equal(await page.locator('[data-wb-cargos-filter=status]').inputValue(),'pendente');
    assert.equal(await page.locator('tbody tr',{has:page.locator('[data-wb-title-canonical]')}).count(),8);

    // ---- base de vagas ----
    await tab(page,'Base de vagas').click();
    assert.equal(await shown(page),254);
    await page.locator('[data-wb-field=vagas-q]').fill('Consultor de TI');
    const searched=await shown(page);
    assert(searched>0&&searched<254,'a busca filtra');
    await page.locator('[data-wb-field=vagas-q]').fill('');
    await page.locator('[data-wb-filter=status]').selectOption('excluido');
    assert.equal(await shown(page),24);
    await page.locator('[data-wb-filter=reason]').selectOption('nao_tech');
    assert.equal(await shown(page),10);
    await page.getByRole('button',{name:'Limpar filtros'}).click();
    assert.equal(await shown(page),254);
    assert.match(await page.locator('th[aria-sort=ascending]').innerText(),/Título original/,'começa ordenada por título');
    await page.getByRole('button',{name:/Título original/}).click();
    assert.match(await page.locator('th[aria-sort=descending]').innerText(),/Título original/);
    await page.getByRole('button',{name:/^UF/}).click();
    assert.match(await page.locator('th[aria-sort=ascending]').innerText(),/UF/);
    assert.match(await page.locator('.wb-pager').innerText(),/Página 1 de 11/);
    await page.getByRole('button',{name:'Próxima'}).click();
    assert.match(await page.locator('.wb-pager').innerText(),/Página 2 de 11/);
    await page.locator('[data-wb-size]').selectOption('100');
    assert.match(await page.locator('.wb-pager').innerText(),/Página 1 de 3/);
    assert.equal(await page.locator('th',{hasText:'Município'}).count(),0);
    await page.locator('.wb-columns summary').click();
    await page.locator('[data-wb-col=city]').check();
    assert.equal(await page.locator('th',{hasText:'Município'}).count(),1);
    await page.locator('[data-wb-select]').nth(0).check();
    await page.locator('[data-wb-select]').nth(1).check();
    assert.match(await page.locator('.wb-bulk').innerText(),/2 selecionados/);
    const exportEvent=page.waitForEvent('download');
    await page.getByRole('button',{name:'Exportar selecionados'}).click();
    const exported=fs.readFileSync(await (await exportEvent).path(),'utf8');
    assert.equal(exported.split('\r\n').length,3,'cabeçalho e duas vagas');
    await page.getByRole('button',{name:'Limpar seleção'}).click();
    // inspeção individual: original e tratado
    await page.locator('[data-wb-filter=status]').selectOption('excluido');
    await page.locator('[data-wb-act=inspect]').first().click();
    const side=page.locator('.wb-side');
    await side.waitFor();
    assert.match(await side.innerText(),/Original/);
    assert.match(await side.innerText(),/Tratado/);
    assert.match(await side.innerText(),/Excluída/);
    await page.getByRole('button',{name:'Fechar'}).click();
    assert.equal(await page.locator('.wb-side').count(),0);
    await page.getByRole('button',{name:'Limpar filtros'}).click();

    // ---- cargos: curadoria individual ----
    const goldBefore=await (async()=>{await tab(page,'Visão geral').click();return fact(page,'Vagas na Gold');})();
    const dadosBefore=await areaGold(page,'Dados e Inteligência Artificial');
    await tab(page,'Cargos').click();
    await page.locator('[data-wb-cargos-filter=status]').selectOption('pendente');
    const firstPending=await page.locator('tbody tr',{has:page.locator('[data-wb-title-canonical]')}).first().locator('td').nth(1).innerText();
    await page.locator('[data-wb-title-canonical]').first().selectOption('Analista de BI');
    await page.getByText(/alterado para Analista de BI/).waitFor();
    assert.equal(await page.locator('tbody tr',{has:page.locator('[data-wb-title-canonical]')}).count(),7);
    await tab(page,'Visão geral').click();
    assert((await fact(page,'Vagas na Gold'))>goldBefore,'a curadoria aumenta as vagas na Gold');
    assert((await areaGold(page,'Dados e Inteligência Artificial'))>dadosBefore,'a área tratada acompanha o cargo canônico');
    assert.match(await page.locator('.wb-card',{hasText:'Pendências'}).first().innerText(),/Títulos sem cargo canônico\s*7/);
    // aprovação individual e em lote de sugestões
    await tab(page,'Cargos').click();
    await page.locator('[data-wb-cargos-filter=status]').selectOption('sugerido');
    await page.getByRole('button',{name:'Aprovar',exact:true}).first().click();
    await page.getByText('Sugestão aprovada.').waitFor();
    await page.locator('[data-wb-title-select]').nth(0).check();
    await page.locator('[data-wb-title-select]').nth(1).check();
    await page.getByRole('button',{name:'Aprovar selecionados'}).click();
    await page.getByText('Sugestões aprovadas.').waitFor();
    await page.locator('[data-wb-cargos-filter=status]').selectOption('aprovado');
    assert.equal(await page.locator('tbody tr',{has:page.locator('[data-wb-title-canonical]')}).count(),3);
    // criar cargo canônico, agrupar e revisar área
    await page.locator('[data-wb-cargos-filter=status]').selectOption('pendente');
    await page.locator('[data-wb-title-select]').nth(0).check();
    await page.locator('[data-wb-title-select]').nth(1).check();
    await page.locator('[data-wb-field=cargos-new]').fill('Cargo agrupado de teste');
    await page.locator('[data-wb-new-area]').selectOption('seg');
    await page.getByRole('button',{name:'Criar e agrupar selecionados'}).click();
    await page.getByText(/criado e títulos agrupados/).waitFor();
    const created=page.locator('tr',{has:page.locator('[data-wb-canonical-area="Cargo agrupado de teste"]')});
    assert.equal(await created.count(),1);
    assert.match(await created.innerText(),/Criado na revisão/);
    assert.equal(await created.locator('td').nth(3).innerText(),'2');
    await page.locator('[data-wb-canonical-area="Cargo agrupado de teste"]').selectOption('auto');
    await page.getByText(/Área de Cargo agrupado de teste revisada/).waitFor();
    const goldAuto=async()=>{await tab(page,'Visão geral').click();const n=await areaGold(page,'Automação');await tab(page,'Cargos').click();return n;};
    assert((await goldAuto())>0,'as vagas do cargo criado aparecem na área escolhida');
    // ver vagas afetadas
    await page.locator('[data-wb-act=view-canonical][data-name="Cargo agrupado de teste"]').click();
    assert(await shown(page)>0);
    await page.getByRole('button',{name:'Limpar filtros'}).click();

    // ---- competências ----
    await tab(page,'Competências').click();
    assert.match(await page.locator('h3',{hasText:'Palavras-chave da coleta'}).innerText(),/coleta/);
    assert.match(await page.locator('h3',{hasText:'Competências identificadas'}).innerText(),/descrições/);
    await page.getByRole('button',{name:'Possíveis sinônimos'}).click();
    const react=page.locator('tbody tr',{hasText:'ReactJS'});
    await react.locator('[data-wb-term-link]').selectOption('hard:React');
    await page.getByText(/associado a React/).waitFor();
    assert.match(await page.locator('tbody tr',{hasText:'ReactJS'}).innerText(),/Associado a React/);
    await page.locator('tbody tr',{hasText:'ReactJS'}).getByRole('button',{name:'Desfazer'}).click();
    await page.getByText('Decisão desfeita.').waitFor();
    await page.getByRole('button',{name:'Candidatos',exact:true}).click();
    await page.locator('tbody tr',{hasText:'dbt'}).getByRole('button',{name:'Aprovar',exact:true}).click();
    await page.getByText(/dbt aprovado como nova competência/).waitFor();
    await page.locator('tbody tr',{hasText:'Airflow'}).getByRole('button',{name:'Rejeitar'}).click();
    await page.getByRole('button',{name:'Rejeitados',exact:true}).click();
    assert.match(await page.getByRole('table',{name:/Termos candidatos/}).innerText(),/Airflow/);
    assert.match(await page.getByRole('table',{name:/Termos candidatos/}).innerText(),/Ótimo ambiente/);
    await page.getByRole('button',{name:'Ambíguos',exact:true}).click();
    assert.equal(await page.locator('tbody tr',{has:page.locator('[data-wb-term-select]')}).count(),3);
    await page.locator('tbody tr',{hasText:'Go'}).first().locator('.wb-example').first().waitFor({state:'attached'});

    // ---- qualidade ----
    await tab(page,'Qualidade').click();
    const blockersCard=page.locator('.wb-card',{has:page.getByRole('heading',{name:'Bloqueadores'})});
    assert.doesNotMatch(await blockersCard.innerText(),/salário/i);
    assert.match(await page.locator('.wb-card',{has:page.getByRole('heading',{name:'Informativos'})}).innerText(),/não é erro nem bloqueia/);
    const semSalario=Number((await page.locator('.wb-list li',{hasText:'Vagas sem salário'}).locator('strong + span').innerText()).replace(/\D/g,''));
    await page.locator('.wb-list li',{hasText:'Vagas sem salário'}).getByRole('button',{name:'Investigar'}).click();
    assert.equal(await shown(page),semSalario);
    assert.match(await page.locator('.wb-chips').innerText(),/Sem salário/);
    await page.getByRole('button',{name:'Limpar filtros'}).click();
    await tab(page,'Qualidade').click();
    await page.locator('.wb-list li',{hasText:'Fora do escopo tech'}).getByRole('button',{name:'Investigar'}).click();
    assert.equal(await shown(page),10);
    await page.getByRole('button',{name:'Limpar filtros'}).click();

    // ---- comparação ----
    await tab(page,'Comparação').click();
    await page.locator('.wb-compare').first().waitFor();
    assert.equal(await page.locator('.wb-compare').count(),11);
    assert.match(await page.locator('.wb-body').innerText(),/Não comparável/,'versão sintética × publicação vigente de outra base');
    await page.locator('[data-wb-compare]').selectOption('beta:gold-1');
    assert.match(await page.locator('.wb-body').innerText(),/Comparável/);
    await page.locator('.wb-compare',{hasText:'Áreas de atuação'}).locator('summary').click().catch(()=>{});
    const areas=page.locator('.wb-compare',{hasText:'Áreas de atuação'});
    if(!(await areas.evaluate(el=>el.open)))await areas.locator('summary').click();
    await areas.locator('.history-bars').waitFor();
    assert.match(await areas.innerText(),/\(curada\)/);
    if(shots)await page.screenshot({path:shots+'/revisao-comparacao-desktop.png',fullPage:true});

    // ---- fluxo e invalidação ----
    await tab(page,'Competências').click();
    await page.getByRole('button',{name:'Ambíguos',exact:true}).click();
    const ambiguous=page.locator('[data-wb-term-select]');
    for(let i=0;i<await ambiguous.count();i++)await ambiguous.nth(i).check();
    await page.getByRole('button',{name:'Rejeitar selecionados'}).click();
    await page.getByText('Termos rejeitados.',{exact:true}).waitFor();
    await tab(page,'Cargos').click();
    await page.locator('[data-wb-cargos-filter=status]').selectOption('pendente');
    const left=page.locator('[data-wb-title-select]');
    const leftCount=await left.count();
    for(let i=0;i<leftCount;i++)await left.nth(i).check();
    await page.locator('[data-wb-group-target]').selectOption('Analista de Infraestrutura');
    await page.getByRole('button',{name:'Agrupar em…'}).click();
    await page.getByText(/agrupados em Analista de Infraestrutura/).waitFor();
    assert.equal(await page.getByRole('button',{name:'Marcar como revisada'}).isDisabled(),false);
    await page.getByRole('button',{name:'Marcar como revisada'}).click();
    await page.getByText('Versão marcada como revisada.',{exact:true}).waitFor();
    assert.equal(await status(page),'Revisada');
    await page.locator('[data-wb-cargos-filter=status]').selectOption('');
    await page.locator('[data-wb-title-canonical]').first().selectOption('Analista de Sistemas');
    await page.getByText(/invalidou a revisão ou a aprovação/).waitFor();
    assert.equal(await status(page),'Em revisão','alterar depois de revisar invalida a revisão');
    await page.getByRole('button',{name:'Marcar como revisada'}).click();
    await page.getByText('Versão marcada como revisada.',{exact:true}).waitFor();
    await page.locator('.wb-head').getByRole('button',{name:'Aprovar',exact:true}).click();
    const summary=page.getByRole('dialog');
    await summary.getByText(/Alterações do CDL/).waitFor();
    assert.match(await summary.innerText(),/Cargos criados: 1/);
    assert.match(await summary.innerText(),/Vagas na Gold/);
    if(shots)await page.screenshot({path:shots+'/revisao-aprovacao-desktop.png'});
    await summary.getByRole('button',{name:'Aprovar versão'}).click();
    await page.getByText(/Versão aprovada/).waitFor();
    assert.equal(await status(page),'Aprovada');
    await tab(page,'Competências').click();
    await page.getByRole('button',{name:'Candidatos',exact:true}).click();
    await page.locator('tbody tr',{hasText:'FastAPI'}).getByRole('button',{name:'Rejeitar'}).click();
    await page.getByText(/invalidou a revisão ou a aprovação/).waitFor();
    assert.equal(await status(page),'Em revisão','alterar depois de aprovar invalida a aprovação');
    assert.equal(await page.getByRole('button',{name:'Publicar',exact:true}).count(),0);
    await page.getByRole('button',{name:'Marcar como revisada'}).click();
    await page.getByText('Versão marcada como revisada.',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Reabrir revisão'}).click();
    await page.getByText('Revisão reaberta.',{exact:true}).waitFor();
    assert.equal(await status(page),'Em revisão');

    // ---- persistência e separação ----
    await open(page);
    await tab(page,'Cargos').click();
    assert.equal(await page.locator('[data-wb-canonical-area="Cargo agrupado de teste"]').count(),1,'a curadoria persiste no estado de trabalho');
    assert.equal((await viewer.request.get(base+'api/cdl/work?round=alfa&version=gold-2')).status(),403,'o Viewer não acessa o estado de trabalho');
    assert.equal((await viewer.request.get(base+'experimentos/review/workbench.js')).status(),403);
    assert.deepEqual(await viewer.request.get(base+'api/publication/current').then(r=>r.json()),publicBefore,'a curadoria não altera a publicação vigente');
    assert.equal((await ctx.request.post(base+'cdl/api/cdl/approve',{data:{round:'alfa',version:'gold-1'}})).status(),409,'não se aprova sem revisar');
    assert.equal((await ctx.request.post(base+'cdl/api/cdl/publish',{data:{round:'alfa',version:'gold-2'}})).status(),409,'não se publica sem aprovar');
    assert.equal((await ctx.request.post(base+'cdl/api/cdl/review',{data:{round:'alfa',version:'gold-1',action:'mark',blockers:3}})).status(),409,'bloqueadores impedem a revisão no servidor');
    await ctx.close();
    await viewer.close();

    // ---- responsividade e acessibilidade ----
    for(const width of [320,390,768,1440]){
      const c=await browser.newContext({viewport:{width,height:900}});
      const p=await c.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(REVIEW);
      await p.locator('.wb-tabs').waitFor();
      for(const name of ['Visão geral','Base de vagas','Cargos','Competências','Qualidade','Comparação']){
        await tab(p,name).click();
        await p.waitForTimeout(150);
        const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
        assert(overflow<=0,width+'px '+name+' excede '+overflow+'px');
      }
      if(width===390&&shots){await tab(p,'Base de vagas').click();await p.screenshot({path:shots+'/revisao-vagas-mobile.png',fullPage:true});}
      await c.close();
    }
    const a11y=await browser.newContext({viewport:{width:1440,height:900}});
    const ap=await a11y.newPage();
    await ap.goto(REVIEW);
    await ap.locator('.wb-tabs').waitFor();
    await ap.addScriptTag({path:axePath});
    const found=[];
    for(const name of ['Visão geral','Base de vagas','Cargos','Competências','Qualidade','Comparação']){
      await tab(ap,name).click();
      await ap.waitForTimeout(300);
      if(name==='Base de vagas'){await ap.locator('[data-wb-act=inspect]').first().click();}
      const result=await ap.evaluate(()=>axe.run(document.querySelector('.wb'),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}));
      for(const v of result.violations)if(['serious','critical'].includes(v.impact))found.push(name+' · '+v.id+' · '+v.nodes.length+' · '+v.nodes[0].target.join(' '));
    }
    assert.deepEqual(found,[],'violações de acessibilidade (axe)');
    await a11y.close();
    assert.deepEqual(errors,[]);
    console.log('Revisão validada: módulos, base de vagas, curadoria individual e em lote, competências, qualidade, comparação, indicadores atualizados, aprovação e invalidação, separação da publicação vigente, persistência, 320/390/768/1440 px e acessibilidade (axe).');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
