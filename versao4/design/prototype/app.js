import {titulos, amostraSalarial} from './fixtures.js';
import {publicationApi, cdlNavigation, viewerNavigation, enableChartTooltips, base} from './publicacao.js';
import {createKnowledgeGraph} from './grafo/knowledge-graph.js';
import {areaGraph} from './grafo/data.js';
import {createHistoricalAccess, localHistoricalProvider} from './historical-access.js';

enableChartTooltips();

const main = document.querySelector('main');
const previewQuery=new URLSearchParams(location.search);
const [session, currentPublication]=await Promise.all([publicationApi('session'), publicationApi('publication/current')]).catch(error=>{
  main.textContent=error.message;
  throw error;
});
const preview=session.role==='CDL'&&previewQuery.get('preview')==='1';
if(!preview&&location.search)history.replaceState(null,'',location.pathname+location.hash);
let catalog=session.role==='CDL'&&!preview?await publicationApi('cdl/catalog'):null;
const historicalUI=catalog?(session.beta?{}:await import('./experimentos/integrated-history.js')):null;
const historicalAccess=catalog?createHistoricalAccess(localHistoricalProvider):null;
if(historicalUI){
  for(const href of ['./experimentos/historical.css','./experimentos/review/review.css']){
    const stylesheet=document.createElement('link');
    stylesheet.rel='stylesheet';
    stylesheet.href=href;
    document.head.append(stylesheet);
  }
}
let selectedRound=catalog?.current.round;
let selectedVersion=catalog?.current.version;
let publication=preview&&previewQuery.has('round')?await publicationApi('cdl/preview?round='+encodeURIComponent(previewQuery.get('round'))+
  '&version='+encodeURIComponent(previewQuery.get('version')||'')).catch(()=>currentPublication):currentPublication;
let {areas,salarios,sectors,softMarket,hardMarket,englishLevels,aiSalary,aiByArea2026,salarySimulation}=publication;
const fmt = (value) => new Intl.NumberFormat('pt-BR', {maximumFractionDigits:1}).format(value);
const pct = value => fmt(value) + '%';
const money = value => 'R$ ' + fmt(value) + ' mil';
const indexSource = ()=>[publication.source,publication.period,'edição '+publication.edition].join(' · ');
const synthetic = 'Fixture sintética · protótipo P02';
const studyTitle = 'Estudo de Carreiras em Tecnologia';
const categories = ['Júnior','Pleno/Sênior','Liderança'];
const colors = ['--chart-1','--chart-2','--chart-3','--sj-gray-400','--chart-5','--chart-2','--chart-3'].map(token=>`var(${token})`);
const shorthand = ['Software','Infraestrutura','Dados e IA','Projetos','Qualidade','Segurança','Automação'];

const modes = {prototipo:'Protótipo',wireframes:'Wireframes',laboratorio:'Laboratório',publicacoes:'Publicações'};
const defaults = {min:'0',leading:'',areaViz:'Treemap',senArea:'',senViz:'Empilhadas',engLevel:'',aiBand:'',aiArea:'',
  sector:sectors?.[0]?.id||'',marketSkill:'Conceitos',skillTop:'0',areaSkillLevel:'',areaSkillRole:'',salaryRole:'',salaryLevel:'',comparisonLeft:'dev',comparisonRight:'dados',roleLeft:'1',roleRight:'2'};
const state = {...defaults,persona:session.role==='CDL'&&!preview?'CDL':'Viewer', min:'0', ed:publication.edition, lab:'0', labArea:'dev', search:''};
let route;
const hiddenCDLSeniorAreas=new Set();
const viewerSeniorAreas = new Set(areas.map(a=>a.id));
const graphControllers = new Map(), graphPending = new Map(), graphIntent = new Map();
let historicalRequest=0;
const dataNote = text => '<p class="data-note">'+text+'</p>';
const empty = (title, detail) => '<div class="empty"><strong>'+title+'</strong><p>'+detail+'</p></div>';
const heading = (name, description='') => '<h2>'+name+'</h2>'+(description?'<p class="muted">'+description+'</p>':'');
const option = (value,label,current) => '<option value="'+value+'" '+(value===current?'selected':'')+'>'+label+'</option>';
const select = (key, values, label) => '<select data-change="'+key+'" aria-label="'+label+'">'+values.map(([v,l])=>option(v,l,state[key])).join('')+'</select>';
const buttons = (key, values, current=state[key]) => '<div class="segment">'+values.map(v=>'<button data-set="'+key+'" data-value="'+v+'" aria-pressed="'+(v===current)+'">'+v+'</button>').join('')+'</div>';
const areaIndex = a => areas.indexOf(a);
const areaColor = a => colors[areaIndex(a)];
const journeyMode = () => route.mode==='wireframes' ? 'wireframes' : 'prototipo';
function href(path, extra={}, retainSearch=false) {
  const query=new URLSearchParams();
  if(state.min!=='0') query.set('junior',state.min);
  if(state.persona==='CDL'&&state.leading) query.set('nivel',state.leading);
  if(state.search) {
    if(retainSearch) query.set('busca',state.search);
    else query.set('aviso','busca');
  }
  for(const [key,value] of Object.entries(extra)) {
    if(value) query.set(key,value);
  }
  return '#/'+path+(query.size?'?'+query:'');
}
const areaPath = (a,sectionId='',extra={}) => href(journeyMode()+'/area/'+a.id,{sec:sectionId,...extra},route.id===a.id);
const rolePath = (a,r) => areaPath(a,'cargos',{perfil:r.id});

function breadcrumbs(items=[]) {
  const trail=[{label:studyTitle,url:href(journeyMode())},...items];
  return '<nav class="breadcrumb wrap" aria-label="Caminho da página"><ol>'+trail.map(({label,url},i)=>
    i===trail.length-1?'<li><span aria-current="page">'+safe(label)+'</span></li>':'<li><a href="'+safe(url)+'">'+safe(label)+'</a></li>').join('')+'</ol></nav>';
}

function pageIntro(label,title,description='') {
  return '<header class="page-intro"><div class="wrap"><div class="eyebrow">'+label+'</div><h1>'+title+'</h1>'+(description?'<p>'+description+'</p>':'')+'</div></header>';
}

const levels = a => [a.junior,a.pleno,a.lideranca];
const altLevels = ['Júnior','Pleno','Sênior'];
const safe = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const tags = entries => '<div class="tags">'+entries.map(v=>'<span>'+v+'</span>').join('')+'</div>';

function areaTable(rows) {
  return '<details class="data-alternative"><summary>Ver tabela de áreas</summary><div class="scroll"><table><caption>Participação no total das vagas · edição 2026</caption><thead><tr><th scope="col">Área</th><th scope="col">Participação</th></tr></thead><tbody>'+
    rows.map(a=>'<tr><th scope="row"><a href="'+areaPath(a)+'">'+a.nome+'</a></th><td>'+pct(a.pct)+'</td></tr>').join('')+'</tbody></table></div></details>';
}

function bars(rows) {
  return '<div class="bars"><div class="axis" aria-hidden="true">'+[0,25,50,75,100].map(v=>'<span>'+v+'%</span>').join('')+'</div>'+
    rows.map(a=>'<a class="bar-row" href="'+areaPath(a)+'" title="'+a.nome+' · '+pct(a.pct)+' das vagas"><span>'+a.nome+'</span><span class="track"><b style="--bar:'+areaColor(a)+';--amount:'+a.pct+'%"></b></span><strong>'+pct(a.pct)+'</strong></a>').join('')+'</div>';
}

function treemapTiles(items,value,renderTile,x=0,y=0,w=100,h=100) {
  if(items.length===1)return renderTile(items[0],x,y,w,h);
  const total=items.reduce((sum,item)=>sum+value(item),0);
  let sum=0,cut=0;
  do {sum+=value(items[cut++]);} while(sum<total*.4&&cut<items.length-1);
  const p=sum/total,left=items.slice(0,cut),right=items.slice(cut);
  return w>=h
    ?treemapTiles(left,value,renderTile,x,y,w*p,h)+treemapTiles(right,value,renderTile,x+w*p,y,w*(1-p),h)
    :treemapTiles(left,value,renderTile,x,y,w,h*p)+treemapTiles(right,value,renderTile,x,y+h*p,w,h*(1-p));
}

function tree(rows) {
  const renderTile=(a,x,y,w,h)=>'<a href="'+areaPath(a)+'" '+(w<24||h<14?'class="compact-tile" ':'')+'title="'+a.nome+' · '+pct(a.pct)+variationLabel(publication.changes?.areas?.[a.id])+'" aria-label="'+a.nome+' · '+pct(a.pct)+variationLabel(publication.changes?.areas?.[a.id])+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;--bar:'+areaColor(a)+'"><b>'+pct(a.pct)+'</b><span>'+shorthand[areaIndex(a)]+'</span>'+variation(publication.changes?.areas?.[a.id])+'</a>';
  if (!rows.length) return '';
  const shown=rows.reduce((sum,a)=>sum+a.pct,0);
  const full=areas.reduce((sum,a)=>sum+a.pct,0);
  const coverage=shown/full*100;
  return '<div class="tree" aria-label="Treemap das áreas">'+treemapTiles(rows,a=>a.pct,renderTile,0,0,coverage,100)+
    (coverage<99.99?'<span class="tree-excluded" style="left:'+coverage+'%;width:'+(100-coverage)+'%" aria-label="Áreas fora do recorte: '+pct(full-shown)+'">Fora do recorte</span>':'')+'</div>';

}

function areaList(rows, layout) {
  if (layout==='Cards') return '<div class="cards">'+rows.map(a=>'<a href="'+areaPath(a)+'" style="--bar:'+areaColor(a)+'"><b>'+pct(a.pct)+'</b><strong>'+a.nome+'</strong><span>'+a.junior+'% júnior <i>↗</i></span></a>').join('')+'</div>';
  return '<ol class="ranking">'+rows.map(a=>'<li><a href="'+areaPath(a)+'"><span class="num">'+String(areaIndex(a)+1).padStart(2,'0')+'</span><span class="dot" style="--bar:'+areaColor(a)+'"></span><strong>'+a.nome+'</strong><span class="value">'+pct(a.pct)+'</span><span class="out-arrow" aria-hidden="true"></span></a></li>').join('')+'</ol>';
}

function seniority(rows, layout, labels=categories) {
  if (layout==='Heatmap') return '<div class="scroll"><table><caption>Participação por nível (%)</caption><thead><tr><th scope="col">Área</th>'+labels.map(l=>'<th scope="col">'+l+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+r.name+'</th>'+r.values.map(v=>'<td style="background:rgb(144 165 229 / '+(v/110+.12)+')">'+pct(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const chartColors=['var(--chart-3)','var(--chart-2)','var(--chart-5)'];
  return '<div class="legend">'+labels.map((l,i)=>'<span><i style="--bar:'+chartColors[i]+'"></i>'+l+'</span>').join('')+'</div>'+
    rows.map(r=>'<div class="stackrow"><strong>'+r.name+'</strong><div class="stack" role="img" aria-label="'+labels.map((l,i)=>l+' '+pct(r.values[i])).join(', ')+'">'+r.values.map((v,i)=>'<span title="'+labels[i]+': '+pct(v)+'" style="flex:0 0 '+v/(labels===altLevels?1:1.01)+'%;background:'+chartColors[i]+';color:'+(i===2?'white':'inherit')+'">'+pct(v)+'</span>').join('')+'</div></div>').join('');
}

const areaSections = [
  ['indicadores','Indicadores'],['senioridade','Senioridade'],['cargos','Cargos'],['hard','Competências'],
  ['remuneracao','Remuneração'],['ingles','Inglês'],['ia','IA'],['setores','Setores'],
  ['grafo','Relações'],['metodologia','Metodologia'],
];
const legacySections = ['indicadores','cargos','hard','remuneracao','ingles','grafo'];
const allAreas = [['','Todas as áreas'],...areas.map(a=>[a.id,a.nome])];

function historical(metric,content,extra={}) {
  if(!historicalUI)return content;
  const area=areas.find(item=>item.id===route.id)?.nome;
  const spec={key:(route.id||'geral')+'-'+metric,metric,area,...extra};
  if(metric==='areas'&&!area){
    if(state.min!=='0')spec.min=state.min;
    if(state.leading)spec.dominant=state.leading;
  }
  if(metric==='senioridade'&&!area){
    const selectedAreas=selectedSeniorAreas();
    if(selectedAreas.length!==areas.length)spec.areas=selectedAreas.map(a=>a.nome);
  }
  if(metric==='cargos')spec.context=()=>({query:state.search.trim()});
  if(metric==='grafo'&&route.id)spec.context=()=>{
    const current=graphControllers.get('area:'+route.id)?.state.selected||'';
    const selected=titulos[route.id].find(role=>'r'+route.id+':'+role.id===current);
    if(selected)return {role:selected.nome};
    const node=current.match(/^(?:hard|soft):(.+)$/);
    return node?{skill:node[1]}:{};
  };
  if(metric==='ingles'&&state.engLevel)spec.level=state.engLevel;
  if(metric==='ia'){
    spec.area=area||areas.find(a=>a.id===state.aiArea)?.nome;
    if(state.aiBand&&!spec.area){
      spec.band=state.aiBand;
      spec.notice='Histórico de menções a IA dentro da faixa escolhida. Na rodada, o gráfico distribui faixas dentro dos grupos com e sem IA.';
    }
  }
  if(metric==='remuneracao'){
    if(state.salaryLevel==='0')spec.level='Júnior';
    if(state.salaryLevel==='1'||state.salaryLevel==='2')spec.notice='Pleno e Sênior são agrupados na fonte histórica. O recorte fica indisponível para essa seleção.';
    if(state.salaryLevel==='1'||state.salaryLevel==='2')spec.level=altLevels[Number(state.salaryLevel)];
    if(state.salaryRole)spec.role=state.salaryRole;
  }
  return historicalUI.historicalCard(spec,content);
}

document.addEventListener('change',event=>{
  const id=event.target.dataset.cdlSenArea;
  if(!id)return;
  if(event.target.checked)hiddenCDLSeniorAreas.delete(id);
  else hiddenCDLSeniorAreas.add(id);
  render();
  const checkbox=document.querySelector('[data-cdl-sen-area="'+id+'"]');
  if(checkbox){checkbox.closest('details').open=true;checkbox.focus({preventScroll:true});}
});

function selectedSeniorAreas(){
  return areas.filter(a=>(!state.senArea||a.id===state.senArea)&&!hiddenCDLSeniorAreas.has(a.id));
}

function section(id,title,content,caption='',tools='') {
  const metric=({indicadores:'areas',areas:'areas',senioridade:'senioridade',cargos:'cargos',
    ingles:'ingles',ia:'ia',remuneracao:'remuneracao',grafo:'grafo',geografia:'geografia',modalidade:'modalidade'})[id];
  if(metric)content=historical(metric,content);
  return '<section class="panel section analytical" id="'+id+'" aria-labelledby="'+id+'-title">'+
    (tools?'<div class="section-heading"><h2 id="'+id+'-title" tabindex="-1">'+title+'</h2>'+tools+'</div>':
      '<h2 id="'+id+'-title" tabindex="-1">'+title+'</h2>')+
    (caption?'<p class="muted">'+caption+'</p>':'')+content+'</section>';
}

function localFilters(fields) {
  const active=fields.flatMap(([key,label,values])=>state[key]===defaults[key]?[]:[label+': '+(values.find(([v])=>v===state[key])?.[1]||state[key])]);
  return '<div class="local-filters"><div class="filters">'+fields.map(([key,label,values])=>'<label>'+label+select(key,values,label)+'</label>').join('')+
    '<button class="action" data-clear="'+fields.map(([key])=>key).join(',')+'" '+(!active.length?'disabled':'')+'>Limpar filtros</button></div>'+
    (active.length?'<p class="muted" role="status">Filtros ativos · '+active.map(safe).join(' · ')+'</p>':'')+'</div>';
}

function overlayButton(kind,label,payload='',extra='') {
  return '<button class="action" data-overlay="'+kind+'" data-payload="'+safe(payload)+'" '+extra+'>'+safe(label)+'</button>';
}

function metrics(rows) {
  return '<dl class="metrics">'+rows.map(([label,value,delta=''])=>'<div><dt>'+label+'</dt><dd>'+value+delta+'</dd></div>').join('')+'</dl>';
}

function notePopover(title,description) {
  return overlayButton('note',title,JSON.stringify([title,description]),'data-note-trigger aria-haspopup="dialog"');
}

function table(caption, headers, rows) {
  return '<div class="scroll"><table><caption>'+caption+'</caption><thead><tr>'+headers.map(value=>'<th scope="col">'+value+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(([first,...rest])=>'<tr><th scope="row">'+first+'</th>'+rest.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}

function areaRows() {
  return areas.filter(a=>a.junior>=Number(state.min)&&(!state.leading||levels(a).indexOf(Math.max(...levels(a)))===Number(state.leading)-1));
}

function hasStudyData() {return Boolean(publication.salarios);}

function editionLabel() {
  return 'EDIÇÃO '+publication.edition+(publication.synthetic?' · SIMULAÇÃO':'');
}

function researchContext(overviewPage=true) {
  const context='<div class="research-meta"><div><strong>Edição</strong><span>'+safe(publication.edition)+'</span></div>'+
    '<div><strong>Coleta</strong><span>'+safe(publication.period)+'</span></div>'+
    '<div><strong>Fonte</strong><span>'+safe(publication.source)+'</span></div>'+
    '<div><strong>Versão Gold</strong><span>'+safe(selectedVersion||'Vigente')+'</span></div></div>';
  return overviewPage?section('contexto','Contexto da pesquisa',context):'<details class="panel area-research"><summary>Contexto da pesquisa · edição '+safe(publication.edition)+'</summary>'+context+'</details>';
}

function applyPublication(next) {
  publication=next;
  ({areas,salarios,sectors,softMarket,hardMarket,englishLevels,aiSalary,aiByArea2026,salarySimulation}=next);
}

function variationLabel(value) {
  if(state.persona!=='Viewer'||!Number.isFinite(value))return '';
  return ' · '+(value>0?'↑ ':value<0?'↓ ':'→ ')+fmt(Math.abs(value))+' p.p. em relação à publicação anterior comparável';
}

function variation(value, unit='p.p.') {
  if(state.persona!=='Viewer'||!Number.isFinite(value))return '';
  const direction=value>0?'Alta':value<0?'Queda':'Estabilidade';
  const magnitude=fmt(Math.abs(value))+(unit?' '+unit:'');
  const explanation=direction+' de '+magnitude+' em relação à publicação anterior comparável';
  return '<span class="publication-delta" data-direction="'+(value>0?'up':value<0?'down':'stable')+
    '" title="'+safe(explanation)+'"><span aria-hidden="true">'+(value>0?'↑':value<0?'↓':'→')+' '+magnitude+
    '</span><span class="sr">'+safe(explanation)+'</span></span>';
}

function statusForRound(id) {
  return catalog.current.round===id?'Vigente':catalog.history.some(item=>item.round===id)?'Publicada anteriormente':'Em análise';
}

function roundSelections() {
  return '<label>Rodada<select aria-label="Rodada" data-publication-choice="round">'+catalog.rounds.map(item=>
    option(item.id,item.name+' · '+statusForRound(item.id),selectedRound)).join('')+'</select></label>';
}

function publicationPreview(round,version) {
  return '<a class="action" href="'+base+'/?preview=1&amp;round='+encodeURIComponent(round)+
    '&amp;version='+encodeURIComponent(version)+'" target="_blank" rel="noopener">Pré-visualizar como Viewer</a>';
}

const workLabels={em_revisao:'Em revisão',revisada:'Revisada',aprovada:'Aprovada',publicada:'Publicada'};
function reviewStatus(round,version) {
  if(statusForRound(round)!=='Em análise')return statusForRound(round);
  const item=catalog.rounds.find(entry=>entry.id===round);
  return item.versions.map(v=>v+' · '+workLabels[catalog.work?.[round+':'+v]?.status||'em_revisao']).join(' · ');
}

function publicationManagement() {
  const draft=catalog.rounds.find(round=>statusForRound(round.id)==='Em análise');
  const records=[...catalog.history].reverse();
  if(draft)records.unshift({round:draft.id,version:draft.versions[0],pending:true});
  const entries=records.map(record=>{
    const name=safe(catalog.rounds.find(round=>round.id===record.round).name);
    const reviewPath='#/publicacoes/revisao/'+encodeURIComponent(record.round);
    return [record.pending?'<a class="publication-review-link" href="'+reviewPath+'">'+name+'</a>':name,
      safe(reviewStatus(record.round,record.version)),
      '<div class="publication-row-actions">'+(record.pending?'<a class="action" href="'+reviewPath+'">Revisar rodada</a>':'')+
      publicationPreview(record.round,record.version)+'</div>'];
  });
  return pageIntro('CDL · PROTÓTIPO','Gestão de publicações')+'<div class="wrap body">'+
    section('historico','Histórico de publicações',table('Publicações preservadas',['Rodada','Status','Ações'],entries))+'</div>';
}

// A revisão é uma bancada própria (experimentos/review/workbench.js), montada após o render.
function publicationReview(round) {
  const archived=catalog.history.find(record=>record.round===round.id);
  const version=archived?.version||round.versions[0];
  return pageIntro('PUBLICAÇÕES','Revisão de rodada')+'<div class="wrap body review-body"><div class="review-slot" data-review-slot="'+safe(round.id)+'" data-version="'+safe(version)+'"><p class="muted review-loading">Carregando revisão…</p></div></div>';
}
async function mountReview() {
  const slot=main.querySelector('[data-review-slot]');
  if(!slot||!catalog)return;
  const round=catalog.rounds.find(item=>item.id===slot.dataset.reviewSlot);
  const {mountWorkbench}=await import('./experimentos/review/workbench.js');
  await mountWorkbench(slot,{round,version:slot.dataset.version,getCatalog:()=>catalog,
    onChange:async()=>{catalog=await publicationApi('cdl/catalog');}});
  slot.querySelector(':scope > .review-loading')?.remove();
}

function archiveOverview() {
  return pageIntro('CDL · ARQUIVO',studyTitle)+'<div class="wrap body">'+studyFilters()+researchContext()+
    section('areas','Áreas de atuação',tree(areas)+areaTable(areas))+
    [['senioridade','Senioridade por área'],['ingles','Inglês'],['ia','Salários e IA'],['remuneracao','Remuneração'],['geografia','Geografia'],['modalidade','Modalidade']]
      .map(([id,title])=>section(id,title,empty('Indicador indisponível','A rodada selecionada não contém este cruzamento.'))).join('')+
    section('competencias','Competências transversais','<h3>Hard skills</h3>'+historical('hard',empty('Indicador indisponível','Consulte as fontes no histórico.'))+
      '<h3>Soft skills</h3>'+historical('soft',empty('Indicador indisponível','Consulte as fontes no histórico.')))+
    '<a class="action" href="'+base+'/experimentos/#/p08">Consultar comparação histórica</a></div>';
}

let publicationMessage='';
function researchHighlights() {
  const largest=areas.reduce((a,b)=>a.pct>b.pct?a:b);
  const junior=areas.reduce((a,b)=>a.junior>b.junior?a:b);
  const leadingSoft=softMarket[0];
  const cards=[
    [publication.collected,'Vagas coletadas',publication.period,'metodologia'],
    [fmt(publication.population),'Vagas de tecnologia analisadas','Base após deduplicação e recorte setorial','metodologia',variation(publication.changes?.population,'vagas')],
    [String(areas.length),'Áreas de atuação','Categorias do Índice de Vagas','areas'],
    [pct(largest.pct),'Maior participação nas vagas',largest.nome,'areas',variation(publication.changes?.areas?.[largest.id])],
    [pct(junior.junior),'Maior proporção júnior na área',junior.nome,'senioridade'],
    [pct(leadingSoft.p),'Das menções a soft skills',leadingSoft.n+' lidera o ranking','competencias',variation(publication.changes?.soft?.[leadingSoft.n])],
  ];
  return '<section class="section research-highlights" id="destaques" aria-labelledby="destaques-title"><h2 id="destaques-title" tabindex="-1">Destaques da pesquisa</h2><div class="highlight-grid">'+
    cards.map(([number,label,detail,target,delta=''])=>'<a class="highlight-card" href="'+href(journeyMode(),{sec:target})+'"><strong>'+number+'</strong>'+delta+'<span>'+label+'</span><small>'+detail+'</small><i class="out-arrow" aria-hidden="true"></i></a>').join('')+
    '</div></section>';
}

const areaFilterFields=[
  ['min','Vagas júnior',[['0','Todas'],['20','Pelo menos 20%'],['25','Pelo menos 25%'],['40','Pelo menos 40%'],['43','Pelo menos 43%'],['50','Pelo menos 50%']]],
  ['leading','Nível predominante',[['','Todos'],...categories.map((level,i)=>[String(i+1),level])]],
];

function studyFilters(includeAreas=false) {
  const active=includeAreas&&(state.min!=='0'||state.leading||state.engLevel||state.aiBand);
  return '<section class="study-filters" aria-labelledby="study-filters-title"><h2 id="study-filters-title">Filtros</h2>'+
    '<div class="publication-controls single-line" role="group" aria-label="Filtros do estudo">'+roundSelections()+
    (includeAreas?areaFilterFields.map(([key,label,values])=>'<label>'+label+select(key,values,label)+'</label>').join('')+
      '<label>Inglês por senioridade'+select('engLevel',[['','Todas'],...englishLevels.map(([level])=>[level,level])],'Inglês por senioridade')+'</label>'+
      '<label>Faixa salarial em IA'+select('aiBand',[['','Todas'],...aiSalary.map(([band])=>[band,band])],'Faixa salarial em IA')+'</label>'+
      '<button class="action" data-clear="min,leading,engLevel,aiBand" '+(active?'':'disabled')+'>Limpar filtros do estudo</button>':'')+'</div>'+
    (publicationMessage?'<p role="status">'+safe(publicationMessage)+'</p>':'')+'</section>';
}

function overview() {
  const cdl=Boolean(catalog);
  if(!hasStudyData())return cdl?archiveOverview():pageIntro(editionLabel(),studyTitle)+
    '<div class="wrap body">'+section('areas','Áreas de atuação',tree(areas))+'</div>';
  const rows=cdl?areaRows():areas;
  const seniorAreas=cdl?selectedSeniorAreas():areas.filter(a=>viewerSeniorAreas.has(a.id));
  const seniorRows=seniorAreas.map(a=>({name:a.nome,values:levels(a)}));
  const dropdownOpen=document.querySelector('.seniority-dropdown')?.open;
  const selected=cdl?new Set(areas.filter(a=>!hiddenCDLSeniorAreas.has(a.id)).map(a=>a.id)):viewerSeniorAreas;
  const areaOptions='<details class="seniority-dropdown" '+(dropdownOpen?'open':'')+'><summary class="action">Áreas exibidas ('+
    seniorAreas.length+'/'+areas.length+')</summary><fieldset class="seniority-checkboxes"><legend class="sr">Áreas exibidas</legend>'+areas.map(a=>
    '<label><input type="checkbox" '+(cdl?'data-cdl-sen-area':'data-senior-area')+'="'+a.id+'" '+(selected.has(a.id)?'checked':'')+'> '+safe(a.nome)+'</label>').join('')+'</fieldset></details>';
  const distribution=rows.length?(cdl&&state.areaViz!=='Treemap'?areaList(rows,state.areaViz):tree(rows)):empty('Nenhuma área encontrada','Altere ou limpe os filtros de áreas.');
  const legends=cdl?'<details class="cdl-chart-tools" '+(document.querySelector('#areas .cdl-chart-tools')?.open?'open':'')+'><summary>Opções de visualização</summary><div class="section-options single-line">'+
    buttons('areaViz',['Treemap','Ranking','Cards'])+overlayButton('areas','Comparar áreas')+overlayButton('distribution','Ampliar visualização')+
    (rows.length?'<button class="action" data-export>Exportar seleção CSV</button>':'')+'</div></details>':'';
  const seniorTools=cdl?'<details class="cdl-chart-tools" '+(document.querySelector('#senioridade .cdl-chart-tools')?.open?'open':'')+'><summary>Opções de visualização</summary><div class="section-options single-line">'+
    buttons('senViz',['Empilhadas','Heatmap'])+overlayButton('seniority','Abrir tabela de senioridade')+'</div></details>':'';
  return pageIntro(editionLabel(),studyTitle)+'<div class="wrap body integrated">'+(cdl?studyFilters(true):researchHighlights())+
    section('areas','Áreas de atuação',distribution+legends)+
    section('senioridade','Senioridade por área',areaOptions+
      (seniorRows.length?seniority(seniorRows,state.senViz):empty('Nenhuma área selecionada','Selecione uma ou mais áreas para exibir a senioridade.'))+seniorTools)+
    '<div class="columns integrated-columns">'+section('ingles','Inglês',metrics(englishLevels.filter(([name])=>!cdl||!state.engLevel||name===state.engLevel).map(([name,v])=>[name,pct(v),variation(publication.changes?.english?.[name])])))+
    section('ia','Salários e IA',aiMarket())+'</div>'+
    section('setores','Tecnologia nos setores econômicos',sectorMarket())+
    section('competencias','Competências transversais',marketSkills())+
    (cdl?'<details class="additional-analyses" '+(document.querySelector('.additional-analyses')?.open?'open':'')+'><summary class="action">Mais indicadores</summary>'+
      section('remuneracao','Remuneração',empty('Salários observados indisponíveis','O estudo apresenta referências externas por cargo nas páginas de área.'))+
      section('geografia','Geografia',empty('Distribuição indisponível','A publicação selecionada não traz a distribuição auditável por UF.'))+
      section('modalidade','Modalidade',empty('Distribuição indisponível','A publicação selecionada não traz uma distribuição auditável por modalidade.'))+'</details>':'')+
    methodology(false)+'</div>';
}

function aiMarket() {
  const area=areas.find(a=>a.id===state.aiArea);
  const areaSelector='<label class="ai-area-selector">Área de atuação'+select('aiArea',allAreas,'Área de atuação em salários e IA')+'</label>';
  if(area) return areaSelector+areaAI(area)+overlayButton('areaSalaryReference','Ver referências salariais da área',area.id);
  const rows=aiSalary.filter(([band])=>!catalog||!state.aiBand||state.aiBand===band);
  const distribution=table('Distribuição nas vagas com faixa salarial divulgada',['Faixa','Sem IA','Com IA'],rows.map(([band,no,yes])=>[band,pct(no),pct(yes)]));
  return areaSelector+distribution;
}

function areaAI(a) {
  return metrics([['Vagas com foco em IA',pct(aiByArea2026[a.id])]])+
    dataNote(publication.synthetic?'Dados da rodada simulada':'Relatório técnico V3 · julho de 2026')+
    dataNote('Faixa salarial com e sem IA: não publicada por área.')+
    overlayButton('syntheticAiSalaries','Ver cruzamento simulado',a.id);
}

function syntheticAiSalaries(a) {
  const {counts,rows}=salarySimulation[a.id];
  return dataNote('Dados simulados · rodadas hipotéticas do laboratório')+
    table('Distribuição dentro de cada grupo simulado',
      ['Faixa','Sem menção (n='+counts[0]+')','Com menção (n='+counts[1]+')'],
      rows.map(([name,...values])=>[name,...values.map(value=>Number.isFinite(value)?pct(value):'—')]));

}

function sectorMarket() {
  const sector=sectors.find(item=>item.id===state.sector);
  const selector='<div class="sector-links sector-selector" role="group" aria-label="Setores econômicos">'+sectors.map(item=>
    '<button class="action" type="button" data-set="sector" data-value="'+item.id+'" aria-controls="sector-content" aria-pressed="'+
    (item===sector)+'">'+safe(item.name)+'</button>').join('')+'</div>';
  return selector+'<div class="sector-content" id="sector-content" role="region" aria-labelledby="sector-title">'+
    '<h3 id="sector-title">'+safe(sector.name)+'</h3>'+
    '<div class="sector-applications"><h4>Aplicações da tecnologia</h4><ul>'+
    sector.entries.map(({context})=>'<li>'+safe(context)+'</li>').join('')+'</ul></div>'+
    '<h4>Competências relacionadas</h4><ul class="sector-competencies">'+sector.entries.map(({name,priority})=>
    '<li>'+safe(name)+(state.persona==='CDL'?'<small> · '+safe(priority)+'</small>':'')+'</li>').join('')+'</ul></div>';
}

let nextTooltipId=0;
function skillButton(name,category,frequency='',hint=frequency) {
  const payload=JSON.stringify([name,category,frequency]);
  if(!hint) return overlayButton('skill',name,payload,'aria-haspopup="dialog"');
  const id='skill-hint-'+(++nextTooltipId);
  return '<span class="skill-item">'+overlayButton('skill',name,payload,'aria-haspopup="dialog" aria-describedby="'+id+'"')+
    '<span class="skill-tooltip" role="tooltip" id="'+id+'">'+safe(hint)+'</span></span>';
}

function skillGroup(title, rows, id='') {
  return '<div class="skill-group" '+(id?'id="'+id+'"':'')+'>'+(title?'<h3>'+title+'</h3>':'')+'<div class="sector-links">'+
    rows.map(([name,category,frequency,hint])=>skillButton(name,category,frequency,hint)).join('')+'</div></div>';
}

function skillTreemap(items,category) {
  const leaf=({name,label,frequency},x,y,w,h)=>{
    const accessibleLabel=frequency||label;
    return '<button class="skill-tile" type="button" data-overlay="skill" data-payload="'+safe(JSON.stringify([name,category,frequency]))+
      '" aria-haspopup="dialog" aria-label="'+safe(name+' · '+accessibleLabel)+'" title="'+safe(name+' · '+accessibleLabel)+'" style="left:'+x+
      '%;top:'+y+'%;width:'+w+'%;height:'+h+'%"><strong>'+safe(name)+'</strong><span>'+safe(label)+'</span></button>';
  };
  return '<div class="tree skill-treemap" role="group" aria-label="Treemap · '+category+'">'+
    treemapTiles(items,x=>x.value,leaf)+'</div>';
}

function marketSkillTree(category,entries) {
  const known=entries.filter(([,n])=>n!==null).map(([name,n])=>({name,label:n,value:Number(n.replace(/[^0-9]/g,'')),frequency:n+' menções'}));
  return skillTreemap(known,category);
}

function marketSkills() {
  const count=Number(state.skillTop)||softMarket.length;
  const max=softMarket[0].p;
  const ranking='<ol class="soft-ranking" aria-label="Ranking de menções a soft skills">'+softMarket.slice(0,count).map(({n,p})=>
    '<li><span class="soft-name">'+skillButton(n,'Comportamentais',pct(p)+' das menções')+'</span>'+
    '<span class="soft-track" aria-hidden="true"><i style="width:'+p/max*100+'%"></i></span><strong>'+pct(p)+variation(publication.changes?.soft?.[n])+'</strong></li>').join('')+'</ol>';
  const category=state.marketSkill;
  const hard='<div class="skill-chart">'+
    '<div role="group" aria-label="Categorias de hard skills">'+buttons('marketSkill',Object.keys(hardMarket))+'</div>'+
    marketSkillTree(category,hardMarket[category])+'</div>';
  const soft=
    (state.persona==='CDL'?localFilters([['skillTop','Top N do ranking',[['0','Todas'],['3','Top 3'],['5','Top 5']]]]):'')+ranking+
    (count<softMarket.length?overlayButton('softList','Ver todas as soft skills','','aria-haspopup="dialog"'):'');
  const lookup={Conceitos:'Conceitos e técnicas',Linguagens:'Linguagens',Sistemas:'Sistemas',Ferramentas:'Ferramentas'};
  return '<h3>Hard skills</h3>'+historical('hard',hard,{category:lookup[category]})+
    '<div class="soft-chart"><h3>Soft skills</h3>'+historical('soft',soft,{limit:Number(state.skillTop)||0})+'</div>'+
    (state.persona==='CDL'?notePopover('População e recortes','A seção de hard skills cita cerca de 19.655 vagas. No treemap de Ferramentas, a área de Excel usa o mínimo publicado de 1.300 menções. Os percentuais comportamentais se referem às menções. A matriz de termos por área, cargo e senioridade não está publicada.'):'');
}

function areaSkillGroups(a) {
  const level=categories.indexOf(state.areaSkillLevel);
  const roles=titulos[a.id].filter(role=>!state.areaSkillRole||role.id===state.areaSkillRole);
  // Perfis de exemplo: a ordem das habilidades define o recorte visual por senioridade.
  const counts=key=>{
    const result=new Map();
    for(const role of roles) {
      const skills=level<0?role[key]:key==='hard'?
        (level===0?role.hard.slice(0,2):level===1?role.hard:role.hard.slice(1)):
        (level===0?role.soft.slice(0,1):level===1?role.soft:role.soft.slice(1));
      for(const name of skills)result.set(name,(result.get(name)||0)+1);
    }
    return [...result].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'));
  };
  const hard=counts('hard'), soft=counts('soft');
  const label=count=>count+' '+(count===1?'cargo':'cargos');
  const tiles=hard.map(([name,count])=>({name,value:count,label:label(count),frequency:''}));
  const max=soft[0]?.[1]||1;
  const ranking='<ol class="soft-ranking" aria-label="Ranking de soft skills da área">'+soft.map(([name,count])=>
    '<li><span class="soft-name">'+skillButton(name,'Comportamentais','',label(count))+'</span>'+
    '<span class="soft-track" aria-hidden="true"><i style="width:'+count/max*100+'%"></i></span><strong>'+count+'</strong></li>').join('')+'</ol>';
  return '<div class="columns integrated-columns skill-columns area-skills"><div><h3>Hard skills</h3><div class="skill-chart">'+
    skillTreemap(tiles,'Hard skills da área')+'</div></div><div><h3>Soft skills</h3><div class="soft-chart">'+ranking+'</div></div></div>';
}

function areaSkillFilters(a) {
  return '<div class="filters area-skill-filters">'+
    '<label>Senioridade'+select('areaSkillLevel',[['','Todas'],...categories.map(level=>[level,level])],'Senioridade das competências')+'</label>'+
    '<label>Cargo'+select('areaSkillRole',[['','Todos'],...titulos[a.id].map(role=>[role.id,role.nome])],'Cargo das competências')+'</label>'+
    '</div>';
}

function methodology(showNotes=true) {
  if(publication.synthetic)return section('metodologia','Metodologia',
    '<p>Publicação hipotética para testar aprovação, vigência e variações. Os números são dados de simulação.</p>');

  const layers = [
    ['Desk research','10+','Relatórios','Revisão bibliográfica','Consulta a relatórios setoriais, artigos, legislação e bases governamentais. Entre as fontes estão Brasscom, Robert Half, MIT Sloan, Banco Mundial e IBGE.'],
    ['Web scraping','72,7K','Vagas coletadas','Índice de vagas','Coleta em plataformas públicas de recrutamento entre abril e junho de 2025. Após a remoção de duplicatas, o recorte de tecnologia reuniu 19.655 vagas.'],
    ['Entrevistas','10','Especialistas','Vozes do mercado','Conversas com lideranças de RH, tecnologia, educação, empreendedorismo e regulação.'],
    ['Survey','110','Respondentes','Sonda Tech','Questionário com mais de 40 perguntas abertas e fechadas. A maioria dos respondentes estava no Sudeste (90,5%). O nível Pleno/Sênior foi o mais frequente (45%).'],
  ];
  return '<section class="panel section methodology" id="metodologia" aria-labelledby="methodology-title">'+
    '<p class="eyebrow">Fontes e metodologia</p><h2 id="methodology-title">Quatro camadas de dados complementares</h2>'+
    '<ol class="methodology-grid">'+layers.map(([method,value,unit,title])=>
      '<li class="methodology-card"><p class="eyebrow">'+method+'</p><p class="methodology-stat"><strong>'+value+'</strong><span>'+unit+'</span></p><h3>'+title+'</h3></li>'
    ).join('')+'</ol>'+
    (showNotes?'<ul class="methodology-links"><li><a href="https://www.inteli.edu.br/estudo-de-carreiras-em-tecnologia-2026/">Estudo de Carreiras em Tecnologia</a></li><li><a href="https://kethlenmartins.github.io/student-job/">Relatório preliminar</a></li></ul>'+
    '<details class="data-alternative"><summary>Como interpretar os dados</summary><dl>'+
    '<div><dt>Base do estudo</dt><dd>O Índice de Vagas sustenta distribuição, senioridade e competências. Os indicadores de inglês e IA abrangem o conjunto do estudo.</dd></div>'+
    layers.map(([, , ,title,description])=>'<div><dt>'+title+'</dt><dd>'+description+'</dd></div>').join('')+
    '<div><dt>Como ler os percentuais</dt><dd>O filtro de vagas júnior seleciona áreas e preserva a base de cálculo original. As somas dos níveis publicados variam de 96% a 101%. Em Automação, o protótipo usa os 50% de Pleno/Sênior da seção de áreas. O painel geral informa 53%. As bases de cálculo por área, os microdados e os cruzamentos por cargo estão indisponíveis nesta versão.</dd></div>'+
    '<div><dt>Remuneração</dt><dd>O Guia Salarial Robert Half 2026 fornece as médias mensais externas, transcritas do relatório. Nos perfis, a referência é associada pelo nome do cargo quando há correspondência.</dd></div>'+
    '<div><dt>Dados sintéticos</dt><dd>Os perfis de cargo, os títulos alternativos, a matriz de competências, as relações do grafo e a amostra do boxplot são exemplos simulados. As ligações do grafo ilustram associações, sem evidência de causalidade ou progressão profissional.</dd></div>'+
    '</dl></details>':'')+'</section>';
}

function skillRank(a) {
  return '<div class="skillrank">'+a.softSkills.slice().sort((a,b)=>parseFloat(b.v.replace(',','.'))-parseFloat(a.v.replace(',','.'))).map(s=>'<div><span>'+s.t+'</span><i style="width:'+s.v.replace(',','.')+'"></i><b>'+s.v+'</b></div>').join('')+'</div>';
}

function salaryDots(a, only, level='', showSource=true) {
  const rows=only ? salarios[a.id].roles.filter(r=>r.role===only) : salarios[a.id].roles;
  if (!rows.length) return empty('Referência indisponível','O relatório não traz uma correspondência nominal para este cargo.');
  const legend = ['var(--chart-1)','var(--chart-5)','var(--danger)'];
  const indexes=[0,1,2].filter(i=>level===''||Number(level)===i);
  return '<div class="legend">'+indexes.map(i=>'<span><i style="--bar:'+legend[i]+'"></i>'+altLevels[i]+'</span>').join('')+
    '</div><div class="salary">'+rows.map(r=>'<div class="salary-row"><strong>'+r.role+'</strong><div class="dot-track">'+
      indexes.map((i,lane)=>{
        const value=r[['jr','pl','sr'][i]];
        const label=altLevels[i]+' · '+money(value);
        const position=value/55*100;
        const edge=position<14?'left':position>86?'right':'';
        return '<button type="button" class="salary-dot '+edge+'" data-salary-dot aria-label="'+safe(r.role+' · '+label)+
          '" aria-pressed="false" style="--x:'+position+'%;--lane:'+(indexes.length===1?1:lane)+';--bar:'+legend[i]+'"><span class="salary-tooltip" aria-hidden="true">'+label+'</span></button>';
      }).join('')+'</div></div>').join('')+
    '<div class="salary-axis"><span>R$ 0</span><span>R$ 27,5 mil</span><span>R$ 55 mil</span></div></div>'+
    (showSource?dataNote('Referência salarial externa · médias mensais'):'');
}

function roleList(a) {
  return '<div class="section-options">'+overlayButton('roles','Comparar cargos',a.id)+'</div>'+
    (state.persona==='CDL'?'<div class="local-filters"><div class="filters"><label>Filtrar cargo<input type="search" id="role-search" value="'+safe(state.search)+'" placeholder="Nome ou título de exemplo"></label><button class="action" data-clear-search>Limpar busca</button></div><p id="role-filter-status" class="muted" role="status">'+roleFilterStatus()+'</p></div>':'')+
    '<div id="role-results">'+roleResults(a)+'</div>';
}

function roleFilterStatus() {
  return state.search.trim()?'Filtro ativo · busca: '+safe(state.search.trim()):'';
}

function roleResults(a) {
  const query=state.search.trim().toLocaleLowerCase('pt-BR');
  const rows=titulos[a.id].filter(r=>state.persona!=='CDL'||[r.nome,...r.variantes].some(v=>v.toLocaleLowerCase('pt-BR').includes(query)));
  return rows.length?'<ul class="rolelist">'+rows.map(r=>'<li><a href="'+rolePath(a,r)+'" data-overlay="role" data-payload="'+a.id+':'+r.id+'" aria-haspopup="dialog"><strong>'+r.nome+'</strong><span class="out-arrow" aria-hidden="true"></span></a></li>').join('')+'</ul>':empty('Nenhum cargo encontrado','Limpe a busca ou experimente outro termo.');
}

function detail(a) {
  const hero=pageIntro('ÁREA DE ATUAÇÃO · '+editionLabel(),a.nome)+breadcrumbs([{label:a.nome}]);
  if(!hasStudyData()) {
    const unavailable=empty('Indicador indisponível','A rodada selecionada não possui uma publicação detalhada para esta área.');
    return hero+'<div class="wrap body">'+(catalog?studyFilters():'')+
      areaSections.filter(([id])=>id!=='metodologia'&&id!=='setores').map(([id,label])=>section(id,label,
        id==='hard'?historical('hard',unavailable)+historical('soft',unavailable):unavailable)).join('')+'</div>';
  }
  return hero+'<div class="wrap body integrated">'+(catalog?studyFilters():'')+
    section('indicadores','Indicadores da área',metrics([['Participação nas vagas',pct(a.pct)],['Vagas júnior na área',pct(a.junior)],['Vagas pleno/sênior na área',pct(a.pleno)]]))+
    section('senioridade','Distribuição de senioridade',seniority([{name:a.nome,values:levels(a)}],'Empilhadas')+
      notePopover('Denominador e cobertura','Percentuais publicados dentro da área. Total dos níveis apresentados: '+pct(levels(a).reduce((sum,p)=>sum+p,0))+'. Ver metodologia para divergências e categorias não informadas.'))+
    section('cargos','Principais cargos',roleList(a))+
    section('hard','Competências da área',areaSkillGroups(a),'',areaSkillFilters(a))+
    section('remuneracao','Remuneração',localFilters([
      ['salaryLevel','Senioridade salarial',[['','Todas'],...altLevels.map((x,i)=>[String(i),x])]],
      ...(state.persona==='CDL'?[['salaryRole','Cargo na remuneração',[['','Todos'],...salarios[a.id].roles.map(r=>[r.role,r.role])]]]:[])])+
      salaryDots(a,state.salaryRole,state.salaryLevel,false))+
    '<div class="columns integrated-columns">'+section('ingles','Inglês na área',empty('Cruzamento indisponível','Não publicado para esta área.'))+
    section('ia','Salários e IA na área',areaAI(a)+
      '<a class="action" href="'+href(journeyMode(),{sec:'ia'})+'">Ver indicadores gerais de IA</a>')+'</div>'+
    section('setores','Setores econômicos relacionados',empty('Cruzamento indisponível','Vínculo setor × área não publicado.')+
      '<a class="action" href="'+href(journeyMode(),{sec:'setores'})+'">Explorar setores no estudo</a>')+
    section('grafo','Relações da área',graph(a))+
    section('metodologia','Fonte e cobertura','<p>Índice de Vagas · abril a junho de 2025 · edição 2026</p>'+
      '<details class="more"><summary>Cobertura e limites</summary><p>Competências técnicas são exemplos. A remuneração usa médias mensais de referência externa (Guia Salarial Robert Half 2026). Os principais cargos e seus vínculos no grafo são simulados.</p></details>'+
      notePopover('Limites da senioridade','Os valores publicados são preservados. Há divergências entre o painel geral e a seção de áreas para Automação e Segurança. A seção de áreas é a referência adotada aqui.')+
      '<a class="action" href="'+href(journeyMode(),{sec:'metodologia'})+'">Consultar fontes do estudo</a>')+'</div>';
}

function rolePanel(a,r) {
  const variants='<h3>Variações de títulos simulados</h3>'+tags(r.variantes);
  return dataNote('Perfil, senioridade, competências e títulos simulados · '+a.nome)+'<p>'+r.descricao+'</p>'+
    (state.persona==='CDL'?variants:'<details class="section"><summary>Variações de títulos simulados</summary>'+tags(r.variantes)+'</details>')+
    empty('Volume e participação indisponíveis','A fonte não publica contagens nem participação de vagas por cargo normalizado.')+
    '<h3>Senioridade simulada</h3>'+seniority([{name:r.nome,values:r.senioridade}],'Empilhadas',altLevels)+
    '<div class="columns"><div><h3>Hard skills simuladas</h3>'+tags(r.hard)+'</div><div><h3>Soft skills simuladas</h3>'+tags(r.soft)+'</div></div>'+
    '<h3>Remuneração</h3>'+salaryDots(a,r.nome)+
    '<h3>Inglês e IA</h3><p>'+(r.ingles?'Inglês':'Sem inglês')+' · '+(r.ia?'Menção à IA':'Sem menção à IA')+'</p>'+
    overlayButton('graph','Explorar relações',a.id+':'+r.id);
}

// O grafo é um componente Cytoscape (grafo/knowledge-graph.js). A página só reserva o espaço; mountGraphs() cria ou reaproveita a instância.
function graph(a) {
  return '<div class="kg-slot" data-kg-slot="area:'+a.id+'"><p class="muted kg-loading">Carregando o grafo…</p></div>';
}

function legacyGraphId(areaId,raw) {
  if(raw==='area')return 'area:'+areaId;
  if(/^r\d+$/.test(raw))return 'r'+areaId+':'+raw.slice(1);
  const skill=raw.match(/^(Hard skill|Soft skill):(.+)$/);
  return skill?(skill[1]==='Hard skill'?'hard:':'soft:')+skill[2]:raw;
}
function urlGraphIntent(areaId) {
  const focus=route.query.get('cargo');
  const selected=route.query.get('no') || (focus?'r'+focus:'');
  return {selectId:selected?legacyGraphId(areaId,selected):''};
}
function attachGraphs() {
  const claimed=new Set();
  for(const slot of [...dialog.querySelectorAll('[data-kg-slot]'),...main.querySelectorAll('[data-kg-slot]')]) {
    const key=slot.dataset.kgSlot;
    const controller=graphControllers.get(key);
    if(!controller||claimed.has(key))continue;
    claimed.add(key);
    if(controller.root.parentElement!==slot) controller.attach(slot);
    slot.querySelector(':scope > .kg-loading')?.remove();
    const intent=graphIntent.get(key);
    if(intent) {controller.apply(intent);graphIntent.delete(key);}
    if(route.mode!=='laboratorio'&&main.contains(slot)&&controller.queryKey!==location.hash) {
      controller.queryKey=location.hash;
      const fromUrl=urlGraphIntent(key.split(':')[1]);
      if(fromUrl.selectId) controller.apply(fromUrl);
    }
  }
}
// A seção "Histórico" troca o conteúdo sem passar por render(); o observador remonta o grafo quando o espaço reaparece vazio.
new MutationObserver(()=>{
  if([...main.querySelectorAll('[data-kg-slot]')].some(slot=>!slot.querySelector('.kg')))mountGraphs();
}).observe(main,{childList:true,subtree:true});
async function mountGraphs() {
  for(const slot of [...dialog.querySelectorAll('[data-kg-slot]'),...main.querySelectorAll('[data-kg-slot]')]) {
    const key=slot.dataset.kgSlot;
    if(graphControllers.has(key)||graphPending.has(key))continue;
    const area=areas.find(a=>a.id===key.split(':')[1]);
    graphPending.set(key,createKnowledgeGraph(slot,areaGraph(area),{
      mode:state.persona==='CDL'?'cdl':'viewer',
      onOpen:node=>openOverlay('role',area.id+':'+node.roleId,document.activeElement),
    }).then(controller=>{graphControllers.set(key,controller);graphPending.delete(key);attachGraphs();})
      .catch(error=>{graphPending.delete(key);slot.textContent=error.message;}));
  }
  attachGraphs();
}

const comparisons = [
  ['Distribuição de vagas','Qual é a participação de cada área nas vagas analisadas?','Barras horizontais','Treemap','Compara magnitudes em uma escala comum.','Ocupa uma linha por categoria.','Resume a composição em um único bloco.','As áreas menores têm menos espaço para rótulos.','Participação de vagas por área e edição.','Viewer e CDL','CDL e Viewer com leitura guiada'],
  ['Navegação pelas áreas','Como localizar uma área para iniciar a exploração?','Cards','Ranking','Dá destaque individual a cada área.','Ocupa mais espaço em telas pequenas.','Mantém a ordem de participação visível.','A ordem pode ser confundida com recomendação.','Nome da área e participação na edição.','Viewer','CDL'],
  ['Senioridade','Como a senioridade se distribui entre áreas?','Barras empilhadas','Heatmap','Mostra a composição de cada área.','Os segmentos internos têm pontos de partida distintos.','Facilita comparar um nível entre várias áreas.','A intensidade depende da escala de cor.','Percentuais por área e nível, além de denominadores para validar cobertura.','Viewer','CDL'],
  ['Competências','Quais competências aparecem e como variam entre cargos?','Ranking de competências','Matriz cargo × competência','Ordena percentuais publicados da área.','A cobertura publicada é parcial e os itens podem coexistir.','Evidencia competências compartilhadas entre cargos.','A matriz de exemplo não informa prevalência.','Frequência agregada por área e ocorrências verificadas por cargo.','Viewer','CDL'],
  ['Remuneração','Como comparar médias publicadas e distribuições salariais?','Gráfico de pontos','Boxplot','Permite comparar médias por cargo e nível.','Médias não exibem dispersão.','Mostra mediana, quartis e dispersão da amostra.','A demonstração usa uma amostra sintética pequena.','Pontos requerem médias comparáveis. Boxplot requer observações ou quantis e tamanho de amostra.','Viewer e CDL','CDL'],
  ['Relações','Como explorar entidades conectadas a uma área?','Grafo radial','Grafo hierárquico','Mantém a área no centro da exploração.','Fica denso ao expandir muitos nós.','Organiza os tipos de entidades em camadas.','A posição pode ser interpretada como progressão.','IDs estáveis, tipos de relação e proveniência das arestas.','Viewer','CDL'],
];

function matrix(a) {
  const rows=titulos[a.id], columns=[...new Set(rows.flatMap(r=>r.hard))];
  return '<div class="scroll"><table><caption>Competências técnicas de exemplo</caption><thead><tr><th scope="col">Cargo</th>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+r.nome+'</th>'+columns.map(c=>r.hard.includes(c)?'<td class="matrix-yes" aria-label="Associada">✓</td>':'<td aria-label="Sem associação no exemplo">·</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+dataNote('Competências simuladas');
}

function boxplot() {
  const median=values=>{const i=Math.floor(values.length/2);return values.length%2?values[i]:(values[i-1]+values[i])/2;};
  return '<p>Distribuição por nível · R$ mil mensais</p>'+amostraSalarial.map(({nivel,valores})=>{
    const middle=valores.length/2;
    const summary=[valores[0],median(valores.slice(0,middle)),median(valores),median(valores.slice(middle)),valores.at(-1)];
    const [min,q1,med,q3,max]=summary.map(v=>v*5);
    return '<div class="salary-row"><strong>'+nivel+'</strong><div class="box-track" aria-hidden="true"><i style="left:'+min+'%;width:'+(max-min)+'%"></i><b style="left:'+q1+'%;width:'+(q3-q1)+'%"></b><em style="left:'+med+'%"></em></div><small>Mín. '+fmt(summary[0])+' · Q1 '+fmt(summary[1])+' · Mediana '+fmt(summary[2])+' · Q3 '+fmt(summary[3])+' · Máx. '+fmt(summary[4])+'</small></div>';
  }).join('')+'<div class="salary-axis"><span>R$ 0</span><span>R$ 10 mil</span><span>R$ 20 mil</span></div>'+dataNote('Amostra simulada · 8 observações por nível');
}

function laboratory() {
  const index=Number(state.lab), a=areas.find(a=>a.id===state.labArea);
  const [title,question,left,right,leftPro,leftCon,rightPro,rightCon,data,leftFit,rightFit]=comparisons[index];
  const visuals=[
    [()=>bars(areas)+areaTable(areas),()=>tree(areas)+areaTable(areas)],
    [()=>areaList(areas,'Cards'),()=>areaList(areas,'Ranking')],
    ['Empilhadas','Heatmap'].map(layout=>()=>seniority(areas.map(a=>({name:a.nome,values:levels(a)})),layout)),
    [()=>skillRank(a),()=>matrix(a)],
    [()=>salaryDots(a),()=>boxplot()],
  ];
  const comparison=(title,pro,con,fit,body)=>'<section class="panel"><h3>'+title+'</h3>'+body+'<dl class="notes"><dt>Vantagem</dt><dd>'+pro+'</dd><dt>Limitação</dt><dd>'+con+'</dd><dt>Adequação</dt><dd>'+fit+'</dd></dl></section>';
  return pageIntro('P02 · LABORATÓRIO','Laboratório de visualizações')+
    '<div class="wrap body"><p><a class="action" href="'+base+'/experimentos/#/lab-historico">Experimentar visualizações históricas</a> <a class="action" href="#/wireframes">Wireframes</a></p><div class="section-top"><div>'+heading(title,question)+'</div><div class="filters"><label>Comparação'+select('lab',comparisons.map((c,i)=>[String(i),c[0]]),'Comparação')+'</label>'+
    (index>=3?'<label>Área'+select('labArea',areas.map(a=>[a.id,a.nome]),'Área no laboratório')+'</label>':'')+'</div></div>'+
    (index===5?'<section class="panel">'+graph(a,true)+'</section><div class="columns section">'+comparison(left,leftPro,leftCon,leftFit,'')+comparison(right,rightPro,rightCon,rightFit,'')+'</div>':'<div class="columns lab-columns">'+comparison(left,leftPro,leftCon,leftFit,visuals[index][0]())+comparison(right,rightPro,rightCon,rightFit,visuals[index][1]())+'</div>')+
    '<section class="panel section"><h3>Dados necessários</h3><p>'+data+'</p>'+(index===4?'<p>As visualizações usam bases distintas para demonstrar médias externas e distribuição simulada.</p>':'')+'</section></div>';
}

const dialog = document.querySelector('#exploration-dialog');
let opened;
let opener;

function comparisonControls(prefix, entries) {
  return '<div class="filters">'+[['Left','Primeira opção'],['Right','Segunda opção']].map(([side,label])=>
    '<label>'+label+select(prefix+side,entries,label)+'</label>').join('')+'</div>';
}

function overlayContent(kind,payload) {
  const [id,roleId]=payload.split(':');
  const a=areas.find(item=>item.id===id);
  const role=a&&titulos[id].find(r=>r.id===roleId);
  if(kind==='note') {
    const [title,description]=JSON.parse(payload);
    return [title,'<p>'+safe(description)+'</p>','compact'];
  }
  if(kind==='softList') return ['Soft skills transversais',table('Participação nas menções comportamentais',
    ['Competência','Frequência'],softMarket.map(item=>[skillButton(item.n,'Comportamentais',pct(item.p)+' das menções'),pct(item.p)])),'compact'];
  if(kind==='syntheticAiSalaries'&&a) return ['Salários e IA · '+a.nome,syntheticAiSalaries(a),'wide'];
  if(kind==='areaSalaryReference'&&a) return ['Referências salariais · '+a.nome,salaryDots(a),'wide'];
  if(kind==='role'&&role) return [role.nome,rolePanel(a,role),'compact'];
  if(kind==='graph'&&a) return ['Knowledge graph · '+a.nome,graph(a),'wide'];
  if(kind==='skill') {
    const [name,category,frequency]=JSON.parse(payload);
    const same=value=>value.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR');
    const related=areas.filter(a=>a.softSkills.some(s=>same(s.t))||a.niveis.some(n=>n.chips.some(c=>same(c.t))));
    const simulated=areas.flatMap(a=>titulos[a.id].filter(r=>[...r.hard,...r.soft].some(same)).map(r=>a.nome+' · '+r.nome));
    return [name,'<p>'+safe(category)+'</p>'+
      '<dl class="skill-facts"><dt>Frequência publicada</dt><dd>'+safe(frequency||'Indisponível neste recorte')+'</dd>'+
      '<dt>Áreas com o termo nos exemplos publicados</dt><dd>'+safe(related.map(a=>a.nome).join(', ')||'Sem correspondência no conjunto exibido')+'</dd>'+
      '<dt>Senioridade nos exemplos publicados</dt><dd>'+safe(categories.filter((_,i)=>related.some(a=>a.niveis[i]?.chips.some(c=>same(c.t)))).join(', ')||'Indisponível')+'</dd>'+
      '<dt>Cargos relacionados · simulados</dt><dd>'+safe(simulated.join('; ')||'Sem vínculo nas fixtures')+'</dd>'+
      '<dt>Sinônimos e outras associações</dt><dd>Catálogo de sinônimos e coocorrências indisponível.</dd></dl>','compact'];
  }
  if(kind==='areas') {
    const chosen=[state.comparisonLeft,state.comparisonRight].map(id=>areas.find(a=>a.id===id));
    return ['Comparar áreas',comparisonControls('comparison',allAreas.slice(1))+
      seniority(chosen.map(a=>({name:a.nome,values:levels(a)})),'Heatmap')+
      table('Participação no total das vagas da edição',['Área','Participação'],chosen.map(a=>[a.nome,pct(a.pct)])),'wide'];
  }
  if(kind==='roles'&&a) {
    const roles=titulos[a.id];
    const chosen=[state.roleLeft,state.roleRight].map(id=>roles.find(r=>r.id===id)||roles[0]);
    return ['Comparar cargos',dataNote('Comparação de perfis simulados · '+a.nome)+comparisonControls('role',roles.map(r=>[r.id,r.nome]))+
      seniority(chosen.map(r=>({name:r.nome,values:r.senioridade})),'Heatmap',altLevels)+
      table('Competências simuladas',['Cargo','Hard skills','Soft skills'],chosen.map(r=>[r.nome,r.hard.join(', '),r.soft.join(', ')])),'wide'];
  }
  if(kind==='seniority') return ['Tabela de senioridade',seniority(selectedSeniorAreas()
    .map(a=>({name:a.nome,values:levels(a)})),'Heatmap'),'wide'];
  if(kind==='distribution') return ['Distribuição das vagas',areaRows().length?
    '<div class="expanded-distribution">'+(state.areaViz==='Treemap'?tree(areaRows())+areaTable(areaRows()):areaList(areaRows(),state.areaViz))+'</div>':
    empty('Nenhuma área encontrada','Limpe os filtros na seção de áreas.'),'wide'];
  return ['Detalhe indisponível',empty('Sem dados para esta seleção','Volte à página para escolher outro item.'),'compact'];
}

function renderOverlay() {
  const [title,body,layout]=overlayContent(opened.kind,opened.payload);
  dialog.className='exploration '+layout;
  dialog.innerHTML='<header class="dialog-head"><h2 id="dialog-title" tabindex="-1">'+safe(title)+'</h2>'+
    '<button class="action" data-close-dialog autofocus>Fechar</button></header><div class="dialog-body">'+body+'</div>';
  mountGraphs();
}

function openOverlay(kind,payload,trigger) {
  if(!dialog.open) opener=trigger;
  opened={kind,payload};
  if(kind==='graph') {
    const [id,role]=payload.split(':');
    if(role) graphIntent.set('area:'+id,{selectId:'r'+id+':'+role});
  }
  renderOverlay();
  if(!dialog.open) dialog.showModal();
  dialog.querySelector('#dialog-title').focus({preventScroll:true});
}

dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom) dialog.close();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!dialog.open) {
    document.querySelectorAll('.skill-item:hover,.skill-item:focus-within').forEach(item=>{item.dataset.hideHint='';});
  }
});
for(const type of ['pointerover','focusin']) {
  document.addEventListener(type,event=>{
    const item=event.target.closest('.skill-item');
    if(item&&!item.contains(event.relatedTarget)) delete item.dataset.hideHint;
  });
}

dialog.addEventListener('close',()=>{
  if(dialog.open) return;
  opened=null;
  if(opener?.isConnected) opener.focus({preventScroll:true});
  else main.querySelector('[data-overlay="graph"]')?.focus({preventScroll:true});
  opener=null;
  attachGraphs();
});

// CDL historical study: it reuses the P02 shell, treemap geometry, chart classes
// and typography while keeping the Viewer publication and fixtures isolated.
const historicalLevels=['Júnior','Pleno/Sênior','Liderança','Não informado','Categoria desconhecida'];
const historicalColors=['var(--chart-3)','var(--chart-2)','var(--chart-5)','var(--sj-gray-400)','var(--chart-4)'];
const historicalPanel=(id,title,body,caption='')=>'<section class="panel section analytical" id="'+id+'" aria-labelledby="'+id+'-title"><h2 id="'+id+'-title">'+title+'</h2>'+
  (caption?'<p class="muted">'+caption+'</p>':'')+body+'</section>';
const historicalHref=(id,areaId='')=>'#/historico'+(areaId?'/area/'+encodeURIComponent(areaId):'')+'?research_id='+encodeURIComponent(id);
const historicalUnavailable=()=>empty('Indicador indisponível nesta pesquisa','Esta visualização ainda não tem dados históricos validados para este recorte.');

function historicalTreemap(rows,researchId) {
  const tiles=rows.filter(row=>row.dimensions.area_id&&row.value>0);
  return '<div class="tree" aria-label="Treemap de áreas da pesquisa '+safe(researchId)+'">'+
    treemapTiles(tiles,row=>row.value,(row,x,y,w,h)=>'<a href="'+historicalHref(researchId,row.dimensions.area_id)+'" '+
      (w<24||h<14?'class="compact-tile" ':'')+'title="'+safe(row.dimensions.area)+' · '+pct(row.value)+' · '+fmt(row.numerator)+' vagas de '+fmt(row.denominator)+'" '+
      'style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;--bar:'+colors[tiles.indexOf(row)%colors.length]+'">'+
      '<b>'+pct(row.value)+'</b><span>'+safe(row.dimensions.area)+'</span></a>')+'</div>';
}

function historicalSeniority(rows,denominator) {
  const levels=historicalLevels.filter(level=>rows.some(row=>row.dimensions.seniority===level));
  const cells=levels.map(level=>rows.find(row=>row.dimensions.seniority===level));
  const legend='<div class="legend">'+levels.map(level=>'<span><i style="--bar:'+historicalColors[historicalLevels.indexOf(level)]+'"></i>'+level+'</span>').join('')+'</div>';
  const bars='<div class="stackrow"><strong>'+fmt(denominator)+' vagas</strong><div class="stack" role="img" aria-label="'+
    cells.map((row,i)=>levels[i]+' '+fmt(row.value)).join(', ')+'">'+cells.map((row,i)=>{
      const share=denominator?row.value/denominator*100:0;
      return '<span title="'+levels[i]+': '+fmt(row.value)+' de '+fmt(denominator)+'" style="flex:0 0 '+share+'%;background:'+historicalColors[historicalLevels.indexOf(levels[i])]+'">'+(share>=8?pct(share):'')+'</span>';
    }).join('')+'</div></div>';
  const body=table('Senioridade por vaga',['Nível','Vagas','Participação'],cells.map((row,i)=>[levels[i],fmt(row.value),pct(denominator?row.value/denominator*100:0)]));
  return legend+bars+body;
}

function historicalSeniorityByArea(rows,areas) {
  const levels=historicalLevels.filter(level=>rows.some(row=>row.dimensions.seniority===level));
  return '<div class="legend">'+levels.map(level=>'<span><i style="--bar:'+historicalColors[historicalLevels.indexOf(level)]+'"></i>'+level+'</span>').join('')+'</div>'+
    areas.filter(area=>area.dimensions.area_id).map(area=>{
      const group=levels.map(level=>rows.find(row=>row.dimensions.area_id===area.dimensions.area_id&&row.dimensions.seniority===level));
      return '<div class="stackrow"><strong>'+safe(area.dimensions.area)+'</strong><div class="stack" role="img" aria-label="'+
        group.map((row,i)=>levels[i]+' '+fmt(row?.value||0)).join(', ')+'">'+group.map((row,i)=>{
          const share=area.numerator?row.value/area.numerator*100:0;
          return '<span title="'+levels[i]+': '+fmt(row.value)+' de '+fmt(area.numerator)+'" style="flex:0 0 '+share+'%;background:'+historicalColors[historicalLevels.indexOf(levels[i])]+'">'+(share>=8?pct(share):'')+'</span>';
        }).join('')+'</div></div>';
    }).join('');
}

function historicalContext(context,catalogue) {
  return '<section class="study-filters" aria-label="Selecionar pesquisa histórica"><h2>Pesquisa histórica</h2><div class="publication-controls single-line"><label>Pesquisa'+
    '<select data-historical-research aria-label="Pesquisa histórica">'+catalogue.map(item=>'<option value="'+item.id+'" '+(item.id===context.id?'selected':'')+'>'+safe(item.name)+'</option>').join('')+'</select></label></div></section>'+
    '<div class="research-meta"><div><strong>Período</strong><span>'+safe(context.period)+'</span></div><div><strong>Snapshot</strong><span>'+safe(context.snapshot)+'</span></div>'+
    '<div><strong>Estado</strong><span>Gold histórica · não publicada</span></div><div><strong>Vagas</strong><span>'+fmt(context.population)+'</span></div></div>'+
    '<p class="data-note">Fonte: '+safe(context.source)+' · SHA-256 '+safe(context.sha256)+' · Método '+safe(context.methodology_version)+'. Sem comparação automática entre pesquisas.</p>';
}

function historicalSkillTable(label,rows) {
  return table(label,['Competência','Menções','Prevalência','Base válida'],rows.slice(0,15).map(row=>[
    safe(row.skill.name),fmt(row.numerator),row.value===null?'Indisponível':pct(row.value),fmt(row.denominator)]));
}

function historicalSelect(label,key,options,value) {
  return '<label>'+safe(label)+'<select data-historical-filter="'+key+'" aria-label="'+safe(label)+'">'+
    options.map(([id,name])=>'<option value="'+safe(id)+'" '+(id===value?'selected':'')+'>'+safe(name)+'</option>').join('')+'</select></label>';
}

function historicalBars(label,rows,getLabel,getValue) {
  const max=Math.max(1,...rows.map(getValue).filter(Number.isFinite));
  return '<ol class="soft-ranking" aria-label="'+safe(label)+'">'+rows.map(row=>{
    const value=getValue(row);
    return '<li><span class="soft-name">'+safe(getLabel(row))+'</span><span class="soft-track" aria-hidden="true"><i style="width:'+Math.max(0,value||0)/max*100+'%"></i></span><strong>'+
      (value===null?'—':pct(value))+'</strong></li>';
  }).join('')+'</ol>';
}
const historicalPct=value=>value===null?'—':pct(value);

function historicalAiModule(data,filter) {
  const area=[...data.by_area].sort((a,b)=>b.value-a.value);
  const seniority=[...data.by_seniority].sort((a,b)=>b.population-a.population);
  const cells=data.by_area_seniority.filter(row=>row.area_id&&row.seniority!=='Categoria desconhecida');
  const title=data.by_title.filter(row=>row.population>=5&&row.value!==null).slice(0,20);
  const support=data.by_title.filter(row=>row.population<5).length;
  const rank=kind=>[...data.associations].filter(row=>row.skill.kind===kind&&row.difference_pp!==null&&
    (!filter.category||row.skill.category===filter.category)).sort((a,b)=>Math.abs(b.difference_pp)-Math.abs(a.difference_pp)||a.skill.name.localeCompare(b.skill.name,'pt-BR')).slice(0,15);
  const assocTable=(label,rows)=>table(label,['Competência','Com IA','Sem IA','Diferença (p.p.)','Lift','Qui-quadrado','V de Cramér'],rows.map(row=>[
    safe(row.skill.name),historicalPct(row.with_ai.value),historicalPct(row.without_ai.value),
    row.difference_pp===null?'—':(row.difference_pp>0?'+':'')+pct(row.difference_pp),row.lift===null?'—':row.lift.toFixed(2),
    row.chi_square===null?'n/a':row.chi_square.toFixed(2),row.cramers_v===null?'n/a':row.cramers_v.toFixed(3)]));
  const heatmap=table('IA por área e senioridade',['Área','Senioridade','IA / base válida','Prevalência'],cells.map(row=>[
    safe(row.area),safe(row.seniority),fmt(row.numerator)+' / '+fmt(row.denominator),
    '<span class="history-heat-cell" style="--heat:'+(row.value||0).toFixed(1)+'%">'+(row.value===null?'—':pct(row.value))+'</span>']));
  return historicalPanel('ia','Inteligência artificial · menções',
    metrics([['Vagas com IA',fmt(data.overall.numerator)],['Prevalência',data.overall.value===null?'Indisponível':pct(data.overall.value)]])+
    '<p>'+fmt(data.overall.numerator)+' / '+fmt(data.overall.denominator)+' flags válidas · cobertura '+pct((data.overall.coverage||0)*100)+'</p>'+
    (data.selected_ai!==null?'<p class="data-note">O filtro IA='+safe(data.selected_ai)+' seleciona vagas para os demais indicadores. A prevalência de IA abaixo usa a população anterior a esse filtro.</p>':''),
    'Flag IA criada pelo vocabulário histórico. Menção não é uso efetivo, exigência nem causa de outras competências.')+
    historicalPanel('ia-area','IA por área',historicalBars('Prevalência de IA por área',area,row=>row.area,row=>row.value)+
      table('IA por área',['Área','IA=1','Base válida','P(IA | área)','P(área | IA)'],area.map(row=>[
        safe(row.area),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value),row.share_of_ai===null?'—':pct(row.share_of_ai)])),
      'P(IA | área) usa vagas da área com flag válida. P(área | IA) usa todas as vagas com IA=1 no recorte.')+
    historicalPanel('ia-senioridade','IA por senioridade',historicalBars('IA por senioridade',seniority,row=>row.seniority,row=>row.value)+
      table('IA por senioridade',['Senioridade','IA=1','Base válida','Prevalência'],seniority.map(row=>[
        safe(row.seniority),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])))+
    historicalPanel('ia-cruzamento','IA × área × senioridade',heatmap,'Cada célula usa a base válida da própria área e senioridade.')+
    historicalPanel('ia-titulos','Títulos observados com IA',table('Prevalência de IA por título',['Título','Área','IA=1','Base válida','Prevalência'],title.map(row=>[
      safe(row.title),safe(row.area),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])),
      'Ranking por prevalência entre títulos com pelo menos 5 vagas. '+fmt(support)+' títulos com suporte menor continuam no catálogo de perfis.')+
    historicalPanel('ia-associacoes','Competências em vagas com e sem IA',assocTable('Hard skills e IA',rank('hard skill'))+
      assocTable('Soft skills e IA',rank('soft skill')),
      'Diferença = P(skill | IA=1) − P(skill | IA=0). Lift = razão das prevalências. V de Cramér usa qui-quadrado de Pearson 2×2 só quando as quatro frequências esperadas são ≥ 5. Associação não implica causalidade.');
}

function historicalLanguageModule(data) {
  const english=data.languages.find(row=>row.skill.column==='sk_ingles');
  const titles=data.english.by_title.filter(row=>row.population>=5).sort((a,b)=>b.value-a.value).slice(0,20);
  return historicalPanel('idiomas','Menções a idiomas',
    metrics([['Menções ao inglês',fmt(english?.numerator||0)],['Prevalência do inglês',english?.value===null?'Indisponível':pct(english?.value||0)]])+
    table('Idiomas presentes no catálogo',['Idioma','Menções','Base válida','Prevalência'],data.languages.map(row=>[
      safe(row.skill.name),fmt(row.numerator),fmt(row.denominator),row.value===null?'—':pct(row.value)])),
    'As flags representam menção no campo Skills; não demonstram exigência de idioma. Zero, flag inválida e texto ausente são estados diferentes.')+
    historicalPanel('ingles-area','Inglês por área',historicalBars('Menções ao inglês por área',data.english.by_area,row=>row.area,row=>row.value)+
      table('Inglês por área',['Área','Menções','Base válida','Prevalência'],data.english.by_area.map(row=>[
        safe(row.area),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])))+
    historicalPanel('ingles-senioridade','Inglês por senioridade',table('Inglês por senioridade',['Senioridade','Menções','Base válida','Prevalência'],data.english.by_seniority.map(row=>[
      safe(row.seniority),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])))+
    historicalPanel('ingles-cruzamento','Inglês × área × senioridade',table('Inglês por área e senioridade',['Área','Senioridade','Menções','Base válida','Prevalência'],data.english.by_area_seniority.map(row=>[
      safe(row.area),safe(row.seniority),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])))+
    historicalPanel('ingles-titulos','Inglês por título observado',table('Inglês por título',['Título','Área','Menções','Base válida','Prevalência'],titles.map(row=>[
      safe(row.title),safe(row.area),fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])),
      'Títulos com pelo menos 5 vagas; os demais permanecem consultáveis pelo filtro de título.')+
    historicalPanel('ingles-ia','Inglês em vagas com e sem IA',table('Inglês e IA',['Grupo','Menções','Base válida','Prevalência'],data.english_by_ai.map(row=>[
      row.ai==='1'?'IA=1':'IA=0',fmt(row.numerator),fmt(row.denominator),historicalPct(row.value)])),
      'Cada grupo usa suas próprias vagas com flag de inglês válida. A comparação é descritiva.')+
    historicalPanel('idiomas-ia','Idiomas e IA',table('Menções a idiomas em vagas com e sem IA',
      ['Idioma','Com IA','Base com IA','Sem IA','Base sem IA','Diferença (p.p.)'],data.languages_by_ai.map(row=>[
        safe(row.skill.name),historicalPct(row.with_ai.value),fmt(row.with_ai.denominator),
        historicalPct(row.without_ai.value),fmt(row.without_ai.denominator),
        row.difference_pp===null?'—':(row.difference_pp>0?'+':'')+pct(row.difference_pp)])),
      'Vagas com flag IA válida; cada idioma usa sua própria base de flag binária válida.');
}

function historicalSalaryModule(data) {
  const bands=data.bands||[];
  const groups=(label,rows,getLabel)=>table(label,['Recorte','Faixas válidas','Vagas no recorte','Cobertura',...bands.map(row=>row.band)],rows.map(row=>[
    safe(getLabel(row)),fmt(row.count),fmt(row.population),pct(row.population?row.count/row.population*100:0),
    ...bands.map(band=>fmt(row.bands[band.band]||0))]));
  return historicalPanel('salario','Remuneração · cobertura',
    metrics([['Faixas válidas',fmt(data.coverage?.numerator||0)],['Cobertura',data.coverage?.value===null?'—':pct(data.coverage.value)]])+
    '<p class="data-note">Fonte: '+safe(data.source||'scp_03.csv:salario')+' · '+safe(data.reason||data.unit)+
    ' · ausentes na pesquisa: '+fmt(data.missing_global||0)+'; inválidos: '+fmt(data.invalid_global||0)+'.</p>'+
    (data.availability==='available'?table('Distribuição das faixas',['Faixa em R$ mil/mês','Vagas','Entre faixas válidas'],bands.map(row=>[
      safe(row.band),fmt(row.count),row.share===null?'—':pct(row.share)]))+
      groups('Cobertura salarial por área',data.by_area,row=>row.area)+
      groups('Cobertura salarial por senioridade',data.by_seniority,row=>row.seniority)+
      groups('Cobertura salarial por área e senioridade',data.by_area_seniority,row=>row.area+' · '+row.seniority):'')+
    table('Fontes salariais complementares sem junção comprovada com a Gold',
      ['Fonte','Registros','Salários preenchidos','Formato R$','Por hora'],(data.related_sources||[]).map(row=>[
        safe(row.source),fmt(row.population),fmt(row.filled),fmt(row.parseable_brl),fmt(row.hourly)])),
    'Faixas já classificadas pelo critério histórico, em R$ mil por mês. Não são salários individuais; média, mediana, quartis e boxplot não são calculados.');
}

function historicalSectorModule(data) {
  return historicalPanel('setores','Setores econômicos',
    '<p class="data-note">'+safe(data.reason)+'</p>'+
    table('Cobertura de empresa nas fontes inspecionadas',['Fonte','Empresas preenchidas','Empresas distintas','Registros'],data.sources.map(row=>[
      safe(row.source),fmt(row.company_known),fmt(row.company_distinct),fmt(row.population)])),
    'A lista de empresas observadas não é uma taxonomia setorial. Classificação empresarial fica para a Fase 5.');
}

function historicalAnalytics(context,areas,query,catalog,skills,profiles,profile,aiModule,languages,salary,sectors) {
  const selected={area_id:query.get('area_id')||'',seniority:query.get('seniority')||'',
    title:query.get('title')||'',category:query.get('category')||'',ai:query.get('ai')||''};
  const categories=[...new Set(catalog.map(row=>row.category).filter(Boolean))].sort();
  const filters='<section class="study-filters" aria-label="Filtros analíticos"><h2>Filtros de competências e perfis</h2><div class="publication-controls">'+
    historicalSelect('Área','area_id',[['','Todas'],...areas.filter(row=>row.dimensions.area_id).map(row=>[row.dimensions.area_id,row.dimensions.area])],selected.area_id)+
    historicalSelect('Senioridade','seniority',[['','Todas'],...historicalLevels.map(level=>[level,level])],selected.seniority)+
    '<label>Título observado<input data-historical-filter="title" list="historical-title-options" value="'+safe(selected.title)+'" placeholder="Digite o título exato" aria-label="Título observado"></label>'+
    '<datalist id="historical-title-options">'+profiles.slice(0,100).map(row=>'<option value="'+safe(row.title)+'"></option>').join('')+'</datalist>'+
    historicalSelect('Categoria','category',[['','Todas'],...categories.map(category=>[category,category])],selected.category)+
    historicalSelect('Flag IA','ai',[['','Todas'],['1','IA = 1'],['0','IA = 0']],selected.ai)+'</div></section>';
  const hard=skills.skills.filter(row=>row.skill.kind==='hard skill');
  const soft=skills.skills.filter(row=>row.skill.kind==='soft skill');
  const unclassified=skills.skills.filter(row=>!row.skill.kind);
  const skillNote='Prevalência = vagas com flag 1 / vagas com flag binária válida no recorte. Flags medem menção; múltiplas competências podem ocorrer na mesma vaga.';
  const profileRows=profiles.slice(0,30).map(row=>['<a href="'+historicalHref(context.id)+'&area_id='+encodeURIComponent(row.area_id||'')+
    '&title='+encodeURIComponent(row.title)+'">'+safe(row.title)+'</a>',fmt(row.count),row.support==='low'?'Amostra pequena':'Suporte ≥ 5']);
  const profileDetail=profile?'<h3>'+safe(profile.title)+'</h3><p>'+fmt(profile.population)+' vagas · '+
    (profile.support==='low'?'Amostra pequena: ranking apenas descritivo.':'Título observado, sem equivalência com cargo canônico.')+'</p>'+
    table('Área do título',['Área','Vagas'],profile.areas.map(([area,count])=>[safe(area),fmt(count)]))+
    table('Senioridade do título',['Senioridade','Vagas'],profile.seniority.map(([level,count])=>[safe(level),fmt(count)]))+
    historicalSkillTable('Hard skills do título',profile.hard)+historicalSkillTable('Soft skills do título',profile.soft)+
    '<p>Menções à IA: '+fmt(profile.ai.numerator)+' / '+fmt(profile.ai.denominator)+' vagas com flag válida. Cobertura: área '+
    pct(profile.coverage.area*100)+', senioridade '+pct(profile.coverage.seniority*100)+', IA '+pct((profile.ai.coverage||0)*100)+'.</p>':'';
  return filters+
    (skills.population===0?'<p class="data-note" role="status">Nenhuma vaga corresponde aos filtros selecionados.</p>':'')+
    historicalPanel('hard','Ranking de hard skills',historicalSkillTable('Hard skills',hard),skillNote)+
    historicalPanel('soft','Ranking de soft skills',historicalSkillTable('Soft skills',soft),skillNote)+
    historicalPanel('competencias-outros','Demais competências',historicalSkillTable('Sem classificação hard/soft',unclassified),
      'Formação, idiomas e termos sem classificação hard/soft permanecem explícitos no catálogo.')+
    historicalAiModule(aiModule,selected)+historicalLanguageModule(languages)+historicalSalaryModule(salary)+historicalSectorModule(sectors)+
    historicalPanel('perfis','Perfis por título observado',table('Títulos observados',['Título','Vagas','Suporte'],profileRows)+profileDetail,
      'Tabela: 30 títulos mais frequentes; busca por título exato no CSV. Suporte mínimo para interpretação: 5 vagas; títulos menores continuam consultáveis.');
}

async function renderHistoricalRoute(path,query) {
  const request=++historicalRequest;
  const navigation=document.querySelector('#modes');
  navigation.hidden=false;
  navigation.innerHTML=cdlNavigation('historical',session.beta);
  document.querySelector('.brand').href=historicalHref(query.get('research_id')||'2025');
  main.innerHTML=pageIntro('CDL · DADOS HISTÓRICOS','Pesquisas históricas')+'<div class="wrap body" role="status">Carregando pesquisa histórica…</div>';
  try {
    const catalogue=await historicalAccess.listResearches();
    const id=query.get('research_id')||catalogue[0]?.id;
    if(!catalogue.some(item=>item.id===id))throw new Error('Pesquisa histórica inexistente.');
    const areaId=path.match(/^\/historico\/area\/([a-z]+)$/)?.[1];
    if(path!=='/historico'&&!areaId)throw new Error('Endereço histórico indisponível.');
    const [overview,areas,seniorityRows,areaSeniority,detail]=await Promise.all([
      historicalAccess.getStudyOverview(id),historicalAccess.getAreaDistribution(id),
      historicalAccess.getSeniorityDistribution(id),historicalAccess.getSeniorityByArea(id),
      areaId?historicalAccess.getAreaDetail(id,areaId):Promise.resolve(null),
    ]);
    if(request!==historicalRequest)return;
    if(areaId&&!detail)throw new Error('Área não encontrada nesta pesquisa.');
    const context=overview.context;
    const shell=historicalContext(context,catalogue);
    const population=overview.population;
    const coverage=overview.coverage;
    const areaRows=areas.filter(row=>row.dimensions.area_id);
    const title=areaId?detail.area.dimensions.area:'Estudo de Carreiras em Tecnologia';
    const filter={area_id:areaId||query.get('area_id')||undefined,seniority:query.get('seniority')||undefined,
      title:query.get('title')||undefined,category:query.get('category')||undefined,ai:query.get('ai')||undefined};
    const profileFilter={...filter};delete profileFilter.title;delete profileFilter.category;
    const [catalog,skills,aiModule,languages,salary,sectors,profiles,profile]=await Promise.all([
      historicalAccess.getSkillCatalog(id),
      historicalAccess.getCompetencies(id,filter),historicalAccess.getAiAnalysis(id,filter),
      historicalAccess.getLanguageAnalysis(id,filter),historicalAccess.getSalaryAnalysis(id,filter),
      historicalAccess.getSectorFeasibility(id),
      historicalAccess.getObservedProfiles(id,profileFilter),
      filter.title?historicalAccess.getObservedProfile(id,filter.title,filter.area_id,filter):Promise.resolve(null)]);
    if(request!==historicalRequest)return;
    const analytics=historicalAnalytics(context,areaRows,query,catalog,skills,profiles,profile,aiModule,languages,salary,sectors);
    const intro=pageIntro('PESQUISA HISTÓRICA · '+safe(context.name),safe(title));
    const body=areaId?
      '<nav class="breadcrumb" aria-label="Caminho da página"><a href="'+historicalHref(id)+'">Pesquisas históricas</a> / <span aria-current="page">'+safe(title)+'</span></nav>'+
      historicalPanel('indicadores','Indicadores da área',metrics([['Vagas na área',fmt(detail.area.numerator)],['Participação na pesquisa',pct(detail.area.value)]])+
        '<p class="data-note">'+fmt(detail.area.numerator)+' / '+fmt(detail.area.denominator)+' vagas · scp_03.csv</p>')+
      historicalPanel('senioridade','Senioridade por área',historicalSeniority(detail.seniority,detail.area.numerator),'Denominador: vagas da área; não informado permanece na base.')+
      historicalPanel('cargos','Títulos observados',table('Títulos de cargos observados',['Título original','Vagas'],detail.titles.slice(0,20).map(row=>[safe(row.dimensions.title),fmt(row.value)])),
        'Frequência literal de Cargo no scp_03.csv; não é catálogo de cargos canônicos.')+
      analytics+historicalPanel('indisponivel-grafo','Knowledge Graph',historicalUnavailable()):
      historicalPanel('indicadores','Indicadores da pesquisa',metrics([['População analítica',fmt(population.value)],['Áreas identificadas',String(areaRows.length)]])+
        '<p class="data-note">'+fmt(population.numerator)+' linhas do scp_03.csv · SHA-256 '+safe(context.sha256)+'</p>')+
      historicalPanel('areas','Áreas de atuação',historicalTreemap(areaRows,id)+
        table('Distribuição por área',['Área','Vagas','Participação'],areas.map(row=>[safe(row.dimensions.area),fmt(row.numerator),pct(row.value)])),
        'Participação = vagas da área / '+fmt(context.population)+' vagas da pesquisa.')+
      historicalPanel('senioridade','Distribuição por senioridade',historicalSeniority(seniorityRows,context.population),'Inclui a categoria Não informado.')+
      historicalPanel('senioridade-area','Senioridade por área',historicalSeniorityByArea(areaSeniority,areas),'Cada barra usa como denominador as vagas da área e inclui Não informado.')+
      historicalPanel('cobertura','Cobertura dos campos',table('Cobertura',['Campo','Vagas com valor','Cobertura'],coverage.map(row=>[safe(({area:'Área',title:'Título',seniority:'Senioridade',role_type:'Tipo de cargo',state:'UF'})[row.dimensions.field]),fmt(row.numerator),pct(row.value)])))+
      analytics+historicalPanel('indisponivel-grafo','Knowledge Graph',historicalUnavailable());
    main.innerHTML=intro+'<div class="wrap body integrated">'+shell+body+'</div>';
  } catch(error) {
    if(request!==historicalRequest)return;
    main.innerHTML=pageIntro('CDL · DADOS HISTÓRICOS','Pesquisas históricas')+'<div class="wrap body"><div class="route-error" role="alert"><strong>Não foi possível carregar os dados reais</strong><p>'+safe(error.message)+'</p></div></div>';
  }
}

function render(keepFocus=true) {
  const active=document.activeElement;
  const sig=keepFocus&&active?.dataset?Object.entries(active.dataset).filter(([k])=>k!=='value'):null;
  let [path,query='']=location.hash.slice(1).split('?');
  if(session.beta&&!/^\/historico(?:\/|$)/.test(path)){
    route={mode:'historico',page:'',id:'',value:'',query:new URLSearchParams()};
    location.hash='#/historico';
    return;
  }
  if(state.persona==='Viewer') {
    if(!/^\/prototipo(?:\/|$)/.test(path))path='/prototipo';
    const publicQuery=new URLSearchParams(query);
    for(const key of [...publicQuery.keys()])if(!['sec','perfil','cargo','exp','no'].includes(key))publicQuery.delete(key);
    query=publicQuery.toString();
    const safeHash='#'+path+(query?'?'+query:'');
    if(location.hash&&location.hash!==safeHash)history.replaceState(null,'',safeHash);
  }
  if(catalog&&/^\/historico(?:\/|$)/.test(path)) {
    route={mode:'historico',page:'',id:'',value:'',query:new URLSearchParams(query)};
    void renderHistoricalRoute(path,route.query);
    return;
  }
  historicalRequest++;
  const [mode,page,id,value]=path.split('/').filter(Boolean);
  route={mode:Object.hasOwn(modes,mode)?mode:'prototipo',page,id,value,query:new URLSearchParams(query)};
  const a=areas.find(a=>a.id===id), r=a&&titulos[a.id].find(r=>r.id===value);
  const hasSearch=route.mode!=='laboratorio'&&page==='area'&&a&&state.persona==='CDL';
  state.ed=publication.edition;
  const min=route.query.get('junior');
  state.min=hasStudyData()&&['20','25','40',...(state.persona==='CDL'?['43','50']:[])].includes(min)?min:'0';
  state.leading=hasStudyData()&&state.persona==='CDL'&&['1','2','3'].includes(route.query.get('nivel'))?route.query.get('nivel'):'';
  if(state.persona==='Viewer') {state.skillTop='0';state.salaryRole='';}
  if(state.renderArea!==a?.id){state.salaryRole='';state.areaSkillLevel='';state.areaSkillRole='';state.renderArea=a?.id;}
  state.search=hasSearch?(route.query.get('busca')||''):'';
  const noticeKey=route.query.get('aviso');
  const invalidLeading=route.query.has('nivel')&&!state.leading;
  const removedJunior=noticeKey==='junior'||(min&&min!==state.min)||invalidLeading;
  const removedSearch=noticeKey==='busca'||(!hasSearch&&route.query.has('busca'));
  if((min&&min!==state.min)||invalidLeading||(!hasSearch&&route.query.has('busca'))) {
    if(invalidLeading) route.query.delete('nivel');
    if(removedJunior) route.query.delete('junior');
    if(removedSearch) route.query.delete('busca');
    route.query.set('aviso',removedJunior&&removedSearch?'ambos':removedJunior?'junior':'busca');
    history.replaceState(null,'','#'+path+(route.query.size?'?'+route.query:''));
  }
  const showJunior=removedJunior||noticeKey==='ambos';
  const showSearch=removedSearch||noticeKey==='ambos';
  const notices=(showJunior||showSearch)?'<div class="wrap context-note" role="status">'+
    (showJunior?'<p>Um filtro de áreas foi removido porque não está disponível neste contexto.</p>':'')+
    (showSearch?'<p>A busca por cargo foi removida ao sair da lista de cargos.</p>':'')+'</div>':'';
  document.body.classList.toggle('wire',route.mode==='wireframes');
  const navigation=document.querySelector('#modes');
  navigation.hidden=false;
  navigation.innerHTML=catalog?cdlNavigation(route.mode==='publicacoes'?'publication':route.mode==='prototipo'?'study':null):viewerNavigation();
  document.querySelector('.brand').href=href('prototipo');
  document.querySelector('.footer').innerHTML='Inteli · Career Development Lab'+
    (preview?' <a class="action" href="'+base+'/#/publicacoes">Voltar ao CDL</a>':'');
  const reviewRound=catalog&&mode==='publicacoes'&&page==='revisao'&&!value&&
    catalog.rounds.find(round=>round.id===id);
  const invalid=(mode&&!Object.hasOwn(modes,mode))||(route.mode!=='laboratorio'&&page&&page!=='inicio'&&!reviewRound&&!(page==='area'&&a&&(!value||/^[0-5]$/.test(value)))&&!(page==='cargo'&&r));
  const body=invalid?breadcrumbs([{label:'Página indisponível'}])+'<div class="wrap body"><div class="route-error" role="alert"><strong>Endereço indisponível</strong><p>Abra o Estudo de Carreiras em Tecnologia para retomar a exploração.</p></div></div>':
    route.mode==='publicacoes'?(reviewRound?publicationReview(reviewRound):publicationManagement()):route.mode==='laboratorio'?(hasStudyData()?laboratory():archiveOverview()):page==='area'||page==='cargo'?detail(a):overview();
  main.innerHTML=(route.mode==='wireframes'?'<div class="wire-notice"><div class="wrap">Wireframes</div></div>':'')+notices+(preview?'<div class="wrap context-note" role="status">Prévia CDL · '+safe(publication.edition)+'</div>':'')+body;
  mountGraphs();
  mountReview();
  if(sig?.length) {
    const found=[...document.querySelectorAll('[data-'+sig[0][0].replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+']')].find(el=>sig.every(([k,v])=>el.dataset[k]===v)&&el.dataset.value===active.dataset.value);
    found?.focus({preventScroll:true});
  }
}

function showRouteContext() {
  if(route.mode==='historico')return;
  const id=route.query.get('sec')||legacySections[Number(route.value)]||'';
  const destination=route.query.has('sec')||route.value&&route.value!=='0'?document.getElementById(id):null;
  if(destination) {
    destination.scrollIntoView();
    destination.querySelector('h2')?.focus({preventScroll:true});
  } else {
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
  const profile=route.page==='cargo'?route.value:route.query.get('perfil');
  if(profile&&hasStudyData()&&titulos[route.id]?.some(r=>r.id===profile)) {
    openOverlay('role',route.id+':'+profile,main.querySelector('[data-payload="'+route.id+':'+profile+'"]')||main);
  }
}

document.addEventListener('click',async event=>{
  const dot=event.target.closest('[data-salary-dot]');
  const wasOpen=dot?.getAttribute('aria-pressed')==='true';
  document.querySelector('[data-salary-dot][aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  if(dot) {
    dot.setAttribute('aria-pressed',String(!wasOpen));
    return;
  }
  const trigger=event.target.closest('[data-overlay]');
  if(trigger&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey) {
    event.preventDefault();
    openOverlay(trigger.dataset.overlay,trigger.dataset.payload,trigger);
    return;
  }
  const el=event.target.closest('button');
  if(!el)return;
  if('closeDialog' in el.dataset) {dialog.close();return;}
  if('clearSearch' in el.dataset) {
    const input=document.querySelector('#role-search');
    input.value='';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
    return;
  }
  const {set,value,clear}=el.dataset;
  if(clear) {
    for (const key of clear.split(',')) state[key]=defaults[key];
    if(clear.split(',').includes('min')) history.pushState(null,'',href(journeyMode(),{sec:'areas'}));
  } else if(set){
    state[set]=value;
  } else if('export' in el.dataset){
    const rows=hasStudyData()?areaRows():[];
    const header='edição;área;participação_pct;júnior_pct;pleno_sênior_pct;liderança_pct;fonte';
    const lines=rows.map(a=>[state.ed,a.nome,fmt(a.pct),...levels(a),indexSource()].join(';'));
    const url=URL.createObjectURL(new Blob(['\uFEFF'+[header,...lines].join('\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='p02-panorama.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    return;
  } else return;
  render();
});

async function selectRound(round,version) {
  const next=await publicationApi('cdl/rounds/'+encodeURIComponent(round)+'?version='+encodeURIComponent(version));
  selectedRound=round;
  selectedVersion=version;
  applyPublication(next);
}

document.addEventListener('change',async event=>{
  const el=event.target;
  if(el.dataset.historicalResearch!==undefined){location.hash=historicalHref(el.value);return;}
  if(el.dataset.historicalFilter!==undefined){
    const [path,raw='']=location.hash.slice(1).split('?');
    const params=new URLSearchParams(raw);
    if(el.dataset.historicalFilter==='profile'){
      if(el.value){const [area,title]=JSON.parse(el.value);params.set('area_id',area);params.set('title',title);}
      else params.delete('title');
    }else if(el.value)params.set(el.dataset.historicalFilter,el.value);
    else params.delete(el.dataset.historicalFilter);
    if(el.dataset.historicalFilter==='area_id')params.delete('title');
    location.hash='#'+(el.dataset.historicalFilter==='area_id'?'/historico':path)+'?'+params.toString();
    return;
  }
  if(el.dataset.publicationChoice&&catalog){
    const nextRound=el.value;
    const nextVersion=catalog.history.find(item=>item.round===nextRound)?.version||catalog.rounds.find(item=>item.id===nextRound).versions[0];
    try{
      await selectRound(nextRound,nextVersion);
      if(!hasStudyData()&&route.page==='area')location.hash='#/prototipo';
      publicationMessage='';
    }catch(error){publicationMessage=error.message;}
    render();
    return;
  }
  const {change}=el.dataset;
  if(el.dataset.seniorArea) {
    if(el.checked)viewerSeniorAreas.add(el.dataset.seniorArea);
    else viewerSeniorAreas.delete(el.dataset.seniorArea);
    render();
    return;
  }
  if(change==='min'||change==='leading') {
    state[change]=el.value;
    history.pushState(null,'',href(journeyMode(),{sec:'areas'}));
  } else if(change) {
    state[change]=el.value;
    if(dialog.open&&dialog.contains(el)) {
      renderOverlay();
      dialog.querySelector('[data-change="'+change+'"]')?.focus({preventScroll:true});
      return;
    }
  } else return;
  render();
});
document.addEventListener('input',event=>{
  if(event.target.id!=='role-search')return;
  const a=areas.find(a=>a.id===route.id);
  state.search=event.target.value;
  const next=areaPath(a,'cargos');
  history.replaceState(null,'',next);
  route.query=new URLSearchParams(next.split('?')[1]);
  document.querySelector('#role-results').innerHTML=roleResults(a);
  document.querySelector('#role-filter-status').textContent=state.search.trim()?'Filtro ativo · busca: '+state.search.trim():'';
  document.querySelectorAll('.breadcrumb a, .brand').forEach(link=>{
    const [path,extra='']=link.getAttribute('href').slice(2).split('?');
    const query=new URLSearchParams(extra);
    if(path===journeyMode()+'/area/'+a.id) {
      if(state.search) query.set('busca',state.search);
      else query.delete('busca');
    } else if(state.search) query.set('aviso','busca');
    else query.delete('aviso');
    link.href='#/'+path+(query.size?'?'+query:'');
  });
});
document.addEventListener('pointerdown',event=>{
  const selection=document.querySelector('.seniority-dropdown[open]');
  if(selection&&!selection.contains(event.target))selection.open=false;
});
document.querySelector('.skip').addEventListener('click',event=>{
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});
window.addEventListener('hashchange',()=>{
  publicationMessage='';
  if(dialog.open) dialog.close();
  render(false);
  showRouteContext();
});
render(false);
if(route.query.has('sec')||route.query.has('perfil')||route.page==='cargo'||route.value&&route.value!=='0') showRouteContext();

async function refreshCurrentPublication() {
  if(session.role!=='Viewer'||document.hidden)return;
  try{
    const next=await publicationApi('publication/current');
    if(next.edition===publication.edition)return;
    if(dialog.open)dialog.close();
    applyPublication(next);
    render(false);
  }catch{ /* The last successful response remains available during an interruption. */ }
}
if(session.role==='Viewer'){
  document.addEventListener('visibilitychange',refreshCurrentPublication);
  setInterval(refreshCurrentPublication,3000);
}
