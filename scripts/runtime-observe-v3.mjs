import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='https://anam.ai';
const routes=['/','/api','/pricing','/interactive-avatars','/about','/research','/blog','/case-studies','/changelog','/integrations','/resources/glossary','/get-demo','/docs','/docs/api-reference','/docs/javascript-sdk/quickstart'];
const profiles=[{name:'desktop',width:1280,height:800},{name:'tablet',width:768,height:1024},{name:'mobile',width:393,height:851}];
const result={protocol:'bounded public observation; media and external analytics blocked; no avatar sessions, form submissions or private APIs',routes:[],samples:[],links:[],stop:null};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const allowed=u=>{try{let x=new URL(u);return x.protocol==='https:'&&['anam.ai','www.anam.ai','framerusercontent.com','fonts.gstatic.com','fonts.googleapis.com'].includes(x.hostname)}catch{return false}};
const browser=await chromium.launch();
try{
 const context=await browser.newContext({serviceWorkers:'block',permissions:[]});
 const api=context.request;
 for(const path of routes){
  if(result.stop)break;
  try{const res=await api.get(root+path,{timeout:15000,maxRedirects:0,failOnStatusCode:false}); const status=res.status(); result.routes.push({path,status,location:res.headers().location??null,contentType:res.headers()['content-type']??null}); if([401,403,429].includes(status))result.stop='ACCESS_LIMIT_'+status;await res.dispose();}catch(e){result.routes.push({path,error:String(e)});}
  await delay(900);
 }
 await context.close();
 for(const profile of profiles){
  if(result.stop)break;
  const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:1,serviceWorkers:'block',permissions:[],reducedMotion:'no-preference'});
  await ctx.route('**/*',async route=>{const req=route.request(); if(result.stop||!allowed(req.url())||req.method()!=='GET'||['media','websocket'].includes(req.resourceType())||/\/(?:_vercel|analytics|telemetry|api\/session)\//.test(new URL(req.url()).pathname))return route.abort();return route.continue();});
  const page=await ctx.newPage();
  page.on('response',res=>{if(allowed(res.url())&&[401,403,429].includes(res.status()))result.stop='ACCESS_LIMIT_'+res.status();});
  for(const path of ['/','/api','/pricing']){
   if(result.stop)break;
   const row={profile:profile.name,path,viewport:profile,errors:[]};result.samples.push(row);
   const onerror=e=>row.errors.push(e.name);page.on('pageerror',onerror);
   try{
    const res=await page.goto(root+path,{waitUntil:'domcontentloaded',timeout:30000});row.status=res?.status();row.finalPath=new URL(page.url()).pathname;
    if(result.stop||row.status!==200)continue;
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2500))]));await page.waitForTimeout(800);
    const measure=()=>page.evaluate(()=>{
     const selectors=['h1','h2','header','nav','main','footer','button','a[href]'];
     const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
     const nodes=selectors.map(selector=>{const matches=[...document.querySelectorAll(selector)].filter(visible);const el=matches[0];if(!el)return {selector,count:0};const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {selector,count:matches.length,rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:{fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,color:s.color,backgroundColor:s.backgroundColor,borderRadius:s.borderRadius,display:s.display,gap:s.gap,position:s.position,transform:s.transform,opacity:s.opacity}};});
     const links=[...new Set([...document.querySelectorAll('a[href]')].map(a=>{try{let u=new URL(a.href);return u.origin===location.origin?u.pathname:null}catch{return null}}).filter(Boolean))].sort();
     const anim=document.getAnimations().slice(0,100).map(a=>{const e=a.effect,t=e?.getTiming();return {playState:a.playState,duration:typeof t?.duration==='number'?t.duration:null,delay:t?.delay??null,iterations:Number.isFinite(t?.iterations)?t.iterations:null,easing:t?.easing??null};});
     return {nodes,links,document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,viewportWidth:innerWidth,viewportHeight:innerHeight},fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),animations:anim,counts:{videos:document.querySelectorAll('video').length,images:document.images.length,iframes:document.querySelectorAll('iframe').length,buttons:document.querySelectorAll('button').length,ariaExpanded:document.querySelectorAll('[aria-expanded]').length}};
    });
    row.initial=await measure();await page.waitForTimeout(600);row.settled=await measure();
    for(const link of row.settled.links)if(!result.links.includes(link))result.links.push(link);
    const shot=await page.screenshot({timeout:10000,animations:'allow'});row.viewportImageSha256=createHash('sha256').update(shot).digest('hex');
   }catch(e){row.error=String(e).slice(0,500)}finally{page.off('pageerror',onerror);await delay(900)}
  }
  await ctx.close();
 }
}finally{await browser.close();await mkdir('artifacts/runtime-v3',{recursive:true});await writeFile('artifacts/runtime-v3/observations.json',JSON.stringify(result,null,2));console.log(JSON.stringify({routeProbes:result.routes.length,route200:result.routes.filter(x=>x.status===200).length,samples:result.samples.length,measured:result.samples.filter(x=>x.settled).length,links:result.links.length,stop:result.stop}));}
