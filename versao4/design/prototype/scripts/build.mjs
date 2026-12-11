import {cp, mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {outputDirectory, runtimeFiles} from '../build.config.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=join(root,outputDirectory);
for(const name of runtimeFiles){
  const target=join(output,name);
  await mkdir(dirname(target),{recursive:true});
  await cp(join(root,name),target,{recursive:true});
}
await writeFile(join(output,'package.json'),JSON.stringify({
  name:'p02-explorador-cdl-runtime',private:true,type:'module',scripts:{start:'node scripts/start.mjs'},
},null,2)+'\n');
console.log('Cópia executável em '+outputDirectory+'/');
