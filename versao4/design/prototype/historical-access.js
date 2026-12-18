// The CDL consumes a domain contract. The local transport is active in Phase 1;
// a V4 transport can implement the same two read operations once V4 exposes them.
export function createHistoricalAccess(provider) {
  const studies=new Map();
  let catalog;
  const load=async id=>{
    if(!studies.has(id))studies.set(id,provider.getStudy(id).catch(error=>{
      studies.delete(id);
      throw error;
    }));
    return studies.get(id);
  };
  const records=(study,metricId,filter=()=>true)=>study.metrics.filter(row=>row.metric_id===metricId&&filter(row));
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
