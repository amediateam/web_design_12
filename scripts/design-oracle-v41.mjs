import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
const root='https://anam.ai',local='http://127.0.0.1:4173';
const sizes=[['historical',1280,800],['historical',768,1024],['historical',393,851],['historical',1024,768],['historical',600,900],['historical',480,800],['boundary',809,900],['boundary',810,900],['holdout',360,800],['holdout',540,900],['holdout',900,900],['holdout',1152,800]];
const paths=['/','/api','/pricing'];
const output={protocol:'Frozen historical V4 oracle plus fresh same-viewport V4/V4.1 comparisons; four new holdout widths. Sequential resize; independent headings and fallback font; metadata only.',samples:[],stop:null};
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit',detached:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const allowed=u=>{try{const x=new URL(u);return x.protocol==='https:'&&['anam.ai','www.anam.ai','framerusercontent.com','fonts.gstatic.com','fonts.googleapis.com'].includes(x.hostname)}catch{return false}};
const measure=()=>({
 viewport:{width:innerWidth,height:innerHeight},
 fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),
 nodes:['h1','h2','header','nav','main','footer','button','a[href]'].map(selector=>{
 const els=[...document.querySelectorAll(selector)].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'});
 const e=els[0];if(!e)return{selector,count:0};const r=e.getBoundingClientRect(),s=getComputedStyle(e);
 return {selector,count:els.length,rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','borderRadius','display','gap','position','transform','opacity'].map(k=>[k,s[k]]))};}),
 animations:document.getAnimations().slice(0,100).map(a=>{const e=a.effect,t=e?.getTiming(),target=e?.target;return {playState:a.playState,duration:typeof t?.duration==='number'?t.duration:null,delay:t?.delay??null,easing:t?.easing??null,target:target?.tagName??null,targetRole:target?.getAttribute?.('role')??null,targetNamed:target?.hasAttribute?.('data-framer-name')??false};}),
 document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}
});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(local)).ok)break;}catch{}await sleep(250);}
 browser=await chromium.launch();
 for(const path of paths){
  if(output.stop)break;
  const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,serviceWorkers:'block',permissions:[],reducedMotion:'no-preference'});
  await ctx.route('**/*',async route=>{const r=route.request(),u=r.url();if(output.stop||!allowed(u)||r.method()!=='GET'||['media','websocket'].includes(r.resourceType())||/\/(?:_vercel|analytics|telemetry|api\/session)\//.test(new URL(u).pathname))return route.abort();return route.continue();});
  const original=await ctx.newPage();original.on('response',r=>{if(allowed(r.url())&&[401,403,429].includes(r.status()))output.stop='ACCESS_LIMIT_'+r.status();});
  const localCtx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,serviceWorkers:'block'});
  const base=await localCtx.newPage(),candidate=await localCtx.newPage();
  try{
   const res=await original.goto(root+path,{waitUntil:'domcontentloaded',timeout:30000});if(res?.status()!==200||output.stop){output.samples.push({path,status:res?.status(),error:'ORIGINAL_UNAVAILABLE'});continue;}
   await original.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
   await base.goto(local+path+'?renderer=v4');await candidate.goto(local+path+'?renderer=v41');await base.locator('main h1').waitFor();await candidate.locator('main h1').waitFor();
   for(const [split,width,height] of sizes){
    if(output.stop)break;
    const row={path,split,width,height};output.samples.push(row);
    try{
     for(const p of [original,base,candidate])await p.setViewportSize({width,height});
     await original.waitForTimeout(900);row.original=await original.evaluate(measure);row.baseline=await base.evaluate(measure);row.candidate=await candidate.evaluate(measure);
     await original.waitForTimeout(600);row.originalSettled=await original.evaluate(measure);
    }catch(e){row.error=String(e).slice(0,400)}
   }
  }catch(e){output.samples.push({path,error:String(e).slice(0,400)})}finally{await ctx.close();await localCtx.close();await sleep(1000)}
 }
}finally{
 if(browser)await browser.close();
 try{process.kill(-server.pid,'SIGTERM')}catch{}
 await mkdir('artifacts/design-v41',{recursive:true});
 const comparisons=[];for(const row of output.samples){if(!row.originalSettled||!row.baseline||!row.candidate)continue;const get=(v,s)=>v.nodes.find(n=>n.selector===s);for(const selector of ['h1','header','nav']){const a=get(row.originalSettled,selector),b=get(row.baseline,selector),c=get(row.candidate,selector);if(!a?.rect||!b?.rect||!c?.rect)continue;for(const field of ['fontSize','lineHeight','letterSpacing','fontWeight']){const values=[a,b,c].map(n=>parseFloat(n.style[field]));if(values.every(Number.isFinite))comparisons.push({path:row.path,split:row.split,width:row.width,selector,field,original:values[0],baseline:values[1],candidate:values[2],baselineError:Math.abs(values[0]-values[1]),candidateError:Math.abs(values[0]-values[2])});}for(const field of ['x','y','width','height']){const values=[a,b,c].map(n=>n.rect[field]);comparisons.push({path:row.path,split:row.split,width:row.width,selector,field,original:values[0],baseline:values[1],candidate:values[2],baselineError:Math.abs(values[0]-values[1]),candidateError:Math.abs(values[0]-values[2])});}}}
 output.comparisons=comparisons;
 const raw=await readFile('baseline-v4/oracle.json');
 if(createHash('sha256').update(raw).digest('hex')!=='9f14603ecdf0404b89aacc3951d1bcf7c1cb626c36eaf507dc776ed84a37a518')throw Error('Historical oracle integrity mismatch');
 const prior=JSON.parse(raw);const historical=[];
 for(const x of prior.comparisons){
  const row=output.samples.find(s=>s.path===x.path&&s.width===x.width&&s.split==='historical');
  const node=row?.candidate?.nodes.find(n=>n.selector===x.selector);
  const value=node?.rect?(x.field in node.rect?node.rect[x.field]:parseFloat(node.style[x.field])):null;
  const valid=Number.isFinite(value),error=valid?Math.abs(x.original-value):null;
  historical.push({...x,newCandidate:value,newError:error,protected:x.candidateError<.001,protectedPass:x.candidateError<.001&&valid&&error<.001,wasRegression:x.candidateError>x.baselineError+.001,regressionResolved:x.candidateError>x.baselineError+.001&&valid&&error<=x.baselineError+.001});
 }
 output.historical=historical;output.historicalSummary={total:historical.length,measured:historical.filter(r=>r.newError!==null).length,protected:historical.filter(r=>r.protected).length,protectedPass:historical.filter(r=>r.protectedPass).length,oldRegressions:historical.filter(r=>r.wasRegression).length,resolved:historical.filter(r=>r.regressionResolved).length,exact:historical.filter(r=>r.newError!==null&&r.newError<.001).length};
 console.log('HISTORICAL '+JSON.stringify(output.historicalSummary));
 const summary={samples:output.samples.length,measured:output.samples.filter(s=>s.originalSettled&&s.candidate&&s.baseline).length,comparisons:comparisons.length,improved:comparisons.filter(r=>r.candidateError<r.baselineError-0.001).length,worse:comparisons.filter(r=>r.candidateError>r.baselineError+0.001).length,exact:comparisons.filter(r=>r.candidateError<0.001).length,holdout:comparisons.filter(r=>r.split==='holdout').length,stop:output.stop};
 output.summary=summary;await writeFile('artifacts/design-v41/oracle.json',JSON.stringify(output,null,2));console.log(JSON.stringify(summary));
 if(output.historicalSummary.protectedPass!==171||output.historicalSummary.measured!==194)process.exitCode=1;
}
