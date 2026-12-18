// The CDL consumes one study contract. The local provider remains the active transport.
export function createHistoricalAccess(provider) {
  const studies=new Map();
  let catalog;
  const load=async id=>{
    if(!studies.has(id))studies.set(id,provider.getStudy(id).then(study=>{
      if(study.cohorts&&study.skill_catalog){
        const columns=study.skill_catalog.map(skill=>skill.column);
        study.cohorts=study.cohorts.map(([area_id,seniority,title,ai,count,positive,invalid])=>({
          area_id,seniority,title,ai,count,
          skills:Object.fromEntries(positive.map(([index,n])=>[columns[index],n])),
          invalid:Object.fromEntries(invalid.map(([index,n])=>[columns[index],n]))
        }));
      }
      return study;
    }).catch(error=>{
      studies.delete(id);
      throw error;
    }));
    return studies.get(id);
  };
  const records=(study,metricId,filter=()=>true)=>study.metrics.filter(row=>row.metric_id===metricId&&filter(row));
  const matching=(study,filter={})=>(study.cohorts||[]).filter(row=>(!filter.area_id||row.area_id===filter.area_id)&&
    (!filter.seniority||row.seniority===filter.seniority)&&(!filter.title||row.title===filter.title)&&
    (filter.ai==null||row.ai===String(filter.ai)));
  const total=rows=>rows.reduce((sum,row)=>sum+row.count,0);
  const indicator=(study,id,numerator,denominator,population,dimensions={})=>({
    research_id:study.context.id,dataset_version_id:study.context.dataset_version_id,metric_id:id,
    methodology_version:'historical-scp03-mentions-v1',value:denominator?+(numerator/denominator*100).toFixed(6):null,
    unit:'percent',numerator,denominator,population,coverage:population?denominator/population:null,
    availability:denominator?'available':'unavailable',comparability:'not_comparable',dimensions,
    provenance:{sha256:study.context.sha256,file:study.context.filename,snapshot:study.context.snapshot}
  });
  return {
    async listResearches() {
      if(!catalog)catalog=provider.listResearches().catch(error=>{catalog=null;throw error;});
      return catalog;
    },
    async getResearchContext(id) {return (await load(id)).context;},
    async getStudyOverview(id) {
      const study=await load(id);
      return {context:study.context,population:records(study,'MKT-01')[0],coverage:records(study,'COV-01')};
    },
    async getAreaDistribution(id) {return records(await load(id),'AREA-02');},
    async getSeniorityDistribution(id,areaId=null) {
      return records(await load(id),areaId?'AREA-03':'LEVEL-01',row=>!areaId||row.dimensions.area_id===areaId);
    },
    async getSeniorityByArea(id) {return records(await load(id),'AREA-03');},
    async getAreaDetail(id,areaId) {
      const study=await load(id);
      const area=records(study,'AREA-02',row=>row.dimensions.area_id===areaId)[0];
      return area?{context:study.context,area,seniority:records(study,'AREA-03',row=>row.dimensions.area_id===areaId),
        titles:records(study,'TITLE-01',row=>row.dimensions.area_id===areaId)}:null;
    },
    async getJobTitleRanking(id,areaId) {return records(await load(id),'TITLE-01',row=>row.dimensions.area_id===areaId);},
    async getSkillCatalog(id) {return (await load(id)).skill_catalog||[];},
    async getCompetencies(id,filter={}) {
      const study=await load(id),rows=matching(study,filter),population=total(rows);
      const counts=Object.create(null),invalid=Object.create(null);
      for(const row of rows){
        for(const [column,count] of Object.entries(row.skills))counts[column]=(counts[column]||0)+count;
        for(const [column,count] of Object.entries(row.invalid))invalid[column]=(invalid[column]||0)+count;
      }
      const skills=(study.skill_catalog||[]).filter(skill=>(!filter.kind||skill.kind===filter.kind)&&
        (!filter.category||skill.category===filter.category)).map(skill=>{
        const numerator=counts[skill.column]||0;
        const result=indicator(study,'SKILL-02',numerator,population-(invalid[skill.column]||0),population,
          {skill_id:skill.id,column:skill.column,kind:skill.kind,category:skill.category,...filter});
        return {...result,skill,count:numerator};
      });
      return {context:study.context,population,skills:skills.sort((a,b)=>b.count-a.count||a.skill.name.localeCompare(b.skill.name,'pt-BR'))};
    },
    async getAiIndicator(id,filter={}) {
      const study=await load(id),rows=matching(study,filter),population=total(rows);
      return indicator(study,'AI-01',total(rows.filter(row=>row.ai==='1')),
        total(rows.filter(row=>row.ai!==null)),population,filter);
    },
    async getObservedProfiles(id,filter={},minimum=5) {
      const study=await load(id),rows=matching(study,filter),groups=new Map();
      const population=total(rows),titleCoverage=population?total(rows.filter(row=>row.title))/population:null;
      for(const row of rows)if(row.title){
        const key=row.area_id+'\u0000'+row.title;
        if(!groups.has(key))groups.set(key,{title:row.title,area_id:row.area_id,count:0});
        groups.get(key).count+=row.count;
      }
      return [...groups.values()].sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title,'pt-BR'))
        .map(group=>({...group,research_id:id,dataset_version_id:study.context.dataset_version_id,
          methodology_version:'historical-scp03-observed-title-v1',numerator:group.count,denominator:population,
          population,coverage:titleCoverage,availability:'available',
          provenance:{sha256:study.context.sha256,file:study.context.filename,snapshot:study.context.snapshot},
          support:group.count>=minimum?'sufficient':'low'}));
    },
    async getObservedProfile(id,title,areaId,filter={}) {
      const selection={...filter,title,area_id:areaId};
      const study=await load(id),rows=matching(study,selection),population=total(rows);
      if(!population)return null;
      const seniority=Object.entries(rows.reduce((out,row)=>(out[row.seniority]=(out[row.seniority]||0)+row.count,out),{}));
      const areaNames=new Map(records(study,'AREA-02').map(row=>[row.dimensions.area_id,row.dimensions.area]));
      const areas=Object.entries(rows.reduce((out,row)=>(out[row.area_id||'Não informado']=(out[row.area_id||'Não informado']||0)+row.count,out),{}))
        .map(([area,count])=>[areaNames.get(area)||area,count]);
      const skills=await this.getCompetencies(id,selection);
      return {title,area_id:areaId,population,areas,seniority,
        research_id:id,dataset_version_id:study.context.dataset_version_id,
        methodology_version:'historical-scp03-observed-title-v1',numerator:population,denominator:population,
        availability:'available',provenance:{sha256:study.context.sha256,file:study.context.filename,snapshot:study.context.snapshot},
        hard:skills.skills.filter(row=>row.skill.kind==='hard skill').slice(0,10),
        soft:skills.skills.filter(row=>row.skill.kind==='soft skill').slice(0,10),
        ai:await this.getAiIndicator(id,selection),
        coverage:{area:total(rows.filter(row=>row.area_id!==null))/population,
          seniority:total(rows.filter(row=>row.seniority!=='Não informado'))/population},
        support:population>=5?'sufficient':'low'};
    },
  };
}

async function get(url) {
  const response=await fetch(url,{credentials:'same-origin'});
  let payload;
  try {payload=await response.json();} catch {throw new Error('Resposta histórica inválida.');}
  if(!response.ok)throw new Error(payload.error||'Não foi possível carregar a pesquisa histórica.');
  if(!payload.data)throw new Error('Resposta histórica sem dados.');
  return payload.data;
}

export const localHistoricalProvider={
  listResearches:()=>get('/cdl/api/cdl/historical/researches'),
  getStudy:id=>get('/cdl/api/cdl/historical/study?research_id='+encodeURIComponent(id)),
};
