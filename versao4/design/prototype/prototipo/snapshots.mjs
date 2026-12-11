import {areas, salarios} from '../fontes.js';
import {sectors,softMarket,hardMarket,englishLevels,aiSalary,aiByArea2026} from '../mercado.js';
import {jobs} from '../experimentos/data.js';
import legacy from '../experimentos/legacy.js';

function simulations() {
  return Object.fromEntries(areas.map(a=>{
    const samples=jobs.filter(row=>row.area===a.nome&&row.salary!==null);
    const groups=['Sem marcador','Menção'].map(marker=>samples.filter(row=>row.ai===marker));
    const bounds=[0,2000,5000,10000,30000,Infinity];
    const rows=aiSalary.map(([label],i)=>[label,...groups.map(group=>group.length?
      100*group.filter(row=>row.salary>bounds[i]&&row.salary<=bounds[i+1]).length/group.length:null)]);
    return [a.id,{counts:groups.map(group=>group.length),rows}];
  }));
}

const baseline={
  schema:'inteli-publicado-2026', synthetic:false, edition:'2026', period:'Abril a junho de 2025',
  source:'Índice de Vagas · Inteli', collected:'72,7 mil', population:19655,
  areas,salarios,sectors,softMarket,hardMarket,englishLevels,aiSalary,aiByArea2026,salarySimulation:simulations(),
};
const legacyByArea=Object.fromEntries(legacy.areas.map(([label,share])=>[label,share]));
const archived={
  schema:'legado-v3', synthetic:false, edition:'2025 · legado', period:'Fevereiro de 2025', source:'Pipeline Paulo · relatório V3',
  collected:null,population:19293,
  areas:areas.map(a=>({id:a.id,nome:a.nome,pct:legacyByArea[a.nome]??legacyByArea['Automação de Processos']})),
};
const contexts=[
  ['alfa','Alfa','Janeiro a março · ciclo hipotético 1',[-1,1,0,0,0,0,0],[0,0,0],0],
  ['beta','Beta','Janeiro a março · ciclo hipotético 2',[1,-1,0.7,-0.7,0,0,0],[0.5,-0.3,0],0.7],
];
const versions={
  'legado-2025':{'v3-arquivo':archived},
  'estudo-2026':{'2026-publicado':baseline},
};

for(const [id,edition,period,shifts,englishShifts,softShift] of contexts){
  versions[id]={};
  for(const revision of [1,2]){
    const extra=revision===2?.2:0;
    versions[id]['gold-'+revision]={
      ...baseline,
      schema:'publicacao-hipotetica-v1', synthetic:true, edition, period, source:'Simulação de publicação · CDL',
      collected:id==='alfa'?'74,2 mil':'75,1 mil', population:(id==='alfa'?20000:21000)+(revision===2?200:0),
      areas:areas.map((a,i)=>({...a,pct:Math.round((a.pct+shifts[i]+(i===0?extra:i===1?-extra:0))*10)/10})),
      aiByArea2026:Object.fromEntries(Object.entries(aiByArea2026).map(([key,n],i)=>[key,Math.round((n+shifts[i])*10)/10])),
      englishLevels:englishLevels.map(([name,n],i)=>[name,n+englishShifts[i]+(i===0?extra:0)]),
      softMarket:softMarket.map((row,i)=>i===0?{...row,p:row.p+softShift}:row),
    };
  }
}
process.stdout.write(JSON.stringify(versions));
