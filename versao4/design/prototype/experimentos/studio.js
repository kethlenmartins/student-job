import {historicalCard, indicators, downloadHistoricalCsv} from './integrated-history.js';
import {dimensions, jobs, rounds, levels, cities, allValues, has, snapshot, skillCategory, format, escape as e} from './data.js';
import {catalog, families, questions} from './catalog.js';
import {draw, valueText} from './charts.js';
import brazilStates from './geo.js';
import {hardMarket} from '../mercado.js';
import {fallbackLab, allowedCharts, allowedQuestions, allowedMetrics, metricNames, normalizeLab, labData, aggregate, ordered, viewData} from './model.js';
import {legacyRounds, sections, historicalData, delta, allowsChange} from './history.js';

import {publicationApi, cdlNavigation, enableChartTooltips, base} from '../publicacao.js';
import {mountGraphLab} from './graph-lab.js';

const role=await publicationApi('session');
if(role.role!=='CDL'){
  location.replace(base+'/');
  throw new Error('Acesso reservado ao CDL.');
}

enableChartTooltips();

const main=document.querySelector('main'), dialog=document.querySelector('dialog');
const routes={p08:'P08 · Comparação histórica', 'lab-01':'LAB-01 · Visualizações', 'lab-02':'LAB-02 · Filtros',
  'lab-historico':'LAB · Visualizações históricas', 'lab-03':'LAB-03 · Interações', 'lab-04':'LAB-04 · Composição'};
const unitNames={pct:'Participação (%)',count:'Quantidade',salary:'R$ mil mensais',rank:'Posição',pp:'Pontos percentuais'};
const synthetic='<span class="lab-badge synthetic">Dados sintéticos</span>';
const real='<span class="lab-badge">Dados reais transcritos</span>';
const state={
  persona:'CDL',route:'p08',
  lab:structuredClone(fallbackLab),hist:{selection:['fixture:a','fixture:b'],filters:{},order:{},hardType:'Conceitos'},
  filter:{layout:'horizontal',operation:'AND',application:'immediate',dependency:'cascade',values:{},draft:{},mark:null,issue:''},
  interaction:{mark:'',role:'',node:'',graphDepth:'hard',mode:'chart'},layout:'editorial',
};
let evaluations={};
try {evaluations=JSON.parse(localStorage.getItem('cdl-evaluations')||'{}')||{};}catch{}
let overlay=null, opener=null, currentFilterPopover=false;
const titleFor=key=>catalog[key]?.name||'Tabela comparativa';
const button=(label,attrs='',className='action')=>'<button type="button" class="'+className+'" '+attrs+'>'+e(label)+'</button>';
const option=(value,label,current)=>'<option value="'+e(value)+'" '+(String(value)===String(current)?'selected':'')+'>'+e(label)+'</option>';
const select=(label,key,options,current,group,extra='')=>'<label>'+e(label)+'<select data-group="'+group+'" data-key="'+e(key)+'" '+extra+'>'+options.map(([v,t])=>option(v,t,current)).join('')+'</select></label>';
const opts=values=>values.map(v=>[v,v]);
const groupButtons=(items,active,attr)=>'<div class="segment">'+items.map(([v,label])=>button(label,attr+'="'+e(v)+'" aria-pressed="'+(v===active)+'"','')).join('')+'</div>';
const fields=content=>'<div class="lab-fields">'+content+'</div>';
const empty=message=>'<div class="empty" role="status">'+e(message)+'</div>';
const panel=(id,title,body,desc='')=>'<section id="'+id+'" class="panel studio-panel" aria-labelledby="'+id+'-title"><h2 id="'+id+'-title" tabindex="-1">'+e(title)+'</h2>'+
  (desc?'<p class="muted studio-desc">'+e(desc)+'</p>':'')+body+'</section>';
const table=(caption,headers,rows)=>'<div class="scroll"><table><caption>'+e(caption)+'</caption><thead><tr>'+headers.map(h=>'<th scope="col">'+e(h)+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(([h,...cells])=>'<tr><th scope="row">'+e(h)+'</th>'+cells.map(c=>'<td>'+e(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const labelRows=(data,limit)=>data.rows.slice(0,limit).map(r=>[r.label,...r.values.map(v=>valueText(v,data.unit))]);
const overlayButton=(key,label,payload='')=>button(label,'data-overlay="'+key+'" data-payload="'+e(payload)+'" aria-haspopup="dialog"');
const portalUrl=key=>'#/'+key;
const sticky=entries=>'<nav class="section-nav" aria-label="Nesta página">'+entries.map(([id,text])=>'<a href="#/'+state.route+'?sec='+encodeURIComponent(id)+'">'+e(text)+'</a>').join('')+'</nav>';
function prototypeLinks() {
  const list=Object.entries(routes).filter(([key])=>key.startsWith('lab-'));
  return '<details class="prototype-tools"><summary>Ferramentas de prototipação</summary><ul>'+
    list.map(([key,label])=>'<li><a href="'+portalUrl(key)+'" '+(state.route===key?'aria-current="page"':'')+'>'+e(label)+'</a></li>').join('')+
    '<li><a href="'+base+'/#/laboratorio">Visualizações do estudo</a></li><li><a href="'+base+'/#/wireframes">Wireframes do estudo</a></li></ul></details>';
}


function intro(code,title,description) {
  return (code==='P08'?'':'<nav class="wrap breadcrumb" aria-label="Caminho da página"><ol><li><a href="../">Explorador de áreas</a></li><li><span aria-current="page">'+e(code)+'</span></li></ol></nav>')+
    '<header class="page-intro"><div class="wrap"><div class="eyebrow">'+e(code)+' · PROTOTIPAÇÃO</div><h1>'+e(title)+'</h1>'+(description?'<p>'+e(description)+'</p>':'')+'</div></header>';
}
function render() {
  const active=document.activeElement;
  const sig=active?.id?{id:active.id}:active?.dataset?{data:{...active.dataset},value:active.matches('input[type=checkbox],input[type=radio]')?active.value:null}:null;
  const navigation=document.querySelector('#modes');
  navigation.hidden=false;
  navigation.innerHTML=cdlNavigation(state.route==='p08'?'history':null);
  const screens={p08:p08,'lab-01':labOne,'lab-historico':historicalLab,'lab-02':labTwo,'lab-03':labThree,'lab-04':labFour};
  const dropdowns=[...main.querySelectorAll('.history-category-filter[open]')].map(el=>[el.id,el.querySelector('.hist-checks').scrollTop]);
  main.innerHTML=screens[state.route]()+(state.route==='p08'?'':'<div class="wrap">'+prototypeLinks()+'</div>');
  const graphLab=main.querySelector('[data-kg-lab-slot]');
  if(graphLab)mountGraphLab(graphLab);
  dropdowns.forEach(([id,scroll])=>{
    const details=document.getElementById(id);
    if(details){details.open=true;details.querySelector('.hist-checks').scrollTop=scroll;}
  });
  main.querySelectorAll('[data-history-partial]').forEach(input=>{input.indeterminate=true;});
  if(sig?.id) document.getElementById(sig.id)?.focus({preventScroll:true});
  else if(sig?.data&&Object.keys(sig.data).length) [...document.querySelectorAll('[data-key],[data-persona],button,[data-mark]')]
    .find(el=>Object.entries(sig.data).every(([k,v])=>el.dataset[k]===v)&&(sig.value===null||el.value===sig.value))?.focus({preventScroll:true});
}
function chartTable(data,label='Dados do gráfico',type='') {
  if(type==='scatter'&&data.points?.length) {
    return table('Pares observados na fixture',['Observação','Salário (R$ mil)','Experiência (anos)','Senioridade'],
      data.points.map(([salary,experience,level],i)=>[i+1,format(salary),experience,level]));
  }
  if(type==='histogram'&&data.samples?.length) {
    const values=data.samples.flatMap(r=>r.values);
    const [low,high]=data.range;
    const size=(high-low)/8;
    return table('Faixas com limites comuns',['Faixa (R$ mil)','Observações'],Array.from({length:8},(_,i)=>{
      const a=low+i*size,b=a+size;
      return [format(a)+' a '+format(b),values.filter(v=>v>=a&&(i===7?v<=b:v<b)).length];
    }));
  }
  if(data.samples?.length) {
    return table(label,['Grupo','N válido','Mín. (R$ mil)','Q1','Mediana','Q3','Máx. (R$ mil)'],data.samples.map(r=>{
      const s=[...r.values].sort((a,b)=>a-b), n=s.length;
      const q=p=>{
        const pos=(n-1)*p,low=Math.floor(pos);
        return s[low]+(s[Math.ceil(pos)]-s[low])*(pos-low);
      };
      return [r.label,n,...[0,.25,.5,.75,1].map(p=>format(q(p)))];
    }));
  }
  return table(label,['Categoria',...data.series],labelRows(data));
}

function assessment(key,question) {
  const c=catalog[key], [,data,grain,reference,gold]=families[c.family];
  const entry=evaluations[key];
  return '<details class="chart-assessment"><summary>Avaliar visualização</summary><dl>'+
    [['Pergunta',question],['Dados',data],['Granularidade',grain],['Vantagem',c.advantage],['Limitação',c.limit],
      ['Risco',c.risk],['CDL',c.cdl],['Viewer',c.viewer],['Gold',gold],['Catálogo V4',reference]]
      .map(([label,value])=>'<dt>'+e(label)+'</dt><dd>'+e(value)+'</dd>').join('')+
    '</dl><p>'+e(entry?'Decisão registrada: '+entry.decision:'Nenhuma avaliação registrada.')+'</p>'+overlayButton('evaluation','Registrar avaliação',key)+'</details>';
}

function labOne() {
  const c=state.lab;normalizeLab(c);
  const q=questions[c.question], primary=c.source==='published'?['area']:q.dimensions;
  const h=c.question==='two'||c.question==='three';
  const choices=allowedCharts(c);
  const data=labData(c);
  const config=select('Conjunto de dados','source',[['fixture','Vagas hipotéticas'],['published','Áreas · estudo publicado 2026']],c.source,'lab')+
    select('Pergunta analítica','question',allowedQuestions(c.source).map(id=>[id,questions[id].label]),c.question,'lab')+
    select('Dimensão principal','dimension',primary.map(k=>[k,dimensions[k]]),c.dimension,'lab')+
    (q.secondary&&c.grouping==='detail'?select('Dimensão secundária','secondary',q.secondary.map(k=>[k,dimensions[k]]),c.secondary,'lab'):'')+
    select('Métrica','metric',allowedMetrics(c).map(key=>[key,metricNames[key]]),c.metric,'lab')+
    select('Unidade','unit',(c.source==='published'?['pct']:q.unit).map(k=>[k,k==='salary'?'Milhares de reais':k==='pct'?'Percentual':'Vagas']),c.unit,'lab')+
    (['cross','salary'].includes(c.question)?select('Agrupamento','grouping',[['detail','Por grupo'],['summary','Sem subgrupos']],c.grouping,'lab'):'')+
    select('Ordenação','order',[['desc','Maior primeiro'],['asc','Menor primeiro'],['label','Alfabética']],c.order,'lab')+
    select('Top N','top',[['5','5'],['7','7'],['10','10'],['0','Todos']],c.top,'lab')+
    (c.source==='fixture'&&!h?select('Filtrar rodada','round',[['','Todas'],...rounds.map(r=>[r.id,r.name])],c.round,'lab'):'')+
    (c.source==='fixture'?select('Filtrar modalidade','mode',[['','Todas'],...opts(['Presencial','Híbrido','Remoto'])],c.mode,'lab'):'')+
    select('Visualizações lado a lado','count',[['2','Duas'],['3','Três']],c.count,'lab');
  return intro('LAB-01','Laboratório de visualizações','Compare alternativas com a mesma pergunta, população e unidade.')+'<div class="wrap studio-body"><p><a class="action" href="#/lab-historico">Experimentar visualizações históricas</a></p>'+
    panel('config','Configuração',fields(config)+'<div class="toggle-row">'+[['labels','Rótulos'],['legend','Legenda'],['table','Tabela']].map(([key,label])=>
      '<label><input type="checkbox" data-group="lab" data-key="'+key+'" '+(c[key]?'checked':'')+'> '+label+'</label>').join('')+'</div>')+
    '<div class="data-context">'+(c.source==='fixture'?synthetic:real)+' <span>'+format(data.population)+' vagas na população'+(data.eligible!==undefined?' · '+format(data.eligible)+' com salário':'')+'</span>'+
    '<span>'+e(unitNames[data.unit])+' · '+e(metricNames[c.metric])+'</span>'+button('Exportar avaliações','data-export="evaluations"')+'</div>'+
    '<div class="compare-grid" style="--plots:'+c.count+'">'+c.views.slice(0,Number(c.count)).map((key,i)=>{
      const display=viewData(key,data);
      return panel('plot-'+i,titleFor(key),select('Tipo de gráfico '+(i+1),'view'+i,choices.map(id=>[id,titleFor(id)]),key,'lab')+
        draw(key,display,{labels:c.labels,legend:c.legend,clickKey:'categoria'})+
        (c.mark?'<p role="status">Seleção: '+e(c.mark)+'</p>':'')+(c.table?'<details class="plot-table"><summary>Tabela do gráfico</summary>'+chartTable(display,'Dados do gráfico',key)+'</details>':'')+assessment(key,q.label));
    }).join('')+'</div></div>';
}

let managedRounds=[];
let managedSnapshots={};
let managedLoading;
const historyGroups=[
  ['fixture','Rodadas simuladas',()=>rounds],
  ['legacy','Arquivo técnico',()=>legacyRounds],
  ['publication','Publicações do CDL',()=>managedRounds],
];

function historicalContextData() {
  const pairs=state.hist.selection.map(value=>value.split(':'));
  const [source]=pairs[0];
  if(pairs[1][0]!==source||pairs[0][1]===pairs[1][1])return null;
  const ids=pairs.map(([,id])=>id);
  const list=historyGroups.find(([key])=>key===source)[2]();
  const versions=ids.map(id=>{
    const round=list.find(item=>item.id===id);
    return source==='publication'?round.version:round.versions.at(-1);
  });
  return {source,rounds:ids,versions,
    snapshots:source==='publication'?ids.map((id,i)=>managedSnapshots[id][versions[i]]):undefined};
}

async function loadManagedRounds() {
  const catalog=await publicationApi('cdl/catalog');
  const published=[...catalog.history].reverse();
  const available=catalog.rounds.map(round=>({...round,
    version:published.find(item=>item.round===round.id)?.version||round.versions.at(-1),
  }));
  managedSnapshots=Object.fromEntries(await Promise.all(available.map(async round=>[
    round.id,{[round.version]:await publicationApi('cdl/rounds/'+encodeURIComponent(round.id)+'?version='+encodeURIComponent(round.version))},
  ])));
  managedRounds=available;
}

const historyIcons={
  invert:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
};
function historyIcon(name,label,attrs,ready) {
  return '<button type="button" class="action" aria-label="'+label+'" title="'+label+'" '+attrs+(ready?'':' disabled')+'>'+
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+historyIcons[name]+'</svg></button>';
}

function historyContext(ready) {
  const title='<div class="history-config-title"><h2 id="historical-context-title">Configure sua comparação</h2>'+
    '<div class="history-config-actions">'+historyIcon('invert','Inverter referência e comparação','data-invert',ready)+
    historyIcon('download','Exportar comparação CSV','data-export="historical"',ready)+'</div></div>';
  const fields=state.hist.selection.map((value,i)=>'<label>'+['Rodada de referência','Rodada de comparação'][i]+
    '<select data-group="hist" data-key="round'+i+'">'+historyGroups.map(([key,label,getRounds])=>{
      const list=getRounds();
      return list.length?'<optgroup label="'+label+'">'+list.map(round=>option(key+':'+round.id,round.name,value)).join('')+'</optgroup>':'';
    }).join('')+'</select></label>').join('');
  return '<section id="historical-context" class="panel studio-panel" aria-labelledby="historical-context-title"><div class="history-config-head">'+title+
    '<div class="history-rounds" role="group" aria-label="Filtros da comparação">'+fields+'</div></div></section>';
}
function historicalLab() {
  const key=new URLSearchParams(location.hash.split('?')[1]).get('indicador');
  const metric=Object.hasOwn(indicators,key)?key:'areas';
  return intro('LAB','Visualizações históricas','Compare alternativas usando os mesmos valores, rodadas e filtros.')+
    '<div class="wrap studio-body">'+panel('historic-lab',indicators[metric][0],
      '<nav class="segment history-lab-nav" aria-label="Indicadores">'+Object.entries(indicators).map(([id,[name]])=>
        '<a class="action" href="#/lab-historico?indicador='+id+'" '+(id===metric?'aria-current="page"':'')+'>'+e(name)+'</a>').join('')+'</nav>'+
      historicalCard({key:'lab-'+metric,metric,lab:true})+'<p><a href="../HISTORICO-INTEGRADO.md">Catálogo, comparabilidade e requisitos Gold</a></p>')+'</div>';
}

const historyCollator=new Intl.Collator('pt-BR',{sensitivity:'base'});
const historyOrderOptions=[
  ['name:asc','Alfabética · A–Z'],['name:desc','Alfabética · Z–A'],
  ['absolute:asc','Delta absoluto · Ascendente'],['absolute:desc','Delta absoluto · Descendente'],
  ['relative:asc','Delta relativo · Ascendente'],['relative:desc','Delta relativo · Descendente'],
];
const historyOrder=key=>state.hist.order[key]||'name:asc';
const hardTypes=Object.keys(hardMarket);
const normalizeSkill=name=>name.replace(/\s+\([¹²³]+\)$/u,'').trim().toLocaleLowerCase('pt-BR');
const publishedSkillTypes=new Map(hardTypes.flatMap(type=>hardMarket[type].map(([name])=>[normalizeSkill(name),type])));
publishedSkillTypes.set('r','Linguagens');

function historyScope(key,data) {
  if(key!=='hard')return data.rows;
  return data.rows.filter(row=>{
    const type=publishedSkillTypes.get(normalizeSkill(row.label))||skillCategory(row.label);
    return (type==='Conceitos e técnicas'?'Conceitos':type)===state.hist.hardType;
  });
}

const historyFilterKey=key=>key==='hard'?'hard:'+state.hist.hardType:key;

function selectedHistoryRows(key,data) {
  const [sort,direction]=historyOrder(key).split(':');
  const scope=historyScope(key,data);
  const filter=state.hist.filters[historyFilterKey(key)];
  const rows=filter?scope.filter(row=>filter.has(row.label)):scope;
  const sign=direction==='asc'?1:-1;
  const byName=(a,b)=>historyCollator.compare(a.label,b.label);
  if(sort==='name')return [...rows].sort((a,b)=>sign*byName(a,b));

  const index=sort==='absolute'?0:1;
  return rows.map(row=>({row,value:delta(row.values[0],row.values[1],row.status)[index]}))
    .sort((a,b)=>{
      if(!Number.isFinite(a.value))return Number.isFinite(b.value)?1:byName(a.row,b.row);
      if(!Number.isFinite(b.value))return -1;
      return sign*(a.value-b.value)||byName(a.row,b.row);
    }).map(item=>item.row);
}

function historyCategories(key,rows,selected) {
  const count=selected.length;
  const option=(label,checked,all=false)=>'<label><input type="checkbox" data-group="hist" data-key="filter-'+key+'" value="'+e(label)+'"'+
    (checked?' checked':'')+(all?' data-history-all'+(count>0&&count<rows.length?' data-history-partial':''):'')+'> '+e(label)+'</label>';
  const selection=new Set(selected.map(row=>row.label));
  return '<details class="history-category-filter" id="history-categories-'+key+'"><summary class="action">Categorias</summary>'+
    '<div class="hist-checks">'+option('Todas as categorias',count===rows.length,true)+
    rows.map(row=>option(row.label,selection.has(row.label))).join('')+'</div></details>';
}

const signedHistoryValue=(value,unit)=>Number.isFinite(value)?(value>0?'+':'')+valueText(value,unit):'Indisponível';

function geographyComparison(data,selected) {
  const byState=new Map(data.rows.map(row=>[row.label,row]));
  const selectedRows=new Set(selected);
  const colors=[['increase','Aumento'],['decrease','Queda'],['stable','Estabilidade'],['unavailable','Sem variação disponível']];
  const states=brazilStates.map(({uf,name,d})=>{
    const row=byState.get(uf)||byState.get(name);
    const included=selectedRows.has(row);
    const [before,after]=included?row.values:[null,null];
    const [absolute,relative]=included?delta(before,after,row.status):[null,null];
    const direction=absolute===null?'unavailable':absolute>0?'increase':absolute<0?'decrease':'stable';
    const tooltip=[name+' ('+uf+')',
      'Antes · '+data.series[0]+' · '+valueText(before,'pct'),
      'Depois · '+data.series[1]+' · '+valueText(after,'pct'),
      'Delta absoluto · '+signedHistoryValue(absolute,'pp'),
      'Delta relativo · '+signedHistoryValue(relative,'pct')];
    if(row&&!included)tooltip.splice(1,0,'Fora do filtro');
    return '<path d="'+d+'" class="geo-change-'+direction+'" data-geo-state="'+uf+'" tabindex="0" role="img" aria-label="'+e(tooltip.join('. '))+
      '" data-chart-tooltip="'+e(tooltip.join('\n'))+'"/>';
  }).join('');
  return '<figure class="history-geo-map"><svg viewBox="0 0 345 342" role="group" aria-label="Mapa da variação por estado do Brasil">'+
    states+'</svg><figcaption><ul class="history-geo-legend" aria-label="Legenda do mapa">'+
    colors.map(([key,label])=>'<li class="geo-change-'+key+'">'+label+'</li>').join('')+'</ul></figcaption></figure>';
}

function comparisonBars(data,rows) {
  const comparable=row=>allowsChange(row.status)&&row.values.every(Number.isFinite);
  const plotted=rows.filter(comparable);
  const max=data.unit==='pct'?100:Math.max(1,...plotted.flatMap(row=>row.values));
  const signed=(value,unit)=>Number.isFinite(value)?(value>0?'+':'')+valueText(value,unit):'<span aria-label="Indisponível">—</span>';
  const legend=plotted.length?'<ul class="history-bar-legend" aria-label="Rodadas">'+data.series.map((series,i)=>
    '<li class="history-series-'+i+'">'+e(series)+'</li>').join('')+'</ul>':'';
  return legend+'<div class="history-bar-scroll" role="region" aria-label="Gráfico de comparação" tabindex="0">'+
    '<div class="history-comparison-grid" role="table" aria-label="Variações por categoria">'+
    '<div class="history-comparison-head" role="row">'+['Categoria','Rodadas','Delta absoluto','Delta relativo']
      .map(label=>'<span role="columnheader">'+label+'</span>').join('')+'</div>'+
    '<ul class="history-bars" role="rowgroup">'+rows.map(row=>{
      const [absolute,relative]=delta(row.values[0],row.values[1],row.status);
      const bars=comparable(row)?row.values.map((value,i)=>{
        const formatted=valueText(value,data.unit);
        const tooltip=e(row.label+' · '+data.series[i]+' · '+formatted);
        return '<div class="history-bar-row history-series-'+i+'" tabindex="0" role="img" aria-label="'+tooltip+'" data-chart-tooltip="'+tooltip+'">'+
          '<span class="history-bar-track" aria-hidden="true"><i style="width:'+Math.max(0,value/max*100)+'%"></i></span><strong aria-hidden="true">'+e(formatted)+'</strong></div>';
      }).join(''):'<span class="muted">Indisponível</span>';
      return '<li role="row"><strong role="rowheader">'+e(row.label)+'</strong><div role="cell">'+bars+'</div>'+
        '<span class="history-delta" role="cell">'+signed(absolute,data.unit==='pct'?'pp':data.unit)+'</span>'+
        '<span class="history-delta" role="cell">'+signed(relative,'pct')+'</span></li>';
    }).join('')+'</ul></div></div>';
}

function historySection(key,context) {
  const [label]=sections[key], data=historicalData(key,context);
  const scope=historyScope(key,data);
  const rows=selectedHistoryRows(key,data);
  const id='hist-'+key;
  const chart=rows.length?comparisonBars(data,rows):empty(scope.length?'Selecione uma ou mais categorias.':'Dados indisponíveis.');
  return '<section class="panel studio-panel" id="'+id+'" aria-labelledby="'+id+'-title"><div class="history-section-head">'+
    '<h2 id="'+id+'-title" tabindex="-1">'+e(label)+'</h2>'+
    (key==='hard'||scope.length>1?'<div class="history-section-controls">'+
      (key==='hard'?'<div class="history-sort history-skill-type">'+select('Tipo','hard-type',opts(hardTypes),state.hist.hardType,'hist')+'</div>':'')+
      (scope.length>1?'<div class="history-sort">'+select('Ordenar por','order-'+key,historyOrderOptions,historyOrder(key),'hist')+'</div>'+
        historyCategories(key,scope,rows):'')+'</div>':'')+'</div>'+
    (key==='geografia'?'<div class="history-geo-layout">'+geographyComparison(data,rows)+'<div>'+chart+'</div></div>':chart)+'</section>';
}
function p08() {
  const context=historicalContextData();
  return intro('P08','Comparação histórica')+
    '<div class="wrap studio-body">'+historyContext(Boolean(context))+
    (context?Object.keys(sections).map(key=>historySection(key,context)).join(''):
      empty('Selecione duas rodadas diferentes da mesma origem.'))+'</div>';
}

const filterLayouts=[
  ['horizontal','Barra horizontal'],['side','Painel lateral'],['section','Por seção'],['popover','Popover'],
  ['modal','Modal'],['cross','Seleção no gráfico e mapa'],
];
function filterSelection() {
  return state.filter.application==='apply'?state.filter.draft:state.filter.values;
}
function filterGroupMatch(row,key,value) {
  if(key==='salaryMax')return row.salary!==null&&row.salary<=Number(value);
  if(Array.isArray(value))return value.some(v=>has(row,key,v));
  return has(row,key,value);
}
function activeEntries(records) {
  return Object.entries(records).filter(([,value])=>Array.isArray(value)?value.length:value!==''&&value!==null&&value!==undefined);
}
function filterPopulation() {
  const selected=state.filter.values.round;
  return jobs.filter(row=>row.versions.includes(row.round+'2')&&(!selected||row.round===selected));
}
function filterRows() {
  const f=state.filter;
  const list=activeEntries(f.values).filter(([key])=>key!=='round');
  return filterPopulation().filter(row=>{
    if(f.mark&&!has(row,f.mark.key,f.mark.value))return false;
    if(!list.length)return true;
    const check=([key,value])=>filterGroupMatch(row,key,value);
    return f.operation==='AND'?list.every(check):list.some(check);
  });
}
function filterFields() {
  const f=state.filter, v=filterSelection();
  const base=jobs.filter(row=>!v.round||row.round===v.round);
  const cascade=f.dependency==='cascade';
  const control=(key,options)=>select(dimensions[key]||key,key,[['','Todos'],...opts(options)],v[key]||'','filter');
  const checkbox=(key,options)=>
    '<fieldset><legend>'+e(dimensions[key])+'</legend>'+options.map(value=>'<label class="check"><input type="checkbox" data-group="filter" data-key="'+key+'" data-multi value="'+e(value)+'" '+(v[key]?.includes(value)?'checked':'')+'> '+e(value)+'</label>').join('')+'</fieldset>';
  const radio=(key,options)=>
    '<fieldset><legend>'+e(dimensions[key])+'</legend>'+['',...options].map(value=>'<label class="check"><input type="radio" name="'+key+'" data-group="filter" data-key="'+key+'" value="'+e(value)+'" '+((v[key]||'')===value?'checked':'')+'> '+e(value||'Todas')+'</label>').join('')+'</fieldset>';
  const areaRoles=cascade&&v.area?allValues(base.filter(row=>row.area===v.area),'role'):allValues(base,'role');
  const cityOptions=cascade&&v.uf?cities[v.uf]:allValues(base,'city');
  const optionsForTitle=cascade&&v.role?allValues(base.filter(row=>row.role===v.role),'title'):allValues(base,'title');
  const pop=f.layout==='popover'?'pop':'local';
  return fields(
    control('edition',allValues(base,'edition'))+control('month',['Janeiro','Fevereiro','Março'])+
    control('area',allValues(base,'area'))+control('role',areaRoles)+
    '<label>Título original · busca<input id="title-'+pop+'" list="title-list-'+pop+'" type="search" data-group="filter" data-key="title" value="'+e(v.title||'')+'" placeholder="Digite um título"><datalist id="title-list-'+pop+'">'+
      optionsForTitle.map(value=>'<option value="'+e(value)+'"></option>').join('')+'</datalist></label>'+
    '<label>Senioridade · seleção múltipla<select data-group="filter" data-key="level" multiple size="3">'+
      levels.map(value=>option(value,value,v.level?.includes(value)?value:'' )).join('')+'</select></label>'+
    control('hard',allValues(base,'hard'))+control('soft',allValues(base,'soft'))+
    control('uf',Object.keys(cities))+control('city',cityOptions)+control('industry',allValues(base,'industry'))+
    control('ai',allValues(base,'ai'))+control('band',allValues(base,'band'))+
    '<label>Limite salarial · R$<input id="salary-range" type="range" min="2400" max="20000" step="100" data-group="filter" data-key="salaryMax" value="'+e(v.salaryMax||'20000')+'"><output for="salary-range">'+(v.salaryMax?'Até R$ '+format(v.salaryMax):'Sem limite ativo')+'</output></label>'+
    checkbox('category',allValues(base,'category'))+radio('english',allValues(base,'english'))+
    '<fieldset><legend>Modalidade</legend>'+groupButtons([['','Todas'],...opts(allValues(base,'mode'))],v.mode||'','data-mode')+'</fieldset>');
}
function appliedChips() {
  const list=activeEntries(state.filter.values).map(([key,value])=>button((dimensions[key]||({round:'Pesquisa',edition:'Edição',salaryMax:'Limite salarial'}[key])||key)+
    ' · '+(key==='round'?rounds.find(r=>r.id===value).name:Array.isArray(value)?value.join(', '):value)+' ×','data-clear-key="'+e(key)+'"'));
  if(state.filter.mark)list.push(button('Seleção · '+state.filter.mark.value+' ×','data-clear-key="mark"'));
  return '<div class="chips" aria-label="Filtros ativos">'+(list.join('')||'<span class="muted">Nenhum filtro ativo</span>')+'</div>';
}
function filterControls() {
  return '<div class="filter-controls">'+filterFields()+(state.filter.application==='apply'?
    '<div class="actions">'+button('Aplicar filtros','data-filter-apply')+'</div>':'')+'</div>';
}
function filteredCharts(rows,population) {
  const byArea={rows:ordered(aggregate(rows,'area',null,'count')),series:['Vagas'],unit:'count'};
  const map={rows:ordered(aggregate(rows,'uf',null,'count')),series:['Vagas'],unit:'count'};
  const second=state.filter.layout==='section'?{rows:ordered(aggregate(population,'uf',null,'count')),series:['Vagas'],unit:'count'}:map;
  return '<div class="compare-grid" style="--plots:2">'+
    panel('filter-area','Vagas por área',draw('horizontal',byArea,{labels:true,clickKey:'area'})+chartTable(byArea))+
    panel('filter-map',state.filter.layout==='section'?'Geografia · contexto global':'Geografia · recorte aplicado',
      draw('choropleth',second,{labels:true,legend:true,clickKey:'uf'})+chartTable(second))+'</div>';
}
function labTwo() {
  const f=state.filter, rows=filterRows(), population=filterPopulation();
  const settings=select('Organização dos filtros','layout',filterLayouts,f.layout,'filterSettings')+
    select('Lógica entre dimensões','operation',[['AND','AND · todas'],['OR','OR · qualquer']],f.operation,'filterSettings')+
    select('Aplicação','application',[['immediate','Imediata'],['apply','Botão Aplicar']],f.application,'filterSettings')+
    select('Dependência','dependency',[['cascade','Em cascata'],['independent','Independentes']],f.dependency,'filterSettings')+
    select('Pesquisa global','round',[['','Todas as rodadas hipotéticas'],...rounds.map(r=>[r.id,r.name])],f.values.round||'','globalFilter');
  const controls=f.layout==='modal'?overlayButton('filters','Abrir filtros'):
    f.layout==='popover'?'<details class="filter-popover" '+(currentFilterPopover?'open':'')+'><summary class="action">Abrir filtros</summary><div class="panel">'+filterControls()+'</div></details>':
    ['side','section'].includes(f.layout)?'':filterControls();
  const applied=appliedChips()+'<div class="data-context">'+synthetic+'<strong>'+format(rows.length)+' de '+format(population.length)+' vagas</strong>'+
    button('Limpar todos','data-clear-all')+'</div>'+
    (f.issue?'<p class="context-note" role="status">'+e(f.issue)+'</p>':'');
  const charts=rows.length?filteredCharts(rows,population):empty('Nenhum resultado. Limpe filtros ou teste a combinação OR.');
  return intro('LAB-02','Laboratório de filtros','Experimente contextos globais, filtros locais e seleção direta nas visualizações.')+
    '<div class="wrap studio-body">'+panel('filter-settings','Configuração do experimento',fields(settings))+
    (f.layout==='side'?'<div class="studio-sidebar">'+panel('local-filter','Filtros locais',filterControls())+'<div>'+applied+charts+'</div></div>':
      panel('local-filter','Filtros locais',controls+applied)+
      (f.layout==='section'?'<details class="panel section-filter" open><summary>Filtros da seção de áreas</summary>'+filterControls()+'</details>':'')+charts)+
    '<p class="muted">O cruzamento por vaga desta tela usa exclusivamente registros hipotéticos. O contexto global e a seleção no gráfico são aplicados conjuntamente. Em OR, basta uma dimensão local corresponder. Dentro de uma seleção múltipla, vale qualquer item marcado.</p></div>';
}

function interactionData() {
  const mark=state.interaction.mark, role=state.interaction.role;
  const sample=snapshot('b','b2');
  const chosen=sample.filter(row=>(!mark||row.area===mark)&&(!role||row.role===role));
  const category=mark?'role':'area';
  const column=role?'level':category;
  return {sample,chosen,column,data:{unit:'count',rows:ordered(aggregate(chosen,column,null,'count')),series:['Vagas']}};
}
function interactionGraph() {
  const c=state.interaction, sample=interactionData().chosen;
  const labels=allValues(sample,c.graphDepth).slice(0,6);
  return {unit:'count',series:labels,rows:labels.map(label=>({label,values:labels.map(other=>
    sample.filter(row=>has(row,c.graphDepth,label)&&has(row,c.graphDepth,other)).length)}))};
}
function labThree() {
  const c=state.interaction,{data,chosen,column}=interactionData();
  const graph=interactionGraph();
  const selected=graph.rows.find(r=>r.label===c.node);
  return intro('LAB-03','Laboratório de interações','Explore os detalhes sem perder o recorte atual.')+
    '<div class="wrap studio-body"><div class="data-context">'+synthetic+'<strong>'+format(chosen.length)+' vagas no recorte</strong></div>'+
    panel('inter-detail','Explorar por área e cargo','<nav class="interaction-crumb" aria-label="Níveis do detalhamento">'+
      button('Todas as áreas','data-drill="reset"')+(c.mark?button(c.mark,'data-drill="area"'):'')+
      (c.role?'<span aria-current="page">'+e(c.role)+'</span>':'')+'</nav>'+
      '<div class="actions">'+overlayButton('interChart','Ampliar gráfico')+overlayButton('interTable','Consultar tabela completa')+
      overlayButton('drawer','Abrir painel lateral')+overlayButton('entities','Comparar entidades')+
      '<details class="filter-popover"><summary class="action">Como interagir</summary><div class="panel">Passe o mouse para ver valores. Use clique ou Enter para detalhar a marca. O caminho acima retorna ao nível anterior.</div></details></div>'+
      draw('horizontal',data,{labels:true,clickKey:column==='level'?'':column})+
      '<div class="chips">'+data.rows.map(r=>column==='level'?'<span>'+e(r.label)+'</span>':button(r.label,'data-mark="'+e(r.label)+'" data-dimension="'+column+'"')).join('')+'</div>', 'Vagas por '+dimensions[column].toLowerCase()+'. A seleção também muda a rede abaixo.')+
    panel('inter-graph','Navegar por relações',fields(select('Tipo de competência','graphDepth',[['hard','Hard skills'],['soft','Soft skills']],c.graphDepth,'interaction'))+
      draw('radial',graph,{labels:true})+chartTable(graph,'Contagens de coocorrência')+
      (selected?'<p class="status-explanation"><strong>'+e(selected.label)+'</strong> · '+selected.values.filter((v,i)=>v&&graph.series[i]!==selected.label).length+' conexões com outras competências no recorte.</p>':'')+
      overlayButton('interGraph','Explorar rede em modal'),'Arestas mostram coocorrências simuladas. Use os nós ou a tabela para consultar os vínculos.')+
    panel('kg-lab','Laboratório de grafos','<div data-kg-lab-slot></div>')+'</div>';
}

const layouts=[
  ['vertical','Analítica vertical'],['grid','Grid'],['anchors','Por âncoras'],['side','Exploração com filtros laterais'],
  ['editorial','Editorial Viewer'],['dense','Analítica CDL'],
];
function labFour() {
  const selected=state.layout;
  const rows=snapshot('b','b2').filter(row=>!state.dashboardMode||row.mode===state.dashboardMode);
  const geo={rows:ordered(aggregate(rows,'uf',null,'count')).slice(0,7),unit:'count',series:['Vagas']};
  const area={rows:ordered(aggregate(rows,'area',null,'count')),unit:'count',series:['Vagas']};
  const senior={rows:ordered(aggregate(rows,'area','level','count',undefined,levels)),unit:'count',series:levels};
  const chartOpts={legend:true,labels:selected==='dense'};
  const filters=fields(select('Modalidade comum','dashboardMode',[['','Todas'],...opts(['Presencial','Híbrido','Remoto'])],state.dashboardMode||'','dashboard'));
  const group='<div class="dashboard-cards '+selected+'">'+panel('dash-area','Áreas de atuação',draw('horizontal',area,chartOpts))+
    panel('dash-senior','Senioridade',draw('stack100',senior,chartOpts))+
    panel('dash-geo','Geografia',draw('geoRank',geo,chartOpts))+'</div>';
  return intro('LAB-04','Composição de dashboards','Compare hierarquia, densidade e leitura, mantendo a mesma população.')+'<div class="wrap studio-body">'+
    panel('layouts','Organização',fields(select('Composição','layout',layouts,selected,'dashboard'))+
      (selected==='side'?'':filters)+'<div class="data-context">'+synthetic+'<strong>'+format(rows.length)+' vagas · Rodada Beta · B2</strong></div>')+
    (selected==='anchors'?sticky([['dash-area','Áreas'],['dash-senior','Senioridade'],['dash-geo','Geografia']]):'')+
    (selected==='side'?'<div class="studio-sidebar">'+panel('dash-filters','Filtros',filters)+group+'</div>':group)+
    '<p class="muted">Compare leitura inicial, rolagem, densidade e responsividade. A visualização dos rótulos varia com a composição.</p></div>';
}

function overlayContents(key,payload) {
  if(key==='evaluation'){
    const prior=evaluations[payload]||{};
    return ['Avaliar '+titleFor(payload),'<form id="evaluation-form" data-chart="'+payload+'"><label>Decisão<select name="decision">'+
      ['Em avaliação','Recomendar','Ajustar','Descartar'].map(v=>option(v,v,prior.decision||'Em avaliação')).join('')+
      '</select></label><label>Nota de 1 a 5<input name="score" type="number" min="1" max="5" value="'+e(prior.score||3)+'" required></label>'+
      '<label>Observações<textarea name="notes" rows="4">'+e(prior.notes||'')+'</textarea></label><button class="action">Salvar avaliação</button></form>'];
  }
  if(key==='filters')return ['Filtros locais',filterControls()+appliedChips()];
  const {data,column,chosen}=interactionData();
  if(key==='interChart')return ['Gráfico ampliado',synthetic+draw('horizontal',data,{labels:true,clickKey:column==='level'?null:column})+chartTable(data)];
  if(key==='interTable')return ['Tabela completa',synthetic+chartTable(data)];
  if(key==='drawer'){
    const sample=chosen[0];
    return ['Resumo do recorte',synthetic+'<p>'+format(chosen.length)+' vagas hipotéticas no recorte.</p>'+
      (sample?table('Exemplo de registro filtrado',['Campo','Valor'],[['Área',sample.area],['Cargo',sample.role],['Estado',sample.uf],['Modalidade',sample.mode]]):'')];
  }
  if(key==='entities'){
    const values=data.rows;
    const config=state.entities||[values[0]?.label||'',values[1]?.label||values[0]?.label||''];
    return ['Comparar entidades',synthetic+fields(config.map((v,i)=>select(i?'Comparação':'Referência','entity'+i,values.map(x=>[x.label,x.label]),v,'entity')).join(''))+
      table('As duas entidades no mesmo recorte',['Categoria','Vagas'],config.map(name=>[name,format(values.find(r=>r.label===name)?.values[0]||0)]))];
  }
  const graph=interactionGraph();
  return ['Explorar rede',synthetic+draw('network',graph,{labels:true})+chartTable(graph,'Matriz de coocorrência')+
    (state.interaction.node?'<p>Entidade selecionada: <strong>'+e(state.interaction.node)+'</strong></p>':'')];
}
function refreshOverlay(focus) {
  if(!overlay)return;
  const [heading,content]=overlayContents(overlay.key,overlay.payload);
  const scroll=dialog.querySelector('.dialog-body')?.scrollTop||0;
  dialog.className='exploration '+(overlay.key==='drawer'?'drawer':overlay.key==='evaluation'?'compact':'wide');
  dialog.innerHTML='<header class="dialog-head"><h2 id="dialog-title" tabindex="-1">'+e(heading)+'</h2>'+button('Fechar','data-close')+
    '</header><div class="dialog-body">'+content+'</div>';
  dialog.querySelector('.dialog-body').scrollTop=scroll;
  if(focus) {
    const next=[...dialog.querySelectorAll('select,input,button,[data-mark]')].find(el=>
      Object.entries(focus.dataset).every(([key,v])=>el.dataset[key]===v)&&(!focus.value||!['checkbox','radio'].includes(focus.type)||el.value===focus.value));
    (next||dialog.querySelector('#dialog-title'))?.focus({preventScroll:true});
  }
}
function openOverlay(key,payload,trigger) {
  if(!dialog.open)opener=trigger;
  overlay={key,payload};
  refreshOverlay();
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('#dialog-title').focus({preventScroll:true});
}
dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  const saved=opener?.dataset?{...opener.dataset}:{};
  const refresh=overlay?.key==='filters'||overlay?.key?.startsWith('inter');
  overlay=null;
  if(refresh)render();
  if(opener?.isConnected)opener.focus({preventScroll:true});
  else if(Object.keys(saved).length) [...document.querySelectorAll('button,[data-mark]')]
    .find(el=>Object.keys(saved).every(key=>el.dataset[key]===saved[key]))?.focus({preventScroll:true});
  opener=null;
});
function rerender(focus) {
  if(dialog.open)refreshOverlay(focus);
  else render();
}
function updateFilter(key,value,el) {
  const f=state.filter, selected=filterSelection();
  selected[key]=value;
  f.issue='';
  if(f.dependency==='cascade') {
    const constraints={
      round:()=>[['edition',selected.round?rounds.find(r=>r.id===selected.round).edition:null]],
      area:()=>[['role',!selected.area||jobs.some(row=>row.area===selected.area&&row.role===selected.role)?selected.role:null],
        ['title',!selected.area||jobs.some(row=>row.area===selected.area&&row.title===selected.title)?selected.title:null]],
      role:()=>[['title',!selected.role||jobs.some(row=>row.role===selected.role&&row.title===selected.title)?selected.title:null]],
      uf:()=>[['city',!selected.uf||cities[selected.uf]?.includes(selected.city)?selected.city:null]],
    };
    const incompatible=(constraints[key]?.()||[]).filter(([child,allowed])=>selected[child]&&allowed!==selected[child]);
    if(incompatible.length){f.issue='Filtros dependentes removidos: '+incompatible.map(([child])=>dimensions[child]||'Edição').join(', ')+'.';
      incompatible.forEach(([child])=>delete selected[child]);}
  }
  rerender(el);
}
function exportEvaluations() {
  const rows=Object.entries(evaluations).map(([key,value])=>({id:key,visualizacao:titleFor(key),...value}));
  const url=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='avaliacoes-cdl.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function useMark(el) {
  const {mark,dimension}=el.dataset;
  if(state.route==='lab-02'&&['area','uf','city'].includes(dimension)){
    const f=state.filter;
    f.mark=f.mark?.key===dimension&&f.mark.value===mark?null:{key:dimension,value:mark};
  } else if(state.route==='lab-01') {state.lab.mark=mark;
  } else if(state.route==='lab-03') {
    if(dimension==='node')state.interaction.node=mark;
    else if(dimension==='area'){state.interaction.mark=mark;state.interaction.role='';state.interaction.node='';state.entities=null;}
    else if(dimension==='role'){state.interaction.role=mark;state.interaction.node='';state.entities=null;}
  }
  rerender(el);
}
document.addEventListener('click',event=>{
  main.querySelectorAll('.history-category-filter[open]').forEach(details=>{
    if(!details.contains(event.target))details.open=false;
  });
  const el=event.target.closest('button,[data-mark]');
  if(!el)return;
  const d=el.dataset;
  if(d.overlay){openOverlay(d.overlay,d.payload,el);return;}
  if('close' in d){dialog.close();return;}
  if('invert' in d){state.hist.selection.reverse();}
  else if('clearAll' in d){Object.assign(state.filter,{values:{},draft:{},mark:null,issue:''});}
  else if(d.clearKey) {
    const f=state.filter;
    if(d.clearKey==='mark')f.mark=null; else {delete f.values[d.clearKey];delete f.draft[d.clearKey];}
  } else if('filterApply' in d){
    state.filter.values=structuredClone(state.filter.draft);
    if(dialog.open){dialog.close();return;}
  } else if('mode' in d){updateFilter('mode',d.mode,el);return;}
  else if(d.drill){
    state.interaction.role=''; state.interaction.node='';state.entities=null;
    if(d.drill==='reset')state.interaction.mark='';
  } else if(d.export==='historical'){
    const context=historicalContextData();
    const records=[['Indicador','Categoria','Rodada','Versão','Valor','Unidade','Denominador','Comparabilidade','Justificativa']];
    Object.keys(sections).forEach(key=>{
      const data=historicalData(key,context);
      selectedHistoryRows(key,data).forEach(row=>row.values.forEach((value,i)=>records.push([
        sections[key][0],row.label,data.series[i],context.versions[i],value,data.unit,row.denominators?.[i],row.status,row.reason,
      ])));
    });
    downloadHistoricalCsv(records,'p08-comparacao.csv');
    return;
  } else if(d.export==='evaluations'){exportEvaluations();return;}
  else if(d.mark){useMark(el);return;}
  else return;
  rerender(el);
});
document.addEventListener('change',async event=>{
  const el=event.target;
  const {group,key}=el.dataset;
  if(!group)return;
  const value=el.type==='checkbox'?el.checked:el.value;
  if(group==='lab'){
    if(key.startsWith('view'))state.lab.views[Number(key.at(-1))]=value;
    else state.lab[key]=value;
    if(!['labels','legend','table'].includes(key))state.lab.mark='';
  } else if(group==='hist'){
    if(key.startsWith('round')){
      state.hist.selection[Number(key.at(-1))]=value;
      state.hist.filters={};
    }else if(key==='hard-type'){
      state.hist.hardType=value;
    }else if(key.startsWith('order-')){
      state.hist.order[key.slice(6)]=value;
    }else if(key.startsWith('filter-')){
      const metric=key.slice(7);
      const filterKey=historyFilterKey(metric);
      const all=historyScope(metric,historicalData(metric,historicalContextData())).map(row=>row.label);
      if('historyAll' in el.dataset)state.hist.filters[filterKey]=el.checked?null:new Set();
      else{
        const checked=state.hist.filters[filterKey]??new Set(all);
        if(el.checked)checked.add(el.value);
        else checked.delete(el.value);
        state.hist.filters[filterKey]=checked;
      }
    }
  }
  else if(group==='filterSettings'){
    const f=state.filter;
    if(key==='application'){if(value==='apply')f.draft=structuredClone(f.values);else f.values=structuredClone(f.draft);}
    f[key]=value;
    if(key==='layout')currentFilterPopover=false;
  } else if(group==='globalFilter'){
    state.filter.values.round=value;state.filter.draft.round=value;
    state.filter.issue='';
    if(value&&state.filter.dependency==='cascade'&&[state.filter.values,state.filter.draft].some(v=>v.edition&&v.edition!==rounds.find(r=>r.id===value).edition)){
      delete state.filter.values.edition;delete state.filter.draft.edition;state.filter.issue='A edição anterior foi removida porque pertence a outra pesquisa.';
    }
  } else if(group==='filter'){
    let next=value;
    if(el.multiple)next=[...el.selectedOptions].map(o=>o.value);
    if('multi' in el.dataset){const list=new Set(filterSelection()[key]||[]);if(el.checked)list.add(el.value);else list.delete(el.value);next=[...list];}
    updateFilter(key,next,el);return;
  } else if(group==='interaction'){
    state.interaction[key]=value;state.interaction.node='';
  } else if(group==='dashboard'){state[key]=value;}
  else if(group==='entity'){
    const current=interactionData().data.rows;
    state.entities??=[current[0]?.label||'',current[1]?.label||current[0]?.label||''];
    state.entities[Number(key.at(-1))]=value;
  }
  rerender(el);
});
document.addEventListener('input',event=>{
  if(event.target.id==='salary-range')event.target.parentElement.querySelector('output').textContent='Até R$ '+format(Number(event.target.value));
});
document.addEventListener('toggle',event=>{
  if(event.target.matches('details.filter-popover')&&state.route==='lab-02')currentFilterPopover=event.target.open;
},true);
document.addEventListener('keydown',event=>{
  const el=event.target.closest('[data-mark]');
  if(el&&['Enter',' '].includes(event.key)){event.preventDefault();useMark(el);}
  if(event.key==='Escape'&&!dialog.open)document.querySelectorAll('details.filter-popover[open], details.history-category-filter[open]').forEach(item=>{item.open=false;item.querySelector('summary')?.focus();});
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='evaluation-form')return;
  event.preventDefault();
  const data=Object.fromEntries(new FormData(event.target));
  evaluations[event.target.dataset.chart]={...data,date:new Date().toISOString()};
  localStorage.setItem('cdl-evaluations',JSON.stringify(evaluations));
  const trigger=opener;
  dialog.close();
  render();
  [...main.querySelectorAll('[data-overlay=evaluation]')].find(el=>el.dataset.payload===trigger?.dataset.payload)?.focus({preventScroll:true});
});
async function routeTo() {
  const [url,search='']=location.hash.slice(2).split('?');
  state.route=Object.hasOwn(routes,url)?url:'p08';
  if(dialog.open)dialog.close();
  if(state.route==='p08'){
    managedLoading??=loadManagedRounds().catch(()=>{managedLoading=null;});
    await managedLoading;
    if(state.route!=='p08')return;
  }
  render();
  const anchor=new URLSearchParams(search).get('sec');
  const target=anchor?document.getElementById(anchor):null;
  if(target){target.scrollIntoView();target.querySelector('h2')?.focus({preventScroll:true});}
  else window.scrollTo(0,0);
}
window.addEventListener('hashchange',routeTo);
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus();});
routeTo();
