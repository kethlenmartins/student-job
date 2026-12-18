// O ambiente CDL é identificado pelo prefixo da rota; o Viewer usa a raiz.
export const base=location.pathname==='/cdl'||location.pathname.startsWith('/cdl/')?'/cdl':'';

export async function publicationApi(path, body) {
  const response=await fetch(base+'/api/'+path,body===undefined?{}:{
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
  });
  if(!response.ok){
    const payload=await response.json().catch(()=>({}));
    throw new Error(payload.error||'Não foi possível acessar a publicação.');
  }
  return response.json();
}

// Barra do Viewer: só o estudo, sem acesso à comparação histórica nem às publicações.
export function viewerNavigation() {
  return '<a href="#/prototipo" aria-current="page">Estudo</a>';
}

export function cdlNavigation(active,beta=false) {
  const current=key=>active===key?' aria-current="page"':'';
  if(beta)return '<a href="'+base+'/#/historico"'+current('historical')+'>Pesquisas históricas · beta</a>';
  return '<a href="'+base+'/#/prototipo"'+current('study')+'>Estudo</a>'+
    '<a href="'+base+'/#/historico"'+current('historical')+'>Pesquisas históricas</a>'+
    '<a href="'+base+'/experimentos/#/p08"'+current('history')+'>Comparação histórica</a>'+
    '<a href="'+base+'/#/publicacoes"'+current('publication')+'>Publicações</a>';
}

export function enableChartTooltips() {
  const host=document.body;
  const tooltip=document.createElement('div');
  tooltip.className='chart-tooltip';
  tooltip.setAttribute('role','tooltip');
  tooltip.hidden=true;
  document.body.append(tooltip);
  let mark=null;
  const nativeMark='.plot :is(rect,circle,path,polygon,line,g), .tree a, .bar-row, .stack [title], .skill-tile';
  function find(target) {
    for(let el=target;el&&el!==host;el=el.parentElement){
      if(el.hasAttribute('data-chart-tooltip'))return el;
      if(!el.matches(nativeMark))continue;
      const svg=el.namespaceURI==='http://www.w3.org/2000/svg';
      const title=svg?[...el.children].find(child=>child.localName==='title'):null;
      const text=title?.textContent||el.getAttribute('title');
      if(!text)continue;
      el.setAttribute('data-chart-tooltip',text);
      if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',text);
      if(title)title.remove();
      else el.removeAttribute('title');
      return el;
    }
    return null;
  }
  function hide() {
    tooltip.hidden=true;
    mark=null;
  }
  function show(el,x,y) {
    mark=el;
    const layer=el.closest('dialog[open]')||host;
    if(tooltip.parentElement!==layer)layer.append(tooltip);
    tooltip.textContent=el.dataset.chartTooltip;
    tooltip.hidden=false;
    tooltip.style.left=Math.min(Math.max(x+12,8),Math.max(8,innerWidth-tooltip.offsetWidth-8))+'px';
    tooltip.style.top=Math.min(Math.max(y+12,8),Math.max(8,innerHeight-tooltip.offsetHeight-8))+'px';
  }
  function hover(event) {
    if(event.pointerType==='touch')return;
    const el=find(event.target);
    if(el&&el!==mark)show(el,event.clientX,event.clientY);
  }
  host.addEventListener('pointerover',hover);
  host.addEventListener('pointermove',hover);
  host.addEventListener('pointerout',event=>{if(mark&&!mark.contains(event.relatedTarget))hide();});
  host.addEventListener('focusin',event=>{
    const el=find(event.target);
    if(!el)return;
    const rect=el.getBoundingClientRect();
    show(el,rect.left,rect.bottom);
  });
  host.addEventListener('focusout',hide);
  host.addEventListener('pointerdown',event=>{
    const el=event.pointerType==='touch'&&find(event.target);
    if(el)show(el,event.clientX,event.clientY);
    else hide();
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});
}
