// Copia as distribuições UMD da Cytoscape e das extensões de layout para vendor/ (servidas sem bundler).
import {copyFileSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const root=new URL('../',import.meta.url).pathname;
const files=[
  ['cytoscape','dist/cytoscape.min.js'],
  ['layout-base','layout-base.js'],
  ['cose-base','cose-base.js'],
  ['cytoscape-fcose','cytoscape-fcose.js'],
  ['dagre','dist/dagre.min.js'],
  ['cytoscape-dagre','dist/cytoscape-dagre.js'],
];
mkdirSync(join(root,'vendor'),{recursive:true});
const lines=['# Bibliotecas de terceiros','','Copiadas de `node_modules` por `npm run vendor`. Todas sob licença MIT; os avisos estão em `LICENSE-*.txt`.','','| Pacote | Versão | Arquivo |','| --- | --- | --- |'];
for(const [name,file] of files){
  const base=join(root,'node_modules',name);
  const meta=JSON.parse(readFileSync(join(base,'package.json'),'utf8'));
  copyFileSync(join(base,file),join(root,'vendor',file.split('/').pop()));
  const license=readdirSync(base).find(entry=>/^licen[sc]e/i.test(entry));
  if(license)copyFileSync(join(base,license),join(root,'vendor','LICENSE-'+name+'.txt'));
  lines.push('| '+name+' | '+meta.version+' | `'+file.split('/').pop()+'` |');
}
writeFileSync(join(root,'vendor/README.md'),lines.join('\n')+'\n');
console.log('vendor/ atualizado');
