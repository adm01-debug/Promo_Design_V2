import { chromium } from '@playwright/test';
import fs from 'fs';
const BASE='http://127.0.0.1:5181';
const env=Object.fromEntries(fs.readFileSync('.env.local','utf8').trim().split('\n').map(l=>l.split('=')).map(([k,...v])=>[k,v.join('=')]));
const tr=await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:'teste@promo.local',password:'Prova123!'})});
const sess=await tr.json();
const b=await chromium.launch(); const page=await b.newPage();
await page.addInitScript(([s])=>{localStorage.setItem('promo-design-remember-device','true');localStorage.setItem('sb-fygxlswpkjtjpcefjfty-auth-token',JSON.stringify(s));},[{access_token:sess.access_token,token_type:'bearer',expires_in:sess.expires_in,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:sess.refresh_token,user:sess.user}]);
await page.goto(`${BASE}/auth`,{waitUntil:'domcontentloaded'});
await page.waitForTimeout(3000);
console.log('URL apos /auth:', page.url());
const r = await page.evaluate(async (env)=>{
  const tok = JSON.parse(localStorage.getItem('sb-fygxlswpkjtjpcefjfty-auth-token'));
  const res = await fetch(env.url+'/rest/v1/assets?select=id,name,asset_type',{headers:{apikey:env.key,Authorization:'Bearer '+tok.access_token}});
  return {status:res.status, body:(await res.text()).slice(0,220)};
}, {url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_PUBLISHABLE_KEY});
console.log('REST', r.status, r.body);
await b.close();
