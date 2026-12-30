import { chromium } from '@playwright/test';
import fs from 'fs';
const BASE='http://127.0.0.1:5181';
const DIR='docs/auditoria-design/prova-e413';
const out=[]; const log=(s)=>{console.log(s);out.push(s);};
fs.mkdirSync(DIR,{recursive:true});
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
await page.addInitScript(()=>{ localStorage.setItem('promo-tour-completed', JSON.stringify({version:1,completedAt:new Date().toISOString()})); localStorage.setItem('promo-design-onboarded','1'); });
await page.goto(`${BASE}/auth`,{waitUntil:'networkidle'});
await page.fill('#email','teste@promo.local');
await page.locator('input[type=password]').fill('ProvaLocal2026!');
await page.click('button[type=submit]');
await page.waitForURL(u=>!u.toString().includes('/auth'),{timeout:30000});
log('LOGIN ok -> '+page.url());

// P1 - biblioteca /dam lista os 4 arquivos
await page.goto(`${BASE}/dam`,{waitUntil:'networkidle'});
await page.waitForTimeout(2500);
const lista=await page.getByText(/\.png$/).allInnerTexts();
log('P1 /dam lista: '+lista.length+' -> '+[...new Set(lista)].join(' | '));
await page.screenshot({path:`${DIR}/e413-p1-lista.png`});

// P2 e P3 - no /dam/preview, painel lateral
await page.goto(`${BASE}/dam/preview`,{waitUntil:'networkidle'});
await page.waitForTimeout(3000);
// fecha painel/drawer que abriu sozinho
let overlays=await page.locator('[data-state=open][aria-hidden=true]').count();
log('overlays abertos='+overlays);
for (let i=0;i<5 && overlays>0;i++){
  const fechar=page.getByRole('button',{name:/Fechar|Pular|Entendi|Começar|Agora não/i}).first();
  if(await fechar.count()){ await fechar.click({force:true}); } else { await page.keyboard.press('Escape'); }
  await page.waitForTimeout(700);
  overlays=await page.locator('[data-state=open][aria-hidden=true]').count();
}
log('overlays apos fechar='+overlays+' | busca='+(await page.locator('#filtro-buscar').count()));
const busca=page.locator('#filtro-buscar');
log('busca count='+await busca.count());
await busca.fill('Caneca,');
await page.waitForTimeout(2000);
const n2=await page.getByText(/\.png$/).allInnerTexts();
log('P2 busca "Caneca," -> '+n2.length+': '+[...new Set(n2)].join(' | '));
await page.screenshot({path:`${DIR}/e413-p2-busca-virgula.png`});
console.log('ASIDE2:', (await page.locator('aside').last().innerText().catch(()=>'-')).slice(0,300).replace(/\n+/g,' / '));
await busca.fill(''); await page.waitForTimeout(1500);

const painel=page.locator('aside').nth(-2);
const chip=painel.getByText('Artes',{exact:true});
log('P3 chip Artes count='+await chip.count());
await chip.click({force:true}); await page.waitForTimeout(2200);
await page.waitForTimeout(1500);
const cont=await painel.innerText();
const tot=(cont.match(/(\d+) assets?/)||[])[1]; log('ASIDE-2: '+cont.slice(0,220).replace(/\n+/g,' / '));
log('P3 filtro Artes -> '+tot+' assets | url='+new URL(page.url()).searchParams.get('type')+' | chips='+cont.replace(/\n+/g,' / '));
await page.screenshot({path:`${DIR}/e413-p3-filtro-artes.png`});
await chip.click({force:true}); await page.waitForTimeout(1800);

// P4 favorito
await page.getByRole('button',{name:'Abrir detalhes do asset'}).first().click();
await page.waitForTimeout(1500);
const fav=page.getByRole('button',{name:/Favoritar|Desfavoritar/}).first();
log('P4 favorito count='+await fav.count()+' pressed='+await fav.getAttribute('aria-pressed'));
await page.screenshot({path:`${DIR}/e413-p4a-antes.png`});
await fav.click(); await page.waitForTimeout(1800);
const fav2=page.getByRole('button',{name:/Desfavoritar|Favoritar/}).first();
log('P4 depois: label='+await fav2.getAttribute('aria-label')+' pressed='+await fav2.getAttribute('aria-pressed'));
await page.screenshot({path:`${DIR}/e413-p4-favorito.png`});
await page.keyboard.press('Escape'); await page.waitForTimeout(800);

// P5 rascunho duplicado
await page.goto(`${BASE}/mockup/drafts`,{waitUntil:'networkidle'});
await page.waitForTimeout(3000);
const bodyD=await page.locator('body').innerText();
log('P5 drafts: url='+page.url()+' | texto='+bodyD.slice(0,160).replace(/\n+/g,' / '));
await page.screenshot({path:`${DIR}/e413-p5a-drafts.png`});
const dup=page.getByRole('button',{name:/Duplicar/i}).first();
if(await dup.count()){ await dup.click(); await page.waitForTimeout(3000);
  log('P5 apos duplicar: url='+page.url());
  await page.screenshot({path:`${DIR}/e413-p5-rascunho-duplicado.png`}); }
else log('P5 sem botao Duplicar nesta tela');
await b.close();
fs.writeFileSync('/tmp/e413-out.txt',out.join('\n'));
console.log('\n===== E413 =====\n'+out.join('\n'));
