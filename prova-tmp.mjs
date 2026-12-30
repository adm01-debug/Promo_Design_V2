import { chromium } from 'playwright';
const OUT = process.argv[2];
const b = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } });
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:5181/auth', { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
await p.fill('input[type=email]', 'teste@promo.local');
await p.fill('input[type=password]', 'Teste@1234');
await p.click('button[type=submit]');
await p.waitForURL(u => !u.toString().includes('/auth'), { timeout: 30000 });
await p.waitForTimeout(3000);
console.log('LOGIN_OK=' + p.url());
const main = p.locator('main');

await p.goto('http://127.0.0.1:5181/dam', { waitUntil: 'networkidle' });
await p.waitForTimeout(11000);
let t = await main.innerText();
console.log('P1_todos_4=' + (t.includes('Banner promo.png') && t.includes('Caneca, azul.png')));
await p.screenshot({ path: OUT + '/p1-dam-lista.png' });

const busca = p.getByPlaceholder(/Buscar|buscar/i).first();
console.log('TEM_CAMPO_BUSCA=' + (await busca.count()));
if (await busca.count()) {
  await busca.fill('Caneca, azul');
  await p.waitForTimeout(4000);
  t = await main.innerText();
  console.log('P2_TEXTO=' + t.replace(/\n+/g,' | ').slice(-400));
  await p.screenshot({ path: OUT + '/p2-busca-virgula.png' });
  await busca.fill('');
  await p.waitForTimeout(2500);
}
const artes = p.getByRole('button', { name: 'Artes' }).first();
console.log('TEM_BOTAO_ARTES=' + (await artes.count()));
if (await artes.count()) { await artes.click(); await p.waitForTimeout(3000); }
t = await main.innerText();
console.log('P3_TEXTO=' + t.replace(/\n+/g,' | ').slice(-400));
await p.screenshot({ path: OUT + '/p3-filtro-artes.png' });
await b.close();
