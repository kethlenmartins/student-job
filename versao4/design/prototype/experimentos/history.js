import {rounds, snapshot, jobs, allValues, has} from './data.js';
import legacy from './legacy.js';

export const legacyRounds=[
  {id:'2025',name:'Pipeline Paulo · 2025',edition:'Rótulo da rodada: 2025',period:'Fevereiro de 2025 · dias exatos indisponíveis',versions:['paulo-artefato'],base:19293},
  {id:'2026',name:'Pipeline V3 · 2026',edition:'Relatório técnico de 2026',period:'Julho de 2026 · dias exatos indisponíveis',versions:['v3-relatorio'],base:15514},
];

export const sections={
  panorama:['Panorama comparativo',null,'count'],
  areas:['Áreas de atuação','area','pct'],
  cargos:['Cargos normalizados','role','pct'],
  senioridade:['Senioridade','level','pct'],
  hard:['Hard skills','hard','pct'],
  soft:['Soft skills','soft','pct'],
  ingles:['Inglês','english','pct'],
  ia:['Inteligência artificial','ai','pct'],
  remuneracao:['Remuneração','level','salary'],
  geografia:['Geografia','uf','pct'],
  modalidade:['Modalidade','mode','pct'],
  industrias:['Indústrias','industry','pct'],
};
export const comparisonStatuses = ['Comparável','Comparável com ressalvas','Não comparável','Pendente de avaliação'];
const [comparable,caveat,blocked,pending]=comparisonStatuses;
const archivalStatus={
  panorama:[blocked,'Coletas e triagens diferentes. O volume de registros processados não mede expansão ou retração do mercado.'],
  areas:[pending,'A atribuição de áreas e regras de prioridades precisam de reconciliação entre pipelines.'],
  cargos:[pending,'Não há série legada publicada de cargos normalizados com chaves e taxonomia equivalentes.'],
  senioridade:[pending,'A cobertura de identificação mudou. O relatório traz a categoria n/f explicitamente.'],
  hard:[caveat,'A lista comparativa usa 134 skills em comum. Busca textual e cobertura de descrições impõem ressalvas.'],
  soft:[pending,'Método de extração, sinônimos e amostra precisam de validação em conjunto.'],
  ingles:[pending,'Os artefatos não estabelecem uma definição comum e denominadores auditáveis para exigência. A linha histórica publicada é de idioma.'],
  ia:[pending,'Foco em IA e detecção de menções precisam de definições harmonizadas; as bases legadas por área não foram auditadas.'],
  remuneracao:[blocked,'Problemas de parsing, baixa cobertura e uso de pontos médios em 2026 impedem comparação salarial.'],
  geografia:[blocked,'Melhor cobertura de localização em 2026 e separação de UF e remoto impedem comparação direta.'],
  modalidade:[blocked,'A categoria remota de 2025 incluía parte das vagas híbridas e os pipelines detectam modalidade de formas diferentes.'],
  industrias:[pending,'A série legada por indústria não foi publicada no artefato.'],
};
const hypotheticalStatus={
  remuneracao:[caveat,'Médias entre salários simulados informados. A cobertura exclui valores nulos.'],
  industrias:[pending,'Cenário de teste com classificação de indústria ainda em avaliação.'],
};
export const allowsChange=status=>status===comparable||status===caveat;
export function delta(reference,comparison,status) {
  if(!allowsChange(status)||!Number.isFinite(reference)||!Number.isFinite(comparison))return [null,null];
  const absolute=comparison-reference;
  return [absolute,reference===0?null:absolute/reference*100];
}
export function ranks(values) {
  const valid=values.filter(Number.isFinite);
  return values.map(v=>Number.isFinite(v)?1+valid.filter(other=>other>v).length:null);
}
export function describeAvailability(value,available) {
  return Number.isFinite(value)?'Observado':available?'Sem observação':'Indisponível';
}

function publicationHistory(key,context,filter) {
  const [, ,unit]=sections[key];
  const snapshots=context.snapshots;
  const comparableMetric=['panorama','areas','soft','ingles'].includes(key);
  const sameSchema=snapshots.every(item=>item.schema===snapshots[0].schema);
  const permitted=sameSchema&&comparableMetric&&snapshots.every(item=>item.synthetic);
  const status=permitted?comparable:sameSchema?pending:blocked;
  const reason=permitted?'Comparação entre versões hipotéticas com a mesma metodologia demonstrativa.':
    sameSchema?'Este indicador não tem comparabilidade estabelecida nas versões selecionadas.':'As versões selecionadas pertencem a bases metodológicas diferentes.';
  const seriesFor=item=>{
    if(key==='panorama')return [['Vagas analisadas',item.population]];
    if(key==='areas')return item.areas.map(a=>[a.nome,a.pct]);
    if(key==='soft')return (item.softMarket||[]).map(row=>[row.n,row.p]);
    if(key==='ingles')return item.englishLevels||[];
    return [];
  };
  const values=snapshots.map(item=>new Map(seriesFor(item)));
  const labels=[...new Set(values.flatMap(map=>[...map.keys()]))];
  const all=labels.map(label=>({label,values:values.map(map=>map.get(label)??null),status,reason}));
  const positions=values.map((_,i)=>ranks(all.map(row=>row.values[i])));
  all.forEach((row,i)=>row.ranks=positions.map(rank=>rank[i]));
  return {unit,rows:filter?all.filter(row=>row.label===filter):all,all,
    series:snapshots.map((item,i)=>item.edition+' · '+context.versions[i]),bases:snapshots.map(item=>item.population),
    coverage:snapshots.map(()=>null),status,reason};
}

export function historicalData(key,context,filter='') {
  if(context.source==='publication')return publicationHistory(key,context,filter);
  const [,dimension,unit]=sections[key];
  if(context.source==='legacy') {
    const order=context.rounds.map(id=>id==='2025'?1:2);
    const rows=(legacy[key]||[]).filter(([label,ref,cmp])=>label&&!(!Number.isFinite(ref)&&!Number.isFinite(cmp)))
      .filter(([label])=>key!=='ingles'||label==='Inglês')
      .map(row=>({label:row[0],values:order.map(index=>row[index]),
        status:key==='hard'&&row[0].startsWith('R (')?blocked:archivalStatus[key][0],
        reason:key==='hard'&&row[0].startsWith('R (')?'Artefato de expressão regular em 2025. Variação bloqueada.':archivalStatus[key][1]}));
    return {unit,rows:filter?rows.filter(row=>row.label===filter):rows,all:rows,
      series:context.rounds.map(id=>legacyRounds.find(r=>r.id===id).name),
      bases:context.rounds.map(id=>legacyRounds.find(r=>r.id===id).base),
      coverage:context.rounds.map(()=>null),status:archivalStatus[key][0],reason:archivalStatus[key][1]};
  }
  // context.sets permite comparar linhas fornecidas (por exemplo, a versão candidata já curada) em vez das fixtures globais.
  const sets=context.sets??context.rounds.map((id,i)=>snapshot(id,context.versions[i]).filter(row=>!context.periods?.[i]||row.month===context.periods[i]));
  let [status,reason]=hypotheticalStatus[key]||[comparable,'Definição estável dentro das fixtures. O resultado é apenas um cenário de validação.'];
  if(allowsChange(status)&&new Set(context.periods||[]).size>1) {
    status=caveat;reason+=' Os recortes mensais selecionados não são iguais.';
  }
  let labels=dimension?allValues(context.sets?[...jobs,...context.sets.flat()]:jobs,dimension):['Vagas simuladas'];
  if(key==='ingles')labels=['Exigido'];
  if(key==='ia')labels=['Menção'];
  const coverage=sets.map(rows=>key==='remuneracao'?rows.filter(r=>r.salary!==null).length:rows.length);
  const all=labels.map(label=>{
    const valid=sets.map(list=>{
      const rows=dimension?list.filter(row=>has(row,dimension,label)):list;
      return key==='remuneracao'?rows.filter(row=>row.salary!==null):rows;
    });
    return {label,values:valid.map((rows,i)=>unit==='salary'?(rows.length?rows.reduce((s,r)=>s+r.salary,0)/rows.length/1000:null):
      unit==='pct'?(sets[i].length?rows.length/sets[i].length*100:null):rows.length),status,reason,
      denominators:unit==='salary'?valid.map(rows=>rows.length):sets.map(rows=>rows.length)};
  });
  const ranksByRound=context.rounds.map((_,i)=>ranks(all.map(r=>r.values[i])));
  all.forEach((row,i)=>row.ranks=ranksByRound.map(column=>column[i]));
  return {unit,rows:filter?all.filter(row=>row.label===filter):all,all,series:context.seriesNames??context.rounds.map(id=>rounds.find(r=>r.id===id).name),
    bases:sets.map(rows=>rows.length),coverage,status,reason};
}
