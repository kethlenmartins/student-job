// Tabela de barras com deltas, compartilhada pelo P08 (studio.js) e pela bancada de revisão.
import {delta, allowsChange} from './history.js';
import {valueText} from './charts.js';
import {escape as e} from './data.js';

export function comparisonBars(data,rows) {
  const comparable=row=>allowsChange(row.status)&&row.values.every(Number.isFinite);
  const plotted=rows.filter(comparable);
  const max=data.unit==='pct'?100:Math.max(1,...plotted.flatMap(row=>row.values));
  const signed=(value,unit)=>Number.isFinite(value)?(value>0?'+':'')+valueText(value,unit):'<span aria-label="Indisponível">—</span>';
  const legend=plotted.length?'<ul class="history-bar-legend" aria-label="Rodadas">'+data.series.map((series,i)=>
    '<li class="history-series-'+i+'">'+e(series)+'</li>').join('')+'</ul>':'';
  return legend+'<div class="history-bar-scroll" role="region" aria-label="Gráfico de comparação" tabindex="0">'+
    '<div class="history-comparison-grid" role="table" aria-label="Variações por categoria">'+
    '<div class="history-comparison-head" role="row">'+['Categoria','Rodadas','Delta absoluto','Delta relativo']
      .map(label=>'<span role="columnheader">'+label+'</span>').join('')+'</div>'+
    '<ul class="history-bars" role="rowgroup">'+rows.map(row=>{
      const [absolute,relative]=delta(row.values[0],row.values[1],row.status);
      const bars=comparable(row)?row.values.map((value,i)=>{
        const formatted=valueText(value,data.unit);
        const tooltip=e(row.label+' · '+data.series[i]+' · '+formatted);
        return '<div class="history-bar-row history-series-'+i+'" tabindex="0" role="img" aria-label="'+tooltip+'" data-chart-tooltip="'+tooltip+'">'+
          '<span class="history-bar-track" aria-hidden="true"><i style="width:'+Math.max(0,value/max*100)+'%"></i></span><strong aria-hidden="true">'+e(formatted)+'</strong></div>';
      }).join(''):'<span class="muted">Indisponível</span>';
      return '<li role="row"><strong role="rowheader">'+e(row.label)+'</strong><div role="cell">'+bars+'</div>'+
        '<span class="history-delta" role="cell">'+signed(absolute,data.unit==='pct'?'pp':data.unit)+'</span>'+
        '<span class="history-delta" role="cell">'+signed(relative,'pct')+'</span></li>';
    }).join('')+'</ul></div></div>';
}
