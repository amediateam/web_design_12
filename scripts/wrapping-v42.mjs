import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const result={protocol:'Public read-only observation. Same document resized; independent holdout measured separately by acceptance oracle. No original text, font bytes, screenshots or source retained.',samples:[],breakpoints:[],stop:null};
const root='https://anam.ai';
const allowed=u=>{try{const x=new URL(u);return x.protocol==='https:'&&['anam.ai','www.anam.ai','framerusercontent.com','fonts.gstatic.com','fonts.googleapis.com'].includes(x.hostname)}catch{return false}};
const measure=()=>{const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'};
const box=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','whiteSpace','textWrap','wordBreak','overflowWrap','maxWidth','minWidth','paddingLeft','paddingRight','display','gap','justifyContent','alignItems'].map(k=>[k,s[k]]))}};
const h=[...document.querySelectorAll('h1')].find(visible);if(!h)return null;const data=box(h),s=getComputedStyle(h);
const walker=document.createTreeWalker(h,NodeFilter.SHOW_TEXT);const lines=[];let node;let chars=0,words=0;
while(node=walker.nextNode()){const text=node.textContent??'';chars+=text.length;words+=text.trim()?text.trim().split(/\s+/).length:0;for(let i=0;i<text.length;i++){if(/\s/.test(text[i]))continue;const range=document.createRange();range.setStart(node,i);range.setEnd(node,i+1);const r=range.getBoundingClientRect();if(!r.width||!r.height)continue;let line=lines.find(l=>Math.abs(l.y-r.y)<1);if(!line){line={y:r.y,x:r.x,right:r.right,bottom:r.bottom,chars:0};lines.push(line)}line.x=Math.min(line.x,r.x);line.right=Math.max(line.right,r.right);line.bottom=Math.max(line.bottom,r.bottom);line.chars++;}}
const c=document.createElement('canvas').getContext('2d');c.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;const m=c.measureText('Hg');
const navs=[...document.querySelectorAll('nav')].filter(visible).map(e=>({...box(e),inHeader:!!e.closest('header'),inFooter:!!e.closest('footer'),items:[...e.querySelectorAll('a,button')].filter(visible).slice(0,30).map(x=>({tag:x.tagName,...box(x)}))}));
return {viewport:{width:innerWidth,height:innerHeight},heading:{...data,chars,words,lines:lines.sort((a,b)=>a.y-b.y),fontMetrics:{ascent:m.fontBoundingBoxAscent,descent:m.fontBoundingBoxDescent,inkAscent:m.actualBoundingBoxAscent,inkDescent:m.actualBoundingBoxDescent},ancestors:[...function*(e){for(let i=0;e&&i<4;i++,e=e.parentElement)yield e}(h.parentElement)].map(box)},navs};};
const browser=await chromium.launch();
try{for(const path of ['/','/api','/pricing']){
 if(result.stop)break;const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,permissions:[],serviceWorkers:'block'});
 await ctx.route('**/*',async route=>{const req=route.request();if(result.stop||!allowed(req.url())||req.method()!=='GET'||['media','websocket'].includes(req.resourceType())||/\/(?:_vercel|analytics|telemetry|api\/session)\//.test(new URL(req.url()).pathname))return route.abort();return route.continue()});
 const p=await ctx.newPage();p.on('response',r=>{if(allowed(r.url())&&[401,403,429].includes(r.status()))result.stop='ACCESS_LIMIT_'+r.status()});
 try{const res=await p.goto(root+path,{waitUntil:'domcontentloaded',timeout:30000});if(res?.status()!==200||result.stop)continue;await p.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
 for(const [width,height] of [[360,800],[393,851],[480,800],[540,900],[600,900],[768,1024],[809,900],[810,900],[900,900],[1024,768],[1280,800]]){if(result.stop)break;await p.setViewportSize({width,height});await p.waitForTimeout(550);result.samples.push({path,width,height,measurement:await p.evaluate(measure)})}
 if(!result.stop){
 const key=path==='/'?'lineCount':path==='/api'?'y':'x';
 const val=m=>key==='lineCount'?m.heading.lines.length:m.heading.rect[key];
 const brackets=path==='/'?[[540,600]]:path==='/api'?[[900,1024]]:[[900,1024]];
 for(let [low,high] of brackets){const probes=[];const probe=async width=>{await p.setViewportSize({width,height:900});await p.waitForTimeout(400);const m=await p.evaluate(measure);const v=val(m);probes.push({width,value:v});return v};const a=await probe(low),b=await probe(high);
 if(a!==b)while(high-low>1&&!result.stop){const mid=Math.floor((low+high)/2),v=await probe(mid);if(v===a)low=mid;else if(v===b)high=mid;else break;}
 result.breakpoints.push({path,key,low,high,lowValue:a,highValue:b,probes});
 }
 }
 }catch(e){result.samples.push({path,error:String(e).slice(0,300)})}finally{await ctx.close()}
}}finally{await browser.close();await mkdir('artifacts/wrapping-v42',{recursive:true});await writeFile('artifacts/wrapping-v42/observations.json',JSON.stringify(result,null,2));console.log(JSON.stringify({samples:result.samples.length,measured:result.samples.filter(x=>x.measurement).length,breakpoints:result.breakpoints,stop:result.stop}))}
