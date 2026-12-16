import {test,expect} from '@playwright/test';
for(const path of ['/','/api','/pricing'])test('V4 opt-in '+path,async({page},info)=>{
 await page.goto(path+'?renderer=v4');await expect(page.locator('.v4-renderer main h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await page.getByRole('link',{name:'Return to accepted V3'}).click();await expect(page.locator('.v4-renderer')).toHaveCount(0);await expect(page.locator('main h1')).toBeVisible();
});
test('V4 motion accessibility',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/?renderer=v4');await page.getByRole('button',{name:'Toggle motion sample'}).click();await expect(page.locator('.v4-motion-dot')).toHaveAttribute('data-active','true');expect(await page.locator('.v4-motion-dot').evaluate(e=>getComputedStyle(e).transitionDuration)).toBe('0s');});
