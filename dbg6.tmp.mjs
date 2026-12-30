import { chromium } from '@playwright/test';
import fs from 'fs';
const BASE='http://127.0.0.1:5181';
const env=Object.fromEntries(fs.readFileSync('.env.local','utf8').trim().split('\n').map(l=>l.split('=')).map(([k,...v])=>[k,v.join('=')]));
const tr=await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:'teste@promo.local',password:'Prova123!'})});
const sess=await tr.json();
const b=await chromium.launch(); const page=await b.newPage();
await page.addInitScript(([s])=>{
  localStorage.setItem('promo-design-remember-device','true');
  localStorage.setItem('sb-fygxlswpkjtjpcefjfty-auth-token', JSON.stringify(s));
  const O=window.fetch;
  window.fetch=function(u,o){ const s=String(u); if(/rest\/v1\/assets|rest\/v1\/organization/.test(s)) console.log('FETCH',o&&o.method||'GET',s.slice(0,90)); return O.apply(this,arguments); };
},[{access_token:sess.access_token,token_type:'bearer',expires_in:sess.expires_in,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:sess.refresh_token,user:sess.user}]);
page.on('console', m=>{const t=m.text(); if(/^.?(FETCH|CORS|\[Auth|erro)/.test(t)) console.log('C:',t.slice(0,150));});
await page.goto(`${BASE}/auth`,{waitUntil:'networkidle'});
await page.waitForTimeout(4000);
console.log('URL', page.url());
await b.close();
