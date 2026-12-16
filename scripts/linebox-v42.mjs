import {chromium} from '@playwright/test';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
const raw=await readFile('baseline-v42/oracle.json');
const baseline=JSON.parse(raw);
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173','--strictPort'],{detached:true,stdio:'inherit'});
const url='http://127.0.0.1:4173';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mode=process.argv.includes('--integrated')?'integrated':'trial';
const result={mode,sourceHash:createHash('sha256').update(raw).digest('hex'),samples:[],comparisons:[],frozenHistorical:[],frozenFresh:[],network:'localhost only'};
let browser;
const measure=()=>{const nodes=['h1','h2','header','nav','main','footer','button','a[href]'].map(selector=>{const els=[...document.querySelectorAll(selector)].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'});const e=els[0];if(!e)return {selector,count:0};const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {selector,count:els.length,rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(['fontSize','lineHeight','letterSpacing','fontWeight'].map(k=>[k,s[k]]))};});return {nodes,viewport:{width:innerWidth,height:innerHeight}};};
const get=(v,x)=>{const n=v?.nodes.find(n=>n.selector===x.selector);return n?.rect?(x.field in n.rect?n.rect[x.field]:parseFloat(n.style[x.field])):null};
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(250)}
 browser=await chromium.launch();
 const ctx=await browser.newContext({deviceScaleFactor:1,serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 const page=await ctx.newPage();
 for(const path of ['/','/api','/pricing']){
  await page.goto(url+path+'?renderer=v42');await page.locator('.v42-renderer h1').waitFor();await page.evaluate(()=>document.fonts.ready);
  const rows=baseline.samples.filter(r=>r.path===path&&r.candidate);
  for(const r of rows){
   await page.setViewportSize({width:r.width,height:r.height});
   const h=page.locator('main h1');
   await h.evaluate(e=>e.style.removeProperty('line-height'));
   const current=await page.evaluate(measure);
   if(path==='/api'&&r.width>=810)await h.evaluate(e=>e.style.lineHeight='120%');
   const candidate=await page.evaluate(measure);
   await h.evaluate(e=>e.style.removeProperty('line-height'));
   result.samples.push({path,width:r.width,height:r.height,current,candidate});
  }
 }
 await ctx.close();
 const compare=(rows,kind)=>rows.map(x=>{
  const r=result.samples.find(r=>r.path===x.path&&r.width===x.width);
  const prev=kind==='frozen'?x.newCandidate:x.candidate,prevError=kind==='frozen'?x.newError:x.candidateError;
  const v=get(r?.candidate,x),c=get(r?.current,x);
  const valid=Number.isFinite(v)&&Number.isFinite(c)&&Number.isFinite(prev)&&Number.isFinite(prevError);
  const err=valid?Math.abs(v-x.original):null;
  return {path:x.path,width:x.width,selector:x.selector,field:x.field,original:x.original,previous:prev,current:c,candidate:v,previousError:prevError,error:err,valid,protected:prevError<.001,protectedPass:valid&&prevError<.001&&err<.001,worse:valid&&err>prevError+.001,currentMatches:valid&&Math.abs(c-prev)<.001};
 });
 result.comparisons=compare(baseline.comparisons,'fresh');
 result.frozenHistorical=compare(baseline.frozenHistorical,'frozen');
 result.frozenFresh=compare(baseline.frozenFresh,'frozen');
 const summarize=rows=>({total:rows.length,valid:rows.filter(x=>x.valid).length,exact:rows.filter(x=>x.valid&&x.error<.001).length,protected:rows.filter(x=>x.protected).length,protectedPass:rows.filter(x=>x.protectedPass).length,worse:rows.filter(x=>x.worse).length,currentMatches:rows.filter(x=>x.currentMatches).length});
 result.summary={all:summarize(result.comparisons),historical:summarize(result.frozenHistorical),fresh:summarize(result.frozenFresh)};
 const wide=result.comparisons.filter(x=>x.path==='/api'&&x.width>=810&&x.selector==='h1'&&x.field==='height');
 result.wide=wide;result.wideExact=wide.filter(x=>x.error<.001).length;
 const groups=Object.values(result.summary);
 const pass=groups.every(x=>x.total===x.valid&&x.protected===x.protectedPass&&x.worse===0&&(mode==='integrated'||x.currentMatches===x.total))&&wide.length===9&&result.wideExact===9;
 // In integrated mode verify actual stylesheet, not merely injected trial.
 result.integratedWideExact=wide.filter(x=>Math.abs(x.current-x.original)<.001).length;
 result.pass=pass&&(mode!=='integrated'||result.integratedWideExact===9);
 if(!result.pass)process.exitCode=1;
}finally{
 if(browser)await browser.close();try{process.kill(-server.pid,'SIGTERM')}catch{}
 await mkdir('artifacts/linebox-v42',{recursive:true});await writeFile('artifacts/linebox-v42/report.json',JSON.stringify(result,null,2));
 console.log('LINEBOX '+JSON.stringify({mode,summary:result.summary,wideExact:result.wideExact,integratedWideExact:result.integratedWideExact,pass:result.pass}));
}
