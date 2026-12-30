import {createClient} from '@supabase/supabase-js';
import fs from 'fs';
const env=Object.fromEntries(fs.readFileSync('.env.local','utf8').split('\n').filter(l=>l.includes('=')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim()];}));
const sb=createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
const {error:le}=await sb.auth.signInWithPassword({email:'teste@promo.local',password:'ProvaLocal2026!'});
const {data:{user}}=await sb.auth.getUser();
console.log('user', user?.id);
const {data,error}=await sb.from('mockup_drafts').insert({ user_id:user.id, name:'Modelo caneca azul', product_name:'Caneca azul', product_sku:'CAN-AZ', editor_state:{meta:{isTemplate:true}} }).select('id,name').single();
console.log(error?('erro '+error.message+' '+error.code):('ok '+JSON.stringify(data)));
