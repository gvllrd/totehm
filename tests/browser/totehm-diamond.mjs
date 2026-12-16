import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {launch, page, USER} from './harness.mjs';

const out=process.argv[2]||'/tmp/totehm-diamond';
mkdirSync(out,{recursive:true});
const browser=await launch();
const com='https://www.totehm.com',higher='https://www.higher.boutique',space='https://www.totehm.space';
const referenceCommit='fe83626';
const oldHTML=execFileSync('git',['show',referenceCommit+':boutique/index.html'],{encoding:'utf8'});
const token='00112233-4455-4677-8899-aabbccddeeff',code='a'.repeat(64);
const habit={t:'Run before sunrise',t0:'Run before sunrise',is:['flow']};
const story={id:'11111222-3333-4444-8555-666667777777',text:'Learning to slow down',is:['focus']};
const totehm={signed_in:true,habits:[habit],objectives:[],objs:{},repulsions:[],stories:[story],visions:[]};
const front='/assets/totehmize/forever-front.webp';
const cloth={id:token,title:'Champion S149',image_url:higher+front,max_pieces:12,claimed:1,
  printful_variant_map:{M:{sync_variant_id:1234,availability:'active'}}};
const defaults={sso_epoch:1,name_available:true,my_totehm:totehm,my_landing:{signed_in:true,pseudo:'fixture'},
  my_box_matter:({p_kind})=>p_kind==='story'?{text:story.text,matter:{habits:[{text:habit.t}]}}:{text:habit.t,matter:{stories:[story]}},
  my_box_shots:[],totehmization_supports:[cloth],totehmization_mine:[],my_boutique_board:{signed_in:true,cloths:[],luxury:[]},
  totehmization_handoff:{token},totehmization_submit_v2:{id:token,status:'requested'}};
let current,device;
const settings=()=>device==='mobile'?{viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1280,height:840},hasTouch:false};
const authSession={access_token:'test-at',refresh_token:'test-rt',token_type:'bearer',expires_in:3600,user:USER};
async function setup({origin=com,rpc={},session=true,cross=false,historic=false,video=false}={}){
  const dir=origin===com?'com':origin===higher?'boutique':'space';
  current=await page(browser,{...settings(),session,sessionOrigins:cross?[com]:null,dir,origin,ecosystem:true,
    recordVideo:video?{dir:join(out,'raw-video'),size:{width:390,height:844}}:undefined,
    rpc:{...defaults,...rpc},tables:{profiles:[{pseudo:'fixture'}],totehms:[{user_id:USER.id,habits:[habit],vis:'private'}],totehm_cloth_support:[cloth]},
    functions:{'sso-mint':{code},'sso-redeem':{token_hash:'local-sso-proof'}},
    network:(url,request)=>{
      if(historic&&url.origin===higher&&request.isNavigationRequest())return {status:200,body:oldHTML,contentType:'text/html'};
      if(url.pathname==='/auth/v1/verify') return {status:200,contentType:'application/json',body:JSON.stringify(authSession)};
      return null;
    }});
  current.pg.setDefaultTimeout(7500);
  current.pg.on('pageerror',error=>console.error(error.stack));
  return current.pg;
}
const tap=locator=>device==='mobile'?locator.tap():locator.click();
const snap=name=>current.pg.screenshot({path:join(out,name+'-'+device+'.png'),animations:'disabled'});
async function finish(message){
  assert.deepEqual(current.log.errors,[],message);
  console.log('PASS',device,message);
  await current.ctx.close();
}
async function ready(pg,view){
  await pg.waitForFunction(view=>document.querySelector('.td-plan')?.dataset.view===view,view);
  await pg.waitForFunction(()=>{
    const roll=document.querySelector('.td-roll');
    return !roll?.getAnimations().some(animation=>animation.playState==='running');
  });
}
async function move(pg,dir){
  await tap(pg.locator('.td-joy [data-dir='+dir+']'));
  await ready(pg,dir);
}
async function centre(pg){
  await tap(pg.getByRole('button',{name:'Back to the centre'}));
  await ready(pg,'center');
}
async function unfold(pg,view){
  await tap(pg.locator('#tz-totem'));
  if(view!=='stories'&&view!=='visions')await tap(pg.locator('#bv-grind-toggle'));
  const all=pg.locator('[data-bv-view]');
  assert.equal(await all.count(),5);
  await tap(pg.locator('[data-bv-view='+view+']'));
}
async function compare(){
  const pg=await setup({origin:higher,historic:true});
  await pg.goto(higher+'/streetwear?mode=streetwear');
  await pg.locator('#tz-joy:not([hidden])').waitFor();
  await snap('boutique-historique');
  const metrics=await pg.locator('#tz-joy').boundingBox();
  const original=await pg.locator('#tz-joy .tz-stick').boundingBox();
  await tap(pg.locator('#tz-joy [data-dir=right]'));
  await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='right');
  await tap(pg.locator('#tz-joy .tz-stick'));
  await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='center');
  await finish(referenceCommit+' historique · touches, retour');
  const now=await setup({origin:higher});
  await now.goto(higher+'/streetwear');
  await ready(now,'center');await snap('boutique-restaure');
  const geometry=await now.locator('#tz-joy').boundingBox();
  const stick=await now.locator('#tz-joy .td-stick').boundingBox();
  assert.equal(geometry.height,metrics.height);
  assert.equal(stick.width,original.width);
  assert(Math.abs(stick.x-original.x)<1&&Math.abs(stick.y-original.y)<=3);
  assert.deepEqual(await now.locator('#tz-joy [data-dir] path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d'))),
    ['M3 10 L8 5 L13 10','M10 3 L5 8 L10 13','M6 3 L11 8 L6 13','M3 6 L8 11 L13 6']);
  if(device==='desktop'){
    await now.locator('#tzv-element').focus();
    await now.keyboard.press('ArrowRight');await ready(now,'right');
    await now.keyboard.press('ArrowLeft');await ready(now,'center');
  }else{
    const cdp=await current.ctx.newCDPSession(now);
    const swipe=async(x,y,dx,dy)=>{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/5,y:y+dy*i/5}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    };
    await swipe(stick.x+24,stick.y+24,50,0);await ready(now,'right');
    await swipe(stick.x+24,stick.y+24,-50,0);await ready(now,'center');
    await swipe(110,460,100,0);await ready(now,'right');
    await swipe(220,620,-100,0);await ready(now,'center');
  }
  await finish('Boutique restaurée · mêmes chevrons, géométrie, gestes et retour');
}
async function comLaunch(kind){
  let issued=0,redeemed=0;
  const pg=await setup({origin:com,cross:true,rpc:{
    totehmization_handoff:body=>{assert.deepEqual(body,{p_box_kind:'habit',p_box_ref:habit.t});issued++;return {token};},
    totehmization_redeem:body=>{assert.deepEqual(body,{p_token:token});redeemed++;return {kind:'habit',ref:habit.t};}
  }});
  await pg.goto(com+'/totehm');
  await pg.waitForSelector('body.lv-c:not(.ses-attente)');
  await tap(pg.locator('#lvn-up'));
  await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='h'&&!window.__totehm_lv().bouge);
  assert.equal(await pg.locator('#lv-totehmize .tz-card').count(),3);
  assert.equal(await pg.locator('#lv-totehmize .tz-card a:visible').count(),3);
  if(kind==='streetwear'){
    await snap('com-totehmize');
    await tap(pg.getByRole('button',{name:'See the S149 front and back'}));
    const zoom=pg.locator('.te-zoom[open]');
    await tap(zoom.getByRole('button',{name:'Turn to back'}));
    await zoom.locator('.te-back[aria-hidden=false] img').evaluate(img=>img.decode());
    assert.match(await zoom.locator('.te-back img').getAttribute('src'),/forever-back/);
    await snap('com-s149-verso');
    await tap(zoom.getByRole('button',{name:'Close preview'}));
    await tap(pg.getByRole('button',{name:'What is Totehmization?'}));
    const info=pg.locator('#lv-tz-info');
    assert.match(await info.getByRole('table').innerText(),/AI-assisted illustration[\s\S]*€900/);
    assert.equal(await info.locator('tbody tr').count(),7);
    assert.equal(await info.getByText('Limited collection').getAttribute('href'),higher+'/streetwear?view=collection');
    assert(await info.getByRole('table').evaluate(table=>table.scrollWidth<=table.clientWidth+1));
    await snap('com-info');
    await tap(info.getByRole('button',{name:'Close Totehmization info'}));
  }
  await tap(pg.locator('#tz-choose'));await unfold(pg,'habits');
  if(kind==='streetwear')await snap('com-selecteur');
  await tap(pg.locator('#tz-source-list button').filter({hasText:habit.t}).first());
  const destination=kind==='streetwear'?higher:space, path='/'+kind;
  const link=pg.locator('#lv-tz-'+(kind==='luxury'?'hand':kind));
  await Promise.all([pg.waitForURL(u=>u.origin===destination&&u.pathname===path),tap(link)]);
  await ready(pg,'center');
  await pg.locator('[data-source-editor] .bp-text').filter({hasText:habit.t}).waitFor();
  assert.equal(issued,1);assert.equal(redeemed,1);
  assert(!pg.url().includes('request=')&&!pg.url().includes('#sso='));
  assert.equal(current.log.functions.filter(r=>r.name==='sso-mint').at(-1).body.target,kind==='streetwear'?'boutique':'space');
  assert.equal(current.log.functions.filter(r=>r.name==='sso-redeem').length,1);
  await snap(kind+'-element-recu');
  await tap(pg.getByRole('button',{name:'Change Element'}));
  await tap(pg.locator('[data-bv-view=stories]'));
  await tap(pg.locator('[data-source-list] button').filter({hasText:story.text}));
  assert.match(await pg.locator('[data-source-editor] .bp-box').innerText(),/Learning to slow down/);
  assert.equal(await pg.locator('[data-source-editor] .bp-box').evaluate(el=>el.style.getPropertyValue('--skin')),'#743169');
  await move(pg,'up');await centre(pg);
  assert.match(await pg.locator('[data-source-editor] .bp-box').innerText(),/Learning to slow down/);
  await finish('COM → '+kind+' · SSO, sélection reçue, édition et retour au centre');
}
async function direct(kind){
  const origin=kind==='streetwear'?higher:space,street=kind==='streetwear',lux=kind==='luxury';
  const min=street?300:lux?700:900;
  let paper=false;
  const pg=await setup({origin,rpc:{paper_status:()=>({totehmize:paper})}});
  await pg.goto(origin+'/'+kind);
  await ready(pg,'center');
  await unfold(pg,'stories');
  await tap(pg.locator('[data-source-list] button').filter({hasText:story.text}));
  await tap(pg.locator('[data-source-editor] [data-bp=mini]'));
  await move(pg,'left');
  const piece=pg.locator('.td-panel[data-pos=left]');
  await tap(piece.locator('.te-view'));
  const viewer=pg.locator('.te-zoom[open]');
  if(street){
    await tap(viewer.getByRole('button',{name:'Turn to back'}));
    await viewer.locator('.te-back[aria-hidden=false] img').evaluate(img=>img.decode());
  }else{
    await viewer.locator('.te-front img').evaluate(img=>img.decode());
    await snap(kind+'-vue-entiere');
    await tap(viewer.getByRole('button',{name:'Zoom in'}));
    assert(await viewer.locator('.te-image-window').evaluate(el=>el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight));
    await snap(kind+'-zoom-entier');
    await tap(viewer.getByRole('button',{name:'View detail'}));
    await viewer.locator('.te-back[aria-hidden=false] img').evaluate(img=>img.decode());
    assert.match(await viewer.locator('.te-back img').getAttribute('src'),/-detail\.webp$/);
    await tap(viewer.getByRole('button',{name:'Zoom in'}));
    await viewer.locator('.te-image-window').evaluate(view=>new Promise(resolve=>requestAnimationFrame(()=>{
      if(view.scrollWidth>view.clientWidth)resolve(view.scrollLeft>0);else resolve(true);
    }))).then(aligned=>assert(aligned,'detail zoom opens on the patch side'));
    await snap(kind+'-zoom-detail');
  }
  await tap(viewer.getByRole('button',{name:'Close preview'}));
  if(street){
    assert.equal(await piece.getByText(/Limited collection · View collection/).getAttribute('href'),higher+'/streetwear?view=collection');
    await tap(piece.getByRole('radio',{name:'M',exact:true}));
    await piece.locator('[name=title]').fill('Reference fixture');
    await piece.locator('[name=reference_artist]').fill('Reference author');
    await piece.locator('[data-slot=reference] input[type=file]').first().setInputFiles('boutique/assets/totehmize/forever-front.webp');
  }else if(lux){
    assert.equal(await piece.locator('[data-slot=reference]').count(),0);
    await piece.locator('[name=item]').fill('Monogram Trunk');
    assert.deepEqual(await piece.locator('[name=brand] option').allTextContents(),['Choose a brand','Hermès','Louis Vuitton','Gucci']);
    await piece.locator('[name=brand]').selectOption('Louis Vuitton');
    await piece.locator('[data-slot=support] input[type=file]').first().setInputFiles('space/assets/totehmize/timekiller.webp');
  }else{
    assert.equal(await piece.locator('[data-slot]').count(),0);
    await piece.locator('[name=brief]').fill('Explore memory and movement.');
  }
  if(street||lux)await piece.locator('.cv-snap img:not([hidden])').waitFor();
  await centre(pg);await move(pg,'right');
  const artist=pg.locator('.td-panel[data-pos=right]');
  if(street)await artist.locator('[name=artist]').fill('International artist fixture');
  else{
    await tap(artist.getByText('Help me find a local artist',{exact:true}));
    assert(await artist.locator('[name=gallery]').isHidden());
    await artist.locator('[name=city]').fill('Lisbon');
    await artist.locator('[name=country]').fill('Portugal');
  }
  const budget=artist.locator('[name=budget]');
  assert.equal(await budget.getAttribute('placeholder'),'From €'+min);
  await budget.fill(String(min-.01));await snap(kind+'-artist');
  await centre(pg);await move(pg,'up');
  await pg.locator('[name=signature]').fill('studio');
  assert.equal(await pg.locator('.td-panel[data-pos=up] .cv-sign.is-totehm').count(),street?0:1);
  await centre(pg);await move(pg,'down');
  const submit=pg.getByRole('button',{name:'Submit your request'});
  await tap(submit);
  await pg.getByText(new RegExp('Enter a budget of at least €'+min)).waitFor();
  await tap(pg.getByRole('button',{name:'Open Artist'}));await ready(pg,'right');
  await budget.fill(String(min));
  await centre(pg);await move(pg,'down');
  assert.match(await pg.locator('.cv-review').innerText(),/Learning to slow down/);
  await tap(submit);await pg.getByText(/confirmed TOTEHM Paper is required to submit/).waitFor();
  assert.equal(current.log.upload.length,0);
  paper=true;
  await centre(pg);await move(pg,'down');await pg.getByText('TOTEHM Paper · €300 · Confirmed').waitFor();
  await snap(kind+'-recapitulatif');await tap(submit);
  await pg.getByRole('status').filter({hasText:/request.*sent/i}).waitFor();
  const payload=current.log.rpc.find(entry=>entry.name==='totehmization_submit_v2')?.body;
  assert.equal(payload.p_kind,kind);assert.equal(payload.p_box_kind,'story');assert.equal(payload.p_box_ref,story.id);
  assert.deepEqual(payload.p_pick,[{kind:'habits',text:habit.t}]);
  assert.equal(payload.p_budget_cents,min*100);
  if(street){assert.equal(payload.p_variant_id,1234);assert.match(payload.p_brief.reference.path,/\/reference\//);}
  else{
    assert.equal(payload.p_artist,null);assert.equal(payload.p_brief.city,'Lisbon');assert.equal(payload.p_brief.country,'Portugal');
    assert(!payload.p_brief.reference);
    if(lux)assert.match(payload.p_brief.support.path,/\/support\//);
  }
  assert.equal(current.log.upload.length,kind==='artwork'?0:1);
  await finish(kind+' en direct · taille ou support, zoom, artiste, seuil, Paper, envoi');
}
async function legacy(){
  const pg=await setup({origin:higher,rpc:{totehmization_redeem:{kind:'habit',ref:habit.t}}});
  await pg.goto(higher+'/?mode=luxury&request='+token);
  await pg.waitForURL(u=>u.origin===space&&u.pathname==='/luxury');await ready(pg,'center');
  await pg.locator('[data-source-editor] .bp-text').filter({hasText:habit.t}).waitFor();
  assert(!pg.url().includes('request='));
  await pg.goto(higher+'/luxury?paid=1');
  await pg.waitForURL(u=>u.origin===space&&u.pathname==='/luxury'&&u.searchParams.get('paid')==='1');
  await pg.getByRole('heading',{name:'My luxury requests'}).waitFor();
  await pg.locator('#art-status').filter({hasText:/Payment status/}).waitFor();
  await pg.goto(higher+'/streetwear?view=collection');
  await ready(pg,'left');await pg.getByRole('radio',{name:'M'}).waitFor();
  await finish('Liens historiques Luxury, retour Checkout et lien Collection');
}
async function noAccess(){
  const pg=await setup({origin:space,rpc:{totehmization_redeem:{error:'handoff_unavailable'}}});
  await pg.goto(space+'/artwork?request='+token);
  await pg.getByText(/previous Element is unavailable/).waitFor();
  assert(await pg.getByRole('button',{name:'Unfold my TOTEHM'}).isVisible());
  assert.equal(await pg.locator('[data-source-editor] .bp-text').count(),0);
  await finish('Jeton expiré ou indisponible · aucune box importée');
}
async function record(){
  const pg=await setup({origin:space,video:true});
  await pg.goto(space+'/luxury');await ready(pg,'center');
  await pg.waitForTimeout(500);
  await move(pg,'left');await pg.waitForTimeout(750);await snap('space-luxury-piece');
  await centre(pg);await pg.waitForTimeout(280);
  await move(pg,'right');await pg.waitForTimeout(750);
  await centre(pg);await pg.waitForTimeout(280);
  await move(pg,'up');await pg.waitForTimeout(750);
  await centre(pg);await pg.waitForTimeout(440);
  const video=pg.video();
  await finish('Mouvement du losange sur Space');
  await video.saveAs(join(out,'space-losange-mobile.webm'));
  await video.delete();
}

try{
  for(device of ['desktop','mobile']){
    await compare();
    for(const kind of ['streetwear','luxury','artwork']){await comLaunch(kind);await direct(kind);}
    await legacy();await noAccess();
  }
  await record();
}catch(error){
  if(current){console.error(current.pg.url(),current.log.errors);await snap('echec');}
  throw error;
}finally{await browser.close();}
