import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHistoricalAccess} from '../historical-access.js';

const studies=JSON.parse(readFileSync(new URL('../prototipo/historical-products.json',import.meta.url))) .studies;
const access=createHistoricalAccess({listResearches:async()=>[],getStudy:async id=>structuredClone(studies[id])});
for(const [id,study] of Object.entries(studies)){
  const all=await access.getCompetencies(id);
  assert.equal(all.population,study.context.population);
  assert.equal(all.skills.length,134);
  const python=study.metrics.find(row=>row.metric_id==='SKILL-02'&&row.dimensions.column==='sk_python');
  const browser=all.skills.find(row=>row.skill.column==='sk_python');
  assert.deepEqual([browser.numerator,browser.denominator,browser.value],[python.numerator,python.denominator,python.value]);
  const ai=await access.getAiIndicator(id);
  const pythonAi=study.metrics.find(row=>row.metric_id==='AI-01');
  assert.deepEqual([ai.numerator,ai.denominator,ai.value],[pythonAi.numerator,pythonAi.denominator,pythonAi.value]);
  const profiles=await access.getObservedProfiles(id);
  assert(profiles.length>30);
  const first=await access.getObservedProfile(id,profiles[0].title,profiles[0].area_id);
  assert.equal(first.population,profiles[0].count);
  assert.equal(first.seniority.reduce((sum,[,n])=>sum+n,0),first.population);
  const filtered=await access.getCompetencies(id,{area_id:profiles[0].area_id,title:profiles[0].title,ai:'1'});
  assert(filtered.population<=first.population);
  assert(filtered.skills.every(row=>row.denominator<=filtered.population&&row.numerator<=row.denominator));
  const low=profiles.find(row=>row.count<5);
  assert(low&&low.support==='low');
  const empty=await access.getCompetencies(id,{title:'__título inexistente__'});
  assert.equal(empty.population,0);
  assert.equal(empty.skills[0].availability,'unavailable');
  assert.equal(empty.skills[0].value,null);
}
console.log('Competências históricas: três pesquisas, rankings, IA, filtros e perfis reconciliados.');
