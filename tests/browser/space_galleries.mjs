// L'APPEL D'OFFRES, DE BOUT EN BOUT : l'acompte arrive, la ville est lue sur la carte, le fondateur lit la lettre et ses destinataires, une
// galerie propose une œuvre qu'elle a déjà, une autre contre-propose, une troisième décline, le fondateur montre, le membre choisit.
// Trois personnes, trois vraies pages, une vraie base en mémoire (les migrations, tests/fn/gallery-fixture.mjs) et la vraie fonction
// `gallery`, réveillée par les seuls appels que la base a faits. Aucun email, aucune carte réelle. LANCER : node space_galleries.mjs [dossier de captures|-] [largeurs]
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
  const map={Lisbon:['One','Two','Three','Four'].map((n,i)=>({ref:'n'+i,name:'Lisbon '+n,email:'lisbon'+n.toLowerCase()+'@example.test',site:null})).concat({ref:'w9',name:'Silent',email:null,site:'https://silent.example.test/'})};
  const box=[],asked=[],go=door({photo:async()=>new Blob([picture],{type:'image/webp'}),city:async town=>{asked.push(town.segment+' '+town.city);return map[town.city];},mail:letter=>sendLetter(letter,'re_test',async(url,o)=>{box.push(JSON.parse(o.body));return Response.json({id:'re_'+box.length});})});
  /* La machine ne tourne que si la base l'a réveillée : on porte ses appels, avec leur clé, à la vraie fonction. */
  const machine=()=>alone(async()=>(await g.woken(go)).reduce((all,r)=>{assert.equal(r.status,202);return all+r.sent;},0));
  const edge=async(url,req)=>{
    if(req.method()==='GET'&&url.pathname.includes('/creation-originals/offer/'))return {contentType:'image/webp',body:picture};
    if(!url.pathname.endsWith('/functions/v1/gallery'))return null;
    const type=req.headers()['content-type'],body=req.postDataBuffer(),r=await alone(()=>go(new Request('https://x.test',{method:'POST',headers:{'content-type':type,'content-length':String(body.length)},body})));
    return {status:r.status,contentType:r.headers.get('content-type'),body:Buffer.from(await r.arrayBuffer())};};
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

  /* Une demande payée avant l'ouverture : personne ne l'a envoyée, son membre l'enverra lui-même. */
  const id=await request(ana,'artwork_minimal');
  await root(`update totehmization_requests set box_snapshot=box_snapshot||'{"text":"I dream of walking through Paris at dusk, hand in hand with the love of my life. The rain has stopped. A courtyard door swings open."}'`);

  /* ── 1 · Éteint : le membre ne voit rien, le bureau dit ce qui manque ── */
  const member=await open('/cards',{rpc:{...rpc(ana,['totehmization_mine','gallery_share','gallery_choose']),paper_status:{owned:true,totehmize:true}}});
  const unfold=async()=>{await member.pg.locator('#my-cards .tcf').first().click();await member.pg.locator('.tc .ask .stage').waitFor();await member.pg.waitForFunction(()=>TCARD.state()?.slide==='id'&&Math.abs(document.querySelector('.tc-rail').scrollLeft%innerWidth)<1);};
  const told=words=>member.pg.locator('.ask [data-said]',{hasText:words}).waitFor();
  await unfold();
  assert.equal(await member.pg.locator('.galleries').count(),0,'éteint, la Card du membre reste ce qu’elle est');
  const desk=await open('/galleries',{rpc:rpc(founder,['gallery_desk','gallery_act'])});
  await desk.pg.getByText('The machine has never run. It wakes when someone acts, and once a day.').waitFor();
  await desk.pg.getByText('Write the legal footer below').waitFor();
  await press(desk,'With my approval');await say(desk,'The words below are missing.');
  await desk.pg.getByLabel('Your terms').fill('The gallery sells the work and invoices the member.');
  await desk.pg.getByLabel('Legal footer').fill('TOTEHM, 1 Example Street, Lisbon');await desk.pg.getByRole('button',{name:'Keep these words'}).nth(1).click();
  await say(desk,'Kept.');await desk.pg.getByText('Write your terms below').waitFor();
  assert.equal(await desk.pg.getByLabel('Your terms').inputValue(),'The gallery sells the work and invoices the member.','un texte commencé survit à la touche d’à côté');
  await desk.pg.getByRole('button',{name:'Keep these words'}).first().click();
  await say(desk,'Kept.');
  await press(desk,'With my approval');await say(desk,'You read each call before it leaves');
  assert.equal(await desk.pg.getByRole('button',{name:'With my approval'}).getAttribute('aria-pressed'),'true');
  await desk.look('desk_ready');

  /* ── 2 · Le membre envoie sa demande, en sachant ce qui se lit et à qui ── */
  await member.pg.reload();await unfold();
  const mine=member.pg.locator('.galleries');await mine.waitFor();
  assert.match(await mine.textContent(),/They read your words, your photos, your city and your budget, then create your piece or propose one they already have\. They never read your name\./);
  await mine.scrollIntoViewIfNeeded();await member.look('member_closed','.ask');
  await press(member,'Ask the galleries of Lisbon');await told('Your words leave for the galleries of Lisbon.');
  await mine.getByText('Every proposal appears here.').waitFor();

  /* ── 3 · La carte donne la ville, puis rien ne part avant la lecture du fondateur : une lettre entière, chaque adresse, une touche ── */
  assert.deepEqual([await machine(),asked,box.length],[0,['gallery Lisbon'],1],'la seule lettre partie est la note au fondateur');
  assert.match(box[0].subject,/^Calls for offers: 1 call waits for your approval\.$/);
  await desk.pg.reload();
  const call=desk.pg.locator('article',{hasText:'A Vision from Lisbon'}).first();await call.waitFor();
  await call.getByText('5 galleries on the map.').waitFor();await call.getByText('4 addresses, each with its own name and link').waitFor();
  await desk.pg.getByText('exactly what leaves, in plain text, from '+box[0].reply_to).waitFor();   // l'expéditeur affiché est celui de la fonction
  assert.match(await call.locator('.theirs').innerText(),/^I dream of walking through Paris at dusk/,'le fondateur lit aussi les mots que la lettre annonce');
  const letters=(await alone(()=>g.desk())).calls[0].offers.map(o=>o.letter.to);
  for(const said of ['A Vision from Lisbon is looking for its artwork','Hello Lisbon ','You can create it, or propose a piece you already have that matches.','Our terms:\nThe gallery sells the work and invoices the member.','TOTEHM, 1 Example Street, Lisbon','Your address comes from Overture Maps, an open directory of places.'])assert.ok((await call.locator('.mail').first().innerText()).includes(said),said);
  assert.equal(await call.locator('.lines li').count(),letters.length);
  await call.locator('.lines li',{hasText:'lisbonfour@example.test'}).locator('summary').click();
  assert.match(await call.locator('.lines li',{hasText:'lisbonfour@example.test'}).locator('.mail').innerText(),/Hello Lisbon Four,/,'chaque lettre se lit entière');
  await desk.look('desk_call');
  /* Une maison que la carte connaît sans adresse : le fondateur la complète, elle rejoint l'appel. Une autre se laisse de côté. */
  const lisbon=desk.pg.locator('details',{has:desk.pg.locator('b',{hasText:/^Lisbon, galleries$/})}).first();await lisbon.locator('summary').first().click();
  await desk.pg.getByLabel('Email of Silent').fill('not an address');await lisbon.getByRole('button',{name:'Add'}).click();await say(desk,'This is not an email address.');
  assert.equal(await desk.pg.getByLabel('Email of Silent').inputValue(),'not an address','une faute ne s’efface pas');
  await desk.pg.getByLabel('Email of Silent').fill('silent@example.test');await lisbon.getByRole('button',{name:'Add'}).click();await say(desk,'Silent joins the calls of Lisbon.');
  await lisbon.getByText('Every one has its address.').waitFor();
  assert.equal(await machine(),0);await desk.pg.reload();await call.getByText('5 addresses, each with its own name and link').waitFor();
  await call.locator('.lines li',{hasText:'lisbonfour@example.test'}).getByRole('button',{name:'Leave out'}).click();await say(desk,'Lisbon Four is left out.');
  await call.getByRole('button',{name:'Send to 4 galleries'}).click();await say(desk,'Approved. The letters are on their way.');
  await desk.pg.locator('section',{hasText:'Letters on their way'}).getByText('4 letters').waitFor();   // approuvée ne veut pas dire partie
  await desk.pg.getByText('They leave within minutes.').waitFor();
  assert.equal(await machine(),4);
  assert.deepEqual(box.map(m=>m.to[0]).filter(to=>!to.startsWith('founder')).sort(),['lisbonone@example.test','lisbonthree@example.test','lisbontwo@example.test','silent@example.test']);
  const link=name=>/https:\/\/www\.totehm\.space(\/invitation#[0-9a-f-]{36})/.exec(box.find(m=>m.to[0]===name+'@example.test').text)[1];
  await desk.pg.reload();await call.getByText('5 galleries asked, 0 answers').waitFor();
  await call.locator('summary',{hasText:'5 galleries asked'}).click();
  await call.getByRole('link',{name:'Write their answer'}).first().waitFor();
  assert.equal(await call.getByRole('link',{name:'Write their answer'}).count(),4,'une réponse par email s’écrit sur la page de sa maison');
  assert.match(await call.locator('li',{hasText:'Lisbon Four'}).innerText(),/Left out, reference [0-9A-F]{6}/);

  /* ── 4 · Une galerie propose l'œuvre qu'elle a déjà : son titre, son image, sa taille ── */
  const house=await open(link('lisbonone'),{session:false}),{pg}=house,send=pg.locator('.send .cta');
  await pg.getByRole('heading',{level:1,name:'A Vision from Lisbon is looking for its artwork'}).waitFor();
  assert.match(await pg.locator('.words').textContent(),/^I dream of walking through Paris at dusk/);
  assert.equal(await pg.locator('.marks i').count(),2,'les deux intentions de la box, en deux fils');
  assert.ok(!(await pg.content()).includes('Secret Name'),'jamais le nom du membre');
  assert.equal(await send.textContent(),'Accept this commission');
  await house.look('gallery_open');
  assert.deepEqual(await pg.locator('.words').evaluate(e=>[getComputedStyle(e).opacity,getComputedStyle(e).backgroundColor,getComputedStyle(e).color]),['1','rgb(54, 73, 140)','rgb(255, 255, 255)'],'les mots finissent pleinement éclairés');
  await send.click();await pg.getByText('Name the artist who will make this work.').waitFor();
  assert.equal(await pg.evaluate(()=>document.activeElement.name),'artist');
  await pg.getByLabel('The artist').fill('Maria Silva');
  await press(house,'We already have it');assert.equal(await send.textContent(),'Propose this piece');
  await send.click();await pg.getByText('Write the title of this piece.').waitFor();
  await pg.getByLabel('Title of the piece').fill('Dusk, rue de Seine');await send.click();await pg.getByText('Add a picture of this piece.').waitFor();
  await pg.locator('input[type=file]').setInputFiles({name:'notes.png',mimeType:'image/png',buffer:Buffer.from('not a picture')});await pg.getByText('This picture does not open here. Try a JPEG or a PNG.').waitFor();
  await pg.locator('input[type=file]').setInputFiles({name:'dusk.webp',mimeType:'image/webp',buffer:picture});await pg.locator('.shot img').waitFor();
  assert.equal(await pg.getByLabel('Its artist').inputValue(),'Maria Silva','changer de façon ne vide rien');
  await pg.getByLabel('Delivery, in weeks').fill('0');await send.click();
  await pg.getByText('Write a time between 1 and 104 weeks.').waitFor();
  await pg.getByLabel('Delivery, in weeks').fill('2');await pg.getByLabel('Price for the member').fill('€ 850');await send.click();
  await pg.getByText('The lowest price for this kind of piece is €1,500.').waitFor();
  await pg.getByLabel('Price for the member').fill('2.400,50');await send.click();await pg.getByText('Write its size.').waitFor();
  await pg.getByLabel('Size').fill('50 × 70 cm');await pg.getByLabel('A word for the member').fill('Silver print. <b>By hand</b>');
  await house.look('gallery_found');
  await send.click();await pg.getByRole('heading',{level:1,name:'Your answer is with us'}).waitFor();
  assert.match(await pg.locator('main').innerText(),/Dusk, rue de Seine[\s\S]+Maria Silva[\s\S]+€2,400\.50[\s\S]+50 × 70 cm[\s\S]+2 weeks[\s\S]+<b>By hand<\/b>/,'ce qui est écrit reste du texte');
  await pg.locator('img.mine').waitFor();
  assert.match((await root("select name,(metadata->>'size')::int as size,metadata->>'mimetype' as type from storage.objects where name like 'offer/%'")).map(f=>[f.name.slice(0,6),f.size>1000,f.type].join(' ')).join(),/^offer\/ true image\/jpeg$/,'une vraie image, refaite en JPEG par la page');
  await house.look('gallery_answered');
  await press(house,'Change my answer');assert.equal(await pg.getByLabel('Price for the member').inputValue(),'€2,400.50');await pg.locator('.shot img').waitFor();
  await pg.getByLabel('Price for the member').fill('2400');await send.click();await pg.getByRole('heading',{level:1,name:'Your answer is with us'}).waitFor();
  /* La deuxième crée, plus cher. La troisième décline et ne veut plus de lettres. */
  const maker=await open(link('lisbontwo'),{session:false});
  await maker.pg.getByLabel('The artist').fill('Rui Costa');await maker.pg.getByLabel('Time, in weeks').fill('9');await maker.pg.getByLabel('Price for the member').fill('1800');
  await maker.pg.getByText('They have €1,500 in mind.').waitFor();assert.equal(await maker.pg.locator('.send .cta').textContent(),'Send a counter-proposal');
  await maker.pg.locator('.send .cta').click();await maker.pg.getByRole('heading',{level:1,name:'Your answer is with us'}).waitFor();assert.deepEqual(maker.log.errors,[]);await maker.ctx.close();
  const other=await open(link('lisbonthree'),{session:false});
  await other.pg.locator('summary',{hasText:'Not for us'}).click();await other.pg.getByLabel('Send us no more requests').check();await press(other,'Decline this request');
  await other.pg.getByRole('heading',{level:1,name:'You declined this request'}).waitFor();await other.pg.getByText('We send you no more requests.').waitFor();
  await other.look('gallery_declined');assert.deepEqual(other.log.errors,[]);await other.ctx.close();

  /* ── 5 · Le fondateur montre, le membre choisit ── */
  await member.pg.reload();await unfold();await mine.getByText('4 galleries have your words. Every proposal appears here.').waitFor();assert.equal(await mine.locator('article').count(),0,'le membre ne lit que ce que le fondateur a montré');
  await desk.pg.reload();await call.getByText('5 galleries asked, 2 answers').waitFor();
  const reply=desk.pg.locator('article',{hasText:'Dusk, rue de Seine'});await reply.waitFor();assert.match(await reply.innerText(),/a piece it already has[\s\S]+Maria Silva[\s\S]+€2,400[\s\S]+50 × 70 cm/);
  await reply.locator('img.work').waitFor();assert.match(await reply.locator('img.work').getAttribute('src'),/creation-originals\/offer\//);
  await desk.pg.locator('summary',{hasText:'See every address'}).click();await desk.pg.locator('summary',{hasText:'Lisbon, Portugal'}).click();await desk.pg.locator('li',{hasText:'Lisbon Three'}).getByText('Wants no more letters').waitFor();
  await desk.look('desk_answer');
  for(const words of ['Dusk, rue de Seine','Rui Costa']){await desk.pg.locator('article',{hasText:words}).getByRole('button',{name:'Show it to the member'}).click();await say(desk,'The member can read it');await desk.pg.locator('section',{hasText:'Answers shown'}).locator('article',{hasText:words}).waitFor();}
  await member.pg.reload();await unfold();const offer=mine.locator('article',{hasText:'Lisbon One'});await offer.waitFor();
  assert.match(await offer.innerText(),/Lisbon One, Lisbon[\s\S]+Dusk, rue de Seine[\s\S]+Maria Silva[\s\S]+€2,400\.00\nYou asked for €1,500\.00[\s\S]+50 × 70 cm[\s\S]+2 weeks[\s\S]+<b>By hand<\/b>/);
  await offer.locator('img').waitFor();assert.equal(await mine.locator('article').count(),2);
  await mine.scrollIntoViewIfNeeded();await member.look('member_offers','.ask');
  let asking='';member.pg.on('dialog',d=>{asking=d.message();d.accept();});
  await press(member,'Choose the proposal of Lisbon One');await told('You chose Maria Silva. We prepare the quote with Lisbon One.');
  assert.equal(asking,'Choose Maria Silva, from Lisbon One? The other proposals close.');
  await member.pg.locator('.ask',{hasText:'Accepted for review'}).getByText('Maria Silva · €2,400.00').first().waitFor();
  await mine.getByText('You chose this proposal. We prepare the quote with the gallery.').waitFor();assert.equal(await mine.getByRole('button',{name:/Choose/}).count(),0);
  await member.look('member_chosen','.ask');
  await pg.reload();await pg.getByRole('heading',{level:1,name:'The member chose your proposal'}).waitFor();
  assert.equal(await pg.locator('.engraved').textContent(),'0.n1','le nom gravé se révèle à la galerie choisie');
  await house.look('gallery_chosen');

  /* ── 6 · Refermer ses mots referme tout ── */
  await press(member,'Close my words');await told('Your words are closed.');
  await pg.reload();await pg.getByRole('heading',{level:1}).waitFor();
  assert.ok(!(await pg.content()).includes('walking through Paris'),'plus aucun mot ne se lit');
  for(const [name,app] of Object.entries({member,desk,house})){assert.deepEqual(app.log.errors,[],name);await app.ctx.close();}
  assert.equal((await root('select status from totehmization_requests where id=$1',[id]))[0].status,'accepted');
  console.log(`PASS ${width}px : la ville lue, un accord, une œuvre trouvée, une contre-proposition, le choix, et la porte qui se referme`);
}
/* ── Une panne, un lien usé, un compte étranger, une page sans clé : chacun a sa réponse ── */
async function walls(){
  const T='#10000000-0000-4000-8000-000000000001',base={dir:'space',origin:space,viewport:{width:390,height:844}};
  let down=true;
  const view={state:'open',gallery:'Lisbon One',kind:'luxury',box:{kind:'story',text:'Put the phone down.',is:[]},why:null,brief:{brand:'Hermès',item:'Handbag · Kelly 28, 2019',lines:'Style: Symbolic\nNeeded by: 2027-03-01\nIdea: First line.\nSecond line.'},photos:['support'],ways:['made'],
    budget_cents:75000,minimum_cents:70000,terms:'Terms.',expires_at:'2027-01-02T10:00:00Z',name:null,answer:null};
  const app=await page(browser,{...base,session:false,network:async(url,req)=>{
    if(!url.pathname.endsWith('/functions/v1/gallery'))return null;const body=JSON.parse(req.postData());
    if(body.action==='photo')return {contentType:'image/webp',body:picture};
    if(down)return {status:500,contentType:'application/json',body:'{"error":"unavailable"}'};
    return {status:200,contentType:'application/json',body:JSON.stringify(body.action==='open'?view:{error:'not_open',view:{state:'closed',gallery:'Lisbon One',kind:'luxury',box:{kind:'story'},why:'expired'}})};}}),{pg}=app;
  pg.setDefaultTimeout(6000);
  await pg.goto(space+'/invitation'+T);await pg.getByRole('heading',{name:'Your invitation did not open'}).waitFor();
  down=false;await pg.getByRole('button',{name:'Try again'}).click();await pg.getByRole('heading',{name:'A Story is looking for its artist'}).waitFor();
  assert.equal(await pg.locator('.ways').count(),0,'une pièce que le membre possède se crée, elle ne se trouve pas');assert.match(await pg.locator('.foot').innerText(),/The studio and its artist make the work\./);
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
  const letter=(id,status,error=null)=>({id,kind:'answer',status,error,gallery:long,city:'Lisbon',to:'a'.repeat(60)+'@example.test',subject:'Your request',body:mail});
  const invited=i=>({gallery:i?'Studio '+i:long,place:'Lisbon',status:'planned',why:null,ref:'AB12F'+i%10,link:null,letter:{id:'i'+i,to:i?i+'@example.test':'a'.repeat(60)+'@example.test',subject:'A Story from Lisbon is looking for its artist',body:mail,reminder:{subject:'Two days left',body:mail}}});
  const call=(id,offers,change)=>({id,kind:'luxury',title:'A Story from Lisbon',text:'Put the phone down. '+'x'.repeat(90),facts:'Hermès, Handbag\nCity: Lisbon, Portugal\nBudget: €550',opened_at:now,city:{known:31,read_at:now,error:null},offers,...change});
  const answered={title:'A Vision from Lisbon',facts:'Painting\nBudget: €1,500',way:'made',work:null,photo:null,dimensions:null,note:null,shown_at:null};
  const data={mode:'auto',most:30,blocked:'invitation_reminder:member',ran_at:new Date(Date.now()-1e8).toISOString(),terms:'Terms.',footer:'Footer.',
    calls:[call('6',Array.from({length:30},(_,i)=>invited(i))),call('61',[{gallery:long,place:'Lisbon',status:'opened',why:null,ref:'AB12F0',link:space+'/invitation#1',letter:null},{gallery:'Late',place:'Lisbon',status:'closed',why:'expired',ref:'AB12F1',link:null,letter:null}]),
      call('62',[],{city:{known:null,read_at:null,error:'totehm.space 504'}})],
    letters:[letter('1','held'),letter('2','failed','unconfirmed'),letter('3','failed','422 Invalid `to` field')],
    leaving:[{gallery:long,kind:'reminder',error:'403 {"message":"The higher.boutique domain is not verified"}',due_at:now},...Array.from({length:12},(_,i)=>({gallery:'Lisbon '+i,kind:'invitation',error:null,due_at:now}))],
    answers:[{...answered,id:'4',gallery:long,city:'Lisbon',status:'countered',artist:'Maria '+'Silva'.repeat(20),budget_cents:12345678,dimensions:'H 200 × W 300 cm',weeks:1,note:'n'.repeat(400)},
      {...answered,id:'5',gallery:'Lisbon One',city:'Lisbon',status:'chosen',artist:'Bo',budget_cents:150000,weeks:4,shown_at:now}],
    history:[{gallery:long,kind:'closed',sent_at:now}],
    cities:[{id:'c1',segment:'tattoo',city:'Lisbon',country:'Portugal',known:31,read_at:now,error:null,silent:[{ref:'n1',name:long,site:'https://www.'+'w'.repeat(70)+'.example.test/'}]},{id:'c2',segment:'gallery',city:'Oslo',country:'Norway',known:null,read_at:null,error:'totehm.space 504',silent:[]}],
    galleries:[{id:'7',segment:'gallery',name:long,city:'Lisbon',country:null,email:'b'.repeat(50)+'@example.test',status:'listed',on:true},{id:'8',segment:'gallery',name:'Off',city:'Lisbon',country:null,email:'c@example.test',status:'contacted',on:false},{id:'9',segment:'tattoo',name:'No',city:'Porto',country:null,email:'d@example.test',status:'refused',on:false}]};
  let down=false;
  const app=await page(browser,{dir:'space',origin:space,viewport:{width,height:SIZES[width][1]},hasTouch:width<800,network:async url=>down&&url.pathname.endsWith('/gallery_act')?{status:500,contentType:'application/json',body:'{"message":"down"}'}:null,rpc:{gallery_desk:data,gallery_act:{error:'not_open'}}}),{pg}=app;
  pg.setDefaultTimeout(6000);await pg.goto(space+'/galleries');await pg.getByRole('heading',{name:'Letters that did not leave'}).waitFor();
  for(let i=0;i<200&&await pg.locator('details:not([open])>summary').count();i++){await pg.locator('details:not([open])>summary').first().click();await pg.waitForTimeout(12);}   // tout s'ouvre, et rien ne dépasse
  const m=await measure(pg);assert.deepEqual([m.wide,m.out,m.marked,m.small,m.empty],[0,[],[],[],''],'bureau plein '+width);
  const said=await pg.locator('main').innerText();
  for(const words of ['The letter “invitation_reminder” holds a field that nothing fills: member.','Its daily n8n flow looks stopped.','No receipt came back.','It did not leave: 422 Invalid','Still here: 403','31 tattoo studios on the map. This call asks the 30 surest addresses.','30 addresses, each with its own name and link','Send to 30 tattoo studios','2 tattoo studios asked, 0 answers','No answer in time','The map did not answer: totehm.space 504.','No address yet.','12 letters','and 6 more','31 on the map, 30 with an address','the map did not answer','Overture Maps','© OpenStreetMap contributors','Said no'])assert.ok(said.includes(words),words);
  if(out)await pg.screenshot({path:`${out}/desk_full_${width}.png`,fullPage:true});
  await pg.getByRole('button',{name:'Try again'}).first().click();await pg.locator('#said',{hasText:'This has changed since you opened the page.'}).waitFor();
  await pg.getByRole('button',{name:'Send to 30 tattoo studios'}).click();await pg.waitForTimeout(300);const sent=app.log.rpc.filter(r=>r.name==='gallery_act').at(-1).body;assert.deepEqual([sent.p_action,sent.p_id,JSON.parse(sent.p_value).length],['call','6',30],'l’accord nomme chaque lettre lue');
  await pg.getByRole('button',{name:'Send them now'}).click();await pg.waitForTimeout(300);assert.deepEqual(app.log.rpc.filter(r=>r.name==='gallery_act').at(-1).body,{p_action:'send',p_id:null,p_value:null});
  down=true;await pg.getByRole('button',{name:'Try again'}).first().click();await pg.locator('#said',{hasText:'The server did not answer. Nothing has changed.'}).waitFor();
  assert.equal(await pg.locator('main button:disabled').count(),0,'chaque touche rend la main');
  let asked='';pg.on('dialog',d=>{asked=d.message();d.dismiss();});const before=app.log.rpc.length;
  await pg.getByRole('button',{name:'Set it aside'}).click();assert.match(asked,/The house is told and the member never reads it\./);assert.equal(app.log.rpc.length,before,'renoncer n’envoie rien');
  /* Une maison ajoutée à la main : son genre, ses quatre champs, et rien de perdu quand le serveur la refuse. */
  down=false;await pg.getByRole('button',{name:'Tattoo studio',exact:true}).click();
  for(const [label,value] of [['Name','Ink'],['Email','ink@example.test'],['City','Lisbon'],['Country','Portugal']])await pg.getByLabel(label,{exact:true}).fill(value);
  await pg.getByRole('button',{name:'Add this address'}).click();await pg.locator('#said',{hasText:'This has changed'}).waitFor();
  const added=app.log.rpc.filter(r=>r.name==='gallery_act').at(-1).body;assert.deepEqual([added.p_action,added.p_id,JSON.parse(added.p_value)],['add',null,{segment:'tattoo',name:'Ink',city:'Lisbon',country:'Portugal',email:'ink@example.test'}]);
  assert.equal(await pg.getByLabel('Name',{exact:true}).inputValue(),'Ink');assert.equal(await pg.getByRole('button',{name:'Tattoo studio',exact:true}).getAttribute('aria-pressed'),'true');
  assert.deepEqual(app.log.errors.filter(e=>!/500/.test(e)),[]);await app.ctx.close();console.log(`PASS ${width}px : bureau plein, pannes dites, rien ne dépasse`);
}
const run=(name,job)=>job().catch(error=>{failed.push(name);console.log(`FAIL ${name} : ${String(error?.stack||error).slice(0,900)}`);});
await Promise.all([...widths.map(w=>run(w+'px',()=>story(w))),run('murs',walls),...[320,1366].map(w=>run('bureau plein '+w,()=>full(w)))]);
await browser.close();
process.exit(failed.length?1:0);
