import {spawn, spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const root=fileURLToPath(new URL('../',import.meta.url));
const {values}=parseArgs({options:{port:{type:'string',default:'3000'},state:{type:'string',default:'.local/publicacoes.json'}}});
const python=process.env.PYTHON||
  (spawnSync('python3',['--version'],{stdio:'ignore'}).status===0?'python3':'python');
const code=process.env.CDL_DEMO_CODE||randomBytes(12).toString('hex');
const readCode=process.env.CDL_READ_CODE||randomBytes(12).toString('hex');
const state=resolve(root,values.state);
mkdirSync(dirname(state),{recursive:true});
console.log('P02 local · http://127.0.0.1:'+values.port+'/');
if(!process.env.CDL_DEMO_CODE)console.log('Código CDL desta sessão · '+code);
if(!process.env.CDL_READ_CODE)console.log('Código CDL de leitura desta sessão · '+readCode);

const child=spawn(python,['-u','prototipo/server.py','--host','127.0.0.1','--port',values.port,'--state',state],{
  cwd:root,stdio:'inherit',env:{...process.env,CDL_DEMO_CODE:code,CDL_READ_CODE:readCode},
});
child.on('error',error=>{
  console.error('Não foi possível iniciar o Python. Configure PYTHON com o executável do Python 3.',error.message);
  process.exitCode=1;
});
child.on('exit',code=>{process.exitCode=code??0;});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
