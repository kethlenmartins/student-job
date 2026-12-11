import assert from 'node:assert/strict';
import {indicators, historyDataset, renderHistoricalChart} from '../integrated-history.js';
import {historicalRounds} from '../data.js';

const ids=historicalRounds.map(r=>r.id);
const options={source:'stress',rounds:ids,gold:'2'};
for(const [metric,[,views]] of Object.entries(indicators)){
  const spec={metric,area:metric==='grafo'?'Dados e Inteligência Artificial':undefined};
  const data=historyDataset(spec,options);
  assert.equal(data.columns.length,12);
  assert.ok(data.rows.length);
  assert.ok(data.rows.every(r=>r.cells.every(c=>c.value===null||Number.isFinite(c.value))));
  assert.ok(data.rows.some(r=>r.cells[8].status==='Indisponível'));
  views.forEach(view=>{
    const html=renderHistoricalChart(view,data);
    assert.doesNotMatch(html,/NaN|Infinity/);
    assert.ok(html.length>200);
  });
  const archive=historyDataset(spec,{source:'real',rounds:['2025','2026']});
  views.forEach(view=>assert.doesNotThrow(()=>renderHistoricalChart(view,archive)));
}
const market=historyDataset({metric:'areas'},options);
const area=historyDataset({metric:'areas',area:'Dados e Inteligência Artificial'},options);
assert.equal(area.rows.length,1);
assert.deepEqual(area.rows[0].values,market.rows.find(r=>r.label===area.rows[0].label).values);
assert.deepEqual(area.bases,market.bases);
const blocked=historyDataset({metric:'areas'},{...options,rounds:['h6','h7','h8']});
assert.match(renderHistoricalChart('line',blocked),/<path d="M[^"]+ M/);
assert.doesNotMatch(renderHistoricalChart('line',blocked),/<path d="[^"]*L/);
const skipped=historyDataset({metric:'areas'},{...options,rounds:['h6','h8']});
assert.doesNotMatch(renderHistoricalChart('line',skipped),/<path d="[^"]*L/);
const salary=historyDataset({metric:'remuneracao',area:'Dados e Inteligência Artificial',level:'Júnior'},options);
assert.ok(salary.rows.some(r=>r.cells.some(c=>c.quartiles?.every(Number.isFinite)&&c.n<c.denom)));
assert.ok(salary.rows.every(r=>r.cells.every(c=>!c.quartiles?.every(Number.isFinite)||c.quartiles[0]<=c.value&&c.value<=c.quartiles[1])));
const gold1=historyDataset({metric:'areas'},{...options,gold:'1'});
assert.ok(gold1.bases.every((n,i)=>n<market.bases[i]));
const senior=historyDataset({metric:'senioridade',areas:['Dados e Inteligência Artificial']},options);
assert.ok(senior.rows.every(r=>r.label.startsWith('Dados e Inteligência Artificial · ')));
const region=historyDataset({metric:'geografia'},{...options,dim:'region'});
assert.ok(region.rows.some(r=>r.label==='Nordeste'));
const legacy=historyDataset({metric:'areas'},{source:'real',rounds:['2025','2026']});
assert.ok(legacy.rows.some(r=>Number.isFinite(r.values[0])));
assert.doesNotMatch(renderHistoricalChart('line',legacy),/<svg/);
console.log('Histórico: 12 rodadas, Gold, denominadores, quartis, filtros, lacunas, métodos e alternativas verificados.');
