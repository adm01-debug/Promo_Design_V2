import { chromium } from '@playwright/test';
const BASE='http://127.0.0.1:5181';
const b=await chromium.launch(); const page=await b.newPage();
page.on('pageerror', e=>console.log('PAGEERR', String(e).slice(0,300)));
page.on('console', m=>{ if(m.type()==='error'||m.type()==='warning') console.log('C-'+m.type(), m.text().slice(0,250)); });
page.on('requestfailed', r=>console.log('FAIL', r.url().slice(0,110), r.failure()&&r.failure().errorText));
await page.goto(`${BASE}/auth`,{waitUntil:'networkidle'});
await page.waitForTimeout(3000);
// preenche e observa
await page.fill('input[type=email]','teste@promo.local');
await page.fill('input[type=password]','Prova123!');
await page.click('button[type=submit]');
await page.waitForTimeout(6000);
console.log('URL', page.url());
const txt = await page.locator('body').innerText();
const idx = txt.search(/inválid|erro|falh|incorret/i);
console.log('ERRO NA TELA:', idx>=0 ? txt.slice(Math.max(0,idx-60), idx+120).replace(/\n+/g,' / ') : 'nenhum');
await b.close();
