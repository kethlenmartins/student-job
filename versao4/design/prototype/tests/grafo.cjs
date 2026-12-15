const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.P02_URL||'http://localhost:3000/';
const shots=process.env.P02_SCREENSHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});

const KG='#grafo [data-kg]';
const api=(page,fn,arg)=>page.evaluate(([source,value])=>(new Function('k','arg','return ('+source+')(k,arg)'))(document.querySelector('#grafo [data-kg]').__kg,value),[fn.toString(),arg]);
const snapshot=page=>api(page,k=>k.snapshot());
const near=(a,b,eps=0.5)=>Math.abs(a.x-b.x)<eps&&Math.abs(a.y-b.y)<eps;
const screenPoint=async(page,id)=>{
  const locate=()=>page.evaluate(id=>{
    const k=document.querySelector('#grafo [data-kg]').__kg;
    const p=k.cy.getElementById(id).renderedPosition();
    const box=document.querySelector('#grafo .kg-canvas').getBoundingClientRect();
    return {x:box.x+p.x,y:box.y+p.y,height:innerHeight};
  },id);
  let point=await locate();
  if(point.y<20||point.y>point.height-20){
    await page.evaluate(y=>window.scrollBy(0,y-innerHeight/2),point.y);
    await page.waitForTimeout(100);
    point=await locate();
  }
  return {x:point.x,y:point.y};
};
// A redução preserva as posições de todos os nós, inclusive os temporariamente ocultos.
const unmoved=(before,after,except=[])=>(before.visible||Object.keys(before.positions)).every(id=>except.includes(id)||near(before.positions[id],after.positions[id]));

async function mouseDrag(page,id,dx,dy){
  const p=await screenPoint(page,id);
  await page.mouse.move(p.x,p.y);await page.mouse.down();
  await page.mouse.move(p.x+dx,p.y+dy,{steps:10});await page.mouse.up();
}
async function open(page,path){
  await page.goto(base+path);
  await page.locator('#grafo .kg canvas').first().waitFor({timeout:20000});
  await page.locator('#grafo .kg-canvas').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
}

(async()=>{
  const browser=process.env.CHROMIUM_CDP?await chromium.connectOverCDP(process.env.CHROMIUM_CDP):await chromium.launch();
  const errors=[];
  try{
    // ---- Viewer: exploração simplificada ----
    const viewer=await browser.newContext({viewport:{width:1440,height:900}});
    const v=await viewer.newPage();
    v.on('pageerror',e=>errors.push(e.message));
    v.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await open(v,'#/prototipo/area/dados?sec=grafo');
    const vk=v.locator(KG);
    assert.equal(await vk.getAttribute('data-mode'),'viewer');
    for(const name of ['Centralizar','Ajustar','Tela cheia','Tabela'])assert.equal(await vk.getByRole('button',{name,exact:true}).count(),1,name);
    assert.equal(await vk.getByLabel('Buscar entidade').count(),1);
    assert.equal(await vk.locator('[data-kg-layout], .kg-filters, [data-kg-act=restore]').count(),0,'Viewer não tem layouts, filtros nem restauração');
    assert.equal((await viewer.request.get(base+'vendor/cytoscape.min.js')).status(),200);
    assert.equal((await viewer.request.get(base+'grafo/data.js')).status(),200);
    for(const p of ['experimentos/graph-lab.js','experimentos/data.js','api/cdl/catalog'])assert.equal((await viewer.request.get(base+p)).status(),403,p);
    // Viewer começa completo e pode reduzir para a vizinhança selecionada
    const vBefore=await snapshot(v);
    assert.equal(vBefore.visibleNodes,await api(v,k=>k.dataset.nodes.length));
    await mouseDrag(v,'rdados:1',60,30);
    const vAfter=await snapshot(v);
    assert(!near(vBefore.positions['rdados:1'],vAfter.positions['rdados:1']));
    assert(unmoved(vBefore,vAfter,['rdados:1']));
    await v.mouse.click(...Object.values(await screenPoint(v,'rdados:1')));
    await vk.getByRole('button',{name:'Diminuir vizinhança'}).click();
    assert((await snapshot(v)).visibleNodes<vBefore.visibleNodes);
    await vk.getByRole('button',{name:'Mostrar todas as entidades'}).click();
    assert.equal((await snapshot(v)).visibleNodes,vBefore.visibleNodes);
    await viewer.close();

    // ---- CDL: controles completos, arraste e preservação de posições ----
    const cdl=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
    const page=await cdl.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await open(page,'cdl/#/prototipo/area/dados?sec=grafo');
    const kg=page.locator(KG);
    assert.equal(await kg.getAttribute('data-mode'),'cdl');
    for(const name of ['Centralizar','Ajustar','Restaurar layout','Tela cheia','Tabela'])assert.equal(await kg.getByRole('button',{name,exact:true}).count(),1,name);
    const initial=await snapshot(page);
    assert.equal(initial.visibleNodes,await api(page,k=>k.dataset.nodes.length),'todas as entidades aparecem no início');
    assert.equal(initial.visibleEdges,await api(page,k=>k.dataset.edges.length),'todas as relações aparecem no início');

    // arrastar com o mouse: só o nó arrastado muda
    await mouseDrag(page,'rdados:1',90,50);
    let s=await snapshot(page);
    assert(!near(initial.positions['rdados:1'],s.positions['rdados:1']),'o nó arrastado se moveu');
    assert(unmoved(initial,s,['rdados:1']),'os demais nós ficaram parados');
    const afterDrag=s;

    // selecionar nós e arestas não move ninguém
    await page.mouse.click(...Object.values(await screenPoint(page,'rdados:2')));
    s=await snapshot(page);
    assert.equal(s.selected,'rdados:2');
    assert(unmoved(afterDrag,s));
    await kg.locator('.kg-panel').getByRole('heading',{name:'Engenheiro de Inteligência Artificial'}).waitFor();
    const edgeMid=await page.evaluate(()=>{const k=document.querySelector('#grafo [data-kg]').__kg;const e=k.cy.edges().filter(x=>!x.hasClass('off'))[0];const m=e.renderedMidpoint();const b=document.querySelector('#grafo .kg-canvas').getBoundingClientRect();return {x:b.x+m.x,y:b.y+m.y};});
    await page.mouse.click(edgeMid.x,edgeMid.y);
    assert.equal((await snapshot(page)).selected,null);
    await kg.locator('.kg-panel .crumb',{hasText:'Relação'}).waitFor();
    assert(unmoved(afterDrag,await snapshot(page)));

    // reduzir para a vizinhança e restaurar o grafo completo
    await page.mouse.click(...Object.values(await screenPoint(page,'rdados:2')));
    await kg.getByRole('button',{name:'Diminuir vizinhança'}).click();
    s=await snapshot(page);
    assert(s.visibleNodes<initial.visibleNodes);
    assert.equal(s.reducedTo,'rdados:2');
    assert(unmoved(afterDrag,s),'reduzir não reposiciona os nós');
    await kg.getByRole('button',{name:'Mostrar todas as entidades'}).click();
    assert.equal((await snapshot(page)).visibleNodes,initial.visibleNodes);
    assert(unmoved(afterDrag,await snapshot(page)),'restaurar devolve todos os nós às mesmas posições');

    // filtros de tipo, relação e peso: sem relayout
    const beforeFilters=await snapshot(page);
    await kg.locator('summary',{hasText:'Filtros'}).click();
    await kg.locator('[data-kg-type="Soft skill"]').uncheck();
    s=await snapshot(page);
    assert(s.visibleNodes<beforeFilters.visibleNodes);
    assert(unmoved(beforeFilters,s));
    await kg.locator('[data-kg-type="Soft skill"]').check();
    assert.equal((await snapshot(page)).visibleNodes,beforeFilters.visibleNodes);
    await kg.locator('[data-kg-rel="exige"]').uncheck();
    const hiddenRel=await api(page,k=>k.cy.edges('[rel="exige"]').every(e=>e.hasClass('off')));
    assert(hiddenRel);
    await kg.locator('[data-kg-rel="exige"]').check();
    await kg.locator('[data-kg-weight]').fill('0.8');
    await kg.locator('[data-kg-weight]').dispatchEvent('input');
    const strong=await api(page,k=>k.cy.edges().filter(e=>!e.hasClass('off')).every(e=>e.data('weight')>=0.8));
    assert(strong,'o filtro de peso oculta as relações mais fracas');
    await kg.locator('[data-kg-weight]').fill('0');
    await kg.locator('[data-kg-weight]').dispatchEvent('input');
    assert(unmoved(beforeFilters,await snapshot(page)));

    // busca por entidade oculta pela redução: restaura a vista completa e seleciona
    await api(page,k=>k.select('area:dados'));
    await kg.getByRole('button',{name:'Diminuir vizinhança'}).click();
    await kg.getByLabel('Buscar entidade').fill('Python');
    await kg.getByLabel('Buscar entidade').press('Enter');
    s=await snapshot(page);
    assert.equal(s.selected,'hard:Python');
    assert.equal(s.visibleNodes,initial.visibleNodes);
    assert.equal(s.reducedTo,null);

    await kg.getByRole('button',{name:'Ajustar',exact:true}).click();
    // fixar e liberar
    await page.waitForTimeout(600);
    await page.mouse.click(...Object.values(await screenPoint(page,'rdados:1')));
    await kg.getByRole('button',{name:'Fixar nó'}).click();
    const pinnedAt=(await snapshot(page)).positions['rdados:1'];
    await mouseDrag(page,'rdados:1',70,70);
    assert(near(pinnedAt,(await snapshot(page)).positions['rdados:1']),'nó fixo não se move');
    await kg.getByRole('button',{name:'Liberar nó'}).click();
    await mouseDrag(page,'rdados:1',70,70);
    assert(!near(pinnedAt,(await snapshot(page)).positions['rdados:1']),'nó liberado se move');

    // layouts: troca reorganiza; fixos permanecem; restaurar devolve
    await kg.getByRole('button',{name:'Fixar nó'}).click();
    const pinnedBeforeLayout=(await snapshot(page)).positions['rdados:1'];
    const layouts=await kg.locator('[data-kg-layout] option').allInnerTexts();
    assert(layouts.some(l=>/Hierárquico/.test(l))&&layouts.some(l=>/Concêntrico/.test(l))&&layouts.some(l=>/Força/.test(l)));
    const before=await snapshot(page);
    await kg.locator('[data-kg-layout]').selectOption('dagre');
    await page.waitForTimeout(700);
    s=await snapshot(page);
    assert.equal(s.layout,'dagre');
    assert(!unmoved(before,s,['rdados:1']),'o layout reorganizou os nós');
    assert(near(pinnedBeforeLayout,s.positions['rdados:1']),'o nó fixo continuou onde estava');
    await kg.locator('[data-kg-layout]').selectOption('fcose');
    await page.waitForTimeout(900);
    assert.equal((await snapshot(page)).layout,'fcose');
    await kg.getByRole('button',{name:'Liberar nó'}).click();
    const settled=await snapshot(page);
    await mouseDrag(page,'rdados:2',80,0);
    await kg.getByRole('button',{name:'Restaurar layout'}).click();
    assert(near(settled.positions['rdados:2'],(await snapshot(page)).positions['rdados:2']),'restaurar devolve o nó ao layout');
    assert.deepEqual((await snapshot(page)).pinned,[]);

    // centralizar, ajustar, zoom
    const z0=(await snapshot(page)).zoom;
    await kg.getByRole('button',{name:'Ampliar'}).click();
    assert((await snapshot(page)).zoom>z0);
    await kg.getByRole('button',{name:'Ajustar',exact:true}).click();
    await page.mouse.click(...Object.values(await screenPoint(page,'rdados:1')));
    await kg.getByRole('button',{name:'Centralizar nó'}).click();
    await page.waitForTimeout(400);
    const center=await page.evaluate(()=>{const k=document.querySelector('#grafo [data-kg]').__kg;const p=k.cy.getElementById('rdados:1').renderedPosition();return {x:p.x-k.cy.width()/2,y:p.y-k.cy.height()/2};});
    assert(Math.abs(center.x)<4&&Math.abs(center.y)<4,'nó centralizado');

    // tabela acessível
    await kg.getByRole('button',{name:'Tabela',exact:true}).click();
    await kg.locator('[data-kg-table] table').first().waitFor();
    assert((await kg.locator('[data-kg-table] tbody tr').count())>3);
    await kg.locator('[data-kg-table] [data-kg-node="rdados:2"]').click();
    assert.equal((await snapshot(page)).selected,'rdados:2');
    await kg.getByRole('button',{name:'Tabela',exact:true}).click();

    // tela cheia preserva a instância e as posições
    const beforeFull=await snapshot(page);
    await kg.getByRole('button',{name:'Tela cheia'}).click();
    await page.waitForTimeout(500);
    const full=await page.evaluate(()=>document.fullscreenElement===document.querySelector('#grafo [data-kg]')||document.querySelector('#grafo [data-kg]').classList.contains('kg--full'));
    assert(full,'tela cheia ativa');
    assert(unmoved(beforeFull,await snapshot(page)));
    await page.keyboard.press('Escape');
    await page.evaluate(()=>document.fullscreenElement&&document.exitFullscreen());
    if(shots)await kg.screenshot({path:shots+'/grafo-cdl-desktop.png'});
    await cdl.close();

    // ---- toque: arrasto com dedo ----
    const touch=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const t=await touch.newPage();
    t.on('pageerror',e=>errors.push(e.message));
    await open(t,'cdl/#/prototipo/area/dados?sec=grafo');
    const cdp=await touch.newCDPSession(t);
    const tBefore=await snapshot(t);
    const tp=await screenPoint(t,'rdados:1');
    const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await send('touchStart',tp.x,tp.y);
    for(let i=1;i<=8;i++){await send('touchMove',tp.x+i*6,tp.y+i*4);await t.waitForTimeout(16);}
    await send('touchEnd');
    await t.waitForTimeout(200);
    const tAfter=await snapshot(t);
    assert(!near(tBefore.positions['rdados:1'],tAfter.positions['rdados:1']),'o nó acompanhou o dedo');
    assert(unmoved(tBefore,tAfter,['rdados:1']),'toque move só o nó arrastado');
    if(shots)await t.locator('#grafo .kg-stage').screenshot({path:shots+'/grafo-toque-mobile.png'});
    await touch.close();

    // ---- laboratório de grafos (LAB-03) ----
    const labCtx=await browser.newContext({viewport:{width:1440,height:900}});
    const lab=await labCtx.newPage();
    lab.on('pageerror',e=>errors.push(e.message));
    lab.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await lab.goto(base+'cdl/experimentos/#/lab-03');
    await lab.locator('#kg-lab .kg canvas').first().waitFor({timeout:20000});
    const metrics=async()=>(await lab.locator('[data-lab-metrics]').innerText()).replace(/\s+/g,' ');
    const sizes={};
    for(const dataset of ['s150','s600','s1500','areas','historico']){
      await lab.locator('select[data-lab="dataset"]').selectOption(dataset);
      await lab.waitForFunction(()=>/layout \d+ ms/.test(document.querySelector('[data-lab-metrics]').textContent)&&document.querySelector('#kg-lab .kg canvas'),null,{timeout:60000});
      await lab.waitForTimeout(300);
      sizes[dataset]=await metrics();
    }
    assert.match(sizes.s1500,/1\.500 nós/);
    assert.match(sizes.s150,/150 nós/);
    assert(await lab.locator('#kg-lab .kg-chg').count()>=4,'a comparação histórica explica as cores de variação');
    await lab.locator('select[data-lab="dataset"]').selectOption('s600');
    await lab.waitForTimeout(800);
    await lab.locator('select[data-lab="density"]').selectOption('6');
    await lab.waitForTimeout(800);
    assert.match(await metrics(),/600 nós/);
    await lab.locator('select[data-lab="sizeBy"]').selectOption('grau');
    await lab.locator('select[data-lab="labels"]').selectOption('nenhum');
    await lab.getByRole('button',{name:'Medir quadros'}).click();
    assert.match(await metrics(),/quadro [\d,]+ ms/);
    const layoutOptions=await lab.locator('#kg-lab [data-kg-layout] option').allInnerTexts();
    assert(layoutOptions.some(l=>/fCoSE/.test(l))&&layoutOptions.some(l=>/CoSE$/.test(l))&&layoutOptions.some(l=>/Dagre/.test(l)));
    if(shots)await lab.locator('#kg-lab').screenshot({path:shots+'/lab-grafos-desktop.png'});
    await labCtx.close();

    // ---- responsividade ----
    for(const width of [320,390,768,1440]){
      const ctx=await browser.newContext({viewport:{width,height:900}});
      const p=await ctx.newPage();
      for(const route of ['#/prototipo/area/dados?sec=grafo','cdl/#/prototipo/area/dados?sec=grafo','cdl/experimentos/#/lab-03']){
        await p.goto(base+route);
        await p.locator('.kg canvas').first().waitFor({timeout:20000});
        await p.waitForTimeout(300);
        const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
        assert(overflow<=0,width+'px '+route+' excede '+overflow+'px');
      }
      await ctx.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Grafo validado: todas as entidades iniciais, redução e restauração da vizinhança, arraste com mouse e toque, posições preservadas, filtros, seleção, fixação, layouts, busca, tabela, tela cheia, laboratório e 320/390/768/1440 px.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
