const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.P02_URL||'http://localhost:3000/';
// O Viewer (/) e o CDL (/cdl/) são separados apenas pela rota: sem login e sem botões entre os ambientes.
(async()=>{
 const browser=process.env.CHROMIUM_CDP?await chromium.connectOverCDP(process.env.CHROMIUM_CDP):await chromium.launch();
 try{
  const session=async(context,prefix)=>context.request.get(base+prefix+'api/session').then(r=>r.json());
  const leaving=async(page,own)=>page.evaluate(own=>[...document.querySelectorAll('a[href]')]
    .map(a=>a.getAttribute('href')).filter(h=>h.startsWith('/')&&!h.startsWith(own)),own);
  for(const [name,size] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]){
   const viewer=await browser.newContext({viewport:size});
   const v=await viewer.newPage();
   await v.goto(base);
   await v.getByRole('heading',{name:'Estudo de Carreiras em Tecnologia',exact:true}).waitFor();
   assert.deepEqual(await session(viewer,''),{role:'Viewer',canPublish:false});
   assert.deepEqual(await v.locator('#modes:not([hidden]) a').allInnerTexts(),['Estudo']);
   assert.equal(await v.getByRole('button',{name:/CDL|Acesso|Entrar|sess/i}).count(),0);
   assert.equal(await v.locator('a[href*="cdl"], a[href*="experimentos"], a[href*="publicacoes"]').count(),0);
   assert.equal(await v.getByLabel('Código da simulação').count(),0);
   assert.equal((await viewer.request.get(base+'api/cdl/catalog')).status(),403);
   assert.equal((await viewer.request.post(base+'api/cdl/publish',{data:{round:'alfa',version:'gold-1'}})).status(),403);
   await viewer.close();

   const cdl=await browser.newContext({viewport:size});
   const c=await cdl.newPage();
   const redirect=await cdl.request.get(base+'cdl',{maxRedirects:0});
   assert.equal(redirect.status(),303);
   await c.goto(base+'cdl/#/publicacoes');
   await c.getByRole('heading',{name:'Gestão de publicações',exact:true}).waitFor();
   assert.deepEqual(await session(cdl,'cdl/'),{role:'CDL',canPublish:true});
   assert.equal(await c.getByLabel('Código da simulação').count(),0);
   assert.equal(await c.getByRole('button',{name:/Encerrar sessão|Acesso CDL|Entrar/}).count(),0);
   assert.deepEqual(await leaving(c,'/cdl/'),[],'links do CDL devem permanecer em /cdl/');
   for(const path of ['#/prototipo','experimentos/#/p08','experimentos/#/lab-01']){
    await c.goto(base+'cdl/'+path);
    await c.locator('main h1').waitFor();
    assert.deepEqual(await leaving(c,'/cdl/'),[],path);
   }
   if(name==='mobile')assert.ok(await c.evaluate(()=>document.documentElement.scrollWidth<=390));
   await cdl.close();
  }
  console.log('Ambientes validados: Viewer em / e CDL em /cdl/, sem login, sem botões entre eles, desktop e mobile.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
