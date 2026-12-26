// LES GALERIES, DE BOUT EN BOUT : le membre ouvre ses mots, le fondateur approuve la lettre entière, la galerie contre-propose, le fondateur
// montre la réponse, le membre choisit. Trois personnes, trois vraies pages, une vraie base en mémoire (les migrations, tests/fn/gallery-fixture.mjs)
// et la vraie fonction `gallery`, réveillée par les seuls appels que la base a faits. Aucun email, aucun compte réel. LANCER : node space_galleries.mjs [dossier de captures|-] [largeurs]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, page } from './harness.mjs';
import { openGalleries } from '../fn/gallery-fixture.mjs';
import { sendLetter } from '../../backend/supabase/functions/_shared/gallery.ts';
const space='https://www.totehm.space',out=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null;
const SIZES={320:[320,568],390:[390,844],768:[768,1024],1366:[1366,768]},widths=(process.argv[3]||'320,390,768,1366').split(',').map(Number);
const picture=fs.readFileSync(new URL('../../space/assets/materialize/bag.webp',import.meta.url));
const browser=await launch(),failed=[];
/* Rien ne dépasse, rien n'est surligné, chaque touche s'attrape : la même mesure sur les trois pages. */
const measure=(pg,root='main')=>pg.evaluate(root=>{
  const all=[...document.querySelectorAll(root+','+root+' *')].filter(e=>e.getClientRects().length&&!e.closest('svg'));
  return {wide:document.documentElement.scrollWidth-innerWidth,
    out:all.filter(e=>{const b=e.getBoundingClientRect();return b.width&&(b.left<-1||b.right>innerWidth+1);}).map(e=>e.className||e.tagName),
    marked:all.filter(e=>/^(H[1-6]|P|SPAN|B|DT|DD|SMALL)$/.test(e.tagName)&&!e.closest('.words,.mail,.etui,button')).filter(e=>{const c=getComputedStyle(e);return c.backgroundImage!=='none'||c.backgroundColor!=='rgba(0, 0, 0, 0)';}).map(e=>e.textContent.slice(0,30)),
    empty:/\b(?:false|undefined|null|NaN)\b|\{\{/.exec(document.querySelector(root).innerText)?.[0]||'',
    small:all.filter(e=>e.matches('button,summary,a.cta,a.quiet')&&e.getBoundingClientRect().height<39.5).map(e=>e.textContent.slice(0,30))};
},root);

async function story(width){
  const [w,height]=SIZES[width],g=await openGalleries(),{as,root,val,ana,founder,request,gallery,door}=g;
  let turn=Promise.resolve();const alone=job=>turn=turn.then(job,job);   // une seule connexion en mémoire : chacun son tour
  const rpc=(who,names)=>Object.fromEntries(names.map(name=>[name,body=>alone(async()=>{await as(who);const keys=Object.keys(body);
    return val(`select ${name}(${keys.map((k,i)=>k+'=>$'+(i+1))})`,keys.map(k=>body[k]&&typeof body[k]==='object'?JSON.stringify(body[k]):body[k]));})]));
  const box=[],go=door({photo:async()=>new Blob([picture],{type:'image/webp'}),mail:letter=>sendLetter(letter,'re_test',async(url,o)=>{box.push(JSON.parse(o.body));return Response.json({id:'re_'+box.length});})});
  /* La machine ne tourne que si la base l'a réveillée : on porte ses appels, avec leur clé, à la vraie fonction. */
  const machine=()=>alone(async()=>(await g.woken(go)).reduce((all,r)=>{assert.equal(r.status,200);return all+r.sent;},0));
  const edge=async(url,req)=>{if(!url.pathname.endsWith('/functions/v1/gallery'))return null;
    const r=await alone(()=>go(new Request('https://x.test',{method:'POST',body:req.postData()})));return {status:r.status,contentType:r.headers.get('content-type'),body:Buffer.from(await r.arrayBuffer())};};
  const open=async(path,change)=>{
    const app=await page(browser,{dir:'space',origin:space,totehmPaper:true,viewport:{width:w,height},hasTouch:w<800,deviceScaleFactor:w<800?2:1,network:edge,...change});
    app.pg.setDefaultTimeout(9000);await app.pg.goto(space+path);
    app.look=async(name,root)=>{
      await app.pg.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getComputedTiming().endTime<9e4).map(a=>a.finished.catch(()=>{}))));   // les arrivées sont finies
      const m=await measure(app.pg,root);assert.deepEqual([m.wide,m.out,m.marked,m.small,m.empty],[0,[],[],[],''],name);
      if(out){await app.pg.waitForTimeout(250);await app.pg.screenshot({path:`${out}/${name}_${width}.png`,fullPage:!root});}};
    return app;
  };
  const press=(app,name)=>app.pg.getByRole('button',{name,exact:true}).click();
  const say=async(app,words)=>app.pg.locator('#said',{hasText:words}).waitFor();

  await gallery('Lisbon One','Lisbon','Portugal',{rank:3,on:false});await gallery('Lisbon Two','Lisbon','Portugal',{rank:2});
  await gallery('Porto House','Porto','Portugal',{rank:1});await gallery('Silent','Lisbon','Portugal',{email:null,on:false});
  const id=await request(ana,'artwork_minimal');
  await root(`update totehmization_requests set box_snapshot=box_snapshot||'{"text":"I dream of walking through Paris at dusk, hand in hand with the love of my life. The rain has stopped. A courtyard door swings open."}'`);

  /* ── 1 · Éteint : le membre ne voit rien, le bureau dit ce qui manque ── */
  const member=await open('/materialize?requests=1',{rpc:{...rpc(ana,['totehmization_mine','gallery_share','gallery_choose']),paper_status:{owned:true,totehmize:true}}});
  await member.pg.locator('.ask').waitFor();
  assert.equal(await member.pg.locator('.galleries').count(),0,'éteint, My requests reste ce qu’il est');
  const desk=await open('/galleries',{rpc:rpc(founder,['gallery_desk','gallery_act'])});
  await desk.pg.getByText('The machine has never run. It wakes when someone acts, and once a day.').waitFor();
  await desk.pg.getByText('Write the legal footer below').waitFor();
  await press(desk,'With my approval');await say(desk,'The words below are missing.');
  await desk.pg.getByLabel('Your terms for galleries').fill('The gallery sells the work and invoices the member.');
  await desk.pg.getByLabel('Legal footer').fill('TOTEHM, 1 Example Street, Lisbon');await desk.pg.getByRole('button',{name:'Keep these words'}).nth(1).click();
  await say(desk,'Kept.');await desk.pg.getByText('Write your terms below').waitFor();
  assert.equal(await desk.pg.getByLabel('Your terms for galleries').inputValue(),'The gallery sells the work and invoices the member.','un texte commencé survit à la touche d’à côté');
  await desk.pg.getByRole('button',{name:'Keep these words'}).first().click();
  await say(desk,'Kept.');
  await press(desk,'With my approval');await say(desk,'You read every letter before it leaves');
  assert.equal(await desk.pg.getByRole('button',{name:'With my approval'}).getAttribute('aria-pressed'),'true');
  await desk.pg.locator('li',{hasText:'Lisbon One'}).getByRole('button').click();await say(desk,'Lisbon One is on.');
  assert.equal(await desk.pg.locator('li',{hasText:'Silent'}).getByRole('button').count(),0,'sans adresse, une galerie ne s’allume pas');
  await desk.look('desk_ready');

  /* ── 2 · Le membre ouvre ses mots, en sachant ce qui se lit ── */
  await member.pg.reload();
  const mine=member.pg.locator('.galleries');await mine.waitFor();
  assert.match(await mine.textContent(),/They also read your intentions, your brief, your city, your budget and your photos\. Never your name\./);
  await member.look('member_closed','#art-request-list');
  await press(member,'Open my words to galleries');await member.pg.locator('#art-status',{hasText:'Your words are open to galleries.'}).waitFor();
  await mine.getByText('Your words are open to them. Every proposal appears here.').waitFor();

  /* ── 3 · Rien ne part avant la lecture du fondateur : la lettre entière, son adresse exacte ── */
  assert.deepEqual([await machine(),box.length],[0,1],'la seule lettre partie est la note au fondateur');
  assert.match(box[0].subject,/^Galleries: 3 letters wait for your approval\.$/);
  await desk.pg.reload();
  const first=desk.pg.locator('article',{hasText:'lisbonone@example.test'});await first.waitFor();
  assert.equal(await desk.pg.locator('article').count(),3);
  await desk.pg.getByText('from '+box[0].reply_to+' to the address shown').waitFor();   // l'expéditeur affiché est celui de la fonction
  for(const said of ['A Vision from Lisbon is looking for its artist','Hello Lisbon One,','Our terms:\nThe gallery sells the work and invoices the member.','TOTEHM, 1 Example Street, Lisbon'])assert.ok((await first.locator('.mail').first().innerText()).includes(said),said);
  await desk.look('desk_letters');
  for(const name of ['lisbonone','lisbontwo']){await desk.pg.locator('article',{hasText:name+'@example.test'}).getByRole('button',{name:'Send this letter'}).click();await say(desk,'Approved.');}
  await desk.pg.locator('article',{hasText:'portohouse@example.test'}).getByRole('button',{name:'Leave it out'}).click();await say(desk,'Left out.');
  assert.deepEqual((await desk.pg.locator('section',{hasText:'Letters on their way'}).locator('li b').allTextContents()).sort(),['Lisbon One','Lisbon Two'],'approuvée ne veut pas dire partie');
  await desk.pg.getByText('They leave within a minute.').waitFor();
  assert.equal(await machine(),2);
  assert.deepEqual(box.slice(1).map(m=>m.to[0]),['lisbonone@example.test','lisbontwo@example.test']);
  const link=n=>/https:\/\/www\.totehm\.space(\/invitation#[0-9a-f-]{36})/.exec(box[n].text)[1];

  /* ── 4 · La galerie lit, se trompe, contre-propose, puis change d'avis ── */
  const house=await open(link(1),{session:false}),{pg}=house,send=pg.locator('.send .cta');
  await pg.getByRole('heading',{level:1,name:'A Vision from Lisbon is looking for its artist'}).waitFor();
  assert.match(await pg.locator('.words').textContent(),/^I dream of walking through Paris at dusk/);
  assert.equal(await pg.locator('.marks i').count(),2,'les deux intentions de la box, en deux fils');
  assert.ok(!(await pg.content()).includes('Secret Name'),'jamais le nom du membre');
  assert.equal(await send.textContent(),'Accept this commission');
  await house.look('gallery_open');
  assert.deepEqual(await pg.locator('.words').evaluate(e=>[getComputedStyle(e).opacity,getComputedStyle(e).backgroundColor,getComputedStyle(e).color]),['1','rgb(54, 73, 140)','rgb(255, 255, 255)'],'les mots finissent pleinement éclairés');
  await send.click();await pg.getByText('Name the artist who will make this work.').waitFor();
  assert.equal(await pg.evaluate(()=>document.activeElement.name),'artist');
  await pg.getByLabel('The artist').fill('Maria Silva');await pg.getByLabel('Time, in weeks').fill('0');await send.click();
  await pg.getByText('Write a time between 1 and 104 weeks.').waitFor();
  await pg.getByLabel('Time, in weeks').fill('8');await pg.getByLabel('Price for the member').fill('€ 850');await send.click();
  await pg.getByText('The lowest price for this kind of piece is €900.').waitFor();
  await pg.getByLabel('Price for the member').fill('1.200,50');assert.equal(await send.textContent(),'Send a counter-proposal');
  await pg.getByText('They have €900 in mind.').waitFor();
  await pg.getByLabel('Size').fill('50 × 70 cm');await pg.getByLabel('A word for the member').fill('Silver print. <b>By hand</b>');
  await send.click();await pg.getByRole('heading',{level:1,name:'Your answer is with us'}).waitFor();
  assert.match(await pg.locator('main').innerText(),/Maria Silva[\s\S]+€1,200\.50[\s\S]+50 × 70 cm[\s\S]+8 weeks[\s\S]+<b>By hand<\/b>/,'ce qui est écrit reste du texte');
  await house.look('gallery_answered');
  await press(house,'Change my answer');assert.equal(await pg.getByLabel('Price for the member').inputValue(),'€1,200.50');
  await pg.getByLabel('Price for the member').fill('1200');await send.click();await pg.getByRole('heading',{level:1,name:'Your answer is with us'}).waitFor();
  /* La seconde décline et ne veut plus de lettres. */
  const other=await open(link(2),{session:false});
  await other.pg.locator('summary',{hasText:'Not for us'}).click();await other.pg.getByLabel('Send us no more requests').check();await press(other,'Decline this request');
  await other.pg.getByRole('heading',{level:1,name:'You declined this request'}).waitFor();await other.pg.getByText('We send you no more requests.').waitFor();
  await other.look('gallery_declined');assert.deepEqual(other.log.errors,[]);await other.ctx.close();

  /* ── 5 · Le fondateur montre, le membre choisit ── */
  await member.pg.reload();await mine.waitFor();assert.equal(await mine.locator('article').count(),0,'le membre ne lit que ce que le fondateur a montré');
  await desk.pg.reload();await desk.pg.locator('li',{hasText:'Lisbon Two'}).getByText('Wants no more letters').waitFor();
  const reply=desk.pg.locator('article',{hasText:'Maria Silva'});await reply.waitFor();assert.match(await reply.innerText(),/counter-proposal[\s\S]+€1,200[\s\S]+50 × 70 cm/);
  await desk.look('desk_answer');
  await reply.getByRole('button',{name:'Show it to the member'}).click();await say(desk,'The member can read it');
  await member.pg.reload();const offer=mine.locator('article');await offer.waitFor();
  assert.match(await offer.innerText(),/Lisbon One, Lisbon[\s\S]+Maria Silva[\s\S]+€1,200\.00\nYou asked for €900\.00[\s\S]+50 × 70 cm[\s\S]+8 weeks[\s\S]+<b>By hand<\/b>/);
  await member.look('member_offers','#art-request-list');
  let asked='';member.pg.on('dialog',d=>{asked=d.message();d.accept();});
  await press(member,'Choose the proposal of Lisbon One');await member.pg.locator('#art-status',{hasText:'You chose Maria Silva. We prepare the quote with Lisbon One.'}).waitFor();
  assert.equal(asked,'Choose Maria Silva, from Lisbon One? The other proposals close.');
  await member.pg.locator('.ask',{hasText:'Accepted for review'}).getByText('Maria Silva · €1,200.00').waitFor();
  await mine.getByText('You chose this proposal. We prepare the quote with the gallery.').waitFor();assert.equal(await mine.getByRole('button',{name:/Choose/}).count(),0);
  await member.look('member_chosen','#art-request-list');
  await pg.reload();await pg.getByRole('heading',{level:1,name:'The member chose your proposal'}).waitFor();
  assert.equal(await pg.locator('.engraved').textContent(),'0.n1','le nom gravé se révèle à la galerie choisie');
  await house.look('gallery_chosen');

  /* ── 6 · Refermer ses mots referme tout ── */
  await press(member,'Close my words to galleries');await member.pg.locator('#art-status',{hasText:'Your words are closed to galleries.'}).waitFor();
  await pg.reload();await pg.getByRole('heading',{level:1}).waitFor();
  assert.ok(!(await pg.content()).includes('walking through Paris'),'plus aucun mot ne se lit');
  for(const [name,app] of Object.entries({member,desk,house})){assert.deepEqual(app.log.errors,[],name);await app.ctx.close();}
  assert.equal((await root('select status from totehmization_requests where id=$1',[id]))[0].status,'accepted');
  console.log(`PASS ${width}px : consentement, lettre approuvée, contre-proposition, choix, et la porte qui se referme`);
}
/* ── Une panne, un lien usé, un compte étranger, une page sans clé : chacun a sa réponse ── */
async function walls(){
  const T='#10000000-0000-4000-8000-000000000001',base={dir:'space',origin:space,viewport:{width:390,height:844}};
  let down=true;
  const view={state:'open',gallery:'Lisbon One',kind:'luxury',box:{kind:'story',text:'Put the phone down.',is:[]},why:null,brief:{brand:'Hermès',item:'Handbag · Kelly 28, 2019',lines:'Style: Symbolic\nNeeded by: 2027-03-01\nIdea: First line.\nSecond line.'},photos:['support'],
    budget_cents:75000,minimum_cents:70000,terms:'Terms.',expires_at:'2027-01-02T10:00:00Z',name:null,answer:null};
  const app=await page(browser,{...base,session:false,network:async(url,req)=>{
    if(!url.pathname.endsWith('/functions/v1/gallery'))return null;const body=JSON.parse(req.postData());
    if(down)return {status:500,contentType:'application/json',body:'{"error":"unavailable"}'};
    return {status:200,contentType:'application/json',body:JSON.stringify(body.action==='open'?view:{error:'not_open',view:{state:'closed',gallery:'Lisbon One',kind:'luxury',box:{kind:'story'},why:'expired'}})};}}),{pg}=app;
  pg.setDefaultTimeout(6000);
  await pg.goto(space+'/invitation'+T);await pg.getByRole('heading',{name:'Your invitation did not open'}).waitFor();
  down=false;await pg.getByRole('button',{name:'Try again'}).click();await pg.getByRole('heading',{name:'A Story is looking for its artist'}).waitFor();
  assert.match(await pg.locator('.facts').innerText(),/Needed by\n1 March 2027\nIdea\nFirst line\.\nSecond line\./);
  assert.equal(await pg.getByLabel('Size').count(),0,'une pièce qui existe déjà garde sa taille');
  await pg.getByText('They need it by 1 March 2027.').waitFor();
  await pg.getByLabel('The artist').fill('Bo');await pg.getByLabel('Time, in weeks').fill('4');
  down=true;await pg.locator('.send .cta').click();await pg.getByText('We could not confirm your answer.').waitFor();
  assert.equal(await pg.getByLabel('The artist').inputValue(),'Bo','une panne ne vide rien');
  down=false;await pg.locator('.send .cta').click();await pg.getByRole('heading',{name:'This request is closed'}).waitFor();await pg.getByText('The time to answer has passed.').waitFor();
  await pg.goto('about:blank');await pg.goto(space+'/invitation');await pg.getByRole('heading',{name:'This link opens no invitation'}).waitFor();
  assert.deepEqual(app.log.errors.filter(e=>!/500/.test(e)),[]);await app.ctx.close();
  const guest=await page(browser,{...base,session:false,network:async url=>url.origin==='https://www.totehm.com'?{contentType:'text/html',body:'<title>auth</title>'}:null});await guest.pg.goto(space+'/galleries');await guest.pg.getByRole('button',{name:'Connect with my TOTEHM'}).click();
  await guest.pg.waitForURL(u=>u.origin==='https://www.totehm.com',{timeout:6000});assert.match(guest.pg.url(),/\/auth\?client=space&.+return=%2Fgalleries/);await guest.ctx.close();
  const stranger=await page(browser,{...base,rpc:{gallery_desk:{error:'forbidden'}}});await stranger.pg.goto(space+'/galleries');await stranger.pg.getByText('This account does not open this desk.').waitFor();
  assert.equal(await stranger.pg.locator('button').count(),0);await stranger.ctx.close();
  /* Tant que la migration n'est pas appliquée, Supabase répond PGRST202 : le bureau le dit au lieu de promettre un nouvel essai. */
  const early=await page(browser,{...base,network:async url=>url.pathname.endsWith('/rpc/gallery_desk')?{status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"Could not find the function public.gallery_desk"}'}:null});
  await early.pg.goto(space+'/galleries');await early.pg.getByText('This desk opens once its database is in place. Nothing leaves before that.').waitFor();await early.ctx.close();
  console.log('PASS murs : panne, réponse gardée, délai passé, lien sans clé, visiteur, compte étranger');
}
/* ── Un bureau plein, des textes sans espace, des pannes : tout se lit, rien ne dépasse, chaque touche rend la main ── */
async function full(width){
  const long='Galeria-'+'Contemporanea'.repeat(6),mail='Hello,\n\nhttps://www.totehm.space/invitation#10000000-0000-4000-8000-000000000001\n'+'x'.repeat(140),now=new Date().toISOString();
  const letter=(id,status,error=null)=>({id,kind:status==='failed'?'answer':'invitation',status,error,gallery:long,city:'Lisbon',to:'a'.repeat(60)+'@example.test',subject:'A Vision from Lisbon is looking for its artist',body:mail,reminder:status==='held'?{subject:'Two days left',body:mail}:null});
  const data={mode:'auto',blocked:'invitation_reminder:member',ran_at:new Date(Date.now()-1e8).toISOString(),terms:'Terms.',footer:'Footer.',
    letters:[letter('1','held'),letter('2','failed','unconfirmed'),letter('3','failed','422 Invalid `to` field')],leaving:[{gallery:long,kind:'reminder',error:'403 {"message":"The higher.boutique domain is not verified"}',due_at:now},{gallery:'Lisbon One',kind:'chosen',error:null,due_at:now}],
    answers:[{id:'4',gallery:long,city:'Lisbon',status:'countered',title:'A Vision from Lisbon',facts:'Painting\nBudget: €900',artist:'Maria '+'Silva'.repeat(20),budget_cents:12345678,dimensions:'H 200 × W 300 cm',weeks:1,note:'n'.repeat(400),shown_at:null},
      {id:'5',gallery:'Lisbon One',city:'Lisbon',status:'chosen',title:'A Vision from Lisbon',facts:'Painting',artist:'Bo',budget_cents:90000,dimensions:null,weeks:4,note:null,shown_at:now}],
    requests:[{id:'6',kind:'luxury',box:'story',city:'Lisbon',budget_cents:70000,invited:0,reading:0,answered:0}],history:[{gallery:long,kind:'closed',sent_at:now}],
    galleries:[{id:'7',name:long,city:'Lisbon',country:null,email:'b'.repeat(50)+'@example.test',status:'to_contact',on:true},{id:'8',name:'Off',city:null,country:null,email:'c@example.test',status:'contacted',on:false},{id:'9',name:'No',city:'Porto',country:null,email:'d@example.test',status:'refused',on:false}]};
  let down=false;
  const app=await page(browser,{dir:'space',origin:space,viewport:{width,height:SIZES[width][1]},hasTouch:width<800,network:async url=>down&&url.pathname.endsWith('/gallery_act')?{status:500,contentType:'application/json',body:'{"message":"down"}'}:null,rpc:{gallery_desk:data,gallery_act:{error:'not_open'}}}),{pg}=app;
  pg.setDefaultTimeout(6000);await pg.goto(space+'/galleries');await pg.getByRole('heading',{name:'Letters that did not leave'}).waitFor();
  const m=await measure(pg);assert.deepEqual([m.wide,m.out,m.marked,m.small,m.empty],[0,[],[],[],''],'bureau plein '+width);
  const said=await pg.locator('main').innerText();
  for(const words of ['The letter “invitation_reminder” holds a field that nothing fills: member.','Its daily n8n flow looks stopped.','No receipt came back.','It did not leave: 422 Invalid','Still here: 403','A Story, Lisbon','No gallery yet','A request without a gallery waits','Said no'])assert.ok(said.includes(words),words);
  if(out)await pg.screenshot({path:`${out}/desk_full_${width}.png`,fullPage:true});
  await pg.getByRole('button',{name:'Try again'}).first().click();await pg.locator('#said',{hasText:'This has changed since you opened the page.'}).waitFor();
  await pg.getByRole('button',{name:'Send them now'}).click();await pg.waitForTimeout(300);assert.deepEqual(app.log.rpc.filter(r=>r.name==='gallery_act').at(-1).body,{p_action:'send',p_id:null,p_value:null});
  down=true;await pg.getByRole('button',{name:'Try again'}).first().click();await pg.locator('#said',{hasText:'The server did not answer. Nothing has changed.'}).waitFor();
  assert.equal(await pg.locator('main button:disabled').count(),0,'chaque touche rend la main');
  let asked='';pg.on('dialog',d=>{asked=d.message();d.dismiss();});const before=app.log.rpc.length;
  await pg.getByRole('button',{name:'Set it aside'}).click();assert.match(asked,/The gallery is told and the member never reads it\./);assert.equal(app.log.rpc.length,before,'renoncer n’envoie rien');
  assert.deepEqual(app.log.errors.filter(e=>!/500/.test(e)),[]);await app.ctx.close();console.log(`PASS ${width}px : bureau plein, pannes dites, rien ne dépasse`);
}
const run=(name,job)=>job().catch(error=>{failed.push(name);console.log(`FAIL ${name} : ${String(error?.stack||error).slice(0,900)}`);});
await Promise.all([...widths.map(w=>run(w+'px',()=>story(w))),run('murs',walls),...[320,1366].map(w=>run('bureau plein '+w,()=>full(w)))]);
await browser.close();
process.exit(failed.length?1:0);
