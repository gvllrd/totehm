import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {launch, page, USER} from './harness.mjs';

const out=process.argv[2]||'/tmp/totehm-diamond';
mkdirSync(out,{recursive:true});
const browser=await launch();
const com='https://www.totehm.com',higher='https://www.higher.boutique',space='https://www.totehm.space';
const referenceCommit='1b53fa8';
const oldHTML=execFileSync('git',['show',referenceCommit+':boutique/index.html'],{encoding:'utf8'});
const token='00112233-4455-4677-8899-aabbccddeeff',code='a'.repeat(64);
const habit={t:'Run before sunrise',t0:'Run before sunrise',is:['flow']};
const story={id:'11111222-3333-4444-8555-666667777777',text:'Learning to slow down',is:['focus']};
const totehm={signed_in:true,habits:[habit],objectives:[],objs:{},repulsions:[],stories:[story],visions:[]};
const front='/assets/totehmize/forever-front.webp';
const cloth={id:token,title:'Champion S149',image_url:higher+front,max_pieces:12,claimed:1,
  printful_variant_map:{M:{sync_variant_id:1234,availability:'active'}}};
const styles=['Calçada','Linocut Stack','Perforation'].map((name,i)=>({
  name,id:'style-'+i,description:'Style details '+i,active:true,status:'active',scope:'streetwear',
  image_url:higher+front,remaining_capacity:7,position:i+1}));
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
    rpc:{...defaults,...rpc},tables:{artistic_styles:styles,profiles:[{pseudo:'fixture'}],totehms:[{user_id:USER.id,habits:[habit],vis:'private'}],totehm_cloth_support:[cloth]},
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
  await pg.waitForFunction(view=>document.querySelector('#tz')?.dataset.view===view,view);
  await pg.waitForFunction(()=>{
    const roll=document.querySelector('#tz-roll');
    return !roll?.getAnimations().some(animation=>animation.playState==='running');
  });
}
async function unfold(pg,view){
  await tap(pg.locator('#tz-totem'));
  if(view!=='stories'&&view!=='visions')await tap(pg.locator('#bv-grind-toggle'));
  const all=pg.locator('[data-bv-view]');
  assert.equal(await all.count(),5);
  await tap(pg.locator('[data-bv-view='+view+']'));
}
async function boutiqueReady(pg,view){
  await pg.waitForFunction(view=>window.__totehm_boutique?.().tz.ici===view,view);
  await pg.waitForFunction(()=>!document.querySelector('#tz-roll').getAnimations().some(a=>a.playState==='running'));
}
async function boutiqueGesture(pg,direction){
  if(device==='desktop'){
    await pg.keyboard.press(direction>0?'ArrowRight':'ArrowLeft');
    return;
  }
  const cdp=await current.ctx.newCDPSession(pg);
  const x=direction>0?310:75, y=145;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=5;i++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-direction*i*25,y}]});
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await cdp.detach();
}
async function compare(){
  const controls=['#hi','#bq-start','#bq-select','#bq-flip','#bq-sticker'];
  const metrics=[];
  for(const historic of [true,false]){
    const pg=await setup({origin:higher,historic,session:false});
    await pg.goto(higher+'/');
    await boutiqueReady(pg,'center');
    await pg.evaluate(()=>document.fonts.ready);
    assert.equal(await pg.locator('#bq-keys button:visible').count(),3);
    const boxes=await Promise.all(controls.map(id=>pg.locator(id).boundingBox()));
    if(historic)metrics.push(...boxes);
    else assert.deepEqual(boxes,metrics);
    await snap(historic?'boutique-14-decembre':'boutique-restauree');
    if(device==='desktop')await pg.keyboard.press('ArrowDown');
    else{
      const cdp=await current.ctx.newCDPSession(pg);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:24,y:640}]});
      for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:24,y:640-i*24}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    }
    await boutiqueReady(pg,'up');
    await boutiqueGesture(pg,-1);
    await pg.waitForFunction(()=>document.body.dataset.mode==='neutre');
    await finish(historic?referenceCommit+' · pochette de référence':'Pochette Higher · dimensions, gestes et retour identiques');
  }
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
  const street=kind==='streetwear', editor=street?'#tz-chantier':'[data-source-editor]';
  if(street)await boutiqueReady(pg,'left');else await ready(pg,'left');
  await pg.locator(editor+' .bp-text').filter({hasText:habit.t}).waitFor();
  await pg.waitForURL(u=>!u.searchParams.has('request')&&!u.hash.includes('sso='));
  assert.equal(issued,1);assert.equal(redeemed,1);
  assert.equal(current.log.functions.filter(r=>r.name==='sso-mint').at(-1).body.target,street?'boutique':'space');
  assert.equal(current.log.functions.filter(r=>r.name==='sso-redeem').length,1);
  await snap(kind+'-element-recu');
  if(street)await tap(pg.getByRole('button',{name:'Unfold my TOTEHM'}));
  else await tap(pg.getByRole('button',{name:'Change Element'}));
  await tap(pg.locator('[data-bv-view=stories]'));
  const box=street?pg.locator('#tz-boxes [data-tz-kind=story]'):pg.locator('[data-source-list] button');
  await tap(box.filter({hasText:story.text}));
  assert.match(await pg.locator(editor+' .bp-box').innerText(),/Learning to slow down/);
  assert.equal(await pg.locator(editor+' .bp-box').evaluate(el=>el.style.getPropertyValue('--skin')),'#743169');
  if(street){
    await tap(pg.locator('#tz-chantier [data-bp=continue]'));await boutiqueReady(pg,'up');
    await boutiqueGesture(pg,-1);await boutiqueReady(pg,'center');
    await boutiqueGesture(pg,1);await boutiqueReady(pg,'up');
    await tap(pg.locator('#tz-x'));
    await pg.waitForFunction(()=>document.body.dataset.mode==='neutre');
  }else{
    await tap(pg.locator(editor+' [data-bp=continue]'));await ready(pg,'up');
    await tap(pg.locator('#tz-kind'));
    await tap(pg.locator('#tz-kind'));
    assert.equal(await pg.evaluate(()=>window.__totehm_space_order().element),'story');
    await tap(pg.locator(kind==='luxury'?'[data-value="Hermès"]':'[data-value="Sculpture"]'));
    if(kind==='luxury'){
      await pg.locator('#tz-hp [data-slot=support] input[type=file]').first().setInputFiles('space/assets/totehmize/timekiller.webp');
      await pg.locator('#tz-hp [data-slot=support] img:not([hidden])').waitFor();
    }
    await tap(pg.locator('#tz-cl-next'));await ready(pg,'right');
    await boutiqueGesture(pg,-1);await ready(pg,'left');
    assert.match(await pg.locator(editor+' .bp-box').innerText(),/Learning to slow down/);
  }
  await finish('COM → '+kind+' · SSO, sélection reçue, édition et retour');
}
async function directStreetwear(){
  let paper=false, approved=false;
  const pg=await setup({origin:higher,rpc:{
    paper_status:()=>({totehmize:paper}),totehmization_supports:()=>approved?[cloth]:[]
  }});
  await pg.goto(higher+'/streetwear');
  await boutiqueReady(pg,'left');
  await unfold(pg,'stories');
  await tap(pg.locator('#tz-boxes [data-tz-kind=story]').filter({hasText:story.text}));
  await tap(pg.locator('#tz-chantier [data-bp=mini]'));
  await tap(pg.locator('#tz-chantier [data-bp=continue]'));
  await boutiqueReady(pg,'up');
  await tap(pg.getByRole('button',{name:'Discover 0.forever'}));
  const viewer=pg.locator('.te-zoom[open]');
  await tap(viewer.getByRole('button',{name:'Turn to back'}));
  await viewer.locator('.te-back[aria-hidden=false] img').evaluate(img=>img.decode());
  await snap('boutique-s149-verso');
  await tap(viewer.getByRole('button',{name:'Zoom in'}));
  assert(await viewer.locator('.te-image-window').evaluate(el=>el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight));
  await tap(viewer.getByRole('button',{name:'Close preview'}));
  assert.equal(await pg.locator('#tz-kind').getAttribute('href'),'/streetwear?view=collection');
  await pg.getByText('Limited collection',{exact:true}).waitFor();
  await pg.getByText('Requests for this garment are awaiting confirmation.').waitFor();
  await tap(pg.locator('#tz-cl-next'));
  await pg.getByText('Choose a garment size to continue.').waitFor();
  await tap(pg.getByRole('radio',{name:'M',exact:true}));
  await pg.reload();
  await boutiqueReady(pg,'left');
  await pg.locator('#tz-chantier .bp-text').filter({hasText:story.text}).waitFor();
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.supports===1);
  await boutiqueGesture(pg,-1);
  await boutiqueReady(pg,'up');
  assert.equal(await pg.getByRole('radio',{name:'M',exact:true}).getAttribute('aria-checked'),'true');
  await tap(pg.locator('#tz-cl-next'));
  await boutiqueReady(pg,'right');
  const swatches=pg.locator('#tz-styles .tz-style');
  await swatches.first().waitFor();
  assert.equal(await swatches.count(),3);
  assert.equal(await pg.locator('#tz-reference,#tz-artist-choice,#tz-artist,#tz-gallery,#tz-bg,#tzv-style input,#tzv-cloth input').count(),0);
  const next=pg.locator('#tzv-style [data-next=name]');
  assert.equal(await next.getAttribute('aria-disabled'),'true');
  await tap(pg.locator('#tz-styles [data-zoom]').first());
  await pg.getByText('Style details 0').waitFor();
  await tap(swatches.first());await pg.locator('#tz-styles.is-chosen').waitFor();
  await tap(swatches.first());await swatches.nth(1).waitFor();
  await tap(swatches.nth(1));await pg.locator('#tz-styles.is-chosen').waitFor();
  await pg.waitForTimeout(360);
  await snap('boutique-style');
  assert.equal(await next.getAttribute('aria-disabled'),'false');
  await tap(next);
  await boutiqueReady(pg,'name');
  await pg.locator('#nm-q').fill('studio');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await snap('boutique-signature');
  await tap(pg.locator('#tzv-name [data-next=down]'));
  await boutiqueReady(pg,'down');
  await pg.locator('#tz-review-box').getByText(story.text).waitFor();
  assert.equal(await pg.locator('#tz-od-go').innerText().then(s=>s.toLowerCase()),'totehmize');
  assert.doesNotMatch(await pg.locator('#tz').innerText(),/budget in euros|from €300|artist name|upload artwork|reference artwork/i);
  await pg.locator('#tz-paper-status').filter({hasText:'Required to submit'}).waitFor();
  await pg.getByText('Linocut Stack',{exact:true}).filter({visible:true}).waitFor();
  assert.equal(await pg.locator('[data-slot=reference]').count(),0);
  await tap(pg.locator('#tz-od-go'));
  await pg.getByText('This garment and size are awaiting confirmation. Edit the piece to choose an available size.').waitFor();
  assert.equal(current.log.upload.length,0);
  approved=true;
  await tap(pg.locator('#tz-od-go'));
  await pg.getByText('A confirmed TOTEHM Paper is required to submit.',{exact:true}).waitFor();
  assert.equal(current.log.upload.length,0);
  paper=true;
  await snap('boutique-recapitulatif');
  await tap(pg.locator('#tz-od-go'));
  await pg.getByText(/Your creation is in the atelier. Follow it in My Totehmizations/).waitFor();
  const payload=current.log.rpc.find(entry=>entry.name==='totehmization_submit_v2')?.body;
  assert.equal(payload.p_kind,'streetwear');
  assert.equal(payload.p_box_kind,'story');
  assert.equal(payload.p_box_ref,story.id);
  assert.deepEqual(payload.p_pick,[{kind:'habits',text:habit.t}]);
  assert.equal(payload.p_budget_cents,30000);
  assert.equal(payload.p_variant_id,1234);
  assert.equal(payload.p_artist,null);
  assert.equal(payload.p_brief.style_id,'style-1');
  assert.deepEqual(Object.keys(payload.p_brief).sort(),['artist_choice','shots','style_id']);
  assert.equal(current.log.upload.length,0);
  await finish('Streetwear · S149, trois styles, Paper, signature et envoi V2');
}
async function studio(){
  const pg=await setup({origin:higher,rpc:{paper_status:{totehmize:true}}});
  await pg.goto(higher+'/streetwear');await boutiqueReady(pg,'left');
  await unfold(pg,'stories');
  await tap(pg.locator('#tz-boxes [data-tz-kind=story]'));
  await tap(pg.locator('#tz-chantier [data-bp=continue]'));await boutiqueReady(pg,'up');
  await tap(pg.getByRole('radio',{name:'M',exact:true}));
  await tap(pg.locator('#tz-cl-next'));await boutiqueReady(pg,'right');
  assert.equal(await pg.locator('#tz-artist-label').count(),0);
  await tap(pg.locator('.tz-style').last());
  await pg.locator('#tz-styles.is-chosen').waitFor();
  await tap(pg.locator('#tzv-style [data-next=name]'));await boutiqueReady(pg,'name');
  await pg.locator('#nm-q').fill('mycloth');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await tap(pg.locator('#tzv-name [data-next=down]'));await boutiqueReady(pg,'down');
  await tap(pg.locator('#tz-od-go'));
  await pg.getByText(/Your creation is in the atelier. Follow it in My Totehmizations/).waitFor();
  const calls=current.log.rpc.filter(x=>x.name==='totehmization_submit_v2');
  assert.equal(calls.length,1);
  const payload=calls[0].body;
  assert.equal(payload.p_budget_cents,30000);
  assert.equal(payload.p_artist,null);
  assert.equal(payload.p_brief.artist_choice,'studio');
  assert.equal(payload.p_brief.style_id,styles[2].id);
  assert(!payload.p_brief.reference);
  assert.equal(current.log.upload.length,0);
  assert(!current.log.functions.some(x=>x.name.includes('checkout')));
  await finish('Streetwear · style seul, sans artiste, budget à saisir ni référence');
}
async function direct(kind){
  const lux=kind==='luxury', min=lux?700:900;
  let paper=false;
  const pg=await setup({origin:space,rpc:{paper_status:()=>({totehmize:paper})}});
  await pg.goto(space+'/'+kind);
  await ready(pg,'up');
  assert.equal(await pg.locator('#art-joy,.td-joy,.td-stick,.space-mode-switch').count(),0);
  assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const select=pg.getByRole('button',{name:'Select Artworks or Luxury'});
  assert.equal(await select.getAttribute('aria-pressed'),String(lux));
  assert.equal(await pg.locator('#art-piece input:visible').count(),0);
  const piece=pg.locator('#art-piece [data-order='+kind+']');
  await snap(kind+'-pochette');
  await tap(pg.locator('#tz-discover-open'));
  // Discover : la pièce zoome, son nom gravé ouvre la TOTEHM Card, dans la même page que l'entrée.
  const viewer=pg.frameLocator('#space-discovery');
  await viewer.locator('.tour.is-near').waitFor();
  await viewer.locator('.tour-near').click();
  await viewer.locator('#cardName',{hasText:lux?'0.timekiller':'0.road'}).waitFor();
  await snap(kind+'-carte');
  await pg.waitForTimeout(1000);
  await viewer.locator('#dismiss19').click();
  await pg.locator('.space-preview').waitFor({state:'detached'});
  if(lux){
    assert.match(await pg.locator('#tz-cl-info').textContent(),/Independent hand-painting/);
    assert.deepEqual(await piece.locator('[data-options=brand] [role=radio]').allTextContents(),['Hermès','Louis Vuitton','Gucci']);
    await tap(piece.locator('[data-value="Louis Vuitton"]'));
    const camera=piece.locator('#tz-camera');
    await camera.getByText('Snap your piece').waitFor();
    assert.doesNotMatch(await piece.innerText(),/Take a photo|Art direction|Reference artwork|Reference artist|Add reference/);
    assert.equal(await camera.locator('svg').getAttribute('viewBox'),'0 0 600 200');
    assert.equal(await camera.evaluate(el=>getComputedStyle(el,'::before').content),'none');
    assert.equal(await piece.locator('#tz-camera-file').getAttribute('capture'),'environment');
    await tap(pg.locator('#tz-cl-next'));
    await pg.getByText('Add a photo of your piece.').waitFor();
  }else{
    assert.equal(await piece.getByRole('radio').count(),7);
    await tap(piece.locator('[data-value="Sculpture"]'));
    await tap(piece.locator('[data-topic=size]'));
    await piece.locator('[data-size=h]').fill('70');
    await tap(pg.locator('#tz-cl-next'));
    await pg.getByText('Enter a height and a width in centimetres.').waitFor();
    await piece.locator('[data-size=w]').fill('40,5');
    await tap(piece.locator('[data-topic=surface]'));
    await tap(piece.locator('[data-pick=Bronze]'));
    await piece.locator('[data-topic=technique][aria-expanded=true]').waitFor();
    await tap(piece.locator('[data-topic=idea]'));
    await piece.locator('[data-spec=idea]').fill('Explore memory and movement.');
  }
  await piece.locator('[data-slot=support] input[type=file]').first().setInputFiles('space/assets/totehmize/timekiller.webp');
  await piece.locator('[data-slot=support] img:not([hidden])').waitFor();
  await tap(select);
  assert.equal(new URL(pg.url()).pathname,lux?'/artwork':'/luxury');
  assert.equal(await pg.locator('#art-piece input:visible').count(),0);
  await tap(select);
  assert.equal(new URL(pg.url()).pathname,'/'+kind);
  assert.equal(await piece.locator('[role=radio][aria-checked=true]').innerText(),lux?'Louis Vuitton':'Sculpture');
  assert(await piece.locator('[data-slot=support] img:not([hidden])').isVisible());
  await tap(pg.locator('#tz-cl-next'));await ready(pg,'left');
  await unfold(pg,'stories');
  await tap(pg.locator('[data-source-list] button').filter({hasText:story.text}));
  await tap(pg.locator('[data-source-editor] [data-bp=mini]'));
  const proceed=pg.locator('#art-picked [data-bp=continue]');
  await tap(proceed);await ready(pg,'right');
  await tap(pg.locator('#art-back'));await ready(pg,'left');
  await tap(proceed);await ready(pg,'right');
  const artist=pg.locator('#art-artist [data-order='+kind+']');
  assert.equal(await artist.locator('.say-in:visible').count(),0);
  assert.equal(await artist.locator('[name=budget]').inputValue(),String(min));
  await tap(artist.getByText('Find an artist',{exact:true}));
  assert(await artist.locator('[name=artist]').isHidden());
  const place=artist.locator('[name=place]');
  await place.fill('Lisbon');
  await tap(pg.locator('#art-artist [data-next=name]'));
  await pg.getByText('Enter a city and a country, like Lisbon, Portugal.').waitFor();
  await place.fill('Lisbon, Portugal');
  const next=pg.locator('#art-artist [data-next=name]');
  const budget=artist.locator('[name=budget]');
  await tap(artist.locator('[data-step="1"]'));
  assert.equal(Number(await budget.inputValue())>min,true);
  await tap(artist.locator('[data-step="-1"]'));
  assert.equal(await budget.inputValue(),String(min));
  await budget.fill(String(min-.01));await snap(kind+'-artist');
  await tap(next);
  await pg.getByText(new RegExp('Enter a budget of at least €'+min)).waitFor();
  await budget.fill(String(min));
  await tap(next);await ready(pg,'name');
  await pg.locator('[name=signature]:visible').fill('studio');
  await pg.locator('#art-signatures .tz-note.ok:visible').waitFor();
  const plate=await pg.locator('#art-signatures [data-order='+kind+']').evaluate(el=>{const r=s=>el.querySelector(s).getBoundingClientRect(),p=r('.plate'),n=r('.plate-name'),a=r('[data-epoch]'),b=r('[name=signature]');
    return {x:p.x+p.width/2-innerWidth/2,y:(p.y+p.height/2)/innerHeight,nom:(a.left-n.left)-(n.right-b.right),rapport:p.width/p.height,entier:p.left>=0&&p.right<=innerWidth};});
  assert(Math.abs(plate.x)<1&&plate.y>.33&&plate.y<.5&&Math.abs(plate.nom)<1&&Math.abs(plate.rapport-2)<.05&&plate.entier,JSON.stringify(plate));
  await snap(kind+'-signature');
  await tap(pg.locator('#art-name [data-next=down]'));await ready(pg,'down');
  assert.match(await pg.locator('.atelier-report:visible').innerText(),/Learning to slow down/);
  const submit=pg.getByRole('button',{name:'Totehmize'});
  await tap(submit);await pg.getByText(/confirmed TOTEHM Paper is required to submit/).waitFor();
  assert.equal(current.log.upload.length,0);
  paper=true;
  await tap(pg.getByRole('button',{name:'Edit Name'}));await ready(pg,'name');
  await tap(pg.locator('#art-name [data-next=down]'));await ready(pg,'down');
  await pg.getByText('TOTEHM Paper · €300 · Confirmed').waitFor();
  await snap(kind+'-recapitulatif');await tap(submit);
  await pg.getByRole('status').filter({hasText:/creation is in the atelier/i}).waitFor();
  const payload=current.log.rpc.find(entry=>entry.name==='totehmization_submit_v2')?.body;
  assert.equal(payload.p_kind,kind);assert.equal(payload.p_box_kind,'story');assert.equal(payload.p_box_ref,story.id);
  assert.deepEqual(payload.p_pick,[{kind:'habits',text:habit.t}]);
  assert.equal(payload.p_budget_cents,min*100);
  assert.equal(payload.p_artist,null);assert.equal(payload.p_brief.city,'Lisbon');assert.equal(payload.p_brief.country,'Portugal');
  assert(!payload.p_brief.reference);
  if(lux)assert.match(payload.p_brief.support.path,/\/support\//);
  if(lux){
    assert.deepEqual(Object.keys(payload.p_brief).sort(),['artist_choice','brand','city','country','preferences','shots','support']);
    assert.equal(payload.p_brief.preferences,'Plaque: 40 × 20 mm');
  }
  else{
    assert.equal(payload.p_brief.format,'Sculpture');assert.equal(payload.p_brief.dimensions,'H 70 × W 40.5 cm');assert.equal(payload.p_brief.medium,'Bronze');
    assert.equal(payload.p_brief.brief,'Idea: Explore memory and movement.\nPlaque: 80 × 40 mm');
  }
  assert.equal(current.log.upload.length,1);
  await finish(kind+' en direct · taille ou support, zoom, artiste, seuil, Paper, envoi');
}
async function legacy(){
  const pg=await setup({origin:higher,rpc:{totehmization_redeem:{kind:'habit',ref:habit.t}}});
  await pg.goto(higher+'/?mode=luxury&request='+token);
  await pg.waitForURL(u=>u.origin===space&&u.pathname==='/luxury');await ready(pg,'left');
  await pg.locator('[data-source-editor] .bp-text').filter({hasText:habit.t}).waitFor();
  assert(!pg.url().includes('request='));
  await pg.goto(higher+'/luxury?paid=1');
  await pg.waitForURL(u=>u.origin===space&&u.pathname==='/luxury'&&u.searchParams.get('paid')==='1');
  await pg.getByRole('heading',{name:'My luxury requests'}).waitFor();
  await pg.locator('#art-status').filter({hasText:/Payment status/}).waitFor();
  await pg.goto(higher+'/streetwear?view=collection');
  await boutiqueReady(pg,'up');await pg.getByRole('radio',{name:'M'}).waitFor();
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
  await pg.goto(space+'/luxury');await ready(pg,'up');
  await pg.waitForTimeout(500);await snap('space-luxury-piece');
  await tap(pg.locator('#tz-kind'));await pg.waitForTimeout(500);
  await tap(pg.locator('[data-value="Sculpture"]'));
  await tap(pg.locator('#tz-cl-next'));await ready(pg,'left');
  await boutiqueGesture(pg,-1);await ready(pg,'up');
  await tap(pg.locator('#tz-kind'));await pg.waitForTimeout(440);
  const video=pg.video();
  await finish('Mouvement du losange sur Space');
  await video.saveAs(join(out,'space-losange-mobile.webm'));
  await video.delete();
}

try{
  for(device of ['desktop','mobile']){
    await compare();
    await comLaunch('streetwear');await directStreetwear();await studio();
    for(const kind of ['luxury','artwork']){await comLaunch(kind);await direct(kind);}
    await legacy();await noAccess();
  }
  await record();
}catch(error){
  if(current){console.error(current.pg.url(),current.log.errors);await snap('echec');}
  throw error;
}finally{await browser.close();}
