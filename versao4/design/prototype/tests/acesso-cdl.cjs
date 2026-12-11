const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.P02_URL||'http://localhost:3000/';
assert(process.env.CDL_READ_CODE,'Informe o código de leitura em CDL_READ_CODE.');
(async()=>{
 const browser=process.env.CHROMIUM_CDP?await chromium.connectOverCDP(process.env.CHROMIUM_CDP):await chromium.launch();
 try{
  for(const target of ['p02','p08']){
   const c=await browser.newContext({viewport:{width:390,height:844}});
   const p=await c.newPage();
   await p.goto(base+(target==='p02'?'?acesso=cdl#/prototipo?sec=areas':'?acesso=cdl&destino=p08'));
   await p.getByRole('dialog',{name:'Acesso CDL'}).waitFor();
   await p.getByLabel('Código da simulação').fill('invalido');
   await p.getByRole('button',{name:'Entrar',exact:true}).click();
   await p.getByText('Código CDL inválido.').waitFor();
   await p.getByLabel('Código da simulação').fill(' '+process.env.CDL_READ_CODE+' ');
   await p.getByRole('button',{name:'Entrar',exact:true}).click();
   if(target==='p02'){
    await p.locator('#modes').getByRole('link',{name:'Publicações',exact:true}).waitFor();
    await p.locator('#areas').getByRole('button',{name:'Histórico',exact:true}).waitFor();
    await p.locator('#modes').getByRole('link',{name:'Publicações',exact:true}).click();
    await p.getByRole('row',{name:/Estudo 2026/}).getByRole('link',{name:'Pré-visualizar como Viewer'}).click();
    await p.getByText(/Prévia CDL ·/).waitFor();
    assert.equal(await p.locator('[data-history-card]').count(),0);
    await p.getByRole('link',{name:'Voltar ao CDL'}).click();
    await p.getByRole('heading',{name:'Gestão de publicações'}).waitFor();
    await p.getByRole('link',{name:'Revisar rodada'}).click();
    await p.getByRole('heading',{name:'CSV Gold'}).waitFor();
    assert.equal(await p.getByRole('button',{name:'Publicar rodada'}).count(),0);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390));
   }else await p.getByRole('heading',{name:'Comparação histórica',exact:true}).waitFor();
   assert.deepEqual(await c.request.get(base+'api/session').then(r=>r.json()),{role:'CDL',canPublish:false});
   await c.close();
  }
  console.log('Acesso validado: formulário, código de leitura, destino P02/P08, Histórico e retorno da prévia Viewer.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
