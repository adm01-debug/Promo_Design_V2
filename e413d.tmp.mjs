import { chromium } from '@playwright/test';
import fs from 'fs';
const BASE='http://127.0.0.1:5181';
const DIR='docs/auditoria-design/prova-e413';
const out=[]; const log=(s)=>{console.log(s);out.push(s);};
fs.mkdirSync(DIR,{recursive:true});
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
await page.goto(`${BASE}/auth`,{waitUntil:'networkidle'});
await page.fill('#email','teste@promo.local');
await page.locator('input[type=password]').fill('ProvaLocal2026!');
await page.click('button[type=submit]');
await page.waitForURL(u=>!u.toString().includes('/auth'),{timeout:30000});
log('LOGIN ok -> '+page.url());

await page.goto(`${BASE}/dam`,{waitUntil:'networkidle'});
await page.waitForTimeout(3000);
const n1=await page.getByText(/\.png$/).allInnerTexts();
log('P1 DAM lista: '+n1.length+' -> '+n1.join(' | '));
await page.screenshot({path:`${DIR}/e413-p1-lista.png`});

const busca=page.getByPlaceholder('Buscar por nome ou conteúdo…').first();
await busca.fill('Caneca,');
await page.waitForTimeout(1800);
const n2=await page.getByText(/\.png$/).allInnerTexts();
log('P2 busca "Caneca," -> '+n2.length+': '+n2.join(' | '));
await page.screenshot({path:`${DIR}/e413-p2-busca-virgula.png`});
await busca.fill(''); await page.waitForTimeout(1200);

const grupo=page.getByRole('group',{name:'Filtrar por tipo'});
log('P3 grupo filtro: '+await grupo.count());
await grupo.getByText('Artes',{exact:true}).click();
await page.waitForTimeout(1800);
const n3=await page.getByText(/\.png$/).allInnerTexts();
log('P3 filtro Artes -> '+n3.length+': '+n3.join(' | ')+' | url='+new URL(page.url()).searchParams.get('type'));
await page.screenshot({path:`${DIR}/e413-p3-filtro-artes.png`});
await grupo.getByText('Artes',{exact:true}).click(); await page.waitForTimeout(1200);

await page.goto(`${BASE}/dam/preview`,{waitUntil:'networkidle'});
await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Abrir detalhes do asset'}).first().click();
await page.waitForTimeout(1500);
const fav=page.getByRole('button',{name:/Favoritar|Desfavoritar/}).first();
log('P4 favorito count='+await fav.count()+' pressed='+await fav.getAttribute('aria-pressed'));
await page.screenshot({path:`${DIR}/e413-p4a-antes.png`});
await fav.click(); await page.waitForTimeout(1500);
const fav2=page.getByRole('button',{name:/Desfavoritar|Favoritar/}).first();
log('P4 depois: label='+await fav2.getAttribute('aria-label')+' pressed='+await fav2.getAttribute('aria-pressed'));
await page.screenshot({path:`${DIR}/e413-p4-favorito.png`});

await page.goto(`${BASE}/mockup/drafts`,{waitUntil:'networkidle'});
await page.waitForTimeout(2500);
const antes=await page.getByText(/rascunho/i).count();
const dup=page.getByRole('button',{name:/Duplicar/i}).first();
const temDup=await dup.count();
log('P5 rascunhos: mencoes='+antes+' botaoDuplicar='+temDup);
if(temDup){ await page.screenshot({path:`${DIR}/e413-p5a-drafts.png`}); await dup.click(); await page.waitForTimeout(2500);
  log('P5 apos duplicar: url='+page.url());
  await page.screenshot({path:`${DIR}/e413-p5-rascunho-duplicado.png`}); }
await b.close();
fs.writeFileSync('/tmp/e413-out.txt',out.join('\n'));
console.log('\n===== E413 =====\n'+out.join('\n'));
