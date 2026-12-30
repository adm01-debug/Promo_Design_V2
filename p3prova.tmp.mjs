import {chromium} from 'playwright';

const BASE='http://127.0.0.1:5181';
const DIR=process.cwd()+'/docs/auditoria-design/prova-e413';
(async()=>{
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1920,height:1080}});
await page.addInitScript(()=>{ localStorage.setItem('promo-tour-completed', JSON.stringify({version:1,completedAt:new Date().toISOString()})); localStorage.setItem('promo-design-onboarded','1'); });
await page.goto(BASE+'/auth',{waitUntil:'networkidle'});
await page.fill('input[type=email]','teste@promo.local');
await page.fill('input[type=password]','ProvaLocal2026!');
await page.click('button[type=submit]');
await page.waitForURL(u=>!u.pathname.includes('/auth'),{timeout:30000});
await page.goto(BASE+'/dam/preview',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const painel=page.locator('aside').filter({hasText:'Tipo'}).first();
const artes=painel.getByText('Artes',{exact:true}).first();
console.log('antes:', await artes.getAttribute('aria-pressed'));
await artes.evaluate(el=>el.click());
await page.waitForTimeout(2500);
console.log('depois pressed=', await artes.getAttribute('aria-pressed'), 'url=', page.url());
await page.screenshot({path:DIR+'/e413-p3-filtro-artes.png'});
const cont=await painel.innerText();
console.log('painel:', cont.replace(/\n+/g,' / '));
await b.close();
})().catch(e=>{console.log('ERRO', e.message); process.exit(1)});
