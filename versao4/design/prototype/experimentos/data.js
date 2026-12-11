import {areas} from '../fontes.js';
import {titulos} from '../fixtures.js';

export const rounds = [
  {id:'a',name:'Rodada Alfa',edition:'Edição Alfa',period:'Janeiro a março · ciclo hipotético 1',versions:['a1','a2']},
  {id:'b',name:'Rodada Beta',edition:'Edição Beta',period:'Janeiro a março · ciclo hipotético 2',versions:['b1','b2']},
  {id:'c',name:'Rodada Gama',edition:'Edição Gama',period:'Janeiro a março · ciclo hipotético 3',versions:['c1','c2']},
  {id:'d',name:'Rodada Delta',edition:'Edição Delta',period:'Janeiro a março · ciclo hipotético 4',versions:['d1','d2']},
];
export const cities = {
  SP:['São Paulo','Campinas'],RJ:['Rio de Janeiro','Niterói'],MG:['Belo Horizonte','Uberlândia'],
  PR:['Curitiba','Londrina'],SC:['Florianópolis','Joinville'],RS:['Porto Alegre','Caxias do Sul'],
  BA:['Salvador','Feira de Santana'],PE:['Recife','Caruaru'],DF:['Brasília'],CE:['Fortaleza','Sobral'],
};
export const regionNames={SP:'São Paulo',RJ:'Rio de Janeiro',MG:'Minas Gerais',PR:'Paraná',SC:'Santa Catarina',RS:'Rio Grande do Sul',BA:'Bahia',PE:'Pernambuco',DF:'Distrito Federal',CE:'Ceará'};
export const levels=['Júnior','Pleno/Sênior','Liderança','Não informado'];
export const dimensions = {
  area:'Área',role:'Cargo normalizado',title:'Título original',level:'Senioridade',hard:'Hard skill',soft:'Soft skill',
  category:'Categoria de competência',uf:'Estado',city:'Cidade',mode:'Modalidade',industry:'Indústria',
  english:'Inglês',ai:'IA',band:'Faixa salarial',month:'Período',
};
const industries=['Finanças','Varejo','Saúde','Indústria','Logística','Agronegócio','Educação','Setor público'];
export const bands=['Até R$ 5 mil','R$ 5–10 mil','Acima de R$ 10 mil','Não informado'];
const tools=new Set(['Git','AWS','React','Docker','Power BI','Excel','Cypress','Jira','Linux']);
const languages=new Set(['Python','SQL','JavaScript','Java','HTML/CSS']);
const category = text => languages.has(text)?'Linguagens':tools.has(text)?'Sistemas e ferramentas':'Conceitos e técnicas';
function generate(round,index,scenario=null) {
  const next=round.versions[1];
  return Array.from({length:210+index*30},(_,i)=>{
    const a=scenario?.area(i)??areas[(i*11+Math.floor(i/(11+index))*index)%areas.length];
    const role=titulos[a.id][(Math.floor(i/7)+index)%titulos[a.id].length];
    const level=levels[(i*13+Math.floor(i/17)+index)%4];
    const uf=Object.keys(cities)[(i*7+Math.floor(i/18)+index)%10];
    const salary=i%6===0?null:Math.round((2300+(i*449)%10600+levels.indexOf(level)*1450+index*300)/100)*100;
    const hard=role.hard.filter((_,j)=>(i+j*3+index)%5!==0);
    const soft=role.soft.filter((_,j)=>(i+j+index)%6!==0);
    return {id:round.id+'-'+i,round:round.id,edition:round.edition,period:round.period,source:'Sintético',
      versions:i%9===0?[next]:round.versions, month:['Janeiro','Fevereiro','Março'][Math.floor(i/5)%3],
      area:a.nome,role:role.nome,title:role.variantes[i%role.variantes.length],level,uf,
      city:cities[uf][Math.floor(i/7)%cities[uf].length],mode:['Presencial','Híbrido','Remoto'][(i+Math.floor(i/13))%3],
      industry:industries[(i*3+Math.floor(i/7))%industries.length],english:(scenario?scenario.english(i):i%7<2)?'Exigido':'Sem marcador',
      ai:(scenario?scenario.ai(i):(i+index)%9<3)?'Menção':'Sem marcador',salary,band:salary===null?bands[3]:salary<=5000?bands[0]:salary<=10000?bands[1]:bands[2],
      experience:level==='Júnior'?i%3:level==='Pleno/Sênior'?3+i%5:level==='Liderança'?7+i%7:null,
      hard,soft,category:[...new Set([...hard.map(category),...(soft.length?['Comportamentais']:[])])],
    };
  });
}
// Delta usa o mesmo gerador e a mesma metodologia das demais rodadas; apenas inclina a composição
// (mais Dados e IA, menos Desenvolvimento) para que comparações entre rodadas mostrem variação.
const deltaPool=areas.flatMap(area=>Array({dev:10,infra:14,dados:20,projetos:14,testes:14,seg:14,auto:14}[area.id]).fill(area));
const scenarios={d:{
  area:i=>deltaPool[(i*37+39+Math.floor(i/29))%deltaPool.length],
  english:i=>(i*17+69)%100<42,
  ai:i=>(i*29+57)%100<46,
}};
export const jobs=rounds.flatMap((round,index)=>generate(round,index,scenarios[round.id]??null));
export const snapshot=(round,version)=>jobs.filter(row=>row.round===round&&row.versions.includes(version));
export const allValues=(rows,key)=>[...new Set(rows.flatMap(row=>row[key]??[]))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR'));
export const has=(row,key,value)=>Array.isArray(row[key])?row[key].includes(value):row[key]===value;
export const published=areas.map(a=>({label:a.nome,value:a.pct}));
export const format=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format;
export const short=text=>text.length>21?text.slice(0,20)+'…':text;
export const escape=text=>String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

// Independent fixtures for the integrated history and its visualization lab.
export const historicalRounds=Array.from({length:12},(_,i)=>({
  id:'h'+(i+1),name:'R'+(i+1),edition:'Edição hipotética '+(i+1),
  period:'Janeiro a março · ciclo hipotético '+(i+1),versions:['h'+(i+1)+'-gold-1','h'+(i+1)+'-gold-2'],
  method:i===6?'B':'A',
}));
export const historicalJobs=historicalRounds.flatMap((round,index)=>{
  const cycle=Math.min(index,6);
  const weights={dev:34-2*cycle,infra:18,dados:10+3*cycle,projetos:15-cycle,testes:8,seg:8,auto:7};
  const pool=areas.flatMap(area=>Array(weights[area.id]).fill(area));
  return generate(round,index,{
    area:i=>pool[(i*37+index*13+Math.floor(i/29))%pool.length],
    english:i=>(i*17+index*23)%100<11+cycle*3,
    ai:i=>(i*29+index*19)%100<12+cycle*8,
  });
});
const systems=new Set(['AWS','Linux','Azure','Kubernetes','GCP']);
export const historySalaryBand=salary=>salary===null?'Não informado':salary<=2000?'Até R$ 2 mil':
  salary<=5000?'R$ 2–5 mil':salary<=10000?'R$ 5–10 mil':salary<=30000?'R$ 10–30 mil':'Acima de R$ 30 mil';
export const skillCategory=skill=>systems.has(skill)?'Sistemas':tools.has(skill)?'Ferramentas':category(skill);
