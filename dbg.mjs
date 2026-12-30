import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1500, height: 950 } })).newPage();
await p.goto('http://127.0.0.1:5181/auth', { waitUntil: 'networkidle' });
if (await p.locator('input[type=email]').count()) {
  await p.fill('input[type=email]', 'teste@promo.local');
  await p.fill('input[type=password]', 'Teste@1234');
  await p.click('button[type=submit]');
  await p.waitForTimeout(7000);
}
await p.goto('http://127.0.0.1:5181/dam', { waitUntil: 'networkidle' });
await p.waitForTimeout(12000);
const t = await p.locator('main').innerText().catch(()=> p.locator('body').innerText());
console.log('MAIN:', t.slice(0, 800).replace(/\n+/g,' | '));
await b.close();
