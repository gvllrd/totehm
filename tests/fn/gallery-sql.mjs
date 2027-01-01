import assert from 'node:assert/strict';
import { id, openGalleries, read } from './gallery-fixture.mjs';

/* Un appel d'offres : la demande part aux galeries de la ville (Artworks) ou à ses salons de tatouage (Luxury). Consentement, annuaire,
   lettres figées, un accord du fondateur par appel, œuvre créée ou trouvée, contre-proposition, choix. */
const {db,sql,val,as,root,service,ana,bo,cy,founder,request,pay,gallery,act,desk,pass,found,tick,news,receipt,reads,answers,mine,share,choose,offers,letters,byGallery,calls}=await openGalleries();
/* Combien de fois la base a appelé la fonction depuis la dernière question. */
const woke=async()=>(await calls()).length;
/* Le fondateur lit un appel, sa lettre et ses destinataires, puis donne un accord : à tous, ou à ceux qu'il nomme. */
const call=async r=>(await desk()).calls.find(c=>c.id===r);
const held=c=>c.offers.filter(o=>o.letter);
const approve=async(r,names=null)=>{const c=await call(r),read=held(c).filter(o=>!names||names.includes(o.gallery));await as(founder);return act('call',r,JSON.stringify(read.map(o=>o.letter.id)));};
const gone=async()=>{const ran=await tick();for(const l of ran.letters)await receipt(l.id);return ran;};

/* ── 1 · Éteint : rien ne change pour personne, rien ne s'ouvre ── */
{
  const r=await request(ana,'artwork_minimal',{brief:{call:true}});
  assert.ok(!('galleries' in await mine(ana,r)),'la Card reste ce qu’elle est');
  assert.deepEqual([(await mine(ana,r)).status,(await mine(ana,r)).brief.call],['requested',true],'l’accord du membre est gardé, l’acompte payé n’ouvre rien tant que c’est éteint');
  for(const role of ['anon','authenticated']){await as(ana,role);assert.equal(await val('select gallery_ready()'),false,'le questionnaire ne promet rien');}
  assert.equal((await share(ana,r)).error,'not_open');
  assert.equal((await desk()).ran_at,null,'le bureau dit que la machine n’a jamais tourné');
  assert.deepEqual(await tick(),{mode:'off',planned:0,letters:[],city:null});
  assert.ok(Date.now()-new Date((await desk()).ran_at)<6e4,'éteinte, elle dit au moins qu’elle tourne');
  await as(ana);
  assert.equal((await val('select gallery_desk()')).error,'forbidden');
  assert.equal((await act('mode',null,'auto')).error,'forbidden');
  for(const role of ['anon','authenticated','service_role']){
    await as(ana,role);
    for(const table of ['gallery_offers','gallery_letters','gallery_cities'])await assert.rejects(sql('select * from '+table),/permission denied/,role+' '+table);
    await assert.rejects(sql("select _gallery_write('invitation','{}')"),/permission denied/);
    for(const inner of ['_gallery_plan','_gallery_wake'])await assert.rejects(sql(`select ${inner}()`),/permission denied/);
  }
  for(const role of ['anon','authenticated'])for(const call of ['gallery_tick(1)','gallery_news()',`gallery_sent('${id(1)}','sent')`,`gallery_read('${id(1)}')`,`gallery_photo('${id(1)}','support')`,`gallery_shelf('${id(1)}')`,`gallery_found('${id(1)}','[]')`,`gallery_answer('${id(1)}','{}')`]){
    await as(ana,role);await assert.rejects(sql('select '+call),/permission denied/,role+' '+call);
  }
  await as(null,'anon');
  for(const call of [`gallery_share('${r}',true)`,`gallery_choose('${id(1)}')`,'gallery_desk()',"gallery_act('mode')"])await assert.rejects(sql('select '+call),/permission denied/,'anon '+call);
  assert.equal((await desk()).mode,'off');
  assert.equal((await desk()).blocked,'sender_footer','le premier mot qui manque est nommé');
  await as(founder);
  assert.deepEqual(await act('mode',null,'review'),{error:'blocked',blocked:'sender_footer'},'sans mentions légales, on n’allume pas');
  assert.deepEqual(await act('footer',null,'  '),{error:'invalid'});
  assert.deepEqual(await act('footer',null,'TOTEHM, 1 Example Street'),{ok:true});
  assert.deepEqual(await act('mode',null,'auto'),{error:'blocked',blocked:'gallery_terms'},'pas une galerie n’est invitée sans connaître tes conditions');
  assert.deepEqual(await act('terms',null,'The gallery sells and invoices.\nTOTEHM {{link}} receives nothing in this test. '),{ok:true});
  assert.deepEqual([(await desk()).terms,(await desk()).footer],['The gallery sells and invoices.\nTOTEHM {{link}} receives nothing in this test.','TOTEHM, 1 Example Street']);
  await root("update outreach_templates set body=body||' {{surprise}}' where slug='invitation_chosen'");
  assert.equal((await desk()).blocked,'invitation_chosen:surprise');
  await root("update outreach_templates set body=replace(body,' {{surprise}}','') where slug='invitation_chosen'");
  assert.equal((await desk()).blocked,null);
  await as(founder);
  assert.equal((await act('mode',null,'maybe')).error,'invalid');
  assert.equal(await woke(),0,'éteinte, rien ne réveille la machine');
  await as(founder);
  assert.deepEqual(await act('mode',null,'review'),{ok:true});
  /* Un geste réveille la machine : un appel, une clé qui sert une fois. */
  const [rung]=await calls();
  assert.deepEqual([rung.url,rung.body],['https://abujjbkbbiumxrokozph.supabase.co/functions/v1/gallery',{action:'deliver'}]);
  const once=rung.headers['x-tick-token'],use=async(key,purpose)=>{await as(null,'service_role');return val('select edge_token_consume($1,$2)',[key,purpose]);};
  assert.match(once,/^[0-9a-f]{64}$/);
  assert.deepEqual([await use(once,'health'),await use(once,'gallery'),await use(once,'gallery')],[false,true,false],'la clé ouvre cette porte seulement, une seule fois');
  await as(null,'anon');assert.equal(await val('select gallery_ready()'),true,'allumé, le questionnaire peut dire que la demande partira');
  console.log('PASS off: no call, no letter, no new line on the Card, server functions out of reach, and no start without the legal footer and the terms');

  /* ── 2 · Qui la lit : toutes les galeries de la ville, le pays quand elle en a trop peu, jamais ailleurs ── */
  const places=await root("select _gallery_place(a)=_gallery_place(b) as same from (values('São Paulo','sao paulo'),('Montréal','MONTREAL'),('Saint-Étienne','saint etienne'),('L’Isle','l isle'),('Łódź ','łodz')) v(a,b)");
  assert.ok(places.every(p=>p.same),'une ville écrite avec ou sans accent est la même');
  assert.equal(await val("select _gallery_place(null)=_gallery_place('')"),null,'un lieu vide ne ressemble à aucun autre');
  await gallery('Porto House','Porto','portugal',{rank:3});
  await gallery('Lisbon One','LISBON','Portugal',{rank:0});
  await gallery('Lisbon Quiet','Lisbon','Portugal',{rank:3,on:false});
  await gallery('Lisbon Silent','Lisbon','Portugal',{rank:3,email:null});
  await gallery('Lisbon Gone','Lisbon','Portugal',{rank:3,status:'stopped'});
  await gallery('Porto Gone','Porto','Portugal',{rank:3,status:'refused',email:'gone@example.test'});
  await gallery('Lisbon Alias','Lisbon','Portugal',{rank:3,email:'Gone@example.test'});
  await gallery('Lisbon Ink','Lisbon','Portugal',{rank:3,segment:'tattoo'});
  await gallery('Paris Grand','Paris','France',{rank:3});
  assert.equal((await tick()).planned,0,'sans demande ouverte, aucune galerie n’est invitée');
  let row=await mine(ana,r);
  assert.deepEqual(row.galleries,{on:true,open:true,shared_at:null,reading:0,asked:0,offers:[]});
  await as(bo);
  assert.equal((await val('select gallery_share($1,true)',[r])).error,'not_found','un membre n’ouvre que ses demandes');
  await calls();
  assert.deepEqual(await share(ana,r),{ok:true});
  assert.equal(await woke(),1,'ouvrir ses mots réveille la machine');
  assert.deepEqual(await share(ana,r),{ok:true});
  assert.equal(await woke(),0,'rien de neuf, rien à réveiller');
  assert.equal((await mine(ana,r)).status,'requested','aucun tri automatique ne tourne : la demande part telle que la base l’a reçue');
  assert.equal(await val("select count(*)::int from (select 1 from public.totehmization_requests) x").catch(()=>'closed'),'closed');
  assert.equal((await root("select count(*)::int n from totehmization_decisions where action='open_galleries'"))[0].n,1,'le double clic ne s’écrit qu’une fois');

  /* La ville se lit d'abord : l'appel part entier, jamais à deux adresses puis à vingt. */
  let ran=await pass(20);
  const town=ran.city;
  assert.deepEqual([ran.planned,town.segment,town.city,town.country],[0,'gallery','Lisbon','Portugal']);
  assert.deepEqual([(await pass(20)).city,(await pass(20)).planned],[null,0],'une ville en cours de lecture ne se demande pas deux fois, et l’appel l’attend');
  assert.equal((await found(id(1),[])).error,'not_found');
  /* La clé du passage dit la ville à celui qui la lit, sans compte ni secret, dix minutes au plus. */
  const reads_=async key=>{await as(null,'anon');return val('select gallery_town($1)',[key]);};
  assert.deepEqual([await reads_(town.key),await reads_(id(1)),await reads_(null)],[{segment:'gallery',city:'Lisbon',country:'Portugal'},null,null]);
  await root("update gallery_cities set tried_at=now()-interval '11 minutes'");assert.equal(await reads_(town.key),null,'une clé oubliée s’éteint');
  await root('update gallery_cities set tried_at=now()');
  const map=[{ref:'n1',name:'  Lisbon Two ',email:'Two@Example.test',site:'https://two.example.test'},{ref:'n2',name:'Lisbon Three',email:'three@example.test',site:null},
    {ref:'w3',name:'Lisbon Three Annex',email:'three@example.test',site:null},{ref:'n4',name:'Lisbon Site',email:null,site:'https://site.example.test'},{ref:'n5',name:'Lisbon Nothing',email:null,site:null},
    {ref:'n6',name:'Lisbon Broken',email:'not an address',site:null},{ref:'n7',name:'Lisbon Gone Too',email:'LisbonGone@example.test',site:null}];
  assert.deepEqual(await found(town.id,map),{ok:true,added:2},'une adresse entre une fois, une adresse fausse jamais, une adresse arrêtée reste arrêtée');
  assert.equal(await reads_(town.key),null,'une ville lue referme sa clé');
  assert.deepEqual((await root("select name,city,country,email,status,requests_ok,map_ref from outreach_prospects where map_ref is not null order by map_ref")),
    [{name:'Lisbon Two',city:'Lisbon',country:'Portugal',email:'two@example.test',status:'listed',requests_ok:true,map_ref:'n1'},{name:'Lisbon Three',city:'Lisbon',country:'Portugal',email:'three@example.test',status:'listed',requests_ok:true,map_ref:'n2'}]);
  assert.deepEqual((await root("select outreach_claim('first',null,40)->'jobs' as jobs"))[0].jobs,[],'Conquer n’écrit jamais aux adresses de la carte');
  const listed=(await desk()).cities[0];
  assert.deepEqual([listed.known,listed.error,listed.silent],[7,null,[{ref:'n4',name:'Lisbon Site',site:'https://site.example.test'},{ref:'n5',name:'Lisbon Nothing',site:null}]],'le bureau dit ce que la carte connaît, et qui n’a pas d’adresse');
  ran=await tick();
  assert.equal(ran.planned,3);
  assert.ok(Date.now()-new Date((await desk()).ran_at)<6e4);
  assert.deepEqual(ran.letters,[],'avec mon accord : rien ne part avant la lecture du fondateur');
  assert.deepEqual((await offers(r)).map(o=>o.gallery).sort(),['Lisbon One','Lisbon Three','Lisbon Two'],'toute la ville ; ni un salon de tatouage, ni une galerie éteinte ou arrêtée, ni une adresse qui a refusé ailleurs, ni Porto, ni Paris');
  assert.equal((await tick()).planned,0,'une galerie ne reçoit jamais deux fois la même demande');
  /* Une adresse que le fondateur complète : elle rejoint l'appel au passage suivant. */
  await as(founder);
  for(const [sent,error] of [['no','invalid'],['{"email":"x"}','email'],['{"email":"a@b.co","name":"X","city":"Lisbon","segment":"hotel"}','invalid'],['{"email":"two@example.test","name":"Again","city":"Lisbon","segment":"gallery"}','known']])
    assert.equal((await act('add',town.id,sent)).error,error,sent);
  assert.deepEqual(await act('add',town.id,JSON.stringify({segment:'gallery',name:'Lisbon Site',city:'Lisbon',country:'Portugal',email:' Hello@Site.example.test ',site:'https://site.example.test',ref:'n4'})),{ok:true});
  assert.deepEqual((await desk()).cities[0].silent.map(x=>x.ref),['n5']);
  assert.equal((await tick()).planned,1);
  assert.equal((await byGallery(r,'Lisbon Site')).status,'planned');
  await as(founder);await act('skip',held(await call(r)).find(o=>o.gallery==='Lisbon Site').letter.id);
  assert.deepEqual([(await byGallery(r,'Lisbon Site')).status,(await tick()).planned],['closed',0],'une galerie retirée de l’appel n’y revient pas');

  /* ── 3 · La lettre exacte, ses destinataires, et ce qu'elle tait ── */
  const read_=await call(r);
  assert.deepEqual([read_.title,read_.kind,read_.text,read_.city.known],['A Vision from Lisbon','artwork','I walk through Paris at dusk',7]);
  assert.deepEqual(held(read_).map(o=>[o.gallery,o.letter.to]).sort(),[['Lisbon One','lisbonone@example.test'],['Lisbon Three','three@example.test'],['Lisbon Two','two@example.test']],'le fondateur lit chaque adresse');
  const first=held(read_).find(o=>o.gallery==='Lisbon One').letter;
  assert.equal(first.subject,'A Vision from Lisbon is looking for its artwork');
  const mineOffer=await byGallery(r,'Lisbon One'),token=mineOffer.token,ref=mineOffer.id.slice(0,6).toUpperCase();
  for(const said of ['Hello Lisbon One,','Someone in Lisbon wrote a Vision on TOTEHM','You can create it, or propose a piece you already have','Fine-art photography','Style: Minimal','City: Lisbon, Portugal','Budget: €1,500','https://www.totehm.space/invitation#'+token,
    'You can also reply to this email','other galleries read it too, and the member chooses','open for 7 days','TOTEHM engraves Visions and Stories in the web','1 Example Street','Reference '+ref+'. We write to the professional address that you publish.','atelier?stop='])
    assert.ok(first.body.includes(said),'la lettre dit : '+said);
  assert.ok(held(read_).find(o=>o.gallery==='Lisbon Two').letter.body.includes('Your address comes from Overture Maps, an open directory of places.'),'elle dit d’où vient l’adresse');
  for(const never of ['Secret Name','walk through Paris','ana@','{{'])assert.ok(!(first.subject+first.body+first.reminder.body).includes(never),'la lettre tait : '+never);
  assert.ok(first.body.includes('Our terms:\nThe gallery sells and invoices.\nTOTEHM link receives nothing in this test.\n'),'tes conditions sont dans la lettre ; des accolades tapées n’y deviennent jamais un champ');
  assert.equal((await reads(token)).error,'not_found','une invitation qui n’est pas partie n’ouvre rien');
  assert.equal(read_.offers.find(o=>o.gallery==='Lisbon One').link,null);
  await calls();await as(founder);
  assert.equal((await act('approve',first.id)).error,'not_open','une invitation part avec son appel, jamais seule');
  assert.equal((await act('call',r,'nonsense')).error,'invalid');
  assert.equal((await act('call',r,JSON.stringify([id(1)]))).error,'not_open');
  assert.equal((await act('call',r,'[]')).error,'not_open');
  assert.equal(await woke(),0,'un refus ne réveille rien');
  assert.deepEqual(await approve(r,['Lisbon One']),{ok:true},'le fondateur peut n’en laisser partir qu’une partie');
  assert.equal(await woke(),1,'l’accord réveille la machine');
  assert.equal((await approve(r,['Lisbon One'])).error,'not_open');
  await root("update outreach_templates set body='changed' where slug='invitation'");
  await sql("update outreach_prospects set email='changed@example.test' where name='Lisbon One'");
  ran=await tick();
  assert.equal(ran.letters.length,1,'ce qui n’a pas été lu ne part pas');
  assert.deepEqual([ran.letters[0].to,ran.letters[0].subject,ran.letters[0].body],[first.to,first.subject,first.body],'ce qui part est ce qui a été approuvé');
  assert.match(ran.letters[0].stop,/atelier\?stop=[0-9a-f-]{36}$/);
  await root("update outreach_templates t set body=$1 where slug='invitation'",[(await read('backend/supabase/migrations/20261231140000_gallery_offers.sql')).match(/\('invitation', '[^']+', \$t\$([\s\S]+?)\$t\$/)[1]]);
  assert.equal((await tick()).letters.length,0,'une lettre réservée ne part pas deux fois');
  assert.equal((await mine(ana,r)).galleries.reading,0,'une lettre en route n’est pas encore lue');
  assert.deepEqual(await receipt(first.id),{ok:true,status:'sent'});
  assert.equal((await receipt(first.id)).error,'not_claimed');
  assert.deepEqual([(await mine(ana,r)).galleries.reading,(await mine(ana,r)).galleries.asked],[1,1]);
  const reminder=(await letters((await byGallery(r,'Lisbon One')).id)).find(l=>l.kind==='reminder');
  assert.equal(reminder.status,'ready');assert.equal(reminder.approved_by,founder,'la relance a été lue avec l’appel');
  assert.ok(Math.abs(reminder.due_at-Date.now()-4*864e5)<6e4,'une seule relance, prête trois jours avant la fin : le passage du jour la porte avec deux jours devant elle');
  console.log('PASS call: the whole city, the exact letter and its recipients read together, one approval, one reminder, no name and no words in the email');

  /* ── 4 · La page de la galerie, sa réponse, sa contre-proposition ── */
  const page=await reads(token);
  assert.equal(page.state,'open');
  assert.deepEqual(page.box,{kind:'vision',text:'I walk through Paris at dusk',is:['love','focus']});
  assert.equal(page.budget_cents,150000);assert.equal(page.minimum_cents,150000);assert.deepEqual(page.ways,['made','found'],'créer, ou trouver');
  await as(founder);await act('terms',null,'New terms.');
  assert.equal((await reads(token)).terms,'The gallery sells and invoices.\nTOTEHM {{link}} receives nothing in this test.','une invitation garde les conditions de sa lettre');
  assert.deepEqual(page.brief,{format:'Fine-art photography',city:'Lisbon',country:'Portugal',lines:'Style: Minimal\nHow: Created or found\nPlaque: 80 × 40 mm'});
  assert.ok(!JSON.stringify(page).includes('Secret Name'));
  assert.equal((await byGallery(r,'Lisbon One')).status,'opened');
  const yes={artist:' Maria\n Silva ',budget_cents:150000,weeks:8};
  assert.equal((await answers(id(77),yes)).error,'not_found');
  for(const [change,error] of [[{artist:'M'},'artist'],[{budget_cents:'9e4'},'price'],[{budget_cents:null},'price'],[{budget_cents:149999},'price_too_low'],[{way:'stolen'},'way'],[{way:'found',work:'Dusk',dimensions:'50 × 70 cm'},'photo'],[{photo:true},'photo'],[{work:'x'.repeat(201)},'too_long'],[{weeks:0},'weeks'],[{weeks:105},'weeks'],[{note:'x'.repeat(1001)},'too_long'],[{dimensions:'x'.repeat(121)},'too_long']])
    assert.equal((await answers(token,{...yes,...change})).error,error,JSON.stringify(change));
  await calls();
  let told=await answers(token,yes);
  assert.equal(await woke(),1,'une réponse réveille la machine, une réponse refusée non');
  const firstAnswer=(await byGallery(r,'Lisbon One')).answered_at;
  assert.equal(told.state,'answered');assert.equal(told.answer.artist,'Maria Silva');
  assert.equal((await byGallery(r,'Lisbon One')).status,'accepted','la demande acceptée telle quelle');
  /* Une œuvre qui existe déjà : son titre, sa taille, et sa photo, posée par la fonction sur l'étagère de cette réponse. */
  const shelf=await service('select gallery_shelf($1)',[token]);
  assert.equal(shelf,'offer/'+mineOffer.id+'.jpg','aucun identifiant de membre dans l’adresse');
  assert.equal(await service('select gallery_shelf($1)',[id(77)]),null);
  const print={...yes,way:'found',work:' Dusk,  1998 ',photo:true,budget_cents:170050,dimensions:'50 × 70 cm',note:'Silver print.'};
  await root(`insert into storage.objects values('creation-originals',$1,'{"size":2000,"mimetype":"image/png"}')`,[shelf]);
  assert.equal((await answers(token,print)).error,'photo','une photo que la fonction n’a pas préparée ne passe pas');
  await root(`update storage.objects set metadata='{"size":2000,"mimetype":"image/jpeg"}' where name=$1`,[shelf]);
  for(const [change,error] of [[{work:' '},'work'],[{dimensions:''},'size']])assert.equal((await answers(token,{...print,...change})).error,error);
  told=await answers(token,print);
  assert.equal((await byGallery(r,'Lisbon One')).status,'countered','un autre prix est une contre-proposition');
  assert.deepEqual((await byGallery(r,'Lisbon One')).answered_at,firstAnswer,'changer d’avis ne fait pas une réponse de plus');
  assert.deepEqual(told.answer,{way:'found',work:'Dusk, 1998',photo:true,artist:'Maria Silva',budget_cents:170050,dimensions:'50 × 70 cm',weeks:8,note:'Silver print.'});
  assert.equal(await service("select gallery_photo($1,'work')",[token]),shelf,'la galerie revoit la photo qu’elle a envoyée');
  const sees=async who=>{await as(who);return (await sql("select name from storage.objects where bucket_id='creation-originals' and name=$1",[shelf])).length;};
  assert.deepEqual([await sees(ana),await sees(bo),await sees(founder)],[0,0,1],'le fondateur voit la photo avant le membre');
  assert.equal((await letters((await byGallery(r,'Lisbon One')).id)).find(l=>l.kind==='reminder').status,'dropped','qui a répondu n’est pas relancé');
  assert.deepEqual((await mine(ana,r)).galleries.offers,[],'le membre lit la réponse quand le fondateur la montre');
  const answered=(await desk()).answers[0];
  assert.deepEqual([answered.status,answered.way,answered.work,answered.photo,answered.artist,answered.budget_cents,answered.shown_at],['countered','found','Dusk, 1998',shelf,'Maria Silva',170050,null]);
  await as(founder);
  assert.deepEqual(await act('show',answered.id),{ok:true});
  row=await mine(ana,r);
  assert.deepEqual(row.galleries.offers,[{id:answered.id,gallery:'Lisbon One',city:'LISBON',way:'found',work:'Dusk, 1998',photo:shelf,artist:'Maria Silva',budget_cents:170050,dimensions:'50 × 70 cm',weeks:8,note:'Silver print.',as_asked:false,chosen:false}]);
  assert.deepEqual([await sees(ana),await sees(bo)],[1,0],'montrée, la photo est au membre seul');
  assert.equal((await answers(token,yes)).error,'not_open','une réponse lue ne change plus');
  assert.equal(await service('select gallery_shelf($1)',[token]),null,'ni sa photo');
  assert.equal((await reads(token)).state,'read');
  const toMember=(await desk()).letters.find(l=>l.kind==='answer');
  assert.equal(toMember.to,'ana@example.test');
  assert.equal(toMember.subject,'Lisbon One answered your Vision');
  assert.ok(toMember.body.includes('proposes “Dusk, 1998”, by Maria Silva, for €1,700.50, in 8 weeks'));assert.ok(toMember.body.includes('https://www.totehm.space/cards'));
  assert.equal((await letters(answered.id)).find(l=>l.kind==='answer').recipient,null,'l’adresse du membre n’est pas recopiée');

  /* ── 5 · Le membre choisit : les autres sont remerciées, l'atelier reprend la main ── */
  await approve(r,['Lisbon Two']);await as(founder);await act('approve',toMember.id);
  ran=await tick();
  assert.deepEqual(ran.letters.map(l=>[l.kind,l.to,l.stop===null]).sort(),[['answer','ana@example.test',true],['invitation','two@example.test',false]]);
  for(const l of ran.letters)await receipt(l.id);
  const portoToken=(await byGallery(r,'Lisbon Two')).token;
  await answers(portoToken,{artist:'Rui Costa',budget_cents:150000,weeks:4});
  assert.equal((await byGallery(r,'Lisbon Two')).way,'made','sans autre mot, la galerie crée la pièce');
  assert.equal((await choose(bo,answered.id)).error,'not_found');
  assert.equal((await choose(ana,(await byGallery(r,'Lisbon Two')).id)).error,'not_open','une réponse non montrée ne se choisit pas');
  await calls();
  assert.deepEqual(await choose(ana,answered.id),{ok:true});
  assert.equal(await woke(),1,'choisir réveille la machine une fois');
  assert.equal((await choose(ana,answered.id)).error,'not_open');
  row=await mine(ana,r);
  assert.deepEqual([row.status,row.artist,row.budget_cents],['accepted','Maria Silva',170050]);
  assert.deepEqual(row.proposal,{artist:'Maria Silva',budget_cents:170050,note:'“Dusk, 1998” · Lisbon One, LISBON · 50 × 70 cm · 8 weeks · Silver print.'});
  assert.ok(row.artist_sharing_at,'l’artiste choisi lit les mots qu’il interprète');
  assert.equal(row.galleries.offers[0].chosen,true);assert.equal(row.galleries.open,false);
  const lost=await byGallery(r,'Lisbon Two');
  assert.deepEqual([lost.status,lost.closed_why],['closed','another']);
  assert.deepEqual([(await byGallery(r,'Lisbon Three')).status,(await letters((await byGallery(r,'Lisbon Three')).id)).map(l=>l.status)],['closed',['dropped','dropped']],'une invitation jamais envoyée s’efface sans bruit');
  const closed=await reads(portoToken);
  assert.deepEqual([closed.state,closed.why,closed.box,closed.brief],['closed','another',{kind:'vision'},undefined],'les mots se referment avec la demande');
  assert.equal((await reads(token)).state,'chosen');assert.ok((await reads(token)).name.endsWith('.n1'));
  const last=(await desk()).letters;
  assert.deepEqual(last.map(l=>[l.kind,l.gallery]).sort(),[['chosen','Lisbon One'],['closed','Lisbon Two']]);
  assert.ok(last.find(l=>l.kind==='closed').body.startsWith('Hello Lisbon Two,\n\nThe member chose another proposal.'));
  assert.equal((await tick()).letters.length,0,'ces lettres attendent aussi le fondateur');
  await as(founder);
  await act('approve',last.find(l=>l.kind==='chosen').id);await act('skip',last.find(l=>l.kind==='closed').id);
  ran=await tick();assert.deepEqual(ran.letters.map(l=>l.kind),['chosen']);await receipt(ran.letters[0].id);
  const action=(what,data={})=>val('select totehmization_action($1,$2,$3)',[r,what,JSON.stringify(data)]);
  await as(founder);
  assert.equal((await action('artist_agreement',{note:'Lisbon One confirmed by email'})).status,'artist_agreed');
  assert.equal((await action('quote',{artistic_cents:170050,support_cents:0,delivery_cents:0,fees_cents:0,intermediary_cents:0,vat_cents:0,terms:'Terms agreed with the gallery.'})).status,'quoted');
  console.log('PASS answer: created or found, with its title and its photo, accepted as asked or changed, shown by the founder, chosen by the member, then the usual agreement and quote');
}

/* ── 6 · Une pièce à customiser part aux salons de tatouage ; retirer son accord referme tout ── */
{
  /* Demandé dans le questionnaire, l'appel s'ouvre de lui-même dès que l'acompte est là. */
  const r=await request(bo,'luxury',{paid:false,brief:{call:true,preferences:'Style: Symbolic\nValue: €9,000\nPlaque: 40 × 20 mm\nIdea: Dusk'}});
  await calls();
  assert.equal((await tick()).planned,0,'sans acompte, rien ne part');
  assert.equal(await woke(),0);
  assert.equal((await pay(bo,r,5500)).status,'requested');
  assert.equal(await woke(),1,'l’acompte ouvre l’appel et réveille la machine');
  assert.ok((await mine(bo,r)).galleries.shared_at);
  assert.equal((await root("select count(*)::int n from totehmization_decisions where action='open_galleries' and request_id=$1",[r]))[0].n,1);
  await gallery('Porto Ink','Porto','Portugal',{segment:'tattoo',rank:2});
  await gallery('Madrid Ink','Madrid','Spain',{segment:'tattoo',rank:3});
  let ran=await pass(20);
  assert.deepEqual([ran.city.segment,ran.city.city],['tattoo','Lisbon'],'les salons d’une ville se lisent à part de ses galeries');
  await found(ran.city.id,null,'totehm.space 504');
  assert.equal((await desk()).cities.find(c=>c.segment==='tattoo').error,'totehm.space 504');
  ran=await tick();
  assert.equal(ran.planned,2,'la carte en panne n’arrête pas l’appel : il part avec les adresses connues');
  assert.deepEqual((await offers(r)).map(o=>o.gallery),['Lisbon Ink','Porto Ink'],'même ville, puis même pays tant qu’il en manque ; jamais une galerie, jamais Madrid');
  assert.equal((await pass(20)).city,null,'une ville en panne attend une heure');
  await root("update gallery_cities set tried_at=now()-interval '61 minutes' where segment='tattoo'");
  await tick(20,{Lisbon:[{ref:'n9',name:'Lisbon Needle',email:'needle@example.test',site:null}]});
  assert.deepEqual((await offers(r)).map(o=>o.gallery),['Lisbon Ink','Porto Ink','Lisbon Needle'],'la carte revenue, la ville entière rejoint l’appel');
  const waiting=held(await call(r));
  assert.equal(waiting[0].letter.subject,'A Story from Lisbon is looking for its artist');
  assert.ok(waiting[0].letter.body.includes('Someone in Lisbon wrote a Story on TOTEHM and wants to carry it on a piece they own.'));
  assert.ok(waiting[0].letter.body.includes('other tattoo studios read it too'));
  assert.ok(waiting[0].letter.body.includes('\n\nHermès, Handbag · Kelly 28, 2019\nStyle: Symbolic\nCity: Lisbon, Portugal\nBudget: €550\n'));
  assert.ok(!waiting.some(o=>(o.letter.body+o.letter.reminder.body).includes('9,000')),'la valeur du sac reste entre le membre et TOTEHM');
  await approve(r);await gone();
  const by=async name=>byGallery(r,name),one=await by('Lisbon Ink'),porto=await by('Porto Ink'),two=await by('Lisbon Needle');
  const page=await reads(one.token);
  assert.deepEqual([page.photos,page.ways,page.kind],[['support'],['made'],'luxury']);
  assert.equal(page.brief.lines,'Style: Symbolic\nPlaque: 40 × 20 mm\nIdea: Dusk','la valeur ne sort pas');
  assert.ok(!JSON.stringify(page).includes(bo),'aucun identifiant du membre ne sort');
  assert.equal(await val("select gallery_photo($1,'support')",[one.token]),`${bo}/support/${id(50)}.jpg`);
  assert.equal(await val("select gallery_photo($1,'reference')",[one.token]),null);
  assert.equal(await val("select gallery_photo($1,'box')",[one.token]),null);
  assert.equal((await answers(one.token,{way:'found',artist:'Nora',budget_cents:55000,weeks:6})).error,'way','une pièce à customiser ne se trouve pas ailleurs');
  await answers(one.token,{artist:'Nora',budget_cents:55000,weeks:6});
  assert.deepEqual((await answers(porto.token,{decline:true,stop:true})).state,'declined');
  assert.equal((await root("select status from outreach_prospects where name='Porto Ink'"))[0].status,'stopped');
  assert.equal((await answers(porto.token,{artist:'Nora',budget_cents:55000,weeks:6})).error,'not_open');
  await calls();
  /* Le réveil tombe en panne : le geste du membre compte quand même. */
  await root("alter function net.http_post(text,jsonb,jsonb,jsonb,integer) rename to asleep");
  assert.deepEqual(await share(bo,r,false),{ok:true});
  await root("alter function net.asleep(text,jsonb,jsonb,jsonb,integer) rename to http_post");
  assert.equal(await woke(),0);
  for(const token of [one.token,two.token]){
    const view=await reads(token);
    assert.deepEqual([view.state,view.why,view.brief],['closed','request_closed',undefined]);
    assert.equal(await val("select gallery_photo($1,'support')",[token]),null,'la photo se referme avec l’accord');
  }
  assert.deepEqual((await desk()).letters.map(l=>[l.kind,l.gallery]),[['closed','Lisbon Ink']],'seul le salon qui a répondu est prévenu');
  await as(founder);await act('skip',(await desk()).letters[0].id);
  assert.deepEqual([(await mine(bo,r)).galleries.shared_at,(await mine(bo,r)).brief.call],[null,undefined],'fermer reprend la permission');
  await share(bo,r);
  assert.equal((await tick()).planned,0,'personne n’est relancé après un refus, et la ville est faite');
  await gallery('Lisbon Late','Lisbon','Portugal',{segment:'tattoo'});
  assert.equal((await tick()).planned,1,'un salon connu plus tard rejoint l’appel encore ouvert');
  await approve(r);await gone();
  const last=await by('Lisbon Late');
  await answers(last.token,{artist:'Nora',budget_cents:55000,weeks:6});
  await as(founder);await act('show',last.id);
  await root("update art_editions set owner_id=$1 where owner_id=$2",[cy,bo]);
  assert.equal((await choose(bo,last.id)).error,'paper_required');
  assert.equal((await by('Lisbon Late')).closed_why,'request_closed','le Paper transmis referme la demande');
  await root("update art_editions set owner_id=$1 where owner_id=$2",[bo,cy]);
  assert.equal((await choose(bo,last.id)).error,'not_open');
  await as(founder);for(const l of (await desk()).letters)await act('skip',l.id);
  await as(bo);await val("select totehmization_action($1,'cancel')",[r]);

  /* L'acompte payé pendant une suspension n'ouvre l'appel qu'à la reprise. Le fondateur peut aussi refermer un appel. */
  const s=await request(bo,'luxury',{paid:false,brief:{call:true}});
  assert.equal((await pay(bo,s,5500,()=>root("update art_editions set paper_state='historical_review' where owner_id=$1",[bo]))).status,'suspended');
  assert.equal((await root('select galleries_at from totehmization_requests where id=$1',[s]))[0].galleries_at,null);
  await root("update art_editions set paper_state='confirmed' where owner_id=$1",[bo]);
  await as(bo);assert.equal((await val("select totehmization_action($1,'resume')",[s])).status,'requested');
  assert.ok((await mine(bo,s)).galleries.shared_at);
  await tick();assert.ok(held(await call(s)).length);
  await as(founder);assert.deepEqual(await act('close',s),{ok:true});
  assert.equal((await act('close',s)).error,'not_open');
  assert.deepEqual([await call(s),(await mine(bo,s)).galleries.shared_at,(await mine(bo,s)).status],[undefined,null,'requested'],'l’appel refermé, la demande reste à l’atelier');
  assert.ok((await offers(s)).every(o=>o.status==='closed'));
  await as(bo);await val("select totehmization_action($1,'cancel')",[s]);
  console.log('PASS consent: the deposit opens the call, tattoo studios read a piece to customise, closing takes back the words and the photos, one gesture stops everything');
}

/* ── 7 · Automatique : la machine seule, ses pannes, ses délais ── */
{
  await as(founder);await act('mode',null,'auto');
  const r=await request(cy,'artwork_minimal',{brief:{call:true,city:'Berlin',country:'Germany'}});
  let ran=await tick();
  assert.deepEqual([ran.mode,ran.planned,ran.letters.length],['auto',0,0]);
  assert.deepEqual((await desk()).calls.map(c=>[c.title,c.city.known,c.offers]),[['A Vision from Berlin',0,[]]],'le bureau dit que la carte n’en connaît aucune');
  await gallery('Berlin A','Berlin','Germany',{rank:3});await gallery('Berlin B','Berlin','Germany',{rank:2});
  await gallery('Berlin C','Berlin','Germany',{rank:1});
  ran=await tick();
  assert.deepEqual([ran.planned,ran.letters.length],[3,3]);
  /* Panne chez le fournisseur : rien n'est parti, aucune autre galerie n'est brûlée. */
  for(const l of ran.letters)assert.equal((await receipt(l.id,'later','401')).status,'ready');
  assert.deepEqual((await offers(r)).map(o=>o.status),['planned','planned','planned']);
  assert.deepEqual([(await tick()).planned,(await tick()).letters.length],[0,0],'on attend avant de réessayer');
  await calls();await as(founder);
  assert.deepEqual(await act('send'),{ok:true});
  assert.equal(await woke(),1,'le fondateur fait repartir ce qui attend');
  ran=await tick();assert.equal(ran.letters.length,3);
  const of=name=>ran.letters.find(l=>l.to.startsWith(name));
  await receipt(of('berlina').id);
  assert.equal((await receipt(of('berlinb').id,'refused','422')).status,'failed');
  assert.equal((await receipt(of('berlinc').id,'unknown','timeout')).status,'ready');
  assert.deepEqual([(await byGallery(r,'Berlin B')).status,(await byGallery(r,'Berlin B')).closed_why],['closed','undelivered']);
  assert.equal((await byGallery(r,'Berlin C')).status,'sent','sans réponse du fournisseur, le lien reste valable');
  await gallery('Berlin D','Hamburg','Germany',{rank:0});
  const next=await tick();
  assert.deepEqual([next.planned,next.letters.map(l=>l.to)],[1,['berlind@example.test']],'une adresse morte laisse la place au même pays quand la ville n’a plus assez de galeries');
  assert.equal((await byGallery(r,'Berlin D')).status,'sent');
  await receipt(next.letters[0].id);
  /* Un passage interrompu : la même lettre repart avec sa clé dans les 23 heures, ensuite le fondateur regarde. */
  await root("update gallery_letters set due_at=now() where id=$1",[of('berlinc').id]);
  assert.equal((await tick()).letters.length,1);
  await root("update gallery_letters set claimed_at=now()-interval '16 minutes' where id=$1",[of('berlinc').id]);
  assert.deepEqual((await tick()).letters.map(l=>l.id),[of('berlinc').id]);
  await root("update gallery_letters set claimed_at=now()-interval '16 minutes',unsure_since=now()-interval '24 hours' where id=$1",[of('berlinc').id]);
  assert.equal((await tick()).letters.length,0);
  let stuck=(await desk()).letters;
  assert.deepEqual(stuck.map(l=>[l.gallery,l.status,l.error]).sort(),[['Berlin B','failed','422'],['Berlin C','failed','unconfirmed']]);
  await as(founder);
  assert.equal((await act('retry',stuck.find(l=>l.gallery==='Berlin B').id)).error,'not_open');
  assert.deepEqual(await act('skip',stuck.find(l=>l.gallery==='Berlin B').id),{ok:true});
  assert.deepEqual(await act('retry',stuck.find(l=>l.gallery==='Berlin C').id),{ok:true});
  ran=await tick();assert.deepEqual(ran.letters.map(l=>l.to),['berlinc@example.test']);await receipt(ran.letters[0].id);
  /* Le délai passe : la relance part une fois, puis la page se ferme et la place se libère. */
  await root("update gallery_letters set due_at=now() where kind='reminder' and status='ready'");
  ran=await tick();assert.deepEqual([...new Set(ran.letters.map(l=>l.kind))],['reminder']);assert.equal(ran.letters.length,3);
  assert.ok(ran.letters[0].body.includes('Its page stays open for at least two more days.'));
  for(const l of ran.letters)await receipt(l.id);
  const a=await byGallery(r,'Berlin A');
  await root("update gallery_offers set expires_at=now()-interval '1 second' where id=$1",[a.id]);
  assert.deepEqual([(await reads(a.token)).state,(await reads(a.token)).why],['closed','expired']);
  assert.equal((await answers(a.token,{artist:'Nora',budget_cents:150000,weeks:3})).error,'not_open');
  await gallery('Berlin E','Berlin','Germany',{rank:1});
  ran=await tick();
  assert.deepEqual([ran.planned,ran.letters.map(l=>l.to)],[1,['berline@example.test']]);await receipt(ran.letters[0].id);
  assert.equal((await byGallery(r,'Berlin A')).closed_why,'expired');
  /* Le membre lit la réponse tout de suite, et reçoit une lettre. */
  const d=await byGallery(r,'Berlin D');
  assert.equal((await answers(d.token,{artist:'{{link}} Otto',budget_cents:150000,weeks:1})).state,'read');
  assert.equal((await mine(cy,r)).galleries.offers[0].as_asked,true);
  ran=await tick();
  assert.deepEqual(ran.letters.map(l=>[l.kind,l.to]),[['answer','cy@example.test']]);
  assert.ok(ran.letters[0].body.includes('proposes link Otto, for €1,500, in 1 week.'),'des accolades tapées par une galerie ne deviennent jamais un champ');
  await receipt(ran.letters[0].id);
  /* L'atelier propose un autre artiste : le membre garde les deux chemins. */
  await as(founder);
  assert.equal((await val("select totehmization_action($1,'qualify')",[r])).status,'qualified');
  assert.equal((await val("select totehmization_action($1,'propose',$2)",[r,JSON.stringify({artist:'Atelier artist',budget_cents:155000})])).status,'alternative');
  assert.equal((await mine(cy,r)).galleries.open,true);
  await as(cy);
  assert.equal((await val("select totehmization_action($1,'accept_proposal')",[r])).artist,'Atelier artist');
  assert.equal((await byGallery(r,'Berlin D')).closed_why,'another');
  await as(cy);await val("select totehmization_action($1,'cancel')",[r]);
  await as(founder);await act('mode',null,'off');
  assert.equal((await tick()).letters.length,0,'éteint : même une lettre prête ne part pas');
  console.log('PASS auto: outages burn no gallery, one letter once, one reminder, deadlines, replacements and the off switch');
}

/* ── 8 · Trois demandes au plus par galerie, une relance qui dit vrai, et ce que le fondateur apprend ── */
{
  await as(founder);await act('mode',null,'review');
  await gallery('Oslo Only','Oslo','Norway');
  const members=[4,5,6,7].map(id);
  for(const [i,m] of members.entries()){
    await root('insert into auth.users values($1,$2)',[m,i+'@example.test']);
    await request(m,'artwork_minimal',{brief:{call:true,city:'Oslo',country:'Norway'}});
  }
  assert.equal((await tick()).planned,3,'une galerie ne lit que trois demandes à la fois');
  const noted=ago=>root("update outreach_settings set value=(now()-$1::interval)::text where key='gallery_digest_at'",[ago]);
  await noted('1 minute');
  const told=await news();
  assert.deepEqual([told.calls,told.letters],[(await desk()).calls.filter(c=>held(c).length).length,(await desk()).letters.filter(l=>l.status==='held').length],'du neuf se dit tout de suite, par appel');
  assert.equal(told.calls,3);
  assert.deepEqual(told.to,['founder@example.test']);
  assert.equal(await news(),null,'une fois dit, on ne répète pas');
  await approve((await desk()).calls.find(c=>held(c).length).id);
  const [sent]=(await tick()).letters;await receipt(sent.id);
  assert.equal(await news(),null,'ce que le fondateur vient de faire n’est pas une nouvelle');
  const oslo=async()=>(await root("select o.* from gallery_offers o join outreach_prospects g on g.id=o.gallery_id where g.name='Oslo Only' and o.status in ('sent','opened','accepted','countered')"))[0];
  await answers((await oslo()).token,{artist:'Ingrid',budget_cents:150000,weeks:5});
  assert.deepEqual([(await news()).answers>0,await news()],[true,null],'une réponse se dit aussitôt');
  await answers((await oslo()).token,{artist:'Ingrid',budget_cents:155000,weeks:5});
  assert.equal(await news(),null,'la même galerie qui se ravise ne sonne pas deux fois');
  await noted('11 hours');assert.equal(await news(),null,'une nouvelle du soir ne se répète pas le matin');
  await noted('13 hours');assert.ok(await news(),'ce qui attend encore se rappelle le lendemain matin');
  assert.equal(await news(),null);
  const [skip]=(await desk()).calls.flatMap(held);
  await as(founder);assert.deepEqual(await act('skip',skip.letter.id),{ok:true});
  assert.equal((await tick()).planned,1,'la place libérée sert à la demande suivante');
  assert.equal((await root("select count(*)::int n from gallery_offers where status='closed' and closed_why='skipped' and gallery_id=(select id from outreach_prospects where name='Oslo Only')"))[0].n,1);
  /* Une lettre perdue est une nouvelle, même si on l'avait déjà vue passer. */
  await news();await approve((await desk()).calls.find(c=>held(c).length).id);await receipt((await tick()).letters[0].id,'refused','422');
  assert.ok((await news()).failed>=1);
  /* La relance promet encore deux jours : si elle ne peut plus tenir parole, elle ne part pas. Le délai ne descend pas sous cinq jours. */
  await root("update gallery_offers set status='sent',expires_at=now()+interval '47 hours' where id=$1",[(await oslo()).id]);
  await root("update gallery_letters set status='ready',due_at=now()-interval '1 hour' where kind='reminder' and offer_id=$1",[(await oslo()).id]);
  assert.equal((await tick()).letters.length,0);
  assert.equal((await letters((await oslo()).id)).find(l=>l.kind==='reminder').status,'dropped');
  await root("update outreach_settings set value='3' where key='gallery_days'");
  assert.equal(await val("select _gallery_number('gallery_days',7,5,30)"),5);
  /* Cent galeries au plus par demande, et la deuxième vague ne dépasse pas non plus. */
  await root("update outreach_settings set value='4' where key='gallery_most'");
  for(let i=0;i<7;i++)await gallery('Rome '+i,'Rome','Italy');
  const many=await request(id(8),'artwork_minimal',{brief:{call:true,city:'Rome',country:'Italy'}});
  assert.deepEqual([(await tick()).planned,(await tick()).planned],[4,0]);
  await as(founder);await act('skip',held(await call(many))[0].letter.id);
  assert.equal((await tick()).planned,0,'le plafond compte toutes les galeries écrites, pas seulement celles qui restent');
  /* L'annuaire range ses maisons de la plus sûre à la moins sûre : l'appel garde cet ordre, après celles que le fondateur a écrites. */
  await gallery('Turin Mine','Turin','Italy');
  const turin=await request(id(12),'artwork_minimal',{brief:{call:true,city:'Turin',country:'Italy'}});
  assert.equal((await tick(20,{Turin:Array.from({length:600},(_,i)=>({ref:'t'+i,name:'Turin '+(600-i),email:'t'+i+'@example.test',site:null}))})).planned,4);
  assert.deepEqual((await offers(turin)).map(o=>o.gallery).sort(),['Turin 598','Turin 599','Turin 600','Turin Mine']);
  assert.equal((await root("select count(*)::int n from outreach_prospects where city='Turin' and map_ref is not null"))[0].n,500,'cinq cents adresses au plus par ville, autant que le plus grand appel');
  await as(founder);assert.deepEqual([(await desk()).most,(await desk()).cities.find(c=>c.city==='Turin').known],[4,600]);
  /* Les mots d'une lettre close s'effacent après quatre-vingt-dix jours ; la trace de l'envoi reste. */
  const old=(await root("select id from gallery_letters where status='sent' limit 1"))[0].id;
  await root("update gallery_letters set created_at=now()-interval '91 days' where id=$1",[old]);await tick();
  assert.deepEqual((await root('select body,recipient is null as empty from gallery_letters where id=$1',[old]))[0].body,'');
  console.log('PASS pace: three requests per gallery, a ceiling per call, the founder’s houses then the surest, a reminder that keeps its word, news told once, then the next morning, old words erased');
}

/* ── 9 · Le retour en arrière ferme les portes et garde la trace ── */
{
  const kept=(await root('select count(*)::int n from gallery_letters'))[0].n;
  await db.exec(await read('backend/supabase/rollback/20261231140000_gallery_offers.sql'));
  await as(id(4));
  const [row]=await val('select totehmization_mine()');
  assert.ok(row.id&&!('galleries' in row));
  await assert.rejects(sql("select gallery_share($1,false)",[row.id]),/permission denied/);
  await as(null,'service_role');
  for(const call of ['gallery_tick(1)','gallery_news()',`gallery_found('${id(1)}','[]')`,`gallery_shelf('${id(1)}')`,`gallery_read('${id(1)}')`])await assert.rejects(sql('select '+call),/permission denied/);
  assert.equal((await root('select count(*)::int n from gallery_letters'))[0].n,kept);
  await as(id(4));
  assert.equal((await val("select totehmization_action($1,'cancel')",[row.id])).status,'cancelled','les demandes vivent sans les galeries');
  console.log('PASS rollback: doors closed, record kept, requests unchanged');
}
await db.close();
