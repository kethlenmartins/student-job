// Cloudflare Pages Function: authenticated, read-only beta API.
const RESEARCH_IDS=new Set(['2025','2026-07','2026-11']);
let keysCache;

function json(value,status=200){
  return new Response(JSON.stringify(value),{status,headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  }});
}
function decode(value){
  const normalized=value.replaceAll('-','+').replaceAll('_','/');
  const bytes=atob(normalized+'='.repeat((4-normalized.length%4)%4));
  return Uint8Array.from(bytes,char=>char.charCodeAt(0));
}
function parse(value){return JSON.parse(new TextDecoder().decode(decode(value)));}

export async function verifyAccessToken(token,env){
  const issuer=env.ACCESS_ISSUER?.replace(/\/$/,'');
  if(!issuer||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!env.ACCESS_AUD||!token||token.length>20000)return false;
  const parts=token.split('.');
  if(parts.length!==3)return false;
  let header,claims;
  try{header=parse(parts[0]);claims=parse(parts[1]);}catch{return false;}
  const now=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||!header.kid||claims.iss!==issuer||
    !(Array.isArray(claims.aud)?claims.aud.includes(env.ACCESS_AUD):claims.aud===env.ACCESS_AUD)||
    !Number.isFinite(claims.exp)||claims.exp<=now||
    (claims.nbf!=null&&(!Number.isFinite(claims.nbf)||claims.nbf>now)))return false;
  try{
    if(!keysCache||keysCache.issuer!==issuer||keysCache.expires<Date.now()){
      const response=await fetch(issuer+'/cdn-cgi/access/certs');
      if(!response.ok)return false;
      const body=await response.json();
      if(!Array.isArray(body.keys))return false;
      keysCache={issuer,keys:body.keys,expires:Date.now()+300000};
    }
    const jwk=keysCache.keys.find(key=>key.kid===header.kid&&key.kty==='RSA');
    if(!jwk)return false;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  }catch{return false;}
}

async function indexFromR2(env){
  if(!env.ARTIFACTS||!env.BETA_INDEX_KEY)return null;
  const object=await env.ARTIFACTS.get(env.BETA_INDEX_KEY);
  if(!object)return null;
  const index=await object.json();
  if(index.schema_version!=='beta-1'||!index.studies)return null;
  return index;
}
async function studyFromR2(env,entry){
  if(!entry?.key||!entry?.sha256||!entry.key.startsWith('beta/'))return null;
  const object=await env.ARTIFACTS.get(entry.key);
  if(!object)return null;
  const raw=await object.text();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))))
    .map(byte=>byte.toString(16).padStart(2,'0')).join('');
  return digest===entry.sha256?raw:null;
}

export async function onRequest({request,env}){
  if(!['GET','HEAD'].includes(request.method))return json({error:'Beta somente leitura.'},405);
  if(!await verifyAccessToken(request.headers.get('Cf-Access-Jwt-Assertion'),env))return json({error:'Acesso de testador não autorizado.'},401);
  const path=new URL(request.url).pathname;
  if(path==='/cdl/api/session')return json({role:'CDL',canPublish:false,beta:true});
  if(path==='/cdl/api/publication/current')return json({edition:'Beta histórica',period:'Pesquisas históricas',source:'Beta de teste',
    population:0,areas:[],salarios:null,sectors:[],softMarket:[],hardMarket:[],englishLevels:[],
    aiSalary:[],aiByArea2026:{},salarySimulation:{}});
  if(path==='/cdl/api/cdl/catalog')return json({rounds:[],current:{round:'historico',version:'beta'},history:[],
    approved:{},work:{},canPublish:false});
  if(path!=='/cdl/api/cdl/historical/researches'&&path!=='/cdl/api/cdl/historical/study')return json({error:'Rota indisponível na beta.'},404);
  let index;
  try{index=await indexFromR2(env);}catch{return json({error:'Produto beta indisponível.'},503);}
  if(!index)return json({error:'Produto beta não configurado.'},503);
  if(path.endsWith('/researches'))return json({data:[...RESEARCH_IDS].map(id=>index.studies[id]?.context).filter(Boolean)});
  const id=new URL(request.url).searchParams.get('research_id');
  if(!RESEARCH_IDS.has(id)||!index.studies[id])return json({error:'Pesquisa inexistente.'},404);
  let raw;
  try{raw=await studyFromR2(env,index.studies[id]);}catch{return json({error:'Produto beta indisponível.'},503);}
  if(!raw)return json({error:'Produto beta ausente ou com hash divergente.'},503);
  return new Response('{"data":'+raw+'}',{status:200,headers:{'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
