import {chromium} from 'playwright';
const BASE='http://127.0.0.1:5181';
const DIR=process.cwd()+'/docs/auditoria-design/prova-e413';
(async()=>{
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1600,height:1000}});
await page.addInitScript(()=>{ localStorage.setItem('promo-tour-completed', JSON.stringify({version:1,completedAt:new Date().toISOString()})); localStorage.setItem('promo-design-onboarded','1'); });
await page.goto(BASE+'/auth',{waitUntil:'networkidle'});
await page.fill('input[type=email]','teste@promo.local');
await page.fill('input[type=password]','ProvaLocal2026!');
await page.click('button[type=submit]');
await page.waitForURL(u=>!u.pathname.includes('/auth'),{timeout:30000});
await page.goto(BASE+'/mockup/templates',{waitUntil:'networkidle'});
await page.waitForTimeout(2500);
await page.screenshot({path:DIR+'/e413-p5a-templates.png'});
const dup=page.getByText('Duplicar',{exact:true}).first();
console.log('duplicar count', await dup.count());
if(await dup.count()){ await dup.evaluate(el=>el.click()); await page.waitForTimeout(3000); }
console.log('url', page.url());
await page.goto(BASE+'/mockup/drafts',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const nomes=await page.locator('h3, [class*=font-medium]').allInnerTexts();
console.log('drafts textos:', [...new Set(nomes.filter(t=>t && t.length<60))].slice(0,12).join(' | '));
await page.screenshot({path:DIR+'/e413-p5b-rascunhos.png'});
await b.close();
})().catch(e=>{console.log('ERRO', e.message); process.exit(1)});
