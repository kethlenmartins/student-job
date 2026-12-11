import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const output=await mkdtemp(join(tmpdir(),'p02-browser-'));
const socket=createServer();
await new Promise((resolve,reject)=>socket.once('error',reject).listen(0,'127.0.0.1',resolve));
const {port}=socket.address();
await new Promise(resolve=>socket.close(resolve));
const url='http://127.0.0.1:'+port+'/';
const env={...process.env,CDL_DEMO_CODE:randomBytes(12).toString('hex'),CDL_READ_CODE:randomBytes(12).toString('hex'),
  P02_URL:url,EXPERIMENTOS_URL:url+'experimentos/',P02_SCREENSHOTS:join(output,'p02'),CAPTURAS:join(output,'lab')};
const server=spawn(process.execPath,['scripts/start.mjs','--port',String(port),'--state',join(output,'publicacoes.json')],{
  env,stdio:['ignore','ignore','inherit'],
});
const stopped=new Promise(resolve=>server.once('exit',resolve));
function run(file){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[file],{env,stdio:'inherit'});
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
  for(const file of ['tests/acesso-cdl.cjs','tests/check-iteracao-2.cjs','tests/historico-integrado.cjs',
    'experimentos/tests/browser.cjs','tests/publicacao.cjs'])await run(file);
}finally{
  if(server.exitCode===null)server.kill();
  await stopped;
  await rm(output,{recursive:true,force:true});
}
