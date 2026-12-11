import {titulos, amostraSalarial} from './fixtures.js';
import {publicationApi, cdlNavigation, enableChartTooltips} from './publicacao.js';

enableChartTooltips();

const main = document.querySelector('main');
const previewQuery=new URLSearchParams(location.search);
const cdlEntry=previewQuery.get('acesso')==='cdl'||/^#\/(publicacoes|wireframes|laboratorio)(?:[/?]|$)/.test(location.hash);
const cdlDestinations={
  p08:'/experimentos/#/p08',
  historico:'/experimentos/#/lab-historico',
  publicacoes:'/#/publicacoes',
};
const namedDestination=Object.hasOwn(cdlDestinations,previewQuery.get('destino'))?cdlDestinations[previewQuery.get('destino')]:null;
const cdlReturn=namedDestination||
  (/^#\/(prototipo|publicacoes|wireframes|laboratorio)(?:[/?]|$)/.test(location.hash)?'/'+location.hash:'/#/prototipo');
const [session, currentPublication]=await Promise.all([publicationApi('session'), publicationApi('publication/current')]).catch(error=>{
  main.textContent=error.message;
  throw error;
});
const preview=session.role==='CDL'&&previewQuery.get('preview')==='1'&&!cdlEntry;
if(session.role==='CDL'&&cdlEntry&&namedDestination){
  location.replace(cdlReturn);
}
if(!preview&&location.search)history.replaceState(null,'',location.pathname+location.hash);
let catalog=session.role==='CDL'&&!preview?await publicationApi('cdl/catalog'):null;
const [historicalUI,reviewModule]=catalog?await Promise.all([
  import('./experimentos/integrated-history.js'),
  import('./experimentos/publication-review.js'),
]):[null,null];
if(historicalUI){
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';
  stylesheet.href='./experimentos/historical.css';
  document.head.append(stylesheet);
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
  sector:sectors?.[0]?.id||'',marketSkill:'Conceitos',skillTop:'0',areaHard:'',salaryRole:'',salaryLevel:'',comparisonLeft:'dev',comparisonRight:'dados',roleLeft:'1',roleRight:'2'};
const state = {...defaults,persona:session.role==='CDL'&&!preview?'CDL':'Viewer', min:'0', ed:publication.edition, lab:'0', labArea:'dev', search:'', graphMode:'Radial', graphTable:false};
let route;
const hiddenCDLSeniorAreas=new Set();
const viewerSeniorAreas = new Set(areas.map(a=>a.id));
const g = {key:'', selected:'area', expanded:new Set(), types:new Set(), zoom:1, x:0, y:0};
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
    const selected=titulos[route.id].find(role=>'r'+role.id===g.selected);
    if(selected)return {role:selected.nome};
    const node=g.selected.match(/^(Hard skill|Soft skill):(.+)$/);
    return node?{skill:node[2]}:{};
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

function section(id,title,content,caption='') {
  const metric=({indicadores:'areas',areas:'areas',senioridade:'senioridade',cargos:'cargos',
    ingles:'ingles',ia:'ia',remuneracao:'remuneracao',grafo:'grafo',geografia:'geografia',modalidade:'modalidade'})[id];
  if(metric)content=historical(metric,content);
  return '<section class="panel section analytical" id="'+id+'" aria-labelledby="'+id+'-title"><h2 id="'+id+'-title" tabindex="-1">'+title+'</h2>'+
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
  return '<a class="action" href="/?preview=1&amp;round='+encodeURIComponent(round)+
    '&amp;version='+encodeURIComponent(version)+'">Pré-visualizar como Viewer</a>';
}

function reviewStatus(round,version) {
  if(statusForRound(round)!=='Em análise')return statusForRound(round);
  return catalog.approved[round+':'+version]?'Pronta para publicação':'Aguardando tratativa do CDL';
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

function publicationReview(round) {
  const archived=catalog.history.find(record=>record.round===round.id);
  const version=archived?.version||round.versions[0];
  const review=reviewModule.reviewFor(round.id,version);
  if(!review)return pageIntro('PUBLICAÇÕES','Revisão indisponível')+'<div class="wrap body"><a href="#/publicacoes">Voltar a Publicações</a></div>';

  const approved=catalog.approved[round.id+':'+version];
  const attrs=' data-round="'+safe(round.id)+'" data-version="'+safe(version)+'"';
  const actions=!archived&&catalog.canPublish?
    '<button class="action" data-publication-action="approve"'+attrs+(approved?' disabled':'')+'>Aprovar rodada</button>'+
    '<button class="action" data-publication-action="publish"'+attrs+(!approved?' disabled':'')+'>Publicar rodada</button>':'';
  const status='<div class="review-toolbar"><a href="#/publicacoes">Voltar a Publicações</a><strong>'+safe(reviewStatus(round.id,version))+'</strong>'+
    '<div class="publication-row-actions">'+publicationPreview(round.id,version)+actions+'</div></div>'+
    '<p role="status" id="publication-message">'+safe(publicationMessage)+'</p>';
  const totals=metrics([['Registros na Silver',fmt(review.silverCount)],['Registros no CSV Gold',fmt(review.rows.length)],
    ['Fora desta versão',fmt(review.silverCount-review.rows.length)],['Cargos normalizados',fmt(review.normalization.length)]]);
  const transformations='<ol class="review-steps">'+
    '<li><strong>Selecionar a versão</strong><p>A Silver mantém os títulos originais. A Gold inclui os registros elegíveis para a versão em revisão.</p></li>'+
    '<li><strong>Padronizar campos</strong><p>Variações de título recebem um cargo comum. UF, município e senioridade entram em campos separados.</p></li>'+
    '<li><strong>Montar o CSV Gold</strong><p>O arquivo reúne os registros selecionados e seus marcadores de competências, inglês e IA. Campos salariais ausentes ficam em branco.</p></li></ol>';
  return pageIntro('PUBLICAÇÕES','Revisão da '+round.name.toLocaleLowerCase('pt-BR'))+'<div class="wrap body review-body">'+status+
    section('silver-gold','Da Silver à Gold',dataNote('Amostra simulada de rastreabilidade. Os totais abaixo se referem ao CSV desta página.')+totals+transformations)+
    section('review-roles','Normalização de cargos',table('Títulos de origem e cargos na Gold',['Cargo normalizado','Títulos originais','Vagas na Gold'],
      review.normalization.map(([role,originals,count])=>[safe(role),tags(originals.map(safe)),fmt(count)])))+
    section('review-scope','Palavras-chave e UFs','<div class="review-scope"><div><h3>Palavras-chave consideradas</h3>'+
      '<p>Termos técnicos identificados nos registros de origem da amostra Silver.</p>'+tags(review.keywords.map(safe))+'</div>'+
      '<div><h3>UFs consideradas</h3>'+table('Cobertura territorial da amostra',['UF','Unidade federativa','Vagas na Gold'],
      review.locations.map(([uf,name,count])=>[safe(uf),safe(name),fmt(count)]))+'</div></div>')+
    section('review-csv','CSV Gold','<div class="publication-row-actions"><button type="button" class="action" data-gold-download'+attrs+'>Baixar CSV Gold</button>'+
      '<span>'+fmt(review.rows.length)+' registros</span></div><div class="review-table">'+table('Dados completos do CSV Gold',reviewModule.goldHeaders.map(safe),
        review.rows.map(row=>row.map(value=>safe(String(value)))))+'</div>')+'</div>';
}

function archiveOverview() {
  return pageIntro('CDL · ARQUIVO',studyTitle)+'<div class="wrap body">'+studyFilters()+researchContext()+
    section('areas','Áreas de atuação',tree(areas)+areaTable(areas))+
    [['senioridade','Senioridade por área'],['ingles','Inglês'],['ia','Salários e IA'],['remuneracao','Remuneração'],['geografia','Geografia'],['modalidade','Modalidade']]
      .map(([id,title])=>section(id,title,empty('Indicador indisponível','A rodada selecionada não contém este cruzamento.'))).join('')+
    section('competencias','Competências transversais','<h3>Hard skills</h3>'+historical('hard',empty('Indicador indisponível','Consulte as fontes no histórico.'))+
      '<h3>Soft skills</h3>'+historical('soft',empty('Indicador indisponível','Consulte as fontes no histórico.')))+
    '<a class="action" href="/experimentos/#/p08">Consultar comparação histórica</a></div>';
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
    dataNote('A distribuição por faixa salarial com e sem IA não foi publicada por área.')+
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

function marketSkillTree(category,entries) {
  const known=entries.filter(([,n])=>n!==null).map(([name,n])=>({name,n,value:Number(n.replace(/[^0-9]/g,''))}));
  const leaf=({name,n},x,y,w,h)=>{
    const frequency=n+' menções';
    return '<button class="skill-tile" type="button" data-overlay="skill" data-payload="'+safe(JSON.stringify([name,category,frequency]))+
      '" aria-haspopup="dialog" aria-label="'+safe(name+' · '+frequency)+'" title="'+safe(name+' · '+frequency)+'" style="left:'+x+
      '%;top:'+y+'%;width:'+w+'%;height:'+h+'%"><strong>'+safe(name)+'</strong><span>'+safe(n)+'</span></button>';
  };
  return '<div class="tree skill-treemap" role="group" aria-label="Treemap · '+category+'">'+
    treemapTiles(known,x=>x.value,leaf)+'</div>';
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
  const groups=new Map();
  const labelByType={lang:'Linguagens',tool:'Ferramentas',hard:'Conceitos e técnicas'};
  a.niveis.forEach((n,i)=>{
    const level=categories[i];
    if(state.areaHard&&state.areaHard!==level)return;
    n.chips.filter(c=>c.c!=='soft').forEach(c=>{
      const label=hardMarket.Sistemas.some(([name])=>name===c.t)?'Sistemas':labelByType[c.c];
      if(!groups.has(label))groups.set(label,new Map());
      const skills=groups.get(label);
      if(!skills.has(c.t))skills.set(c.t,new Set());
      skills.get(c.t).add(level);
    });
  });
  const softRows=a.softSkills.slice().sort((x,y)=>parseFloat(y.v.replace(',','.'))-parseFloat(x.v.replace(',','.')));
  const hard=localFilters([['areaHard','Senioridade nas hard skills',[['','Todas'],...categories.map(c=>[c,c])]]])+
    ['Linguagens','Conceitos e técnicas','Sistemas','Ferramentas'].filter(label=>groups.has(label)).map(label=>
      skillGroup(label,[...groups.get(label)].map(([name,levels])=>[name,label,'','Exemplo publicado · '+[...levels].join(', ')]))).join('')+
    '';
  const soft=softRows.map(row=>[row.t,'Comportamentais',row.v+' nesta área']);
  return '<div class="columns integrated-columns skill-columns"><div><h3>Hard skills</h3>'+historical('hard',hard,{level:state.areaHard})+'</div>'+
    (historicalUI?'<div id="soft"><h3>Soft skills</h3>'+historical('soft',skillGroup('',soft))+'</div>':skillGroup('Soft skills',soft,'soft'))+'</div>'+
    notePopover('Cobertura das competências','As hard skills são exemplos publicados por senioridade. O estudo não informa contagens para esses exemplos nem o denominador específico dos percentuais de soft skills da área.');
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
    (showNotes?'<p class="muted">O estudo usa o Índice de Vagas para distribuição, senioridade e competências. Os indicadores de inglês e IA abrangem o conjunto do estudo.</p>'+
    '<ul class="methodology-links"><li><a href="https://www.inteli.edu.br/estudo-de-carreiras-em-tecnologia-2026/">Estudo de Carreiras em Tecnologia</a></li><li><a href="https://kethlenmartins.github.io/student-job/">Relatório preliminar</a></li></ul>'+
    '<details class="data-alternative"><summary>Como interpretar os dados do P02</summary><dl>'+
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
    section('hard','Competências da área',areaSkillGroups(a))+
    section('remuneracao','Remuneração',localFilters([
      ['salaryLevel','Senioridade salarial',[['','Todas'],...altLevels.map((x,i)=>[String(i),x])]],
      ...(state.persona==='CDL'?[['salaryRole','Cargo na remuneração',[['','Todos'],...salarios[a.id].roles.map(r=>[r.role,r.role])]]]:[])])+
      salaryDots(a,state.salaryRole,state.salaryLevel,false))+
    '<div class="columns integrated-columns">'+section('ingles','Inglês na área',empty('Cruzamento indisponível','A fonte não publica percentuais de inglês para esta área.'))+
    section('ia','Salários e IA na área',areaAI(a)+
      '<a class="action" href="'+href(journeyMode(),{sec:'ia'})+'">Ver indicadores gerais de IA</a>')+'</div>'+
    section('setores','Setores econômicos relacionados',empty('Cruzamento indisponível','O estudo lista contextos setoriais qualitativos. O vínculo analítico setor × área não foi publicado.')+
      '<a class="action" href="'+href(journeyMode(),{sec:'setores'})+'">Explorar setores no estudo</a>')+
    section('grafo','Relações da área','<div data-graph-preview>'+graph(a)+'</div>')+
    section('metodologia','Metodologia, fontes e cobertura','<p>Área publicada no Índice de Vagas, coletado de abril a junho de 2025, edição 2026. Competências técnicas são exemplos. A remuneração apresenta médias mensais de referência externa do Guia Salarial Robert Half 2026. Os principais cargos e seus vínculos no grafo são simulados.</p>'+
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
    '<h3>Inglês e IA</h3><p>Marcadores simulados deste perfil: '+(r.ingles?'inglês presente':'sem marcador de inglês')+' · '+(r.ia?'menção à IA presente':'sem marcador de IA')+'. Frequências reais indisponíveis.</p>'+
    '<h3>Relações</h3><p>As competências deste perfil têm vínculos simulados no grafo da área.</p>'+
    overlayButton('graph','Explorar relações',a.id+':'+r.id);
}

const skillNodeTypes = ['Hard skill','Soft skill'];
const graphTypes = ['Cargo',...skillNodeTypes];
function graphData(a) {
  const nodes=new Map([['area',{id:'area',label:a.nome,type:'Área'}]]);
  const edges=[];
  const add=(type,label,parent,r)=>{
    const id=type==='Cargo'?'r'+r.id:type+':'+label;
    nodes.set(id,{id,label,type,role:type==='Cargo'?r:null});
    edges.push([parent,id]);
  };
  for (const r of titulos[a.id]) {
    add('Cargo',r.nome,'area',r);
    if (!g.expanded.has('r'+r.id)) continue;
    r.hard.forEach(l=>add('Hard skill',l,'r'+r.id,r));
    r.soft.forEach(l=>add('Soft skill',l,'r'+r.id,r));
  }
  const visible=[...nodes.values()].filter(n=>!g.types.has(n.type));
  const ids=new Set(visible.map(n=>n.id));
  return {visible,edges:edges.filter(([x,y])=>ids.has(x)&&ids.has(y))};
}

function prepareGraph(a) {
  const focus=route.query.get('cargo');
  const key=route.mode+a.id;
  if(g.key!==key) Object.assign(g,{key,selected:'area',expanded:new Set(),types:new Set(),zoom:1,x:0,y:0});
  const queryKey=location.hash;
  if(route.mode!=='laboratorio'&&g.queryKey!==queryKey) {
    const ids=route.query.get('exp')?.split(',') || (focus?['r'+focus]:[]);
    if(ids.length) g.expanded=new Set(ids.filter(id=>titulos[a.id].some(r=>'r'+r.id===id)));
    if(route.query.has('no')||focus) g.selected=route.query.get('no') || 'r'+focus;
  }
  g.queryKey=queryKey;
}
function graph(a, lab=false) {
  prepareGraph(a);
  const {visible,edges}=graphData(a);
  const selected=visible.find(n=>n.id===g.selected)||visible[0];
  const color = n => ['var(--chart-2)','var(--chart-3)','var(--sj-gray-300)'][graphTypes.indexOf(n.type)] || 'var(--primary)';
  const roles=visible.filter(n=>n.type==='Cargo'), leaves=visible.filter(n=>n.type!=='Área'&&n.type!=='Cargo');
  const positions=new Map();
  const polar=(items,rx,ry)=>items.forEach((n,i)=>{
    const angle= Math.PI*2*i/items.length-Math.PI/2;
    positions.set(n.id,[50+rx*Math.cos(angle),50+ry*Math.sin(angle)]);
  });
  const radial=!lab||state.graphMode==='Radial';
  const height=radial?680:Math.max(520, 270+Math.ceil(leaves.length/4)*74);
  if(radial) {
    positions.set('area',[50,50]); polar(roles,22,20); polar(leaves,39,42);
  } else {
    positions.set('area',[50,10]);
    roles.forEach((n,i)=>positions.set(n.id,[(i+1)/(roles.length+1)*100,24]));
    leaves.forEach((n,i)=>positions.set(n.id,[12.5+(i%4)*25,(225+Math.floor(i/4)*74)/height*100]));
  }
  const nodeButton=(n,attrs='')=>'<button '+attrs+' data-node="'+safe(n.id)+'" aria-pressed="'+(n===selected)+'">'+n.label+'</button>';
  const camera='<div class="segment '+(lab?'':'graph-canvas-controls')+'" role="group" aria-label="Controles do grafo"><button data-camera="out" aria-label="Reduzir zoom">−</button><button data-camera="in" aria-label="Ampliar zoom">+</button><button data-camera="reset">Centralizar</button></div>';
  const canvas='<div class="graph-viewport"><div class="graph-stage" style="--graph-height:'+height+'px;--scale:'+g.zoom+';--dx:'+g.x+'px;--dy:'+g.y+'px">'+edges.map(([x,y])=>{
    const [x1,y1]=positions.get(x),[x2,y2]=positions.get(y);
    const dx=(x2-x1)*9,dy=(y2-y1)*height/100;
    return '<i class="edge" style="left:'+x1+'%;top:'+y1+'%;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)"></i>';
  }).join('')+visible.map(n=>{
    const [x,y]=positions.get(n.id);
    return nodeButton(n,'class="graph-node '+(n.type==='Área'?'root':'')+'" style="left:'+x+'%;top:'+y+'%;--node:'+color(n)+'" title="'+n.type+'"');
  }).join('')+'</div>'+(!lab?camera:'')+'</div>';
  const labelFor=id=>visible.find(n=>n.id===id).label;
  const table='<div class="scroll"><table><caption>Relações visíveis · '+synthetic+'</caption><thead><tr><th scope="col">Origem</th><th scope="col">Entidade relacionada</th><th scope="col">Tipo</th></tr></thead><tbody>'+edges.map(([x,y])=>{
    const end=visible.find(n=>n.id===y);
    return '<tr><td>'+labelFor(x)+'</td><td>'+nodeButton(end,'class="text-button"')+'</td><td>'+end.type+'</td></tr>';
  }).join('')+'</tbody></table></div>'+(edges.length?'':empty('Nenhuma relação visível','Ative um tipo de entidade ou expanda um cargo.'));
  const neighbors=edges.filter(edge=>edge.includes(selected.id)).map(([x,y])=>labelFor(x===selected.id?y:x));
  return (lab?dataNote('Relações simuladas')+
    '<form class="graph-query" data-graph-query><label>Buscar nó por nome<input type="search" name="node" required placeholder="Ex.: Python"></label><button class="action">Buscar</button><p role="status" data-graph-result></p></form>'+
    '<div class="graph-tools"><label>Nós visíveis<select data-graph-search><option value="">Selecione um nó</option>'+visible.map(n=>option(safe(n.id),safe(n.label),safe(selected.id))).join('')+'</select></label>'+buttons('graphMode',['Radial','Hierárquico'])+'<button class="action" data-toggle-table aria-pressed="'+state.graphTable+'">'+(state.graphTable?'Ver grafo':'Ver tabela')+'</button>'+
    (state.graphTable?'':camera)+'</div>'+
    '<div class="legend" aria-label="Legenda do grafo">'+['Área',...graphTypes].map(type=>'<span><i style="--bar:'+color({type})+'"></i>'+type+'</span>').join('')+'</div>'+
    '<fieldset class="graph-filters"><legend>Tipos de skill visíveis</legend>'+skillNodeTypes.map(t=>'<label><input type="checkbox" data-type="'+t+'" '+(!g.types.has(t)?'checked':'')+'> '+t+'</label>').join('')+'</fieldset>':'')+
    '<div class="graph-grid">'+(lab&&state.graphTable?table:canvas)+'<aside class="graph-info"><div class="crumb">'+selected.type+'</div><h3>'+selected.label+'</h3><p>'+neighbors.length+' relações simuladas</p>'+(neighbors.length?tags(neighbors):'')+
    (selected.role?'<p>'+selected.role.descricao+'</p><button class="action" data-expand="'+selected.id+'">'+(g.expanded.has(selected.id)?'Recolher':'Expandir')+' relações</button>'+overlayButton('role','Abrir cargo',a.id+':'+selected.role.id):selected.id==='area'?'<p>Selecione um cargo para explorar suas competências.</p>':['Hard skill','Soft skill'].includes(selected.type)?skillButton(selected.label,selected.type):'')+'</aside></div>';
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
  return pageIntro('P02 · LABORATÓRIO','Laboratório de visualizações','Compare representações para a mesma pergunta de exploração.')+
    '<div class="wrap body"><p><a class="action" href="/experimentos/#/lab-historico">Experimentar visualizações históricas</a> <a class="action" href="#/wireframes">Wireframes</a></p><div class="section-top"><div>'+heading(title,question)+'</div><div class="filters"><label>Comparação'+select('lab',comparisons.map((c,i)=>[String(i),c[0]]),'Comparação')+'</label>'+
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
  if(kind==='cdlLogin') return ['Acesso CDL','<form id="cdl-login"><p>Entre com o código do protótipo para acessar o ambiente CDL.</p><label>Código da simulação<input type="password" name="code" autocomplete="current-password" required></label><button class="action" type="submit">Entrar</button><p role="alert" id="cdl-login-message"></p><p id="cdl-open-tab" hidden><a href="/?acesso=cdl" target="_blank" rel="noopener">Abrir acesso CDL em nova aba</a></p></form>','compact'];
  if(kind==='note') {
    const [title,description]=JSON.parse(payload);
    return [title,'<p>'+safe(description)+'</p>','compact'];
  }
  if(kind==='softList') return ['Soft skills transversais',table('Participação nas menções comportamentais',
    ['Competência','Frequência'],softMarket.map(item=>[skillButton(item.n,'Comportamentais',pct(item.p)+' das menções'),pct(item.p)])),'compact'];
  if(kind==='syntheticAiSalaries'&&a) return ['Salários e IA · '+a.nome,syntheticAiSalaries(a),'wide'];
  if(kind==='areaSalaryReference'&&a) return ['Referências salariais · '+a.nome,salaryDots(a),'wide'];
  if(kind==='role'&&role) return [role.nome,rolePanel(a,role),'compact'];
  if(kind==='graph'&&a) return ['Knowledge graph · '+a.nome,'<div data-dialog-graph>'+graph(a)+'</div>','wide'];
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
}

function openOverlay(kind,payload,trigger) {
  if(!dialog.open) opener=trigger;
  opened={kind,payload};
  if(kind==='graph') {
    const [id,role]=payload.split(':');
    prepareGraph(areas.find(a=>a.id===id));
    if(role) {g.selected='r'+role;g.expanded.add(g.selected);}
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
});

function refreshGraph(focused) {
  const a=areas.find(a=>a.id===(opened?.kind==='graph'?opened.payload.split(':')[0]:route.mode==='laboratorio'?state.labArea:route.id));
  const container=dialog.open?dialog.querySelector('[data-dialog-graph]'):main.querySelector('[data-graph-preview]');
  if(!container) {render();return;}
  container.innerHTML=graph(a);
  if(dialog.open&&route.id===a.id) {
    const preview=main.querySelector('[data-graph-preview]');
    if(preview) preview.innerHTML=graph(a);
  }
  if(focused) {
    const keys=Object.keys(focused.dataset);
    const match=[...container.querySelectorAll('button,input,select')].find(el=>keys.length&&keys.every(key=>el.dataset[key]===focused.dataset[key]));
    (match||container.querySelector('[data-graph-search]'))?.focus({preventScroll:true});
  }
}

function render(keepFocus=true) {
  const active=document.activeElement;
  const sig=keepFocus&&active?.dataset?Object.entries(active.dataset).filter(([k])=>k!=='value'):null;
  let [path,query='']=location.hash.slice(1).split('?');
  if(state.persona==='Viewer') {
    if(!/^\/prototipo(?:\/|$)/.test(path))path='/prototipo';
    const publicQuery=new URLSearchParams(query);
    for(const key of [...publicQuery.keys()])if(!['sec','perfil','cargo','exp','no'].includes(key))publicQuery.delete(key);
    query=publicQuery.toString();
    const safeHash='#'+path+(query?'?'+query:'');
    if(location.hash&&location.hash!==safeHash)history.replaceState(null,'',safeHash);
  }
  const [mode,page,id,value]=path.split('/').filter(Boolean);
  route={mode:Object.hasOwn(modes,mode)?mode:'prototipo',page,id,value,query:new URLSearchParams(query)};
  const a=areas.find(a=>a.id===id), r=a&&titulos[a.id].find(r=>r.id===value);
  const hasSearch=route.mode!=='laboratorio'&&page==='area'&&a&&state.persona==='CDL';
  state.ed=publication.edition;
  const min=route.query.get('junior');
  state.min=hasStudyData()&&['20','25','40',...(state.persona==='CDL'?['43','50']:[])].includes(min)?min:'0';
  state.leading=hasStudyData()&&state.persona==='CDL'&&['1','2','3'].includes(route.query.get('nivel'))?route.query.get('nivel'):'';
  if(state.persona==='Viewer') {state.skillTop='0';state.salaryRole='';}
  if(state.renderArea!==a?.id){state.salaryRole='';state.areaHard='';state.renderArea=a?.id;}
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
  navigation.hidden=!catalog;
  navigation.innerHTML=catalog?cdlNavigation(route.mode==='publicacoes'?'publication':route.mode==='prototipo'?'study':null):'';
  document.querySelector('.brand').href=href('prototipo');
  document.querySelector('.footer').innerHTML='Inteli · Career Development Lab'+
    (preview?' <a class="action" href="/#/publicacoes">Voltar ao CDL</a>':catalog?
      ' <button class="action" type="button" data-publication-action="logout">Encerrar sessão CDL</button>':
      ' <button class="action" type="button" data-overlay="cdlLogin" data-payload="">Acesso CDL</button>');
  const reviewRound=catalog&&mode==='publicacoes'&&page==='revisao'&&!value&&
    catalog.rounds.find(round=>round.id===id);
  const invalid=(mode&&!Object.hasOwn(modes,mode))||(route.mode!=='laboratorio'&&page&&page!=='inicio'&&!reviewRound&&!(page==='area'&&a&&(!value||/^[0-5]$/.test(value)))&&!(page==='cargo'&&r));
  const body=invalid?breadcrumbs([{label:'Página indisponível'}])+'<div class="wrap body"><div class="route-error" role="alert"><strong>Endereço indisponível</strong><p>Abra o Estudo de Carreiras em Tecnologia para retomar a exploração.</p></div></div>':
    route.mode==='publicacoes'?(reviewRound?publicationReview(reviewRound):publicationManagement()):route.mode==='laboratorio'?(hasStudyData()?laboratory():archiveOverview()):page==='area'||page==='cargo'?detail(a):overview();
  main.innerHTML=(route.mode==='wireframes'?'<div class="wire-notice"><div class="wrap">Wireframes navegáveis · Estrutura, hierarquia e percurso de exploração</div></div>':'')+notices+(preview?'<div class="wrap context-note" role="status">Prévia CDL · '+safe(publication.edition)+'</div>':'')+body;
  if(sig?.length) {
    const found=[...document.querySelectorAll('[data-'+sig[0][0].replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+']')].find(el=>sig.every(([k,v])=>el.dataset[k]===v)&&el.dataset.value===active.dataset.value);
    found?.focus({preventScroll:true});
  }
}

function showRouteContext() {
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
  const goldDownload=event.target.closest('[data-gold-download]');
  if(goldDownload&&reviewModule){
    const {round,version}=goldDownload.dataset;
    const review=reviewModule.reviewFor(round,version);
    if(review)historicalUI.downloadHistoricalCsv([reviewModule.goldHeaders,...review.rows],round+'-gold.csv');
    return;
  }
  const publicationAction=event.target.closest('[data-publication-action]');
  if(publicationAction&&catalog) {
    const action=publicationAction.dataset.publicationAction;
    if(action==='logout'){
      await publicationApi('session/logout',{});
      location.assign('/');
      return;
    }
    publicationAction.disabled=true;
    try{
      await publicationApi('cdl/'+action,{round:publicationAction.dataset.round,version:publicationAction.dataset.version});
      catalog=await publicationApi('cdl/catalog');
      publicationMessage=action==='publish'?'Rodada publicada na simulação. O Viewer recebeu a nova edição vigente.':'Rodada aprovada para publicação.';
    }catch(error){publicationMessage=error.message;}
    render();
    return;
  }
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
  const {set,value,node,expand,camera,clear}=el.dataset;
  if(clear) {
    for (const key of clear.split(',')) state[key]=defaults[key];
    if(clear.split(',').includes('min')) history.pushState(null,'',href(journeyMode(),{sec:'areas'}));
  } else if(set){
    state[set]=value;
    if(set==='graphMode'){refreshGraph(el);return;}
  } else if(node||expand) {
    if(node) g.selected=node;
    if(expand) g.expanded.has(expand)?g.expanded.delete(expand):g.expanded.add(expand);
    refreshGraph(el);
    return;
  } else if(camera){
    if(camera==='reset')Object.assign(g,{x:0,y:0,zoom:1});
    else g.zoom=Math.max(.45,Math.min(2.4,g.zoom*(camera==='in'?1.25:.8)));
    refreshGraph(el);
    return;
  } else if('toggleTable' in el.dataset) {
    state.graphTable=!state.graphTable;
    refreshGraph(el);
    return;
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

document.addEventListener('submit',async event=>{
  if(event.target.id==='cdl-login'){
    event.preventDefault();
    const submit=event.target.querySelector('button[type=submit]');
    submit.disabled=true;
    try{
      await publicationApi('session',{code:new FormData(event.target).get('code').trim()});
      const confirmed=await publicationApi('session');
      if(confirmed.role!=='CDL'){
        const fallback=document.querySelector('#cdl-open-tab');
        const link=fallback.querySelector('a');
        const url=new URL(cdlReturn,location.origin);
        if(url.pathname==='/'){
          url.searchParams.set('acesso','cdl');
          link.href=url.href;
        }else{
          link.href='/?acesso=cdl&destino='+encodeURIComponent(previewQuery.get('destino'));
        }
        fallback.hidden=false;
        throw new Error('O navegador bloqueou a sessão nesta visualização.');
      }
      const destination=cdlEntry?cdlReturn:'/#/publicacoes';
      if(destination.startsWith('/#/')){
        history.replaceState(null,'',destination);
        location.reload();
      }else location.replace(destination);
    }catch(error){
      document.querySelector('#cdl-login-message').textContent=error.message;
      submit.disabled=false;
    }
    return;
  }
  if(!event.target.matches('[data-graph-query]')) return;
  event.preventDefault();
  const a=areas.find(a=>a.id===(opened?.kind==='graph'?opened.payload.split(':')[0]:route.mode==='laboratorio'?state.labArea:route.id));
  const term=new FormData(event.target).get('node').trim().toLocaleLowerCase('pt-BR');
  const node=term&&graphData(a).visible.find(n=>n.label.toLocaleLowerCase('pt-BR').includes(term));
  if(!node) {event.target.querySelector('[data-graph-result]').textContent='Nenhum nó visível corresponde à busca. Expanda relações ou reveja os filtros.';return;}
  g.selected=node.id;
  refreshGraph();
  const container=dialog.open?dialog:main;
  container.querySelector('[data-graph-result]').textContent='Nó selecionado: '+node.label;
  container.querySelector('[data-graph-query] input')?.focus({preventScroll:true});
});

async function selectRound(round,version) {
  const next=await publicationApi('cdl/rounds/'+encodeURIComponent(round)+'?version='+encodeURIComponent(version));
  selectedRound=round;
  selectedVersion=version;
  applyPublication(next);
}

document.addEventListener('change',async event=>{
  const el=event.target;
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
  const {change,type}=el.dataset;
  if(el.dataset.seniorArea) {
    if(el.checked)viewerSeniorAreas.add(el.dataset.seniorArea);
    else viewerSeniorAreas.delete(el.dataset.seniorArea);
    render();
    return;
  }
  if('graphSearch' in el.dataset) {
    if(el.value) g.selected=el.value;
    g.x=0;g.y=0;g.zoom=1;
    refreshGraph(el);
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
  } else if(type) {
    g.types.has(type)?g.types.delete(type):g.types.add(type);
    refreshGraph(el);
    return;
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
  const viewport=event.target.closest('.graph-viewport');
  if(!viewport||event.target.closest('button')||event.button!==0)return;
  viewport.setPointerCapture(event.pointerId);
  const stage=viewport.firstElementChild;
  const startX=event.clientX-g.x,startY=event.clientY-g.y;
  viewport.onpointermove=e=>{
    g.x=e.clientX-startX;g.y=e.clientY-startY;
    stage.style.setProperty('--dx',g.x+'px');stage.style.setProperty('--dy',g.y+'px');
  };
  viewport.onlostpointercapture=()=>viewport.onpointermove=null;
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
if(cdlEntry&&session.role==='Viewer')openOverlay('cdlLogin','',document.querySelector('[data-overlay="cdlLogin"]'));
if(route.query.has('sec')||route.query.has('perfil')||route.page==='cargo'||route.value&&route.value!=='0') showRouteContext();

async function refreshCurrentPublication() {
  if(session.role!=='Viewer'||document.hidden)return;
  try{
    const next=await publicationApi('publication/current');
    if(next.edition===publication.edition)return;
    if(dialog.open&&opened?.kind!=='cdlLogin')dialog.close();
    applyPublication(next);
    render(false);
  }catch{ /* The last successful response remains available during an interruption. */ }
}
if(session.role==='Viewer'){
  document.addEventListener('visibilitychange',refreshCurrentPublication);
  setInterval(refreshCurrentPublication,3000);
}
