import {allValues, jobs, regionNames} from './data.js';

const reviewRounds={alfa:'a',beta:'b'};
const fullstackTitle='Desenvolvedor Full-Stack';
const fullstackAliases=['dev fullstack','fullstack','desenvolvedor fullstack'];
export const goldHeaders=['ID','Título original','Cargo normalizado','Área','UF','Município','Senioridade','Modalidade','Setor',
  'Mês','Inglês','IA','Salário mensal (R$)','Hard skills','Soft skills'];

export function reviewFor(round,version) {
  if(!Object.hasOwn(reviewRounds,round)||!['gold-1','gold-2'].includes(version))return null;
  const fixture=reviewRounds[round];
  const fixtureVersion=fixture+version.at(-1);
  let fullstackIndex=0;
  const silver=jobs.filter(row=>row.round===fixture).map(row=>({
    ...row,
    title:row.role===fullstackTitle?fullstackAliases[fullstackIndex++%fullstackAliases.length]:row.title,
  }));
  const gold=silver.filter(row=>row.versions.includes(fixtureVersion));
  const groups=new Map();
  for(const row of gold){
    if(!groups.has(row.role))groups.set(row.role,{titles:new Set(),count:0});
    const group=groups.get(row.role);
    group.titles.add(row.title);
    group.count+=1;
  }
  const normalization=[...groups].map(([role,{titles,count}])=>[role,[...titles],count])
    .sort(([a],[b])=>a===fullstackTitle?-1:b===fullstackTitle?1:a.localeCompare(b,'pt-BR'));
  const locations=Object.entries(regionNames).sort(([a],[b])=>a.localeCompare(b)).map(([uf,name])=>[
    uf,name,gold.filter(row=>row.uf===uf).length,
  ]);
  const rows=gold.map(row=>[row.id,row.title,row.role,row.area,row.uf,row.city,row.level,row.mode,row.industry,row.month,
    row.english,row.ai,row.salary??'',row.hard.join(' | '),row.soft.join(' | ')]);
  return {silverCount:silver.length,normalization,locations,keywords:allValues(silver,'hard'),rows};
}
