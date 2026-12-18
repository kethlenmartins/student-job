// Stage only the historical CDL client for Pages and keep study payloads outside its output.
import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const site=join(root,'beta-site');
const privateOutput=join(root,'beta-private');
const files=['index.html','app.js','historical-access.js','publicacao.js','style.css','tokens-v4.css',
  'fixtures.js','fontes.js','mercado.js','grafo/graph.css','grafo/data.js','grafo/knowledge-graph.js',
  'experimentos/historical.css','experimentos/review/review.css','fonts'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
await rm(site,{recursive:true,force:true});
await rm(privateOutput,{recursive:true,force:true});
for(const name of files){
  const target=join(site,'cdl',name);
  await mkdir(dirname(target),{recursive:true});
  await cp(join(root,name),target,{recursive:true});
}
await writeFile(join(site,'_redirects'),'/ /cdl/ 302\n/cdl /cdl/ 302\n');
await writeFile(join(site,'_headers'),'/cdl/*\n  Cache-Control: private, no-store\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: frame-ancestors \'none\'\n');
const bytes=await readFile(join(root,'prototipo/historical-products.json'));
const source=JSON.parse(bytes);
if(source.schema_version!=='2'||Object.keys(source.studies||{}).sort().join(',')!=='2025,2026-07,2026-11')
  throw new Error('Produto histórico incompatível com a beta.');
const version=hash(bytes).slice(0,16);
const prefix='beta/'+version;
const manifest=[];
const index={schema_version:'beta-1',studies:{}};
for(const [id,study] of Object.entries(source.studies)){
  if(study.context?.id!==id||!study.context?.sha256)throw new Error('Contexto histórico inválido: '+id);
  const payload=structuredClone(study);
  delete payload.context.drive_id;
  const raw=Buffer.from(JSON.stringify(payload));
  const filename=id+'.json',key=prefix+'/'+filename;
  await mkdir(privateOutput,{recursive:true});
  await writeFile(join(privateOutput,filename),raw);
  index.studies[id]={context:payload.context,key,sha256:hash(raw)};
  manifest.push({file:filename,key,sha256:hash(raw),bytes:raw.length});
}
const indexRaw=Buffer.from(JSON.stringify(index));
await writeFile(join(privateOutput,'index.json'),indexRaw);
manifest.push({file:'index.json',key:prefix+'/index.json',sha256:hash(indexRaw),bytes:indexRaw.length});
await writeFile(join(privateOutput,'upload-manifest.json'),JSON.stringify({index_key:prefix+'/index.json',objects:manifest},null,2)+'\n');
console.log('Pages:',site);
console.log('R2 upload manifest:',join(privateOutput,'upload-manifest.json'));
