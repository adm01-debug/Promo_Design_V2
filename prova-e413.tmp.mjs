import { chromium } from '@playwright/test';
const BASE = 'http://127.0.0.1:5181';
const DIR = 'docs/auditoria-design/prova-e413';
const out = [];
const log = (s) => { console.log(s); out.push(s); };
const nomes = async (page) => page.locator('img[alt$=".png"], [title$=".png"]').allInnerTexts().catch(() => []);

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 140)); });

await page.goto(`${BASE}/auth`, { waitUntil: 'domcontentloaded' });
await page.fill('input[type=email]', 'teste@promo.local');
await page.fill('input[type=password]', 'Prova123!');
await page.click('button[type=submit]');
await page.waitForURL((u) => !u.toString().includes('/auth'), { timeout: 30000 });
log('LOGIN ok -> ' + page.url());

await page.goto(`${BASE}/dam`, { waitUntil: 'networkidle' });
const nomesCards = await page.getByText(/\.png$/).allInnerTexts();
log('P1 DAM lista: ' + nomesCards.length + ' -> ' + nomesCards.join(' | '));
await page.screenshot({ path: `${DIR}/e413-p1-lista.png` });

const busca = page.getByPlaceholder('Buscar por nome ou conteúdo…').first();
await busca.fill('Caneca,');
await page.waitForTimeout(1200);
const n2 = await page.getByText(/\.png$/).allInnerTexts();
log('P2 busca "Caneca," -> ' + n2.length + ': ' + n2.join(' | '));
await page.screenshot({ path: `${DIR}/e413-p2-busca-virgula.png` });
await busca.fill('');
await page.waitForTimeout(800);

const grupo = page.getByRole('group', { name: 'Filtrar por tipo' });
log('P3 grupo filtro: ' + (await grupo.count()));
const chip = grupo.getByText('Artes', { exact: true });
await chip.click();
await page.waitForTimeout(1400);
const n3 = await page.getByText(/\.png$/).allInnerTexts();
log('P3 filtro Artes -> ' + n3.length + ': ' + n3.join(' | ') + ' | url=' + page.url());
await page.screenshot({ path: `${DIR}/e413-p3-filtro-artes.png` });
await chip.click();
await page.waitForTimeout(800);

await page.goto(`${BASE}/dam/preview`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'Abrir detalhes do asset' }).first().click();
await page.waitForTimeout(900);
const fav = page.getByRole('button', { name: /Favoritar|Desfavoritar/ }).first();
log('P4 favorito encontrado=' + (await fav.count()) + ' pressed=' + (await fav.getAttribute('aria-pressed')));
await fav.click();
await page.waitForTimeout(1000);
const fav2 = page.getByRole('button', { name: /Desfavoritar|Favoritar/ }).first();
log('P4 apos clique: label=' + (await fav2.getAttribute('aria-label')) + ' pressed=' + (await fav2.getAttribute('aria-pressed')));
await page.screenshot({ path: `${DIR}/e413-p4-favorito.png` });
const ls = await page.evaluate(() => Object.keys(localStorage).filter((k) => /favorit/i.test(k)).map((k) => k + ' = ' + String(localStorage.getItem(k)).slice(0, 160)));
log('P4 localStorage: ' + (ls.join(' ; ') || '(vazio)'));

await b.close();
console.log('\n===== E413 =====\n' + out.join('\n'));
