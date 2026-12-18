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
  const withoutAi=filter=>{const copy={...filter};delete copy.ai;return copy;};
  const flagCount=(row,column)=>column==='IA'?row.ai==='1'?row.count:0:row.skills[column]||0;
  const flagValid=(row,column)=>column==='IA'?row.ai!==null?row.count:0:row.count-(row.invalid[column]||0);
  const keyFor=(row,dimension)=>dimension==='area'?row.area_id||'Não informado':
    dimension==='seniority'?row.seniority:dimension==='title'?JSON.stringify([row.area_id,row.title]):
    JSON.stringify([row.area_id,row.seniority]);
  const breakdown=(study,filter,dimension,column)=>{
    const groups=new Map(),population=total(matching(study,filter));
    for(const row of matching(study,filter)){
      if(dimension==='title'&&!row.title)continue;
      const key=keyFor(row,dimension);
      if(!groups.has(key))groups.set(key,{population:0,numerator:0,denominator:0,
        area_id:row.area_id,seniority:row.seniority,title:row.title});
      const group=groups.get(key);
      group.population+=row.count;
      group.numerator+=flagCount(row,column);
      group.denominator+=flagValid(row,column);
    }
    const areaNames=new Map(records(study,'AREA-02').map(row=>[row.dimensions.area_id,row.dimensions.area]));
    return [...groups.values()].map(group=>({...group,...indicator(study,column==='IA'?'AI-01':'LANG-01',
      group.numerator,group.denominator,group.population,
      {area_id:group.area_id,seniority:group.seniority,title:group.title,column}),
      area:areaNames.get(group.area_id)||'Não informado',population_in_filter:population}));
  };
  const association=(study,filter)=>{
    const rows=matching(study,withoutAi(filter)).filter(row=>row.ai!==null);
    const skills=study.skill_catalog||[];
    const groups=new Map([['0',{positive:Object.create(null),invalid:Object.create(null)}],
      ['1',{positive:Object.create(null),invalid:Object.create(null)}]]),populations={'0':0,'1':0};
    for(const row of rows){
      const group=groups.get(row.ai);populations[row.ai]+=row.count;
      for(const [column,count] of Object.entries(row.skills))group.positive[column]=(group.positive[column]||0)+count;
      for(const [column,count] of Object.entries(row.invalid))group.invalid[column]=(group.invalid[column]||0)+count;
    }
    return skills.map(skill=>{
      const yes={positive:groups.get('1').positive[skill.column]||0,
        valid:populations['1']-(groups.get('1').invalid[skill.column]||0)};
      const no={positive:groups.get('0').positive[skill.column]||0,
        valid:populations['0']-(groups.get('0').invalid[skill.column]||0)};
      const pYes=yes.valid?yes.positive/yes.valid:null,pNo=no.valid?no.positive/no.valid:null;
      const a=yes.positive,b=yes.valid-a,c=no.positive,d=no.valid-c,n=a+b+c+d;
      const expected=[(a+b)*(a+c),(a+b)*(b+d),(c+d)*(a+c),(c+d)*(b+d)].map(x=>n?x/n:0);
      const chiSquare=expected.every(x=>x>=5)?[a,b,c,d].reduce((sum,observed,i)=>sum+(observed-expected[i])**2/expected[i],0):null;
      return {skill,with_ai:indicator(study,'SKILL-02',a,yes.valid,populations['1'],{ai:'1',skill_id:skill.id}),
        without_ai:indicator(study,'SKILL-02',c,no.valid,populations['0'],{ai:'0',skill_id:skill.id}),
        difference_pp:pYes===null||pNo===null?null:+((pYes-pNo)*100).toFixed(6),
        lift:pYes===null||pNo===null||!pNo?null:+(pYes/pNo).toFixed(6),
        chi_square:chiSquare,cramers_v:chiSquare===null||!n?null:Math.sqrt(chiSquare/n),
        population:n,methodology_version:'historical-scp03-association-v1',
        availability:pYes===null||pNo===null?'unavailable':'available',
        assumptions:'Pearson 2×2 apenas se todas as frequências esperadas forem ≥ 5; associação descritiva, sem causalidade.'};
    });
  };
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
    async getAiAnalysis(id,filter={}) {
      const study=await load(id),base=withoutAi(filter),rows=matching(study,base);
      const valid=total(rows.filter(row=>row.ai!==null)),positive=total(rows.filter(row=>row.ai==='1'));
      const byArea=breakdown(study,base,'area','IA');
      return {context:study.context,overall:indicator(study,'AI-01',positive,valid,total(rows),base),
        selected_ai:filter.ai??null,by_area:byArea.map(row=>({...row,share_of_ai:positive?row.numerator/positive*100:null,
          share_denominator:positive})),
        by_seniority:breakdown(study,base,'seniority','IA'),
        by_area_seniority:breakdown(study,base,'area_seniority','IA'),
        by_title:breakdown(study,base,'title','IA').sort((a,b)=>b.value-a.value||b.population-a.population),
        associations:association(study,base)};
    },
    async getLanguageAnalysis(id,filter={}) {
      const study=await load(id),languages=(study.skill_catalog||[]).filter(skill=>skill.category==='idioma');
      const base=withoutAi(filter),rows=matching(study,base),population=total(rows);
      const totals=languages.map(skill=>{
        const numerator=rows.reduce((sum,row)=>sum+flagCount(row,skill.column),0);
        const denominator=rows.reduce((sum,row)=>sum+flagValid(row,skill.column),0);
        return {...indicator(study,'LANG-01',numerator,denominator,population,{column:skill.column,...base}),skill};
      }).sort((a,b)=>b.numerator-a.numerator||a.skill.name.localeCompare(b.skill.name,'pt-BR'));
      return {context:study.context,languages:totals,
        languages_by_ai:association(study,base).filter(row=>row.skill.category==='idioma'),
        english:{by_area:breakdown(study,base,'area','sk_ingles'),
          by_seniority:breakdown(study,base,'seniority','sk_ingles'),
          by_area_seniority:breakdown(study,base,'area_seniority','sk_ingles'),
          by_title:breakdown(study,base,'title','sk_ingles')},
        english_by_ai:['0','1'].map(ai=>{
          const group=rows.filter(row=>row.ai===ai),n=total(group);
          return {...indicator(study,'LANG-01',group.reduce((sum,row)=>sum+flagCount(row,'sk_ingles'),0),
            group.reduce((sum,row)=>sum+flagValid(row,'sk_ingles'),0),n,{column:'sk_ingles',ai}),ai};
        })};
    },
    async getSalaryAnalysis(id,filter={}) {
      const study=await load(id),allRows=matching(study,filter),population=total(allRows);
      const source=study.salary;
      if(!source)return {availability:'unavailable',reason:'Produto salarial ausente.',population};
      const rows=source.cohorts.filter(([area,level,title,ai])=>(!filter.area_id||area===filter.area_id)&&
        (!filter.seniority||level===filter.seniority)&&(!filter.title||title===filter.title)&&
        (filter.ai==null||ai===String(filter.ai)));
      const valid=rows.reduce((sum,row)=>sum+row[5],0);
      const areaNames=new Map(records(study,'AREA-02').map(row=>[row.dimensions.area_id,row.dimensions.area]));
      const make=(dimension)=>{
        const groups=new Map();
        const keyForSalary=(area,level)=>dimension==='area'?area:dimension==='seniority'?level:JSON.stringify([area,level]);
        for(const row of allRows){
          const key=keyForSalary(row.area_id,row.seniority);
          if(!groups.has(key))groups.set(key,{area_id:row.area_id,seniority:row.seniority,
            population:0,count:0,bands:Object.create(null)});
          groups.get(key).population+=row.count;
        }
        for(const [area,level,title,ai,band,count] of rows){
          const key=keyForSalary(area,level);
          const group=groups.get(key);group.count+=count;group.bands[band]=(group.bands[band]||0)+count;
        }
        return [...groups.values()].map(row=>({...row,area:areaNames.get(row.area_id)||'Não informado'}))
          .sort((a,b)=>b.count-a.count);
      };
      return {context:study.context,source:source.source,unit:source.unit,population,
        related_sources:source.related_sources||[],
        coverage:{...indicator(study,'SAL-COV-01',valid,population,population,filter),
          methodology_version:'historical-scp03-salary-band-v1'},
        bands:source.bands.map(band=>({band,count:rows.reduce((sum,row)=>sum+(row[4]===band?row[5]:0),0),
          denominator:valid,share:valid?rows.reduce((sum,row)=>sum+(row[4]===band?row[5]:0),0)/valid*100:null})),
        by_area:make('area'),by_seniority:make('seniority'),by_area_seniority:make('area_seniority'),
        invalid_global:source.invalid,missing_global:source.missing,
        availability:valid?'available':'unavailable',
        reason:valid?null:'Nenhuma faixa salarial válida na Gold histórica deste recorte.'};
    },
    async getSectorFeasibility(id) {
      const study=await load(id);
      return {research_id:id,dataset_version_id:study.context.dataset_version_id,
        sources:study.salary?.related_sources||[],availability:'unavailable',
        reason:'Empresa existe em fontes anteriores, mas a Gold não preserva essa coluna nem chave de junção; o acervo não contém setor classificado.'};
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
