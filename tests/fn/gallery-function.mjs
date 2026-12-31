import assert from 'node:assert/strict';
import { openGalleries } from './gallery-fixture.mjs';
import { sendLetter } from '../../backend/supabase/functions/_shared/gallery.ts';
import { readCity } from '../../backend/supabase/functions/_shared/directory.ts';

/* La fonction `gallery` contre la vraie base : ce qui part, ce qui s'arrête, ce qu'une page reçoit. */
const {as,root,ana,bo,cy,founder,request,gallery,act,share,offers,desk,door,byGallery,mine,calls,woken}=await openGalleries();
const post=async(handler,body,headers={})=>{const r=await handler(new Request('https://x.test',{method:'POST',headers,body:typeof body==='string'?body:JSON.stringify(body)}));
  return {status:r.status,cache:r.headers.get('cache-control'),type:r.headers.get('content-type'),body:/json/.test(r.headers.get('content-type'))?await r.json():await r.text()};};
const service={apikey:'service'},run={action:'deliver'};
/* Resend, tel que sa documentation le décrit : une clé connue rend le premier reçu. */
const resend=(answer=()=>null)=>{
  const out=[],keys=new Map();
  const fetcher=async(url,o)=>{
    const said=answer(JSON.parse(o.body),out.length);
    if(said instanceof Error)throw said;
    if(said)return new Response(said[1],{status:said[0]});
    const key=o.headers['Idempotency-Key'];
    if(!keys.has(key)){keys.set(key,'re_'+keys.size);out.push({url,http:o.headers,...JSON.parse(o.body)});}
    return Response.json({id:keys.get(key)});
  };
  return {out,mail:letter=>sendLetter(letter,'re_test',fetcher)};
};

await gallery('Lisbon One','Lisbon','Portugal',{rank:3});await gallery('Lisbon Two','Lisbon','Portugal',{rank:2});await gallery('Lisbon Three','Lisbon','Portugal',{rank:1});
for(const n of ['One','Two','Three'])await gallery('Ink '+n,'Lisbon','Portugal',{segment:'tattoo'});
await as(founder);await act('footer',null,'TOTEHM, 1 Example Street');await act('terms',null,'The gallery sells and invoices.');await act('mode',null,'auto');
const art=await request(ana,'artwork_minimal',{brief:{call:true}});

/* ── Les deux verrous et la clé ── */
{
  const post1=resend();
  assert.equal((await post(door(post1),run)).status,403);
  assert.deepEqual((await post(door({...post1,approved:()=>false}),run,service)).body,{ok:true,mode:'locked',planned:0,sent:0,waiting:0,failed:0});
  assert.equal((await desk()).ran_at,null,'verrouillée, la machine ne prépare même rien');
  /* La base se présente avec une clé qui sert une fois. */
  const [call]=(await calls()).slice(-1);
  assert.equal((await post(door(post1),run,{'x-tick-token':'0'.repeat(64)})).status,403,'une clé inventée n’ouvre rien');
  const started=await post(door({...post1,approved:()=>false}),call.body,call.headers);
  assert.deepEqual([started.status,started.body],[202,{ok:true,mode:'started'}],'la base n’attend pas : la fonction répond, puis travaille');
  assert.equal((await post(door(post1),call.body,call.headers)).status,403,'une clé ne sert qu’une fois');
  assert.equal(post1.out.length,0);
  assert.equal((await sendLetter({id:'1',kind:'closed',to:'a@example.test',subject:'s',body:'b'},undefined)).halt,true,'sans clé Resend, tout s’arrête');
}
/* ── Ce qui part, une seule fois ── */
{
  const box=resend(),go=door(box);
  assert.deepEqual((await post(go,run,service)).body,{ok:true,mode:'auto',planned:3,sent:3,waiting:0,failed:0});
  assert.deepEqual(box.out.map(m=>m.to),[['lisbonone@example.test'],['lisbontwo@example.test'],['lisbonthree@example.test']]);
  const [m]=box.out;
  assert.deepEqual([m.url,m.from,m.reply_to],['https://api.resend.com/emails','TOTEHM <atelier@higher.boutique>','atelier@higher.boutique']);
  assert.match(m.http['Idempotency-Key'],/^gallery-[0-9a-f-]{36}$/);
  assert.equal(m.http.Authorization,'Bearer re_test');
  assert.match(m.headers['List-Unsubscribe'],/^<https:.+atelier\?stop=[0-9a-f-]{36}>$/);
  assert.equal(m.html,undefined,'du texte, comme une vraie lettre');
  assert.deepEqual((await post(go,run,service)).body,{ok:true,mode:'auto',planned:0,sent:0,waiting:0,failed:0});
  assert.equal(new Set(box.out.map(x=>x.http['Idempotency-Key'])).size,3);
  const raw={id:'9',kind:'invitation',to:'a@example.test',subject:'s',body:'b',stop:'https://x.test/?stop=1'};
  const once=resend();await once.mail(raw);await once.mail(raw);
  assert.equal(once.out.length,1);
  console.log('PASS mail run: two locks, a service key or a key used once, one letter once, plain text, one-click stop');
}
/* ── La page : ouvrir, voir, répondre ── */
{
  const go=door(),[o]=await offers(art);
  for(const [body,status,error] of [['{',400,'bad_request'],['null',200,'not_found'],[{action:'open'},200,'not_found'],[{action:'open',token:'1'},200,'not_found'],[{action:'other',token:o.token},400,'bad_action'],['"'+'x'.repeat(8000)+'"',413,'too_long']]){
    const said=await post(go,body);assert.deepEqual([said.status,said.body.error],[status,error],JSON.stringify(body).slice(0,60));
  }
  assert.equal((await go(new Request('https://x.test'))).status,405);
  assert.equal((await go(new Request('https://x.test',{method:'OPTIONS'}))).status,200);
  const page=await post(go,{action:'open',token:o.token});
  assert.deepEqual([page.status,page.cache,page.body.state],[200,'no-store','open']);
  assert.equal((await post(go,{action:'answer',token:o.token,answer:{artist:'Maria',budget_cents:80000,weeks:4}})).body.error,'price_too_low');
  /* Une réponse avec une photo arrive en formulaire : un vrai JPEG, un seul objet par réponse, à une adresse que la page ne connaît pas. */
  const jpeg=(size=2000,head=[255,216,255])=>new Blob([new Uint8Array(head),new Uint8Array(size-3)],{type:'text/html'});
  const form=(answer,picture,token=o.token)=>{const f=new FormData();f.set('said',JSON.stringify({action:'answer',token,answer}));if(picture)f.set('picture',picture,'<b>.jpg');return go(new Request('https://x.test',{method:'POST',body:f})).then(async r=>({status:r.status,body:await r.json()}));};
  const work={way:'found',work:'Dusk',dimensions:'50 × 70 cm',artist:'Maria',budget_cents:160000,weeks:4};
  assert.equal((await form(work,null)).body.error,'photo');
  assert.equal((await form(work,jpeg(2000,[137,80,78]))).body.error,'photo','une image d’un autre genre, ou un faux nom, ne passe pas');
  assert.deepEqual([(await form(work,jpeg(4_100_000))).status,(await form({...work,note:'x'.repeat(9000)},jpeg())).status],[413,413]);
  assert.equal((await form({...work,work:''},jpeg())).body.error,'work');
  assert.equal((await go(new Request('https://x.test',{method:'POST',headers:{'content-type':'multipart/form-data; boundary=x'},body:'--x'}))).status,400);
  const shelf=async()=>root("select name,metadata from storage.objects where name like 'offer/%'");
  assert.deepEqual(await shelf(),[{name:'offer/'+o.id+'.jpg',metadata:{size:2000,mimetype:'image/jpeg'}}]);
  assert.deepEqual([(await form(work,jpeg(3000))).body.state,(await shelf()).map(f=>f.metadata.size)],['read',[3000]]);
  assert.deepEqual([(await form(work,jpeg(1000))).body.error,(await shelf()).map(f=>f.metadata.size)],['not_open',[3000]],'lue par le membre, la photo ne change plus');
  assert.equal((await mine(ana,art)).galleries.offers[0].photo,'offer/'+o.id+'.jpg');
  const seen=await post(go,{action:'photo',token:o.token,slot:'work'});
  assert.deepEqual([seen.status,seen.type,seen.body],[200,'image/jpeg','offer/'+o.id+'.jpg']);
  assert.equal((await form(work,jpeg(),'10000000-0000-4000-8000-000000000077')).body.error,'not_found');
  assert.equal((await post(go,{action:'photo',token:o.token,slot:'support'})).status,404);
  const box=resend();
  assert.deepEqual((await woken(door(box))).map(r=>r.sent),[1],'la galerie a répondu : le membre reçoit sa lettre');
  assert.deepEqual(box.out.map(m=>m.to),[['ana@example.test']]);
  const bag=await request(bo,'luxury',{brief:{call:true}});
  assert.deepEqual(await woken(door(box)),[{status:202,ok:true,mode:'auto',planned:3,sent:3,waiting:0,failed:0}],'l’acompte arrive, les lettres partent : personne n’a attendu une heure ronde');
  assert.equal((await calls()).length,0,'un passage ne se réveille jamais lui-même');
  const [b]=await offers(bag);
  const photo=await post(go,{action:'photo',token:b.token,slot:'support'});
  assert.deepEqual([photo.status,photo.type,photo.cache],[200,'image/jpeg','no-store']);
  assert.ok(!JSON.stringify((await post(go,{action:'open',token:b.token})).body).includes('/support/'),'la page reçoit l’image, jamais son adresse');
  await share(bo,bag,false);
  assert.equal((await post(go,{action:'photo',token:b.token,slot:'support'})).status,404);
  const quiet=console.error;console.error=()=>{};
  assert.deepEqual([(await post(door({rpc:async()=>{throw new Error('secret detail');}}),{action:'open',token:o.token})).body],[{error:'unavailable'}],'une panne ne raconte rien');
  console.error=quiet;
  await as(bo);
  console.log('PASS page: private link, private photos, refusals that explain themselves, failures that say nothing');
}
/* ── Les murs du fournisseur ── */
{
  await root("update gallery_letters set status='dropped' where status in ('held','ready','failed')");
  await share(bo,(await root('select id from totehmization_requests where member_id=$1',[bo]))[0].id);
  await gallery('Porto One','Porto','Portugal',{segment:'tattoo',rank:3});await gallery('Porto Two','Porto','Portugal',{segment:'tattoo',rank:2});
  let box=resend(()=>[401,'{"name":"restricted_api_key"}']);
  assert.deepEqual((await post(door(box),run,service)).body,{ok:true,mode:'auto',planned:2,sent:0,waiting:2,failed:0});
  const due=()=>root("update gallery_letters set due_at=now() where status='ready' and kind='invitation'");
  let tries=0;await due();
  box=resend(()=>{tries++;return [503,'down'];});
  assert.equal((await post(door(box),run,service)).body.waiting,2);assert.equal(tries,2,'un fournisseur muet est redemandé une fois, puis le passage s’arrête');
  await due();
  box=resend(m=>m.to[0]==='portoone@example.test'?[422,'{"message":"Invalid `to` field."}']:null);
  assert.deepEqual((await post(door(box),run,service)).body,{ok:true,mode:'auto',planned:0,sent:1,waiting:0,failed:1});
  const bag=(await root("select request_id from gallery_offers o join outreach_prospects g on g.id=o.gallery_id where g.name='Porto One'"))[0].request_id;
  assert.equal((await byGallery(bag,'Porto One')).closed_why,'undelivered');
  await gallery('Porto Three','Porto','Portugal',{segment:'tattoo',rank:2});
  box=resend(()=>new Error('timeout'));
  assert.equal((await post(door(box),run,service)).body.waiting,1);
  await due();
  box=resend(()=>[409,'{"name":"invalid_idempotent_request"}']);
  assert.equal((await post(door(box),run,service)).body.waiting,1,'une clé déjà connue ne vaut pas un reçu');
  assert.equal((await byGallery(bag,'Porto Three')).status,'sent');
  /* Le reçu se perd une fois : la même clé le retrouve dans le même passage. */
  await gallery('Porto Five','Porto','Portugal',{segment:'tattoo',rank:3});await root("update gallery_offers set status='closed',closed_why='expired' where request_id=$1 and status in ('sent','opened')",[bag]);
  tries=0;box=resend(()=>tries++?null:new Error('timeout'));
  assert.deepEqual([(await post(door(box),run,service)).body.sent,box.out.length],[1,1],'une réponse perdue se redemande, la lettre ne part qu’une fois');
  console.log('PASS walls: refused account, outage, dead address, no answer and a used key are five different things');
}
/* ── Un passage va au bout de ce qui attend ── */
{
  await as(founder);await act('mode',null,'review');
  for(const n of ['One','Two','Three'])await gallery('Oslo '+n,'Oslo','Norway');
  for(const who of [ana,bo,cy]){
    const old=(await root("select id from totehmization_requests where member_id=$1 and status not in ('cancelled')",[who]))[0];
    if(old){await as(who);await root("update totehmization_requests set status='cancelled' where id=$1",[old.id]);}
    await request(who,'artwork_minimal',{brief:{call:true,city:'Oslo',country:'Norway'}});
  }
  await as(founder);await act('mode',null,'auto');
  await root("update gallery_letters set status='dropped' where status in ('held','ready','failed')");
  const box=resend();
  assert.deepEqual((await post(door(box),run,service)).body,{ok:true,mode:'auto',planned:9,sent:9,waiting:0,failed:0},'neuf lettres, deux paquets, un passage');
  /* Une ville entière : la carte la donne, trente lettres partent dans le même passage. */
  let asked=0;const whole=resend(),houses=Array.from({length:32},(_,i)=>({ref:'n'+i,name:'Tokyo '+i,email:i<30?i+'@tokyo.example.test':null,site:null}));
  await request('10000000-0000-4000-8000-000000000006','artwork_minimal',{brief:{call:true,city:'Tokyo',country:'Japan'}});
  assert.deepEqual((await woken(door({...whole,city:async town=>{asked++;assert.deepEqual([town.segment,town.city,town.country],['gallery','Tokyo','Japan']);if(asked===1)throw new Error('overpass-api.de 504');return houses;}}))).filter(r=>r.planned).map(r=>[r.planned,r.sent]),[[30,30]]);
  assert.equal(asked,2,'une carte occupée se redemande une fois');
  assert.equal(whole.out.length,30);
  console.log('PASS reach: a wake sends at once, a run takes every letter that waits and never wakes itself');
}
/* ── La carte : où une ville commence, ce qu'une maison y publie ── */
{
  const asked=[],map=(spot,elements,remark)=>async(url,o)=>{asked.push([url,o]);return Response.json(url.includes('nominatim')?spot:{elements,remark});};
  const town={segment:'gallery',city:'Lisbon',country:'Portugal'};
  const places=await readCity(town,map([{osm_type:'relation',osm_id:5400890,lat:'38.7',lon:'-9.1'}],[
    {type:'node',id:1,tags:{name:' Galeria Um ',email:'Hello@Um.example.test; other@um.example.test',website:'um.example.test'}},
    {type:'way',id:2,tags:{name:'Dois','contact:email':'dois@example.test','contact:website':'https://dois.example.test'}},
    {type:'relation',id:3,tags:{name:'Três',email:'see our site',phone:'+351'}},{type:'node',id:4,tags:{email:'nameless@example.test'}},{type:'node',id:5}]));
  assert.deepEqual(places,[{ref:'n1',name:'Galeria Um',email:'hello@um.example.test',site:'https://um.example.test'},{ref:'w2',name:'Dois',email:'dois@example.test',site:'https://dois.example.test'},{ref:'r3',name:'Três',email:null,site:null}]);
  const [[where,a],[over,b]]=asked;
  assert.equal(where,'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&featureType=city&city=Lisbon&country=Portugal');
  assert.deepEqual([over,b.method,b.body.get('data')],['https://overpass-api.de/api/interpreter','POST','[out:json][timeout:25];(nwr["tourism"="gallery"](area:3605400890);nwr["shop"="art"](area:3605400890););out tags;']);
  for(const o of [a,b])assert.equal(o.headers['User-Agent'],'TOTEHM/1.0 (+https://www.totehm.space)','la carte sait qui la lit');
  asked.length=0;await readCity({segment:'tattoo',city:'Nazaré',country:null},map([{osm_type:'node',osm_id:9,lat:'39.6',lon:'-9.07'}],[]));
  assert.ok(!asked[0][0].includes('country'));assert.equal(asked[1][1].body.get('data'),'[out:json][timeout:25];(nwr["shop"="tattoo"](around:8000,39.6,-9.07););out tags;');
  await assert.rejects(readCity(town,map([],[])),/not_on_the_map/);
  await assert.rejects(readCity(town,map([{osm_type:'way',osm_id:1}],[],'runtime error: Query timed out in "query" at line 1')),/timed out/,'une réponse coupée n’est pas une ville vide');
  await assert.rejects(readCity(town,async()=>new Response('busy',{status:429})),/nominatim\.openstreetmap\.org 429/);
  console.log('PASS map: a city and its borders, the addresses its houses publish themselves, and nothing guessed');
}
/* ── La note au fondateur ── */
{
  await as(founder);await act('mode',null,'review');
  await root("update outreach_settings set value='' where key='gallery_digest_at'");
  await root("update gallery_letters set status='dropped' where status in ('held','failed','ready')");
  await gallery('Oslo Four','Oslo','Norway',{rank:2});
  await root("update outreach_settings set value=now()::text where key='gallery_digest_at'");
  const box=resend();
  await post(door(box),run,service);
  const [note]=box.out;
  assert.deepEqual([note.to,note.subject],[['founder@example.test'],'Calls for offers: 3 calls wait for your approval.']);
  assert.ok(note.text.endsWith('https://www.totehm.space/galleries'));
  assert.ok(!note.text.includes('Oslo'),'la note ne nomme personne');
  assert.match(note.http['Idempotency-Key'],/^gallery-desk-[0-9a-f-]{36}$/);
  await post(door(box),run,service);assert.equal(box.out.length,1,'ce qui est dit n’est pas répété');
  assert.equal(note.headers,undefined);
  console.log('PASS note: the founder learns what waits, in one line, with the way to the desk');
}
process.exit(0);
