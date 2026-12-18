import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const retained=Boolean(process.env.P02_ARTIFACTS);
const output=retained?process.env.P02_ARTIFACTS:await mkdtemp(join(tmpdir(),'p02-browser-'));
await mkdir(output,{recursive:true});
const log=createWriteStream(join(output,'browser-suite.log'),{flags:'a'});
function capture(child,label){
  for(const [stream,target] of [[child.stdout,process.stdout],[child.stderr,process.stderr]])stream?.on('data',chunk=>{
    log.write('['+label+'] '+chunk);
    target.write(chunk);
  });
}
const socket=createServer();
await new Promise((resolve,reject)=>socket.once('error',reject).listen(0,'127.0.0.1',resolve));
const {port}=socket.address();
await new Promise(resolve=>socket.close(resolve));
const url='http://127.0.0.1:'+port+'/';
const env={...process.env,
  P02_URL:url,EXPERIMENTOS_URL:url+'cdl/experimentos/',P02_SCREENSHOTS:join(output,'p02'),CAPTURAS:join(output,'lab'),
  ...(retained?{PLAYWRIGHT_MODULE:join(import.meta.dirname,'playwright-trace.cjs'),P02_TRACE_DIR:join(output,'traces')}:{})};
const server=spawn(process.execPath,['scripts/start.mjs','--port',String(port),'--state',join(output,'publicacoes.json')],{
  env,stdio:['ignore','pipe','pipe'],
});
capture(server,'server');
const stopped=new Promise(resolve=>server.once('exit',resolve));
function run(file){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[file],{env:{...env,P02_TEST_NAME:file.replaceAll('/','-')},stdio:['ignore','pipe','pipe']});
    capture(child,file);
    child.once('error',reject);
    child.once('exit',code=>code===0?resolve():reject(new Error(file+' falhou com código '+code)));
  });
}

try{
  const timeout=Date.now()+10000;
  while(!await fetch(url+'api/session').then(res=>res.ok).catch(()=>false)){
    if(Date.now()>timeout||server.exitCode!==null)throw new Error('O servidor de teste não abriu em '+url);
    await delay(100);
  }
  const failures=[];
  for(const file of ['tests/acesso-cdl.cjs','tests/check-iteracao-2.cjs','tests/historico-integrado.cjs','tests/historical.cjs',
    'experimentos/tests/browser.cjs','tests/grafo.cjs','tests/revisao.cjs','tests/publicacao.cjs']){
    try{await run(file);}catch(error){failures.push(error.message);}
  }
  if(failures.length)throw new Error('Falhas da suíte de navegador:\n'+failures.join('\n'));
}finally{
  if(server.exitCode===null)server.kill();
  await stopped;
  await new Promise(resolve=>log.end(resolve));
  if(!retained)await rm(output,{recursive:true,force:true});
}
