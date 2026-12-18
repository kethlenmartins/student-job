const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

const origin=process.env.P02_URL||'http://127.0.0.1:3102/';
const shots=process.env.PHASE2_SCREENSHOTS||process.env.PHASE1_SCREENSHOTS;

(async()=>{
  const browser=await chromium.launch();
  try {
    const viewer=await browser.newPage();
    await viewer.goto(origin+'#/prototipo');
    await viewer.getByRole('heading',{name:'Estudo de Carreiras em Tecnologia',exact:true}).waitFor();
    assert.equal(await viewer.getByRole('link',{name:'Pesquisas históricas'}).count(),0);
    assert.equal((await viewer.request.get(origin+'api/cdl/historical/researches')).status(),403);
    assert.equal((await viewer.request.get(origin+'cdl/.local/historical/2026-07/scp_03.csv')).status(),403);
    assert.equal((await viewer.request.get(origin+'.local/historical/2026-07/scp_03.csv')).status(),403);
    await viewer.close();
    const counts={'2025':'19.293','2026-07':'15.514','2026-11':'11.502'};
    for(const [viewport,label] of [[{width:1440,height:900},'desktop'],[{width:390,height:844},'mobile']]){
      const page=await browser.newPage({viewport});
      for(const [id,count] of Object.entries(counts)){
        await page.goto(origin+'cdl/#/historico?research_id='+id);
        await page.locator('[data-historical-research]').waitFor();
        assert.equal(await page.locator('[data-historical-research]').inputValue(),id);
        assert.match(await page.locator('#indicadores').innerText(),new RegExp(count.replace('.','\\.')));
        assert.equal(await page.locator('#areas .tree a').count(),7);
        assert.equal(await page.locator('#senioridade table tbody tr').count(),4);
        assert.equal(await page.locator('#senioridade-area .stackrow').count(),7);
        assert.equal(await page.locator('main').getByText('Fixture sintética').count(),0);
        assert.ok(await page.locator('#hard table tbody tr').count()>0);
        assert.ok(await page.locator('#soft table tbody tr').count()>0);
        assert.match(await page.locator('#ia').innerText(),/Menções à IA/);
        assert.equal(await page.locator('#ia-area table tbody tr').count(),7);
        assert.ok(await page.locator('#ia-cruzamento .history-heat-cell').count()>0);
        assert.ok(await page.locator('#ia-associacoes table tbody tr').count()>0);
        assert.ok(await page.locator('#idiomas table tbody tr').count()>0);
        assert.ok(await page.locator('#ingles-area table tbody tr').count()>0);
        assert.match(await page.locator('#salario').innerText(),id==='2025'?/2\.494/:/Nenhuma faixa salarial válida/);
        assert.ok(await page.locator('#perfis table tbody tr').count()>0);
        assert.match(await page.locator('#setores').innerText(),/não contém setor classificado/);
        if(label==='mobile')assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=390),'mobile overflow '+id);
        if(shots)await page.screenshot({path:path.join(shots,id+'-'+label+'.png'),fullPage:true});
        await page.locator('#areas .tree a').first().click();
        await page.locator('#cargos table tbody tr').first().waitFor();
        assert.ok((await page.locator('#cargos table tbody tr').count())>0);
        assert.ok(await page.locator('#hard table tbody tr').count()>0);
        assert.equal(await page.locator('#indisponivel-grafo').getByText('Indicador indisponível').count(),1);
      }
      await page.close();
    }
    const page=await browser.newPage();
    await page.route('**/api/cdl/historical/study?*',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Teste de falha'})}));
    await page.goto(origin+'cdl/#/historico?research_id=2025');
    await page.getByRole('alert').waitFor();
    assert.match(await page.getByRole('alert').innerText(),/Teste de falha/);
    assert.equal(await page.locator('#areas .tree a').count(),0);
    await page.close();
    console.log('Histórico CDL: três pesquisas, áreas, senioridade, títulos, mobile, Viewer e falha de rede verificados.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
