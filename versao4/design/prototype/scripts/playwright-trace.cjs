// Shared browser adapter for CI evidence. Test assertions stay in their original files.
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const directory=process.env.P02_TRACE_DIR;
let sequence=0;
if(directory)mkdirSync(directory,{recursive:true});

function tracedBrowser(browser){
  const contexts=new Set();
  async function start(context){
    if(!directory)return context;
    const name=(process.env.P02_TEST_NAME||'browser')+'-'+(++sequence);
    await context.tracing.start({screenshots:true,snapshots:true,sources:true});
    let saved=false;
    async function save(){
      if(saved)return;
      saved=true;
      try{await context.tracing.stop({path:join(directory,name+'.zip')});}
      catch(error){console.error('Não foi possível salvar o trace '+name+': '+error.message);}
    }
    contexts.add(save);
    return new Proxy(context,{get(target,key){
      if(key==='close')return async(...args)=>{await save();return target.close(...args);};
      const value=target[key];
      return typeof value==='function'?value.bind(target):value;
    }});
  }
  return new Proxy(browser,{get(target,key){
    if(key==='newContext')return async(...args)=>start(await target.newContext(...args));
    if(key==='newPage')return async(...args)=>{
      const page=await target.newPage(...args);
      await start(page.context());
      return page;
    };
    if(key==='close')return async(...args)=>{
      for(const save of contexts)await save();
      return target.close(...args);
    };
    const value=target[key];
    return typeof value==='function'?value.bind(target):value;
  }});
}

module.exports={chromium:new Proxy(chromium,{get(target,key){
  if(key==='launch'||key==='connectOverCDP')return async(...args)=>tracedBrowser(await target[key](...args));
  const value=target[key];
  return typeof value==='function'?value.bind(target):value;
}})};
