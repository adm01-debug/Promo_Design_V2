import { chromium } from '@playwright/test';
import fs from 'fs';
const BASE='http://127.0.0.1:5181';
const DIR='docs/auditoria-design/prova-e413';
const out=[]; const log=(s)=>{console.log(s);out.push(s);};
const env=Object.fromEntries(fs.readFileSync('.env.local','utf8').trim().split('\n').map(l=>l.split('=')).map(([k,...v])=>[k,v.join('=')]));
const tr=await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:'teste@promo.local',password:'Prova123!'})});
const s=await tr.json();
log('TOKEN '+tr.status+' user='+s.user.id);

const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
await page.goto(`${BASE}/auth`,{waitUntil:'domcontentloaded'});
await page.evaluate(([sess])=>{
  localStorage.setItem('promo-design-remember-device','true');
  localStorage.setItem('sb-fygxlswpkjtjpcefjfty-auth-token', JSON.stringify(sess));
},[{access_token:s.access_token,token_type:'bearer',expires_in:s.expires_in,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:s.refresh_token,user:s.user}]);
await page.goto(`${BASE}/dam`,{waitUntil:'networkidle'});
await page.waitForTimeout(4000);
log('URL: '+page.url());
const n1=await page.getByText(/\.png$/).allInnerTexts();
log('P1 DAM lista: '+n1.length+' -> '+n1.join(' | '));
await page.screenshot({path:`${DIR}/e413-p1-lista.png`});
if(n1.length===0){ log('ABORT: lista vazia'); await b.close(); fs.writeFileSync('/tmp/e413-out.txt',out.join('\n')); process.exit(0); }

const busca=page.getByPlaceholder('Buscar por nome ou conteúdo…').first();
await busca.fill('Caneca,');
await page.waitForTimeout(1600);
const n2=await page.getByText(/\.png$/).allInnerTexts();
log('P2 busca "Caneca," -> '+n2.length+': '+n2.join(' | '));
await page.screenshot({path:`${DIR}/e413-p2-busca-virgula.png`});
await busca.fill(''); await page.waitForTimeout(1200);

const grupo=page.getByRole('group',{name:'Filtrar por tipo'});
log('P3 grupo filtro: '+await grupo.count());
await grupo.getByText('Artes',{exact:true}).click();
await page.waitForTimeout(1600);
const n3=await page.getByText(/\.png$/).allInnerTexts();
log('P3 filtro Artes -> '+n3.length+': '+n3.join(' | ')+' | url='+new URL(page.url()).searchParams.get('type'));
await page.screenshot({path:`${DIR}/e413-p3-filtro-artes.png`});
await grupo.getByText('Artes',{exact:true}).click(); await page.waitForTimeout(1200);

await page.goto(`${BASE}/dam/preview`,{waitUntil:'networkidle'});
await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Abrir detalhes do asset'}).first().click();
await page.waitForTimeout(1200);
const fav=page.getByRole('button',{name:/Favoritar|Desfavoritar/}).first();
log('P4 favorito count='+await fav.count()+' pressed='+await fav.getAttribute('aria-pressed'));
await page.screenshot({path:`${DIR}/e413-p4a-antes.png`});
await fav.click(); await page.waitForTimeout(1500);
const fav2=page.getByRole('button',{name:/Desfavoritar|Favoritar/}).first();
log('P4 depois: label='+await fav2.getAttribute('aria-label')+' pressed='+await fav2.getAttribute('aria-pressed'));
await page.screenshot({path:`${DIR}/e413-p4-favorito.png`});
const ls=await page.evaluate(()=>Object.keys(localStorage).filter(k=>/favorit/i.test(k)).map(k=>k+' = '+String(localStorage.getItem(k)).slice(0,200)));
log('P4 storage: '+(ls.join(' ; ')||'(vazio)'));
await b.close();
fs.writeFileSync('/tmp/e413-out.txt',out.join('\n'));
console.log('\n===== E413 =====\n'+out.join('\n'));
