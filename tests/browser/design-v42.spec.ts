import {test,expect} from '@playwright/test';
for(const path of ['/','/api','/pricing'])test('V4.2 opt-in '+path,async({page})=>{
 await page.goto(path+'?renderer=v42');await expect(page.locator('.v42-renderer main h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await page.getByRole('link',{name:'Return to accepted V3'}).click();await expect(page.locator('.v42-renderer')).toHaveCount(0);await expect(page.locator('main h1')).toBeVisible();
});
test('V4.2 independent spacing boundaries',async({page})=>{
 await page.goto('/api?renderer=v42');const h=page.locator('main h1');await expect(h).toBeVisible();
 for(const [width,y,size] of [[809,160,24],[810,160,32],[999,160,32],[1000,270,32]]){await page.setViewportSize({width,height:900});await expect(h).toHaveCSS('font-size',size+'px');expect((await h.boundingBox())?.y).toBeCloseTo(y,2);}
 await page.goto('/pricing?renderer=v42');await expect(h).toBeVisible();
 for(const [width,x] of [[809,20],[810,24],[999,24],[1000,32]]){await page.setViewportSize({width,height:900});expect((await h.boundingBox())?.x).toBeCloseTo(x,2);}
});
