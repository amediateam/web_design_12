import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
test('public capability reference contract',async({page},info)=>{
 await page.goto('/observation-lab');
 await expect(page.getByRole('heading',{name:'Public capability reference'})).toBeVisible();
 const names=await page.locator('#use-cases + .cards h3').allTextContents();
 expect(names).toEqual(['Customer support','Sales','Language tutoring','Medical services','Skills training']);
 await expect(page.getByRole('listitem').filter({hasText:'Face-only LiveKit integration'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Public source'})).toHaveAttribute('href','https://anam.ai/llms.txt');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await page.screenshot({path:info.outputPath('observation.png'),fullPage:true});
});
for(const path of ['/','/api','/pricing'])test('local geometry '+path,async({page},info)=>{
 await page.goto(path);await expect(page.locator('main h1')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
 const data=await page.evaluate(()=>{
  const selectors=['h1','h2','header','nav','main','footer','button','a[href]'];
  const visible=(el:Element)=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
  const nodes=selectors.map(selector=>{const matches=[...document.querySelectorAll(selector)].filter(visible);const el=matches[0];if(!el)return {selector,count:0};const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {selector,count:matches.length,rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:{fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,color:s.color,backgroundColor:s.backgroundColor,borderRadius:s.borderRadius,display:s.display,gap:s.gap,position:s.position,transform:s.transform,opacity:s.opacity}};});
  return {nodes,document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,viewportWidth:innerWidth,viewportHeight:innerHeight}};
 });
 expect(data.document.width).toBeLessThanOrEqual(data.document.viewportWidth+1);
 await writeFile(info.outputPath('geometry.json'),JSON.stringify({path,profile:info.project.name,...data},null,2));
});
