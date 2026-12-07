// 07/12/2026 — totehm.com : la porte a les DEUX façons d'entrer des quatre sites (Wah : « email ou connect with my
// TOTEHM, comme sur higher.boutique »). WITH MY TOTEHM (choisie d'abord) : le NOM → `sso-name` envoie le code à
// l'email de ce TOTEHM, que la page ne voit jamais, puis rend la session. WITH MY EMAIL : comme avant. Un « @ » tapé
// dans le nom passe à l'email. Auth, fonctions et tables simulées ; aucune écriture en production.
import {launch,page,ok} from './harness.mjs';
const origin='https://www.totehm.com',SB='https://abujjbkbbiumxrokozph.supabase.co';
const member={id:'22222222-2222-4222-8222-222222222222',aud:'authenticated',role:'authenticated',email:'wah@example.test',is_anonymous:false,app_metadata:{},user_metadata:{}};
const JWT=['{"alg":"HS256","typ":"JWT"}',JSON.stringify({sub:member.id,exp:4102444800,role:'authenticated'})]
  .map(s=>Buffer.from(s).toString('base64url')).join('.')+'.sig';
const json=b=>({status:200,contentType:'application/json',body:JSON.stringify(b)});
const browser=await launch();
try{
  const A={otp:0,user:null}, NOMS=[];
  const network=async url=>{
    if(url.origin!==SB||!url.pathname.startsWith('/auth/v1/')) return null;
    const p=url.pathname.slice(9);
    if(p==='settings') return json({external:{anonymous_users:false,email:true}});
    if(p==='otp'){A.otp++;return json({});}
    if(p==='user') return A.user?json(A.user):{status:401,contentType:'application/json',body:'{"msg":"no session"}'};
    return json({});
  };
  const functions={'sso-name':b=>{NOMS.push(b);
    if(b.action==='send') return b.name==='nobody'?{error:'unknown'}:{ok:true};
    if(b.code==='123456'){A.user=member;return {access_token:JWT,refresh_token:'rt-1'};}
    return {error:'wrong'};}};
  const {pg,log}=await page(browser,{dir:'com',origin,session:false,network,functions,
    tables:{profiles:()=>A.user?[{id:member.id,pseudo:'Vallerand'}]:[]},viewport:{width:390,height:844}});
  await pg.goto(origin+'/totehm#in');
  await pg.waitForFunction(()=>document.body.classList.contains('is-door'));await pg.waitForTimeout(400);
  const vu=await pg.evaluate(()=>({q:document.getElementById('door-q').textContent,
    ways:[...document.querySelectorAll('#mw-ways .mw-way')].map(b=>b.textContent+(b.classList.contains('is-on')?'*':'')),
    nom:!!document.getElementById('mw-tname').offsetParent, mail:!!document.getElementById('mw-email').offsetParent,
    focus:document.activeElement&&document.activeElement.id}));
  ok(vu.q==='Sign in with your TOTEHM'&&vu.ways.join()==='With my TOTEHM*,With my email'&&vu.nom&&!vu.mail&&vu.focus==='mw-tname',
    'la porte : deux façons d\'entrer, WITH MY TOTEHM d\'abord, son champ a le curseur '+JSON.stringify(vu));
  await pg.fill('#mw-tname','nobody');await pg.press('#mw-tname','Enter');
  await pg.waitForFunction(()=>/no TOTEHM by this name/.test(document.getElementById('mw-note').textContent));
  ok(await pg.isHidden('#mw-code')&&await pg.isVisible('#mw-ways'),'un nom inconnu se dit (« new here? use your email »), on reste aux deux portes');
  await pg.fill('#mw-tname','Vallerand');await pg.press('#mw-tname','Enter');
  await pg.waitForSelector('#mw-code:not(.hide)');
  const code=await pg.evaluate(()=>({q:document.getElementById('door-q').textContent,ways:!!document.getElementById('mw-ways').offsetParent,
    note:document.getElementById('mw-note').textContent}));
  ok(code.q==='The code from the email of Vallerand'&&!code.ways&&A.otp===0&&NOMS.at(-1).action==='send'&&NOMS.at(-1).name==='Vallerand',
    'WITH MY TOTEHM : le code part à l\'email de ce TOTEHM, jamais montré à la page '+JSON.stringify(code));
  await pg.fill('#mw-code','000000');await pg.$eval('#mw-code',e=>e.dispatchEvent(new Event('input',{bubbles:true})));
  await pg.waitForFunction(()=>/wrong code/.test(document.getElementById('mw-note').textContent));
  ok(true,'un code faux se dit, et propose d\'en demander un autre');
  await pg.evaluate(()=>history.replaceState(null,'','/totehm#in'));await pg.reload();
  await pg.waitForFunction(()=>document.body.classList.contains('is-door'));
  await pg.waitForFunction(()=>!document.getElementById('mw-code').classList.contains('hide'));
  ok(await pg.textContent('#door-q')==='The code from the email of Vallerand','un onglet rechargé (retour de la boîte mail) reprend à l\'étape du code');
  await pg.fill('#mw-code','123456');await pg.$eval('#mw-code',e=>e.dispatchEvent(new Event('input',{bubbles:true})));
  await pg.waitForFunction(()=>!document.body.classList.contains('is-door'),null,{timeout:12000});
  ok(NOMS.filter(b=>b.action==='verify').length>=2,'le bon code : session ouverte, la porte se referme, le TOTEHM s\'ouvre');
  const err=log.errors.filter(e=>e.startsWith('pageerror'));
  ok(!err.length,'aucune erreur '+err.join(' | '));
}finally{}
// 2 · un email tapé dans WITH MY TOTEHM passe tout seul à l'email ; WITH MY EMAIL reste la porte d'avant.
try{
  const A={otp:0};
  const network=async url=>{
    if(url.origin!==SB||!url.pathname.startsWith('/auth/v1/')) return null;
    const p=url.pathname.slice(9);
    if(p==='settings') return json({external:{anonymous_users:false,email:true}});
    if(p==='otp'){A.otp++;return json({});}
    if(p==='user') return {status:401,contentType:'application/json',body:'{"msg":"no session"}'};
    return json({});
  };
  const NOMS=[];
  const {pg,log}=await page(browser,{dir:'com',origin,session:false,network,functions:{'sso-name':b=>{NOMS.push(b);return {ok:true};}},viewport:{width:1280,height:800}});
  await pg.goto(origin+'/totehm#in');
  await pg.waitForFunction(()=>document.body.classList.contains('is-door'));await pg.waitForTimeout(400);
  await pg.fill('#mw-tname','wah@example.test');await pg.press('#mw-tname','Enter');
  await pg.waitForSelector('#mw-code:not(.hide)');
  ok(A.otp===1&&!NOMS.length&&await pg.isVisible('#mw-email')&&await pg.inputValue('#mw-email')==='wah@example.test'&&await pg.textContent('#door-q')==='The code from your email',
    'un email tapé dans WITH MY TOTEHM part par l\'email, sans détour');
  await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(_){} history.replaceState(null,'','/totehm#in'); });await pg.reload();
  await pg.waitForFunction(()=>document.body.classList.contains('is-door'));
  await pg.click('#mw-ways [data-way="email"]');
  ok(await pg.textContent('#door-q')==='Sign in with your email'&&await pg.isVisible('#mw-email')&&await pg.isHidden('#mw-tname'),
    'WITH MY EMAIL : la question et le champ suivent la porte choisie');
  const err=log.errors.filter(e=>e.startsWith('pageerror'));
  ok(!err.length,'aucune erreur '+err.join(' | '));
}finally{ await browser.close(); }
