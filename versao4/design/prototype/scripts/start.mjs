import {spawn, spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const root=fileURLToPath(new URL('../',import.meta.url));
const {values}=parseArgs({options:{port:{type:'string',default:'3000'},state:{type:'string',default:'.local/publicacoes.json'}}});
const python=process.env.PYTHON||
  (spawnSync('python3',['--version'],{stdio:'ignore'}).status===0?'python3':'python');
const state=resolve(root,values.state);
mkdirSync(dirname(state),{recursive:true});
console.log('Viewer · http://127.0.0.1:'+values.port+'/');
console.log('CDL    · http://127.0.0.1:'+values.port+'/cdl/');

const child=spawn(python,['-u','prototipo/server.py','--host','127.0.0.1','--port',values.port,'--state',state],{
  cwd:root,stdio:'inherit',
});
child.on('error',error=>{
  console.error('Não foi possível iniciar o Python. Configure PYTHON com o executável do Python 3.',error.message);
  process.exitCode=1;
});
child.on('exit',code=>{process.exitCode=code??0;});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
