import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import {onRequest} from '../functions/cdl/api/[[path]].js';

const crypto=webcrypto;
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,
  publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test-key'};
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>new Response(JSON.stringify({keys:[jwk]}),{status:200});
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
async function token(overrides={}){
  const header=encode({alg:'RS256',kid:'test-key'});
  const claims=encode({iss:'https://team.cloudflareaccess.com',aud:['beta-audience'],
    exp:Math.floor(Date.now()/1000)+300,...overrides});
  const input=header+'.'+claims;
  const signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(input));
  return input+'.'+Buffer.from(signature).toString('base64url');
}
const payload={context:{id:'2025',name:'2025',population:2},metrics:[],cohorts:[]};
const raw=JSON.stringify(payload);
const digest=createHash('sha256').update(raw).digest('hex');
const index={schema_version:'beta-1',studies:{'2025':{context:payload.context,key:'beta/hash/2025.json',sha256:digest}}};
const env={ACCESS_ISSUER:'https://team.cloudflareaccess.com',ACCESS_AUD:'beta-audience',BETA_INDEX_KEY:'beta/hash/index.json',
  ARTIFACTS:{get:async key=>key===env.BETA_INDEX_KEY?{json:async()=>index}:
    key==='beta/hash/2025.json'?{text:async()=>raw}:null}};
const request=(path,jwt,method='GET')=>new Request('https://beta.example/cdl/api/'+path,
  {method,headers:jwt?{'Cf-Access-Jwt-Assertion':jwt}:{}});
try{
  assert.equal((await onRequest({request:request('session'),env})).status,401);
  assert.equal((await onRequest({request:request('session',await token({aud:['wrong']})),env})).status,401);
  assert.equal((await onRequest({request:request('session',await token({exp:0})),env})).status,401);
  const valid=await token();
  assert.equal((await onRequest({request:request('session',valid.slice(0,-2)+'xx'),env})).status,401);
  assert.deepEqual(await (await onRequest({request:request('session',valid),env})).json(),
    {role:'CDL',canPublish:false,beta:true});
  assert.equal((await onRequest({request:request('cdl/historical/study?research_id=2025',valid,'POST'),env})).status,405);
  assert.equal((await onRequest({request:request('cdl/historical/study?research_id=2024',valid),env})).status,404);
  assert.deepEqual(await (await onRequest({request:request('cdl/historical/researches',valid),env})).json(),
    {data:[payload.context]});
  assert.deepEqual(await (await onRequest({request:request('cdl/historical/study?research_id=2025',valid),env})).json(),
    {data:payload});
  const corrupt={...env,ARTIFACTS:{get:async key=>key===env.BETA_INDEX_KEY?{json:async()=>index}:{text:async()=>raw+'x'}}};
  assert.equal((await onRequest({request:request('cdl/historical/study?research_id=2025',valid),env:corrupt})).status,503);
  const site=new URL('../beta-site/cdl/',import.meta.url);
  const files=[];
  function walk(path){for(const entry of readdirSync(path)){
    const full=new URL(entry+(statSync(new URL(entry,path)).isDirectory()?'/':''),path);
    if(statSync(full).isDirectory())walk(full);
    else files.push(full.pathname);
  }}
  walk(site);
  assert(files.every(file=>!/(historical-products|server\.py|\.json$|\.csv$|\.zip$)/.test(file)));
  assert(!readFileSync(new URL('../beta-site/cdl/index.html',import.meta.url),'utf8').includes('historical-products.json'));
  console.log('Beta: autenticação Access, API somente leitura, hash R2 e pacote estático verificados.');
}finally{globalThis.fetch=originalFetch;}
