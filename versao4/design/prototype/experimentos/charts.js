import {escape as e, format, short} from './data.js';
import geo from './geo.js';

const palette=['var(--chart-1)','var(--chart-2)','var(--chart-5)','var(--chart-3)','var(--warning)','var(--chart-4)'];
const seriesColor=i=>palette[i%palette.length];
const title=text=>'<title>'+e(text)+'</title>';
const text=(x,y,value,extra='')=>'<text x="'+x+'" y="'+y+'" '+extra+'>'+e(value)+'</text>';
const line=(x1,y1,x2,y2,extra='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+extra+'/>';
const rect=(x,y,w,h,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" '+extra+'>';
const circle=(x,y,r,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+extra+'>';
const fill=i=>'fill="'+seriesColor(i)+'"';
const plot=(content,height=350,width=620)=>'<svg class="plot" role="img" aria-label="Gráfico. Valores na tabela de dados." viewBox="0 0 '+width+' '+height+'">'+content+'</svg>';
const maxOf=values=>Math.max(1,...values.filter(Number.isFinite));
const finite=Number.isFinite;
const legend=(items,colors=[])=>'<ul class="plot-legend">'+items.map((label,i)=>'<li><i style="--swatch:'+(colors[i]||seriesColor(i))+'"></i>'+e(label)+'</li>').join('')+'</ul>';
const action=(key,value)=>key?'tabindex="0" role="button" aria-label="'+e('Selecionar '+value)+'" data-mark="'+e(value)+'" data-dimension="'+e(key)+'"':'';
const units={pct:'%',count:'',salary:' mil',rank:'',pp:' pp'};
export const valueText=(v,unit)=>finite(v)?format(v)+(units[unit]||''):'Indisponível';

function horizontal(type,data,opts) {
  const delta=type==='divergent';
  const rows=data.rows, values=rows.flatMap(r=>r.values);
  const max=data.max||(delta?maxOf(values.map(Math.abs)):data.unit==='pct'?100:maxOf(values));
  const x0=delta?378:162, span=delta?195:410, rowH=33;
  const x=v=>x0+v/max*span;
  return plot(line(x0,6,x0,rows.length*rowH+12,'class="guide"')+
    rows.map((r,i)=>{
      const v=r.values[0], y=24+i*rowH;
      if(!finite(v))return text(7,y,short(r.label))+text(x0+6,y,'Indisponível');
      const attrs=action(opts.clickKey,r.label), label=title(r.label+' · '+valueText(v,data.unit));
      return '<g '+attrs+'>'+text(7,y,short(r.label))+
        (type==='lollipop'||type==='dot'?
          (type==='lollipop'?line(x0,y-4,x(v),y-4,'class="guide"'):'')+circle(x(v),y-4,5,fill(i))+label+'</circle>':
          rect(Math.min(x(v),x0),y-16,Math.abs(x(v)-x0),18,fill(delta&&v<0?4:0))+label+'</rect>')+
        (opts.labels?text(v<0?x(v)-7:x(v)+7,y,valueText(v,data.unit),v<0?'text-anchor="end"':''):'')+'</g>';
    }).join('')+text(x0,rows.length*rowH+28,'0','text-anchor="middle"')+
    text(x(max),rows.length*rowH+28,valueText(max,data.unit),'text-anchor="end"')+
    (delta?text(x(-max),rows.length*rowH+28,valueText(-max,data.unit),'text-anchor="start"'):''),Math.max(110,rows.length*rowH+42));
}

function columns(type,data,opts) {
  const stacked=type==='stack'||type==='stack100';
  const normalized=type==='stack100';
  const rows=data.rows;
  const pctScale=normalized||data.unit==='pct';
  const max=normalized?100:stacked?Math.max(pctScale?100:1,...rows.map(r=>r.values.reduce((s,v)=>s+(v||0),0))):pctScale?100:maxOf(rows.flatMap(r=>r.values));
  const width=540/rows.length, baseline=270, top=28;
  const y=v=>baseline-v/max*(baseline-top);
  const bars=rows.map((r,i)=>{
    const total=r.values.reduce((s,v)=>s+(v||0),0);
    const used=Math.min(width*.72,82);
    const cx=52+width*(i+.5);
    let accumulated=0;
    return '<g '+action(opts.clickKey,r.label)+'>'+r.values.map((v,j)=>{
      if(!finite(v))return '';
      const shown=normalized?(total?v/total*100:0):v, prior=accumulated;
      accumulated+=shown;
      const left=stacked?cx-used/2:cx-used/2+j*used/r.values.length;
      const w=stacked?used:used/r.values.length-2;
      const bottom=stacked?prior:0;
      return rect(left,y(bottom+shown),w,y(bottom)-y(bottom+shown),fill(j))+title(r.label+' · '+data.series[j]+' · '+valueText(shown,normalized?'pct':data.unit))+'</rect>'+
        (opts.labels&&shown>0?text(left+w/2,stacked?y(bottom+shown/2)+4:y(shown)-5,valueText(shown,normalized?'pct':data.unit),'text-anchor="middle" '+(stacked?'class="bar-value"':'')):'');
    }).join('')+text(cx,292,short(r.label).slice(0,Math.max(5,Math.floor(width/6))),'text-anchor="middle"')+'</g>';
  }).join('');
  return plot([0,.5,1].map(f=>line(50,y(f*max),602,y(f*max),'class="guide"')+text(45,y(f*max)+4,valueText(f*max,normalized?'pct':data.unit),'text-anchor="end"')).join('')+bars,315);
}

function slices(type,data,opts) {
  const total=data.denominator||data.rows.reduce((s,r)=>s+r.values[0],0);
  const shown=data.rows.reduce((s,r)=>s+r.values[0],0);
  const visible=data.rows.map((r,i)=>({...r,color:i}));
  if(total-shown>.001)visible.push({label:'Fora da seleção',values:[total-shown],color:visible.length});
  const color=r=>r.label==='Fora da seleção'?'var(--sj-gray-100)':seriesColor(r.color);
  const layout=(rows,x,y,w,h)=>{
    if(rows.length===1){
      const r=rows[0];
      return '<g '+action(r.label==='Fora da seleção'?null:opts.clickKey,r.label)+'>'+rect(x,y,w,h,'fill="'+color(r)+'" stroke="var(--surface)" stroke-width="2"')+title(r.label+' · '+valueText(r.values[0],data.unit))+'</rect>'+
        (opts.labels&&w>70&&h>26?text(x+w/2,y+h/2,short(r.label).slice(0,Math.floor(w/7)),'class="tile-label" text-anchor="middle"'):'')+'</g>';
    }
    const sum=rows.reduce((s,r)=>s+r.values[0],0);
    let i=0,n=0;
    while(i<rows.length-1&&n<sum*.42)n+=rows[i++].values[0];
    const ratio=n/sum;
    return w>=h?layout(rows.slice(0,i),x,y,w*ratio,h)+layout(rows.slice(i),x+w*ratio,y,w*(1-ratio),h):
      layout(rows.slice(0,i),x,y,w,h*ratio)+layout(rows.slice(i),x,y+h*ratio,w,h*(1-ratio));
  };
  const annotation=opts.legend?legend(visible.map(r=>r.label),visible.map(color)):'';
  if(type==='treemap')return plot(layout(visible.filter(r=>r.values[0]>0),20,12,580,290),315)+annotation;
  let angle=0;
  const arc=(start,end,r,center=[310,156])=>{
    const pos=a=>[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)].map(v=>v.toFixed(3)).join(',');
    return 'M'+pos(start)+' A'+r+','+r+' 0 '+(end-start>Math.PI?1:0)+' 1 '+pos(Math.min(end,start+Math.PI*2-.00001));
  };
  if(type==='waffle') {
    const cumulative=visible.map(r=>r.values[0]/total).map((_,i)=>visible.slice(0,i+1).reduce((s,r)=>s+r.values[0]/total,0));
    const grid=Array.from({length:100},(_,i)=>{
      const idx=cumulative.findIndex(v=>v>=(i+.5)/100), r=visible[Math.max(0,idx)], x=183+(i%10)*25,y=15+Math.floor(i/10)*25;
      return rect(x,y,21,21,'rx="2" fill="'+color(r)+'"')+title(r.label)+'</rect>';
    }).join('');
    return plot(grid+text(310,286,'Cada quadrado ≈ 1% da base','text-anchor="middle"'),306)+annotation;
  }
  const rings=visible.map(r=>{
    const begin=angle-.5*Math.PI;
    angle+=r.values[0]/total*Math.PI*2;
    const end=angle-.5*Math.PI;
    let cursor=begin;
    const outer=type==='sunburst'?(r.parts||[r.values[0]]).map((v,i)=>{
      const prior=cursor;cursor+=v/total*Math.PI*2;
      return v?'<path d="'+arc(prior,cursor,113)+'" stroke="'+seriesColor(i)+'" stroke-width="30" fill="none">'+title(r.label+' · '+(data.series[i]||'Fora da seleção')+' · '+valueText(v,data.unit))+'</path>':'';
    }).join(''):'';
    const mid=(begin+end)/2;
    const label=opts.labels&&r.values[0]/total>=.07?text(310+83*Math.cos(mid),161+83*Math.sin(mid),format(r.values[0]/total*100)+'%','text-anchor="middle" class="tile-label"'):'';
    return '<g '+action(r.label==='Fora da seleção'?null:opts.clickKey,r.label)+'><path d="'+arc(begin,end,83)+'" stroke="'+color(r)+'" stroke-width="'+(type==='sunburst'?28:45)+'" fill="none">'+title(r.label+' · '+valueText(r.values[0],data.unit))+'</path>'+outer+label+'</g>';
  }).join('');
  return plot(rings+text(310,160,type==='sunburst'?'Área → grupo':'Composição','text-anchor="middle"'),315)+annotation+
    (type==='sunburst'&&opts.legend?legend(data.series):'');
}

function matrixPlot(type,data,opts) {
  const rows=data.rows, max=maxOf(rows.flatMap(r=>r.values));
  const width=430/data.series.length, h=38, origin=168;
  return plot(data.series.map((label,i)=>text(origin+(i+.5)*width,19,short(label).slice(0,Math.max(3,Math.floor(width/6))),'text-anchor="middle"')).join('')+
    rows.map((r,i)=>text(5,52+i*h,short(r.label))+r.values.map((v,j)=>{
      const shade=type==='matrix'?(v?'.88':'.08'):(.1+(v||0)/max*.9);
      const missing=!finite(v);
      return '<g '+action(type==='matrix'||opts.clickKey?opts.clickKey||'cell':null,type==='matrix'?r.label+' × '+data.series[j]:r.label)+'>'+
        rect(origin+j*width+2,29+i*h,width-4,h-5,missing?'rx="3" fill="var(--surface-subtle)" stroke="var(--border)" stroke-dasharray="3 2"':'rx="3" fill="var(--chart-2)" opacity="'+shade+'"')+title(r.label+' × '+data.series[j]+' · '+valueText(v,data.unit))+'</rect>'+
        ((missing||opts.labels)?text(origin+(j+.5)*width,52+i*h,missing?'—':valueText(v,data.unit),'text-anchor="middle"'):'')+'</g>';
    }).join('')).join(''),Math.max(110,rows.length*h+43));
}

function smallMultiples(data,opts,temporal=false) {
  const global=data.unit==='pct'?100:maxOf(data.rows.flatMap(r=>r.values));
  return '<div class="mini-grid">'+data.rows.map(r=>'<div><strong>'+e(r.label)+'</strong>'+
    (temporal?timeline('line',{...data,rows:[r],max:global},opts):
      horizontal('horizontal',{unit:data.unit,max:global,rows:r.values.map((v,i)=>({label:data.series[i],values:[v]}))},
        {...opts,clickKey:null}))+'</div>').join('')+'</div>';
}

function statistics(type,data,opts) {
  const groups=data.samples, values=groups.flatMap(r=>r.values).filter(finite);
  const min=data.range?.[0]??Math.floor(Math.min(...values));
  const max=data.range?.[1]??Math.ceil(Math.max(...values)+.01);
  const x=v=>65+(v-min)/(max-min||1)*505;
  const ticks=Array.from({length:5},(_,i)=>min+i*(max-min)/4);
  const axis=(bottom)=>line(65,bottom,570,bottom,'class="guide"')+ticks.map(v=>text(x(v),bottom+18,valueText(v,data.unit),'text-anchor="middle"')).join('');
  const numBins=8, binSize=(max-min||1)/numBins;
  const bins=list=>Array.from({length:numBins},(_,i)=>list.filter(v=>v>=min+i*binSize&&(i===numBins-1?v<=max:v<min+(i+1)*binSize)).length);
  if(type==='histogram') {
    const counts=bins(values), m=maxOf(counts);
    return plot(axis(260)+counts.map((n,i)=>rect(x(min+i*binSize)+1,260-n/m*205,505/numBins-2,n/m*205,fill(0))+
      title(valueText(min+i*binSize,data.unit)+' a '+valueText(min+(i+1)*binSize,data.unit)+' · '+n+' observações')+'</rect>'+
      (opts.labels?text(x(min+(i+.5)*binSize),254-n/m*205,n,'text-anchor="middle"'):'' )).join('')+text(9,40,'Observações'),295);
  }
  if(type==='scatter') {
    const points=data.points||[];
    if(!points.length)return '<p class="empty">Nenhum par observado no recorte.</p>';
    return plot(axis(262)+[0,5,10,15].map(v=>line(64,253-v*13,575,253-v*13,'class="guide"')+text(53,257-v*13,v,'text-anchor="end"')).join('')+
      points.map(([v,w,label])=>circle(x(v),253-w*13,3,'fill="'+seriesColor(0)+'" opacity=".6"')+title(label+' · '+valueText(v,data.unit)+' · '+w+' anos')+'</circle>').join('')+
      text(5,25,'Anos de experiência')+text(573,294,'Salário','text-anchor="end"'),308);
  }
  if(type==='ecdf') {
    return plot(axis(262)+[0,25,50,75,100].map(v=>line(64,262-v*2.2,575,262-v*2.2,'class="guide"')+text(57,266-v*2.2,v+'%','text-anchor="end"')).join('')+
      groups.map((r,i)=>{
        const sorted=[...r.values].sort((a,b)=>a-b);
        const d=sorted.map((v,j)=>' H'+x(v)+' V'+(262-(j+1)/sorted.length*220)).join('');
        return '<path d="M65 262'+d+' H570" stroke="'+seriesColor(i)+'" fill="none" stroke-width="2">'+title(r.label+' · N='+r.values.length)+'</path>';
      }).join(''),300)+(opts.legend?legend(groups.map(r=>r.label)):'');
  }
  const chart=groups.map((r,i)=>{
    const y=55+i*61, sorted=[...r.values].sort((a,b)=>a-b), q=p=>{
      const pos=(sorted.length-1)*p, low=Math.floor(pos);
      return sorted[low]+(sorted[Math.ceil(pos)]-sorted[low])*(pos-low);
    };
    const quantiles=[q(0),q(.25),q(.5),q(.75),q(1)];
    if(type==='violin') {
      // Kernel Gaussiano com largura de banda fixa em toda a comparação.
      const bandwidth=(max-min||1)/11;
      const samples=Array.from({length:33},(_,j)=>min+(max-min)*j/32);
      const density=samples.map(v=>sorted.reduce((s,w)=>s+Math.exp(-.5*((v-w)/bandwidth)**2),0)/sorted.length);
      const peak=Math.max(...density)||1;
      const points=samples.map((v,j)=>x(v)+','+(y-density[j]/peak*21)).concat(samples.map((v,j)=>x(v)+','+(y+density[j]/peak*21)).reverse()).join(' ');
      return text(5,y,short(r.label).slice(0,12))+'<polygon points="'+points+'" fill="'+seriesColor(i)+'" opacity=".73">'+title(r.label+' · N='+r.values.length)+'</polygon>'+circle(x(q(.5)),y,3,'fill="var(--surface)"')+'</circle>';
    }
    const [lo,a,med,b,hi]=quantiles.map(x);
    const tooltip=r.label+' · mín/Q1/mediana/Q3/máx: '+quantiles.map(v=>valueText(v,data.unit)).join(' / ')+' · N='+r.values.length;
    return text(5,y,short(r.label).slice(0,12))+line(lo,y,hi,y,'class="guide"')+line(lo,y-8,lo,y+8,'class="guide"')+line(hi,y-8,hi,y+8,'class="guide"')+
      rect(a,y-12,b-a,24,fill(i))+title(tooltip)+'</rect>'+line(med,y-12,med,y+12,'stroke="white" stroke-width="2"')+
      (opts.labels?text(med,y-17,valueText(q(.5),data.unit),'text-anchor="middle"'):'');
  }).join('');
  const bottom=groups.length*61+37;
  return plot(chart+axis(bottom),bottom+37);
}

function timeline(type,data,opts) {
  const series=data.series, rows=data.rows, ordinal=type==='bump';
  const max=data.max||(ordinal?rows.length:data.unit==='pct'?100:maxOf(rows.flatMap(r=>r.values)));
  const width=Math.max(620,series.length*63+90);
  const x=i=>85+i*(width-138)/Math.max(1,series.length-1);
  const y=v=>ordinal?35+(v-1)/Math.max(1,max-1)*225:260-v/max*225;
  if(type==='dumbbell') {
    const px=v=>165+v/max*400;
    return plot(rows.map((r,i)=>{
      const [a,b]=r.values, y0=36+i*34;
      return text(6,y0+4,short(r.label))+
        (finite(a)&&finite(b)?line(px(a),y0,px(b),y0,'class="guide"'):'')+
        r.values.map((v,j)=>finite(v)?circle(px(v),y0,6,fill(j))+title(r.label+' · '+series[j]+' · '+valueText(v,data.unit))+'</circle>':'').join('');
    }).join('')+text(165,rows.length*34+32,'0')+text(565,rows.length*34+32,valueText(max,data.unit),'text-anchor="end"'),rows.length*34+48);
  }
  return plot(series.map((label,i)=>line(x(i),23,x(i),265,'class="guide"')+text(x(i),291,short(label),'text-anchor="middle"')).join('')+
    [0,.5,1].map(f=>text(43,ordinal?40+225*f:y(max*f)+4,ordinal?Math.round(1+f*(max-1)):valueText(max*f,data.unit),'text-anchor="middle"')).join('')+
    rows.map((r,i)=>{
      const path=r.values.map((v,j)=>finite(v)?((j>0&&!r.breaks?.[j]&&finite(r.values[j-1])?'L':'M')+x(j)+','+y(v)):'').join(' ');
      return '<path d="'+path+'" stroke="'+seriesColor(i)+'" stroke-width="2" fill="none"/>'+
        r.values.map((v,j)=>finite(v)?circle(x(j),y(v),4,fill(i))+title(r.label+' · '+series[j]+' · '+valueText(v,data.unit))+'</circle>'+
          (opts.labels?text(x(j)+(j?8:-8),y(v)-4,valueText(v,data.unit),j?'':'text-anchor="end"'):''):'').join('');
    }).join(''),315,width)+(opts.legend?legend(rows.map(r=>r.label)):'');
}

function relations(type,data,opts) {
  const names=data.rows.map(r=>r.label), n=names.length;
  const center=[305,170], r=125;
  let nodePositions;
  if(type==='hierarchy') nodePositions=names.map((_,i)=>[85+(i%4)*150,65+Math.floor(i/4)*154]);
  else if(type==='network') nodePositions=names.map((_,i)=>[105+(i%3)*200+(i%2)*25,62+Math.floor(i/3)*102]);
  else nodePositions=names.map((_,i)=>[center[0]+r*Math.cos(i/n*2*Math.PI-Math.PI/2),center[1]+r*Math.sin(i/n*2*Math.PI-Math.PI/2)]);
  const edges=data.rows.flatMap((row,i)=>row.values.flatMap((v,j)=>j>i&&v>0?[{i,j,v}]:[])).sort((a,b)=>b.v-a.v);
  const degrees=names.map((_,i)=>edges.filter(edge=>edge.i===i||edge.j===i).reduce((sum,edge)=>sum+edge.v,0));
  const order=[...names.keys()].sort((a,b)=>degrees[b]-degrees[a]);
  const treeEdges=type==='hierarchy'?order.slice(1).flatMap((j,k)=>{
    const parent=order.slice(0,k+1).filter(i=>data.rows[j].values[i]>0).sort((a,b)=>data.rows[j].values[b]-data.rows[j].values[a])[0];
    return parent===undefined?[]:[{i:parent,j,v:data.rows[j].values[parent]}];
  }):edges;
  if(type==='hierarchy')order.forEach((i,k)=>{
    nodePositions[i]=k===0?[310,45]:[82+((k-1)%4)*150,135+Math.floor((k-1)/4)*105];
  });
  const maximum=maxOf(edges.map(x=>x.v));
  return plot(treeEdges.map(({i,j,v})=>{
    const [x,y]=nodePositions[i], [toX,toY]=nodePositions[j];
    const props='stroke="var(--chart-1)" stroke-width="'+(1+v/maximum*(type==='chord'?13:5))+'" opacity=".43" fill="none"';
    const d=type==='chord'?'M'+x+','+y+' Q'+center.join(',')+' '+toX+','+toY:'M'+x+','+y+' L'+toX+','+toY;
    return '<path d="'+d+'" '+props+'>'+title(names[i]+' × '+names[j]+' · '+v+' vagas simuladas')+'</path>';
  }).join('')+
    (type==='chord'?circle(...center,r,'fill="none" stroke="var(--border)" stroke-width="2"')+'</circle>':'')+
    nodePositions.map(([x,y],i)=>'<g '+action('node',names[i])+'>'+circle(x,y,8+degrees[i]/maxOf(degrees)*6,fill(i))+
      title(names[i]+' · total de vínculos '+degrees[i])+'</circle>'+
      (opts.labels?text(x,y+24,short(names[i]),'text-anchor="middle"'):'')+'</g>').join(''),350);
}

const cityCoordinates={
  'São Paulo':[-46.63,-23.55],Campinas:[-47.06,-22.91],'Rio de Janeiro':[-43.17,-22.91],Niterói:[-43.10,-22.88],
  'Belo Horizonte':[-43.94,-19.92],Uberlândia:[-48.28,-18.92],Curitiba:[-49.27,-25.43],Londrina:[-51.16,-23.3],
  Florianópolis:[-48.55,-27.59],Joinville:[-48.84,-26.30],'Porto Alegre':[-51.23,-30.03],'Caxias do Sul':[-51.18,-29.17],
  Salvador:[-38.50,-12.98],'Feira de Santana':[-38.97,-12.26],Recife:[-34.88,-8.05],Caruaru:[-35.97,-8.28],
  Brasília:[-47.88,-15.79],Fortaleza:[-38.53,-3.72],Sobral:[-40.35,-3.68],
};
function geography(type,data,opts) {
  if(type==='geoRank')return horizontal('horizontal',data,opts);
  const maximum=data.unit==='pct'?100:maxOf(data.rows.map(r=>r.values[0]));
  const selected=new Map(data.rows.map(r=>[r.label,r.values[0]]));
  const paths=geo.map(({uf,name,d})=>{
    const value=selected.get(uf);
    const active=type==='choropleth'&&selected.has(uf);
    return '<path d="'+d+'" fill-rule="evenodd" stroke="var(--border)" stroke-width=".5" fill="'+(active?'var(--chart-1)':'var(--surface-subtle)')+'" fill-opacity="'+(active?.22+.78*value/maximum:1)+'" '+(active?action(opts.clickKey,uf):'')+'>'+
      title(name+' · '+(active?valueText(value,data.unit):'sem observações no recorte'))+'</path>';
  }).join('');
  const points=type==='pointMap'?data.rows.map(r=>{
    const [lon,lat]=cityCoordinates[r.label]||[];
    if(lon===undefined)return '';
    return '<g '+action(opts.clickKey,r.label)+'>'+circle((lon+75)*8,(6-lat)*8,Math.sqrt(r.values[0]/maximum)*9,'fill="var(--chart-1)" opacity=".66" stroke="white"')+
      title(r.label+' · '+valueText(r.values[0],data.unit))+'</circle></g>';
  }).join(''):'';
  return plot(paths+points,342,345)+(opts.legend?'<p class="muted">Cinza: sem observações no recorte. '+(type==='pointMap'?'A área do ponto representa o valor.':'A intensidade representa o valor, de 0 a '+valueText(maximum,data.unit)+'.')+'</p>':'');
}

export function draw(type,data,opts={labels:true,legend:true}) {
  if(!data.rows?.length&&!data.samples?.length)return '<p class="empty">Nenhuma observação combina com o recorte.</p>';
  if(['horizontal','rank','lollipop','dot','divergent'].includes(type))return horizontal(type,data,opts);
  if(['vertical','grouped','stack','stack100'].includes(type))return columns(type,data,opts)+(opts.legend&&data.series.length>1?legend(data.series):'');
  if(['treemap','donut','waffle','sunburst'].includes(type))return slices(type,data,opts);
  if(['heatmap','matrix','cooccurrence'].includes(type))return matrixPlot(type,data,opts);
  if(type==='small')return smallMultiples(data,opts);
  if(type==='temporalSmall')return smallMultiples(data,opts,true);
  if(['histogram','box','violin','ecdf','scatter'].includes(type))return statistics(type,data,opts);
  if(['slope','dumbbell','bump','line'].includes(type))return timeline(type,data,opts);
  if(['network','radial','hierarchy','chord'].includes(type))return relations(type,data,opts);
  return geography(type,data,opts);
}
