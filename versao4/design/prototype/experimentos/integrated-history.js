import {historicalRounds, historicalJobs, levels, skillCategory, historySalaryBand, escape as e, format} from './data.js';
import {draw, valueText} from './charts.js';
import {legacyRounds, historicalData, allowsChange} from './history.js';

export const indicators={
  areas:['Participação nas vagas',['line','stackArea','grouped']],
  senioridade:['Senioridade',['line','temporalSmall','stack','heatmap']],
  cargos:['Cargos normalizados',['bump','line','heatmap']],
  hard:['Hard skills',['line','bump','heatmap','temporalSmall']],
  soft:['Soft skills',['line','bump','heatmap','temporalSmall']],
  ingles:['Exigência de inglês',['line','grouped','temporalSmall']],
  ia:['Menção a IA',['line','grouped','temporalSmall']],
  remuneracao:['Salários observados nas vagas',['line','box','temporalSmall','quartiles']],
  geografia:['Geografia',['maps','line','heatmap']],
  modalidade:['Modalidade',['stackArea','line','heatmap']],
  grafo:['Relações área → cargo → skill',['relations']],
};
export const chartNames={line:'Linhas',stackArea:'Área empilhada',grouped:'Barras agrupadas',
  temporalSmall:'Pequenos múltiplos',stack:'Barras empilhadas',heatmap:'Mapa de calor',bump:'Evolução do ranking',
  box:'Boxplots por rodada',quartiles:'Comparação de quartis',maps:'Mapas por rodada',relations:'Relações por rodada'};
const states=new Map(), specs=new Map();
const regions={SP:'Sudeste',RJ:'Sudeste',MG:'Sudeste',PR:'Sul',SC:'Sul',RS:'Sul',
  BA:'Nordeste',PE:'Nordeste',CE:'Nordeste',DF:'Centro-Oeste'};
const relationLabel=row=>row.area+' → '+row.role;
const unique=iterable=>[...new Set(iterable)];
const quantile=(sorted,p)=>{
  if(!sorted.length)return null;
  const pos=(sorted.length-1)*p;
  return sorted[Math.floor(pos)]+(sorted[Math.ceil(pos)]-sorted[Math.floor(pos)])*(pos%1);
};
const selected=(list,value)=>list.map(([id,label])=>'<option value="'+e(id)+'" '+(id===value?'selected':'')+'>'+e(label)+'</option>').join('');
const sourceNames=[['real','Agregados reais · arquivo técnico'],['fixture','4 rodadas sintéticas'],['stress','12 rodadas sintéticas']];
const areaDimension=spec=>spec.area&&!spec.level?'level':'area';

export function historyDataset(spec, options) {
  spec={...spec,...spec.context?.()};
  const {metric,area}=spec;
  const {source, rounds, entities=[], gold='1',dim=''}=options;
  if(source==='real') {
    const columns=legacyRounds.filter(r=>rounds.includes(r.id));
    const data=metric==='grafo'||(area&&metric!=='areas')||spec.level||spec.role||spec.query||spec.category||spec.band||dim==='level'||dim==='region'||spec.dominant||spec.min
      ?null:historicalData(metric,{source:'legacy',rounds:legacyRounds.map(r=>r.id)},'');
    const all=(data?.rows||[]).filter(r=>(!area||area===r.label)&&(!spec.areas||spec.areas.includes(r.label)))
      .map(r=>({...r,values:columns.map(c=>r.values[legacyRounds.indexOf(c)]),status:r.status}));
    const rows=all.filter(r=>!entities.length||entities.includes(r.label));
    return {columns,rows:spec.limit?rows.slice(0,spec.limit):rows,all,unit:data?.unit||'pct',reason:data?.reason||'O arquivo técnico não disponibiliza agregados auditáveis para este cruzamento.',
      bases:columns.map(c=>c.base),real:true};
  }
  const columns=historicalRounds.filter(r=>rounds.includes(r.id));
  const dimension=dim||areaDimension(spec);
  const by=spec.role?'role':metric==='remuneracao'?'role':dimension;
  const match=row=>(!area||metric==='areas'||area===row.area)&&(!spec.areas||metric==='areas'||spec.areas.includes(row.area))&&
    (!spec.level||spec.level===row.level)&&(!spec.band||spec.band===historySalaryBand(row.salary))&&(!spec.role||spec.role===row.role)&&
    (!spec.query||[row.role,row.title].some(name=>name.toLocaleLowerCase('pt-BR').includes(spec.query.toLocaleLowerCase('pt-BR'))));
  const eligible=historicalJobs.filter(row=>row.versions.includes(row.round+'-gold-'+gold)&&match(row));
  const observations=historicalRounds.map(round=>eligible.filter(row=>row.round===round.id));
  const population=observations.flat();
  const skills=row=>metric==='soft'?row.soft:row.hard.filter(skill=>!spec.category||skillCategory(skill)===spec.category);
  const keys=row=>{
    switch(metric){
      case 'areas':return [row.area];
      case 'senioridade':return [area?row.level:[row.area,row.level].join(' · ')];
      case 'cargos':return [row.role];
      case 'hard':case 'soft':return skills(row);
      case 'ingles':case 'ia':return [row[by]];
      case 'remuneracao':return [row.role];
      case 'geografia':return [dim==='region'?regions[row.uf]:row.uf];
      case 'modalidade':return [row.mode];
      case 'grafo':return unique([...row.hard,...row.soft]).filter(skill=>!spec.skill||spec.skill===skill).map(skill=>relationLabel(row)+' → '+skill);
    }
  };
  const labels=unique(population.flatMap(keys)).filter(label=>metric!=='areas'||((!area||area===label)&&(!spec.areas||spec.areas.includes(label))));
  const unit=metric==='remuneracao'?'salary':metric==='grafo'?'count':'pct';
  const boxSamples=[];
  const rows=labels.map(label=>{
    const cells=columns.map((round,i)=>{
      const base=observations[historicalRounds.indexOf(round)];
      const subset=base.filter(row=>keys(row).includes(label));
      const denom=metric==='senioridade'&&!area?base.filter(row=>label.startsWith(row.area+' · ')).length:
        ['ingles','ia','remuneracao'].includes(metric)?subset.length:base.length;
      const salary=subset.filter(row=>Number.isFinite(row.salary)).map(row=>row.salary/1000).sort((a,b)=>a-b);
      const unavailable=source==='stress'&&round.id==='h9'&&Array.from(label).reduce((sum,char)=>sum+char.codePointAt(0),0)%3===0;
      const areaEligible=metric!=='areas'||(!spec.min&&!spec.dominant)||(()=>{
        const counts=levels.slice(0,3).map(level=>subset.filter(row=>row.level===level).length);
        return subset.length&&(counts[0]/subset.length*100>=Number(spec.min||0))&&(!spec.dominant||counts.indexOf(Math.max(...counts))+1===Number(spec.dominant));
      })();
      if(!areaEligible||unavailable||!denom)return {value:null,denom,status:!areaEligible?'Fora do filtro':unavailable?'Indisponível':'Sem observação'};
      const n=metric==='ingles'?subset.filter(row=>row.english==='Exigido').length:metric==='ia'?subset.filter(row=>row.ai==='Menção').length:subset.length;
      const value=metric==='remuneracao'?quantile(salary,.5):metric==='grafo'?n:n/denom*100;
      const status=round.method==='B'?'Não comparável':metric==='grafo'&&!n?'Relação não observada':value===null?'Sem observação':
        metric==='remuneracao'?'Comparável com ressalvas':'Comparável';
      if(salary.length&&metric==='remuneracao')boxSamples.push({label:round.name+' · '+label,entity:label,index:i,values:salary});
      return {value,denom,status,n:metric==='remuneracao'?salary.length:n,quartiles:metric==='remuneracao'?[quantile(salary,.25),quantile(salary,.75)]:null};
    });
    if(metric==='grafo')cells.forEach((cell,i)=>{
      const before=cells[i-1];
      if(!cell.value||cell.status!=='Comparável')return;
      cell.status=!before||historicalRounds.indexOf(columns[i])-historicalRounds.indexOf(columns[i-1])!==1||!Number.isFinite(before.value)||before.status==='Não comparável'?'Observada · sem referência':
        before.value?'Persistente':'Nova na comparação';
    });
    return {label,cells,values:cells.map(c=>c.value)};
  }).sort((a,b)=>Math.max(-1,...b.values.filter(Number.isFinite))-Math.max(-1,...a.values.filter(Number.isFinite))||a.label.localeCompare(b.label,'pt-BR'));
  rows.forEach(row=>row.cells.forEach((cell,i)=>{
    if(Number.isFinite(cell.value))cell.rank=1+rows.filter(r=>r.values[i]>cell.value).length;
  }));
  const filtered=rows.filter(r=>!entities.length||entities.includes(r.label));
  return {columns,rows:spec.limit?filtered.slice(0,spec.limit):filtered,all:rows,boxSamples,unit,
    bases:columns.map(c=>observations[historicalRounds.indexOf(c)].length),
    reason:source==='stress'?'Método B em R7 e cobertura parcial em R9. As lacunas quebram a série.':
      'Método A · coleta e taxonomias simuladas. Os percentuais usam a população das vagas no recorte, exceto senioridade, inglês e IA por grupo.'};
}

const plotted=(data,row,i)=>data.real?(allowsChange(row.status)?row.values[i]:null):
  data.columns[i].method==='B'?null:row.values[i];
function stackedArea(data) {
  const {series,rows}=data, w=Math.max(620,series.length*52), step=(w-90)/Math.max(1,series.length-1);
  const x=i=>54+i*step, y=v=>252-v*2.15;
  const complete=i=>rows.every(r=>Number.isFinite(r.values[i]));
  return '<svg class="plot" role="img" aria-label="Área empilhada. Consulte a tabela para valores." viewBox="0 0 '+w+' 285">'+
    [0,25,50,75,100].map(v=>'<line class="guide" x1="46" x2="'+(w-12)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="4" y="'+(y(v)+4)+'">'+v+'%</text>').join('')+
    series.map((name,i)=>'<text x="'+x(i)+'" y="273" text-anchor="middle">'+e(name)+'</text>').join('')+
    rows.map((r,j)=>{
      const bottom=i=>rows.slice(0,j).reduce((sum,item)=>sum+item.values[i],0);
      return r.values.map((v,i)=>{
        if(!complete(i))return '';
        const style=' style="--hist-fill:var(--hist-color-'+(j%6)+')"';
        const mark='<circle'+style+' cx="'+x(i)+'" cy="'+y(bottom(i)+v)+'" r="3"><title>'+e(r.label+' · '+series[i]+' · '+valueText(v,'pct'))+'</title></circle>';
        if(i===0||r.breaks[i]||!complete(i-1))return mark;
        return '<polygon'+style+' points="'+[[x(i-1),y(bottom(i-1))],[x(i-1),y(bottom(i-1)+r.values[i-1])],[x(i),y(bottom(i)+v)],[x(i),y(bottom(i))]].map(p=>p.join(',')).join(' ')+'"><title>'+e(r.label+' · '+series[i]+' · '+valueText(v,'pct'))+'</title></polygon>'+mark;
      }).join('');
    }).join('')+'</svg>';
}
export function renderHistoricalChart(view,data,limit=8) {
  const series=data.columns.map(c=>c.name);
  const visible=data.rows.slice(0,limit);
  const breaks=data.columns.map((column,i)=>i>0&&!data.real&&
    historicalRounds.indexOf(column)-historicalRounds.indexOf(data.columns[i-1])>1);
  const rows=visible.map(r=>({...r,breaks,values:r.values.map((_,i)=>{
    const v=plotted(data,r,i);
    return view==='bump'&&Number.isFinite(v)?(r.cells?.[i].rank??r.ranks?.[i]??1+data.rows.filter(other=>other.values[i]>v).length):v;
  })}));
  if(view!=='relations'&&!rows.some(r=>r.values.some(Number.isFinite)))return '<p class="empty">Nenhuma observação comparável no recorte.</p>';
  if(view==='relations'&&!data.real)return '<div class="hist-relation-grid">'+series.map((name,i)=>{
    const groups=new Map();
    visible.forEach(r=>{
      const [area,role,skill]=r.label.split(' → ');
      if(!groups.has(area))groups.set(area,new Map());
      const roles=groups.get(area);
      if(!roles.has(role))roles.set(role,[]);
      roles.get(role).push([skill,r.cells[i].status]);
    });
    return '<section><h4>'+e(name)+'</h4><ul>'+[...groups].map(([area,roles])=>'<li>'+e(area)+'<ul>'+
      [...roles].map(([role,skills])=>'<li>'+e(role)+'<ul>'+skills.map(([skill,status])=>'<li>'+e(skill)+' <strong>'+e(status)+'</strong></li>').join('')+'</ul></li>').join('')+
      '</ul></li>').join('')+'</ul></section>';
  }).join('')+'</div>';
  const plotData={series,rows,unit:view==='bump'?'rank':data.unit,max:view==='bump'?Math.max(2,...rows.flatMap(r=>r.values.filter(Number.isFinite))):undefined};
  const legend='<ul class="plot-legend">'+rows.map((r,i)=>'<li><i style="--swatch:var(--hist-color-'+(i%6)+')"></i>'+e(r.label)+'</li>').join('')+'</ul>';
  let chart;
  if(view==='grouped')chart=draw('grouped',{...plotData,rows:series.map((label,i)=>({label,values:rows.map(r=>r.values[i])})),series:rows.map(r=>r.label)});
  else if(view==='stack'&&rows.some(r=>r.label.includes(' · ')))chart='<div class="hist-maps">'+unique(rows.map(r=>r.label.split(' · ')[0])).map(area=>'<div><h4>'+e(area)+'</h4>'+draw('stack',{...plotData,rows:series.map((label,i)=>({label,values:rows.filter(r=>r.label.startsWith(area+' · ')).map(r=>r.values[i])})),series:rows.filter(r=>r.label.startsWith(area+' · ')).map(r=>r.label.split(' · ')[1])})+'</div>').join('')+'</div>';
  else if(view==='stack')chart=draw('stack',{...plotData,rows:series.map((label,i)=>({label,values:rows.map(r=>r.values[i])})),series:rows.map(r=>r.label)});
  else if(view==='stackArea')chart='<div class="hist-stack">'+stackedArea(plotData)+'</div>'+legend;
  else if(view==='maps')chart='<div class="hist-maps">'+series.map((name,i)=>'<div><h4>'+e(name)+'</h4>'+draw('choropleth',{unit:data.unit,series:[name],rows:rows.filter(r=>Number.isFinite(r.values[i])).map(r=>({...r,values:[r.values[i]]}))})+'</div>').join('')+'</div>';
  else if(view==='quartiles'){
    chart='<div class="hist-maps">'+rows.map(r=>'<div><h4>'+e(r.label)+'</h4>'+
      draw('line',{...plotData,rows:[['Q1',0],['Mediana',null],['Q3',1]].map(([label,index])=>({label,breaks,
        values:r.values.map((v,i)=>Number.isFinite(v)?(index===null?v:r.cells?.[i].quartiles?.[index]):null)}))})+'</div>').join('')+'</div>';
  }
  else if(view==='temporalSmall'&&rows.some(r=>r.label.includes(' · ')&&r.label.split(' · ').at(-1)===levels[0])){
    chart='<div class="hist-maps">'+unique(rows.map(r=>r.label.split(' · ')[0])).map(area=>'<div><h4>'+e(area)+'</h4>'+
      draw('line',{...plotData,rows:rows.filter(r=>r.label.startsWith(area+' · ')).map(r=>({...r,label:r.label.split(' · ')[1]}))})+'</div>').join('')+'</div>';
  }
  else if(view==='box'){
    const samples=(data.boxSamples||[]).filter(s=>data.columns[s.index].method!=='B'&&rows.some(r=>r.label===s.entity&&Number.isFinite(r.values[s.index])));
    const salaries=samples.flatMap(s=>s.values);
    const range=[Math.floor(Math.min(...salaries)),Math.ceil(Math.max(...salaries)+.01)];
    chart=samples.length?'<div class="hist-maps">'+rows.flatMap(r=>{
      const group=samples.filter(s=>s.entity===r.label).map(s=>({...s,label:data.columns[s.index].name}));
      return group.length?['<div><h4>'+e(r.label)+'</h4>'+draw('box',{unit:data.unit,samples:group,range})+'</div>']:[];
    }).join('')+'</div>':'<p class="empty">Quartis e distribuição indisponíveis.</p>';
  }
  else chart=draw(view,plotData,{labels:series.length<=4,legend:true});
  return '<div class="hist-scroll" tabindex="0" aria-label="Visualização histórica"><div style="--round-count:'+series.length+'">'+chart+'</div></div>'+
    (view==='stackArea'||view==='maps'||view==='quartiles'||view==='temporalSmall'||view==='line'||view==='bump'||view==='heatmap'?'':legend);
}

export function downloadHistoricalCsv(records, filename) {
  const csv=records.map(record=>record.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function table(data) {
  return '<div class="hist-table"><table><caption>Valores, cobertura e comparabilidade</caption><thead><tr><th scope="col">Categoria</th>'+
    data.columns.map(c=>'<th scope="col">'+e(c.name)+'</th>').join('')+'</tr></thead><tbody>'+
    data.rows.map(r=>'<tr><th scope="row">'+e(r.label)+'</th>'+r.values.map((v,i)=>{
      const cell=r.cells?.[i];
      return '<td><strong>'+e(Number.isFinite(v)?valueText(v,data.unit):'—')+'</strong><small>'+e(cell?.status||r.status)+
        (cell?' · N='+format(cell.denom):' · N específico indisponível')+
        (cell?.quartiles?.every(Number.isFinite)?' · '+cell.n+' salários · Q1 '+valueText(cell.quartiles[0],data.unit)+' · Q3 '+valueText(cell.quartiles[1],data.unit):'')+'</small></td>';
    }).join('')+'</tr>').join('')+'</tbody></table></div>';
}

function panel(spec,state) {
  const available=state.source==='real'?legacyRounds:historicalRounds.slice(0,state.source==='fixture'?4:12);
  const checks=(key,values,chosen)=>values.map(([id,name])=>'<label><input type="checkbox" data-hist-field="'+key+'" value="'+e(id)+'" '+(chosen.includes(id)?'checked':'')+'> '+e(name)+'</label>').join('');
  const roundsControl='<details data-hist-details="rounds"><summary class="action">Rodadas ('+state.rounds.length+')</summary>'+
    '<div class="hist-checks">'+checks('rounds',available.map(c=>[c.id,c.name]),state.rounds)+'</div></details>';
  const data=historyDataset(spec,state);
  if(!spec.lab){
    return '<div class="hist-study-controls">'+roundsControl+'<span class="muted">Dados simulados</span></div>'+
      (state.rounds.length?renderHistoricalChart(state.view,data):
        '<p class="empty" role="status">Selecione ao menos uma rodada.</p>');
  }
  const label=indicators[spec.metric][0], views=indicators[spec.metric][1];
  const selection=(name,key,choices)=>'<label>'+name+'<select data-hist-field="'+key+'">'+selected(choices,state[key])+'</select></label>';
  const coverage=data.columns.map((c,i)=>'<li><strong>'+e(c.name)+'</strong> · '+e(c.edition)+' · '+e(c.period)+' · '+e(c.versions[data.real?0:Number(state.gold)-1])+' · N total '+format(data.bases[i])+(c.method?' · Método '+c.method:'')+'</li>').join('');
  const limit=state.entities.length||8;
  return '<div class="hist-controls">'+selection('Fonte','source',sourceNames)+
    (['ingles','ia'].includes(spec.metric)&&!spec.area&&!spec.level&&!data.real?selection('Agrupar por','dim',[['','Área'],['level','Senioridade']]):'')+
    (spec.metric==='geografia'&&!data.real?selection('Agrupar por','dim',[['','UF'],['region','Região']]):'')+
    selection('Visualização','view',views.map(v=>[v,chartNames[v]]))+
    (spec.lab?selection('Visualização alternativa','alternate',[['','Nenhuma'],...views.map(v=>[v,chartNames[v]])]):'')+
    roundsControl+
    '<details data-hist-details="entities"><summary>Categorias ('+(state.entities.length||'todas')+')</summary><div class="hist-checks">'+checks('entities',(data.all||data.rows).map(r=>[r.label,r.label]),state.entities)+'</div></details></div>'+
    '<p class="data-note"><strong>'+e(data.real?'Dados reais transcritos · Relatório técnico de 2026':'Dados sintéticos · laboratório do CDL')+'</strong> · '+e(label)+'</p>'+
    (spec.notice?'<p class="data-note" role="status">'+e(spec.notice)+'</p>':'')+
    (state.rounds.length>8?'<p class="data-note">Em telas estreitas, deslize o gráfico para ver todas as rodadas.</p>':'')+
    (spec.metric==='remuneracao'?'<p class="data-note">Histórico de salários observados nas vagas simuladas. Médias de guias externos pertencem à visão da rodada, com outra definição.</p>':'')+
    '<p class="data-note">'+e(data.reason)+'</p>'+
    (!state.rounds.length?'<p class="empty" role="status">Selecione ao menos uma rodada.</p>':!data.rows.length?'<p class="empty" role="status">Série indisponível para esta fonte e este recorte. Selecione dados sintéticos para ensaiar a visualização.</p>':
      '<div class="hist-visuals">'+[state.view,...(spec.lab&&state.alternate?[state.alternate]:[])].map(view=>'<figure><figcaption>'+e(chartNames[view])+'</figcaption>'+renderHistoricalChart(view,data,limit)+'</figure>').join('')+'</div>'+
      (data.rows.length>limit?'<p class="data-note">O gráfico mostra '+limit+' de '+data.rows.length+' categorias. Selecione categorias para explorar as demais.</p>':'')+
      '<div class="hist-actions"><button class="action" data-hist-action="amplify">Ampliar</button> <button class="action" data-hist-action="csv">Exportar CSV</button></div>'+
      '<details data-hist-details="table"><summary>Ver tabela de dados</summary>'+table(data)+'</details>')+
    '<details data-hist-details="coverage"><summary>Fonte e cobertura</summary><ul>'+coverage+'</ul></details>';
}

export function historicalCard(spec,roundHTML='') {
  const key=spec.key;
  specs.set(key,spec);
  const state=states.get(key)||{mode:spec.lab?'history':'round',source:'fixture',
    rounds:historicalRounds.slice(0,4).map(r=>r.id),
    entities:[],dim:'',gold:'2',view:indicators[spec.metric][1][0],alternate:spec.lab?indicators[spec.metric][1][1]||'':''};
  states.set(key,state);
  const history=state.mode==='history';
  return '<div class="historical-card" data-history-card="'+e(key)+'">'+
    (spec.lab?'':'<div class="segment hist-toggle" role="group" aria-label="'+e(indicators[spec.metric][0]+' · modo de visualização')+'">'+
      '<button data-hist-action="round" aria-pressed="'+!history+'">Visão da rodada</button>'+
      '<button data-hist-action="history" aria-pressed="'+history+'">Histórico</button></div>')+
    '<div data-hist-round '+(history?'hidden':'')+'>'+roundHTML+'</div>'+
    '<div data-hist-content '+(history?'':'hidden')+'>'+(history?panel(spec,state):'')+'</div></div>';
}

function update(card,spec,state) {
  const body=card.querySelector('[data-hist-content]');
  const open=[...body.querySelectorAll('details[open]')].map(d=>d.dataset.histDetails);
  const field=document.activeElement?.dataset.histField, value=document.activeElement?.value;
  body.hidden=state.mode!=='history';
  card.querySelector('[data-hist-round]').hidden=!body.hidden;
  card.querySelectorAll('.hist-toggle button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.histAction===state.mode));
  if(body.hidden)return;
  body.innerHTML=panel(spec,state);
  body.querySelectorAll('details').forEach(d=>{d.open=open.includes(d.dataset.histDetails);});
  if(field)[...body.querySelectorAll('[data-hist-field]')].find(el=>el.dataset.histField===field&&
    (el.tagName==='SELECT'||el.value===value))?.focus({preventScroll:true});
}

if(typeof document!=='undefined'){
  const find=target=>{
    const card=target.closest('[data-history-card]');
    return card?[card,specs.get(card.dataset.historyCard),states.get(card.dataset.historyCard)]:[];
  };
  document.addEventListener('change',event=>{
    const key=event.target.dataset.histField;
    if(!key)return;
    const [card,spec,state]=find(event.target);
    if(event.target.type==='checkbox'){
      state[key]=event.target.checked?unique([...state[key],event.target.value]):state[key].filter(v=>v!==event.target.value);
    }else state[key]=event.target.value;
    if(key==='source'){
      state.rounds=(state.source==='real'?legacyRounds:historicalRounds.slice(0,state.source==='fixture'?4:12)).map(r=>r.id);
      state.entities=[];
    }
    if(key==='dim'){
      state.entities=[];
      if(state.dim==='region'&&state.view==='maps')state.view='line';
      if(state.dim==='region'&&state.alternate==='maps')state.alternate='';
    }
    if((key==='view'||key==='alternate')&&event.target.value==='maps'&&state.dim==='region'){
      state.dim='';
      state.entities=[];
    }
    update(card,spec,state);
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-hist-action]');
    if(!button)return;
    const [card,spec,state]=find(button);
    const action=button.dataset.histAction;
    if(action==='history'||action==='round'){
      const y=window.scrollY;
      state.mode=action;
      update(card,spec,state);
      window.scrollTo({top:y,behavior:'instant'});
      return;
    }
    const data=historyDataset(spec,state);
    if(action==='amplify'){
      const dialog=document.createElement('dialog');
      dialog.className='hist-dialog';
      dialog.setAttribute('aria-label','Visualização histórica ampliada');
      dialog.innerHTML='<form method="dialog"><button class="action" autofocus>Fechar</button></form>'+renderHistoricalChart(state.view,data,state.entities.length||8)+table(data);
      document.body.append(dialog);
      dialog.addEventListener('close',()=>{dialog.remove();button.focus();});
      dialog.showModal();
    }
    if(action==='csv'){
      const records=[['Indicador','Categoria','Rodada','Edição','Período','Versão','Fonte','Valor','Unidade','Denominador','Status','Q1','Q3'],
        ...data.rows.flatMap(r=>data.columns.map((c,i)=>[spec.metric,r.label,c.name,c.edition,c.period,c.versions[data.real?0:Number(state.gold)-1],
          data.real?'Arquivo técnico':'Sintética',r.values[i],data.unit,r.cells?.[i].denom,r.cells?.[i].status||r.status,...(r.cells?.[i].quartiles||['',''])]))];
      downloadHistoricalCsv(records,spec.metric+'-historico.csv');
    }
  });
}
