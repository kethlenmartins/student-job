import assert from 'node:assert/strict';
import {jobs,rounds,snapshot} from '../data.js';
import {delta,historicalData,ranks,describeAvailability} from '../history.js';
import {questions,catalog} from '../catalog.js';
import {allowedCharts,labData,normalizeLab,viewData,fallbackLab} from '../model.js';
import {draw} from '../charts.js';

assert.equal(jobs.length,1020);
assert.equal(new Set(jobs.map(r=>r.id)).size,jobs.length);
assert(snapshot('a','a1').length<snapshot('a','a2').length);
assert.deepEqual(delta(0,10,'Comparável'),[10,null]);
assert.deepEqual(delta(1,2,'Pendente de avaliação'),[null,null]);
assert.deepEqual(ranks([4,2,4,null]),[1,3,1,null]);
assert.equal(describeAvailability(0,true),'Observado');
assert.equal(describeAvailability(null,true),'Sem observação');
assert.equal(describeAvailability(null,false),'Indisponível');
const fixture={source:'fixture',rounds:['a','b'],versions:['a1','b1']};
const total=historicalData('areas',fixture);
const monthly=historicalData('areas',{...fixture,periods:['Janeiro','Janeiro']});
assert(monthly.bases.every((n,i)=>n<total.bases[i]));
assert(Math.abs(total.rows.reduce((s,r)=>s+r.values[0],0)-100)<1e-8);
const archive={source:'legacy',rounds:['2025','2026']};
assert.deepEqual(historicalData('panorama',archive).rows[0].values,[19293,15514]);
assert.equal(historicalData('panorama',archive).status,'Não comparável');
assert.equal(historicalData('hard',archive).rows.find(r=>r.label.startsWith('R (')).status,'Não comparável');
assert.equal(historicalData('cargos',archive).rows.length,0);

const rendered=new Set();
for(const [question,q] of Object.entries(questions))for(const dimension of q.dimensions){
  const config={...fallbackLab,question,dimension};
  normalizeLab(config);
  const data=labData(config);
  for(const chart of allowedCharts(config)){
    const html=draw(chart,viewData(chart,data),{labels:true,legend:true});
    assert(html.includes('<svg')&&!/\bNaN\b/.test(html),[question,dimension,chart].join(' '));
    rendered.add(chart);
  }
}
assert.equal(rendered.size,Object.keys(catalog).length);
const published={...fallbackLab,source:'published',question:'salary',top:'5'};
normalizeLab(published);
assert.equal(published.question,'composition');
assert.equal(labData(published).population,19655);
assert.equal(labData(published).denominator,100);
assert.equal(labData(published).rows.length,5);
assert.equal(rounds.length,4);
console.log('Modelo: 1020 fixtures, 34 gráficos, comparabilidade, cobertura, zero, ausência, ranking e denominadores verificados.');
