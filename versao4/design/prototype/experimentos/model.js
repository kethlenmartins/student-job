import {jobs, rounds, allValues, has, snapshot, published} from './data.js';
import {questions} from './catalog.js';
import {ranks} from './history.js';

export const fallbackLab={
  source:'fixture',question:'composition',dimension:'area',secondary:'level',unit:'pct',metric:'jobs',
  grouping:'detail',order:'desc',top:'7',round:'',mode:'',count:'2',views:['horizontal','treemap','donut'],
  labels:true,legend:true,table:true,
};
export function allowedQuestions(source){return source==='published'?['composition']:Object.keys(questions);}
export function allowedCharts(config) {
  const q=questions[config.question];
  if(config.question==='geography')return q.charts.filter(key=>key==='geoRank'||key===(config.dimension==='uf'?'choropleth':'pointMap'));
  if(config.question==='cross'&&config.grouping==='summary')return ['horizontal','vertical','lollipop'];
  if(config.question==='salary'&&config.grouping==='summary')return ['histogram','box','violin','ecdf','scatter'];
  return q.charts;
}
export const metricNames={jobs:'Vagas distintas',ai:'Vagas com menção a IA',english:'Vagas com exigência de inglês',salary:'Salário mensal',pairs:'Coocorrências por vaga'};
export function allowedMetrics(config) {
  if(config.source==='published')return ['jobs'];
  if(config.question==='salary')return ['salary'];
  if(config.question==='relations')return ['pairs'];
  return ['jobs','ai','english'];
}
export function normalizeLab(config) {
  const available=allowedQuestions(config.source);
  if(!available.includes(config.question))config.question=available[0];
  const q=questions[config.question];
  const dims=config.source==='published'?['area']:q.dimensions;
  if(!dims.includes(config.dimension))config.dimension=dims[0];
  if(q.secondary&&!q.secondary.includes(config.secondary))config.secondary=q.secondary[0];
  const units=config.source==='published'?['pct']:q.unit;
  if(!units.includes(config.unit))config.unit=units[0];
  if(!allowedMetrics(config).includes(config.metric))config.metric=allowedMetrics(config)[0];
  const choices=allowedCharts(config);
  config.views=config.views.map((id,i)=>choices.includes(id)?id:choices[i%choices.length]);
}
export function ordered(rows,order='desc',limit=Infinity) {
  const value=r=>r.values.reduce((sum,v)=>sum+(v||0),0);
  return [...rows].sort((a,b)=>order==='label'?a.label.localeCompare(b.label,'pt-BR'):order==='asc'?value(a)-value(b):value(b)-value(a)).slice(0,limit);
}
export function aggregate(rows,primary,secondary,unit,labels=allValues(rows,primary),series=secondary?allValues(rows,secondary):['Total']) {
  return labels.map(label=>{
    const list=rows.filter(row=>has(row,primary,label));
    return {label,values:series.map(group=>{
      const count=secondary?list.filter(row=>has(row,secondary,group)).length:list.length;
      return unit==='pct'?count/rows.length*100:count;
    })};
  });
}
const fixedSalaryRange=[2,20]; // Milhares de reais, com 8 bins comuns às fixtures.
export function labData(c) {
  const q=c.question;
  const top=Number(c.top)||Infinity;
  if(c.source==='published')return {unit:'pct',denominator:100,population:19655,series:['Participação'],rows:ordered(published.map(r=>({label:r.label,values:[r.value]})),c.order,top)};
  const historical=q==='two'||q==='three';
  const qualifies=row=>(!c.mode||row.mode===c.mode)&&
    (c.metric!=='ai'||row.ai==='Menção')&&(c.metric!=='english'||row.english==='Exigido');
  const filtered=jobs.filter(row=>(historical||!c.round||row.round===c.round)&&qualifies(row)&&row.versions.includes(row.round+'2'));
  const core={unit:c.unit,population:filtered.length,denominator:c.unit==='pct'?100:filtered.length};
  if(!filtered.length)return {...core,rows:[],series:[]};
  if(historical) {
    const used=rounds.slice(0,q==='two'?2:3);
    const labels=allValues(filtered.filter(row=>used.some(r=>r.id===row.round)),c.dimension);
    const referenceSets=used.map(r=>snapshot(r.id,r.versions[1]).filter(qualifies));
    const rows=labels.map(label=>({label,values:referenceSets.map(rows=>{
      const count=rows.filter(r=>has(r,c.dimension,label)).length;
      return c.unit==='pct'?(rows.length?count/rows.length*100:null):count;
    })}));
    const rankArrays=used.map((_,i)=>ranks(rows.map(row=>row.values[i])));
    rows.forEach((row,i)=>row.ranks=rankArrays.map(a=>a[i]));
    return {...core,population:referenceSets.reduce((sum,x)=>sum+x.length,0),rows:ordered(rows,c.order,top),series:used.map(r=>r.name),
      rankMax:rows.length};
  }
  if(q==='salary') {
    const valid=filtered.filter(row=>row.salary!==null);
    const groups=c.grouping==='summary'?['Todas']:allValues(valid,c.dimension);
    const samples=groups.map(label=>({label,values:valid.filter(r=>label==='Todas'||has(r,c.dimension,label)).map(r=>r.salary/1000)}))
      .sort((a,b)=>c.order==='label'?a.label.localeCompare(b.label,'pt-BR'):c.order==='asc'?a.values.length-b.values.length:b.values.length-a.values.length).slice(0,top);
    const points=valid.filter(r=>(c.grouping==='summary'||samples.some(x=>has(r,c.dimension,x.label)))&&r.experience!==null)
      .map(r=>[r.salary/1000,r.experience,r.level]);
    return {...core,samples,points,range:fixedSalaryRange,rows:[],series:[],eligible:valid.length};
  }
  if(q==='relations') {
    const labels=allValues(filtered,c.dimension).sort((a,b)=>c.order==='label'?a.localeCompare(b,'pt-BR'):
      (c.order==='desc'?-1:1)*(filtered.filter(r=>has(r,c.dimension,a)).length-filtered.filter(r=>has(r,c.dimension,b)).length)).slice(0,Math.min(top,8));
    return {...core,series:labels,rows:labels.map(label=>({label,values:labels.map(other=>
      filtered.filter(r=>has(r,c.dimension,label)&&has(r,c.dimension,other)).length)}))};
  }
  const secondary=q==='cross'&&c.grouping==='detail'?c.secondary:'';
  const series=secondary?allValues(filtered,secondary):['Total'];
  const rows=aggregate(filtered,c.dimension,secondary,c.unit,undefined,series);
  return {...core,series,rows:ordered(rows,c.order,top)};
}

export function viewData(type,data) {
  if(type==='divergent')return {...data,unit:data.unit==='pct'?'pp':data.unit,series:['Variação'],rows:data.rows.map(r=>({
    label:r.label,values:[r.values.every(Number.isFinite)?r.values[1]-r.values[0]:null],
  }))};
  if(type==='bump')return {...data,unit:'rank',max:data.rankMax??data.all?.length,rows:data.rows.map(r=>({label:r.label,values:r.ranks}))};
  if(type==='sunburst')return {...data,rows:data.rows.map(r=>({...r,parts:r.values,values:[r.values.reduce((sum,x)=>sum+x,0)]}))};
  return data;
}
