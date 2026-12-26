import assert from 'node:assert/strict';
import { id, openGalleries, read } from './gallery-fixture.mjs';

/* Une demande s'ouvre aux galeries : consentement, lettres figées, accord du fondateur, réponse, contre-proposition, choix. */
const {db,sql,val,as,root,ana,bo,cy,founder,request,gallery,act,desk,tick,news,receipt,reads,answers,mine,share,choose,offers,letters,byGallery,calls}=await openGalleries();
/* Combien de fois la base a appelé la fonction depuis la dernière question. */
const woke=async()=>(await calls()).length;

/* ── 1 · Éteint : rien ne change pour personne, rien ne s'ouvre ── */
{
  const r=await request(ana,'artwork_minimal');
  assert.ok(!('galleries' in await mine(ana,r)),'My requests reste ce qu’il est');
  assert.equal((await share(ana,r)).error,'not_open');
  assert.equal((await desk()).ran_at,null,'le bureau dit que la machine n’a jamais tourné');
  assert.deepEqual(await tick(),{mode:'off',planned:0,letters:[]});
  assert.ok(Date.now()-new Date((await desk()).ran_at)<6e4,'éteinte, elle dit au moins qu’elle tourne');
  await as(ana);
  assert.equal((await val('select gallery_desk()')).error,'forbidden');
  assert.equal((await act('mode',null,'auto')).error,'forbidden');
  for(const role of ['anon','authenticated','service_role']){
    await as(ana,role);
    for(const table of ['gallery_offers','gallery_letters'])await assert.rejects(sql('select * from '+table),/permission denied/,role+' '+table);
    await assert.rejects(sql("select _gallery_write('invitation','{}')"),/permission denied/);
    for(const inner of ['_gallery_plan','_gallery_wake'])await assert.rejects(sql(`select ${inner}()`),/permission denied/);
  }
  for(const role of ['anon','authenticated'])for(const call of ['gallery_tick(1)','gallery_news()',`gallery_sent('${id(1)}','sent')`,`gallery_read('${id(1)}')`,`gallery_photo('${id(1)}','support')`,`gallery_answer('${id(1)}','{}')`]){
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
  const [call]=await calls();
  assert.deepEqual([call.url,call.body],['https://abujjbkbbiumxrokozph.supabase.co/functions/v1/gallery',{action:'deliver'}]);
  const once=call.headers['x-tick-token'],use=async(key,purpose)=>{await as(null,'service_role');return val('select edge_token_consume($1,$2)',[key,purpose]);};
  assert.match(once,/^[0-9a-f]{64}$/);
  assert.deepEqual([await use(once,'health'),await use(once,'gallery'),await use(once,'gallery')],[false,true,false],'la clé ouvre cette porte seulement, une seule fois');
  console.log('PASS off: no gallery, no letter, no new line in My requests, server functions out of reach, and no start without the legal footer and the terms');

  /* ── 2 · Le choix des galeries : la ville, le pays, jamais au hasard ── */
  const places=await root("select _gallery_place(a)=_gallery_place(b) as same from (values('São Paulo','sao paulo'),('Montréal','MONTREAL'),('Saint-Étienne','saint etienne'),('L’Isle','l isle'),('Łódź ','łodz')) v(a,b)");
  assert.ok(places.every(p=>p.same),'une ville écrite avec ou sans accent est la même');
  assert.equal(await val("select _gallery_place(null)=_gallery_place('')"),null,'un lieu vide ne ressemble à aucun autre');
  await gallery('Porto House','Porto','portugal',{rank:3});
  await gallery('Lisbon One','LISBON','Portugal',{rank:0});
  await gallery('Lisbon Quiet','Lisbon','Portugal',{rank:3,on:false});
  await gallery('Lisbon Silent','Lisbon','Portugal',{rank:3,email:null});
  await gallery('Lisbon Gone','Lisbon','Portugal',{rank:3,status:'stopped'});
  await gallery('Paris Grand','Paris','France',{rank:3});
  assert.equal((await tick()).planned,0,'sans l’accord du membre, aucune galerie n’est invitée');
  let row=await mine(ana,r);
  assert.deepEqual(row.galleries,{on:true,open:true,shared_at:null,reading:0,offers:[]});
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
  let ran=await tick();
  assert.equal(ran.planned,2);
  assert.ok(Date.now()-new Date((await desk()).ran_at)<6e4);
  assert.deepEqual(ran.letters,[],'avec mon accord : rien ne part avant la lecture du fondateur');
  assert.deepEqual((await offers(r)).map(o=>o.gallery),['Lisbon One','Porto House'],'la ville d’abord, puis le pays, jamais Paris');
  assert.equal((await tick()).planned,0,'une galerie ne reçoit jamais deux fois la même demande');

  /* ── 3 · La lettre exacte, et ce qu'elle tait ── */
  const board=await desk();
  assert.equal(board.letters.length,2);
  const [first]=board.letters;
  assert.equal(first.kind,'invitation');assert.equal(first.to,'lisbonone@example.test');
  assert.equal(first.subject,'A Vision from Lisbon is looking for its artist');
  const token=(await byGallery(r,'Lisbon One')).token;
  for(const said of ['Hello Lisbon One,','Someone wrote a Vision on TOTEHM','in a work of art','Fine-art photography','Style: Minimal','City: Lisbon, Portugal','Budget: €900','https://www.totehm.space/invitation#'+token,'open for 7 days','TOTEHM engraves Visions and Stories in the web','1 Example Street','atelier?stop='])
    assert.ok(first.body.includes(said),'la lettre dit : '+said);
  for(const never of ['Secret Name','walk through Paris','ana@','{{'])assert.ok(!(first.subject+first.body+first.reminder.body).includes(never),'la lettre tait : '+never);
  assert.ok(first.body.includes('Our terms:\nThe gallery sells and invoices.\nTOTEHM link receives nothing in this test.\n'),'tes conditions sont dans la lettre ; des accolades tapées n’y deviennent jamais un champ');
  assert.equal((await reads(token)).error,'not_found','une invitation qui n’est pas partie n’ouvre rien');
  assert.deepEqual([board.requests[0].invited,board.requests[0].reading,board.requests[0].answered],[2,0,0]);
  await calls();await as(founder);
  assert.deepEqual(await act('approve',first.id),{ok:true});
  assert.equal((await act('approve',first.id)).error,'not_open');
  assert.equal(await woke(),1,'l’accord réveille la machine, un refus non');
  await root("update outreach_templates set body='changed' where slug='invitation'");
  await sql("update outreach_prospects set email='changed@example.test' where name='Lisbon One'");
  ran=await tick();
  assert.equal(ran.letters.length,1);
  assert.deepEqual([ran.letters[0].to,ran.letters[0].subject,ran.letters[0].body],[first.to,first.subject,first.body],'ce qui part est ce qui a été approuvé');
  assert.match(ran.letters[0].stop,/atelier\?stop=[0-9a-f-]{36}$/);
  await root("update outreach_templates t set body=$1 where slug='invitation'",[(await read('backend/supabase/migrations/20261226210000_gallery_offers.sql')).match(/\('invitation', '[^']+', \$t\$([\s\S]+?)\$t\$/)[1]]);
  assert.equal((await tick()).letters.length,0,'une lettre réservée ne part pas deux fois');
  assert.equal((await mine(ana,r)).galleries.reading,0,'une lettre en route n’est pas encore lue');
  assert.deepEqual(await receipt(first.id),{ok:true,status:'sent'});
  assert.equal((await receipt(first.id)).error,'not_claimed');
  assert.equal((await mine(ana,r)).galleries.reading,1);
  const reminder=(await letters((await byGallery(r,'Lisbon One')).id)).find(l=>l.kind==='reminder');
  assert.equal(reminder.status,'ready');
  assert.ok(Math.abs(reminder.due_at-Date.now()-4*864e5)<6e4,'une seule relance, prête trois jours avant la fin : le passage du jour la porte avec deux jours devant elle');
  console.log('PASS review: nearest galleries, exact letter approved then sent once, one reminder, no name and no words in the email');

  /* ── 4 · La page de la galerie, sa réponse, sa contre-proposition ── */
  const page=await reads(token);
  assert.equal(page.state,'open');
  assert.deepEqual(page.box,{kind:'vision',text:'I walk through Paris at dusk',is:['love','focus']});
  assert.equal(page.budget_cents,90000);assert.equal(page.minimum_cents,90000);
  await as(founder);await act('terms',null,'New terms.');
  assert.equal((await reads(token)).terms,'The gallery sells and invoices.\nTOTEHM {{link}} receives nothing in this test.','une invitation garde les conditions de sa lettre');
  assert.deepEqual(page.brief,{format:'Fine-art photography',city:'Lisbon',country:'Portugal',lines:'Style: Minimal\nPlaque: 80 × 40 mm'});
  assert.ok(!JSON.stringify(page).includes('Secret Name'));
  assert.equal((await byGallery(r,'Lisbon One')).status,'opened');
  const yes={artist:' Maria\n Silva ',budget_cents:90000,weeks:8};
  assert.equal((await answers(id(77),yes)).error,'not_found');
  for(const [change,error] of [[{artist:'M'},'artist'],[{budget_cents:'9e4'},'price'],[{budget_cents:null},'price'],[{budget_cents:89999},'price_too_low'],[{weeks:0},'weeks'],[{weeks:105},'weeks'],[{note:'x'.repeat(1001)},'too_long'],[{dimensions:'x'.repeat(121)},'too_long']])
    assert.equal((await answers(token,{...yes,...change})).error,error,JSON.stringify(change));
  await calls();
  let told=await answers(token,yes);
  assert.equal(await woke(),1,'une réponse réveille la machine, une réponse refusée non');
  const firstAnswer=(await byGallery(r,'Lisbon One')).answered_at;
  assert.equal(told.state,'answered');assert.equal(told.answer.artist,'Maria Silva');
  assert.equal((await byGallery(r,'Lisbon One')).status,'accepted','la demande acceptée telle quelle');
  told=await answers(token,{...yes,budget_cents:120050,dimensions:'50 × 70 cm',note:'Silver print.'});
  assert.equal((await byGallery(r,'Lisbon One')).status,'countered','un autre prix est une contre-proposition');
  assert.deepEqual((await byGallery(r,'Lisbon One')).answered_at,firstAnswer,'changer d’avis ne fait pas une réponse de plus');
  assert.deepEqual(told.answer,{artist:'Maria Silva',budget_cents:120050,dimensions:'50 × 70 cm',weeks:8,note:'Silver print.'});
  assert.equal((await letters((await byGallery(r,'Lisbon One')).id)).find(l=>l.kind==='reminder').status,'dropped','qui a répondu n’est pas relancé');
  assert.deepEqual((await mine(ana,r)).galleries.offers,[],'le membre lit la réponse quand le fondateur la montre');
  const answered=(await desk()).answers[0];
  assert.deepEqual([answered.status,answered.artist,answered.budget_cents,answered.shown_at],['countered','Maria Silva',120050,null]);
  await as(founder);
  assert.deepEqual(await act('show',answered.id),{ok:true});
  row=await mine(ana,r);
  assert.deepEqual(row.galleries.offers,[{id:answered.id,gallery:'Lisbon One',city:'LISBON',artist:'Maria Silva',budget_cents:120050,dimensions:'50 × 70 cm',weeks:8,note:'Silver print.',as_asked:false,chosen:false}]);
  assert.equal((await answers(token,yes)).error,'not_open','une réponse lue ne change plus');
  assert.equal((await reads(token)).state,'read');
  const toMember=(await desk()).letters.find(l=>l.kind==='answer');
  assert.equal(toMember.to,'ana@example.test');
  assert.equal(toMember.subject,'Lisbon One answered your Vision');
  assert.ok(toMember.body.includes('proposes Maria Silva, for €1,200.50, in 8 weeks'));
  assert.equal((await letters(answered.id)).find(l=>l.kind==='answer').recipient,null,'l’adresse du membre n’est pas recopiée');

  /* ── 5 · Le membre choisit : les autres sont remerciées, l'atelier reprend la main ── */
  const porto=(await desk()).letters.find(l=>l.gallery==='Porto House');
  await as(founder);await act('approve',porto.id);await act('approve',toMember.id);
  ran=await tick();
  assert.deepEqual(ran.letters.map(l=>[l.kind,l.to,l.stop===null]).sort(),[['answer','ana@example.test',true],['invitation','portohouse@example.test',false]]);
  for(const l of ran.letters)await receipt(l.id);
  const portoToken=(await byGallery(r,'Porto House')).token;
  await answers(portoToken,{artist:'Rui Costa',budget_cents:90000,weeks:4});
  assert.equal((await choose(bo,answered.id)).error,'not_found');
  assert.equal((await choose(ana,(await byGallery(r,'Porto House')).id)).error,'not_open','une réponse non montrée ne se choisit pas');
  await calls();
  assert.deepEqual(await choose(ana,answered.id),{ok:true});
  assert.equal(await woke(),1,'choisir réveille la machine une fois');
  assert.equal((await choose(ana,answered.id)).error,'not_open');
  row=await mine(ana,r);
  assert.deepEqual([row.status,row.artist,row.budget_cents],['accepted','Maria Silva',120050]);
  assert.deepEqual(row.proposal,{artist:'Maria Silva',budget_cents:120050,note:'Lisbon One, LISBON · 50 × 70 cm · 8 weeks · Silver print.'});
  assert.ok(row.artist_sharing_at,'l’artiste choisi lit les mots qu’il interprète');
  assert.equal(row.galleries.offers[0].chosen,true);assert.equal(row.galleries.open,false);
  const lost=await byGallery(r,'Porto House');
  assert.deepEqual([lost.status,lost.closed_why],['closed','another']);
  const closed=await reads(portoToken);
  assert.deepEqual([closed.state,closed.why,closed.box,closed.brief],['closed','another',{kind:'vision'},undefined],'les mots se referment avec la demande');
  assert.equal((await reads(token)).state,'chosen');assert.ok((await reads(token)).name.endsWith('.n1'));
  const last=(await desk()).letters;
  assert.deepEqual(last.map(l=>[l.kind,l.gallery]).sort(),[['chosen','Lisbon One'],['closed','Porto House']]);
  assert.ok(last.find(l=>l.kind==='closed').body.startsWith('Hello Porto House,\n\nThe member chose another proposal.'));
  assert.equal((await tick()).letters.length,0,'ces lettres attendent aussi le fondateur');
  await as(founder);
  await act('approve',last.find(l=>l.kind==='chosen').id);await act('skip',last.find(l=>l.kind==='closed').id);
  ran=await tick();assert.deepEqual(ran.letters.map(l=>l.kind),['chosen']);await receipt(ran.letters[0].id);
  const action=(what,data={})=>val('select totehmization_action($1,$2,$3)',[r,what,JSON.stringify(data)]);
  await as(founder);
  assert.equal((await action('artist_agreement',{note:'Lisbon One confirmed by email'})).status,'artist_agreed');
  assert.equal((await action('quote',{artistic_cents:120050,support_cents:0,delivery_cents:0,fees_cents:0,intermediary_cents:0,vat_cents:0,terms:'Terms agreed with the gallery.'})).status,'quoted');
  console.log('PASS answer: accepted as asked or changed, shown by the founder, chosen by the member, then the usual agreement and quote');
}

/* ── 6 · Retirer son accord referme tout ── */
{
  const r=await request(bo,'luxury',{brief:{preferences:'Style: Symbolic\nValue: €9,000\nLocation: Lisbon, Portugal\nPlaque: 40 × 20 mm\nIdea: Dusk'}});
  await gallery('Lisbon Two','Lisboa','Portugal',{rank:2});
  await share(bo,r);
  assert.equal((await tick()).planned,3);
  assert.deepEqual((await offers(r)).map(o=>o.gallery),['Lisbon One','Porto House','Lisbon Two'],'même ville, puis même pays selon le rang');
  const waiting=(await desk()).letters.filter(l=>l.kind==='invitation');
  assert.equal(waiting[0].subject,'A Story from Lisbon is looking for its artist');
  assert.ok(waiting[0].body.includes('interpret it on a piece they own.\n\nHermès, Handbag · Kelly 28, 2019\nStyle: Symbolic\nCity: Lisbon, Portugal\nBudget: €750\n'));
  assert.ok(!waiting.some(l=>l.body.includes('9,000')),'la valeur du sac reste entre le membre et TOTEHM');
  await as(founder);for(const l of waiting)await act('approve',l.id);
  for(const l of (await tick()).letters)await receipt(l.id);
  const [one,porto,two]=await offers(r);
  const page=await reads(one.token);
  assert.deepEqual(page.photos,['support']);
  assert.equal(page.brief.lines,'Style: Symbolic\nPlaque: 40 × 20 mm\nIdea: Dusk','ni la valeur, ni deux fois la ville');
  assert.ok(!JSON.stringify(page).includes(bo),'aucun identifiant du membre ne sort');
  assert.equal(await val("select gallery_photo($1,'support')",[one.token]),`${bo}/support/${id(50)}.jpg`);
  assert.equal(await val("select gallery_photo($1,'reference')",[one.token]),null);
  assert.equal(await val("select gallery_photo($1,'box')",[one.token]),null);
  await answers(one.token,{artist:'Nora',budget_cents:75000,weeks:6});
  assert.deepEqual((await answers(porto.token,{decline:true,stop:true})).state,'declined');
  assert.equal((await root("select status from outreach_prospects where name='Porto House'"))[0].status,'stopped');
  assert.equal((await answers(porto.token,{artist:'Nora',budget_cents:75000,weeks:6})).error,'not_open');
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
  assert.deepEqual((await desk()).letters.map(l=>[l.kind,l.gallery]),[['closed','Lisbon One']],'seule la galerie qui a répondu est prévenue');
  await as(founder);await act('skip',(await desk()).letters[0].id);
  assert.equal((await mine(bo,r)).galleries.shared_at,null);
  await share(bo,r);
  assert.equal((await tick()).planned,1,'aucune galerie n’est relancée après un refus : il ne reste que Paris');
  const paris=(await desk()).letters.find(l=>l.gallery==='Paris Grand');
  await as(founder);await act('approve',paris.id);await receipt((await tick()).letters[0].id);
  const last=await byGallery(r,'Paris Grand');
  await answers(last.token,{artist:'Nora',budget_cents:75000,weeks:6});
  await as(founder);await act('show',last.id);
  await root("update art_editions set owner_id=$1 where owner_id=$2",[cy,bo]);
  assert.equal((await choose(bo,last.id)).error,'paper_required');
  assert.equal((await byGallery(r,'Paris Grand')).closed_why,'request_closed','le Paper transmis referme la demande');
  await root("update art_editions set owner_id=$1 where owner_id=$2",[bo,cy]);
  assert.equal((await choose(bo,last.id)).error,'not_open');
  await as(founder);for(const l of (await desk()).letters)await act('skip',l.id);
  await as(bo);await val("select totehmization_action($1,'cancel')",[r]);
  console.log('PASS consent: closing a request closes its page and its photos, a gallery can stop everything in one gesture');
}

/* ── 7 · Automatique : la machine seule, ses pannes, ses délais ── */
{
  await as(founder);await act('mode',null,'auto');
  const r=await request(cy,'artwork_minimal',{brief:{city:'Berlin',country:'Germany'}});
  await share(cy,r);
  let ran=await tick();
  assert.deepEqual([ran.mode,ran.planned,ran.letters.length],['auto',0,0]);
  assert.deepEqual((await desk()).requests.map(x=>[x.city,x.invited]),[['Berlin',0]],'le bureau dit qu’aucune galerie ne correspond');
  await gallery('Berlin A','Berlin','Germany',{rank:3});await gallery('Berlin B','Berlin','Germany',{rank:2});
  await gallery('Berlin C','Berlin','Germany',{rank:1});await gallery('Berlin D','Berlin','Germany',{rank:0});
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
  const next=await tick();
  assert.deepEqual([next.planned,next.letters.map(l=>l.to)],[1,['berlind@example.test']],'une adresse morte laisse la place à la suivante');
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
  assert.equal((await answers(a.token,{artist:'Nora',budget_cents:90000,weeks:3})).error,'not_open');
  await gallery('Berlin E','Berlin','Germany',{rank:1});
  ran=await tick();
  assert.deepEqual([ran.planned,ran.letters.map(l=>l.to)],[1,['berline@example.test']]);await receipt(ran.letters[0].id);
  assert.equal((await byGallery(r,'Berlin A')).closed_why,'expired');
  /* Le membre lit la réponse tout de suite, et reçoit une lettre. */
  const d=await byGallery(r,'Berlin D');
  assert.equal((await answers(d.token,{artist:'{{link}} Otto',budget_cents:90000,weeks:1})).state,'read');
  assert.equal((await mine(cy,r)).galleries.offers[0].as_asked,true);
  ran=await tick();
  assert.deepEqual(ran.letters.map(l=>[l.kind,l.to]),[['answer','cy@example.test']]);
  assert.ok(ran.letters[0].body.includes('proposes link Otto, for €900, in 1 week.'),'des accolades tapées par une galerie ne deviennent jamais un champ');
  await receipt(ran.letters[0].id);
  /* L'atelier propose un autre artiste : le membre garde les deux chemins. */
  await as(founder);
  assert.equal((await val("select totehmization_action($1,'qualify')",[r])).status,'qualified');
  assert.equal((await val("select totehmization_action($1,'propose',$2)",[r,JSON.stringify({artist:'Atelier artist',budget_cents:95000})])).status,'alternative');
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
    await share(m,await request(m,'artwork_minimal',{brief:{city:'Oslo',country:'Norway'}}));
  }
  assert.equal((await tick()).planned,3,'une galerie ne lit que trois demandes à la fois');
  const noted=ago=>root("update outreach_settings set value=(now()-$1::interval)::text where key='gallery_digest_at'",[ago]);
  await noted('1 minute');
  const told=await news();
  assert.equal(told.letters,(await desk()).letters.filter(l=>l.status==='held').length,'du neuf se dit tout de suite');
  assert.deepEqual(told.to,['founder@example.test']);
  assert.equal(await news(),null,'une fois dit, on ne répète pas');
  const letter=(await desk()).letters.find(l=>l.gallery==='Oslo Only');
  await as(founder);await act('approve',letter.id);
  const [sent]=(await tick()).letters;await receipt(sent.id);
  assert.equal(await news(),null,'ce que le fondateur vient de faire n’est pas une nouvelle');
  const oslo=async()=>(await root("select o.* from gallery_offers o join outreach_prospects g on g.id=o.gallery_id where g.name='Oslo Only' and o.status in ('sent','opened','accepted','countered')"))[0];
  await answers((await oslo()).token,{artist:'Ingrid',budget_cents:90000,weeks:5});
  assert.deepEqual([(await news()).answers>0,await news()],[true,null],'une réponse se dit aussitôt');
  await answers((await oslo()).token,{artist:'Ingrid',budget_cents:95000,weeks:5});
  assert.equal(await news(),null,'la même galerie qui se ravise ne sonne pas deux fois');
  await noted('11 hours');assert.equal(await news(),null,'une nouvelle du soir ne se répète pas le matin');
  await noted('13 hours');assert.ok(await news(),'ce qui attend encore se rappelle le lendemain matin');
  assert.equal(await news(),null);
  const [skip]=(await desk()).letters.filter(l=>l.gallery==='Oslo Only');
  await as(founder);assert.deepEqual(await act('skip',skip.id),{ok:true});
  assert.equal((await tick()).planned,1,'la place libérée sert à la demande suivante');
  assert.equal((await root("select count(*)::int n from gallery_offers where status='closed' and closed_why='skipped'"))[0].n,1);
  /* Une lettre perdue est une nouvelle, même si on l'avait déjà vue passer. */
  const lost=(await desk()).letters.find(l=>l.gallery==='Oslo Only'&&l.status==='held');await news();
  await as(founder);await act('approve',lost.id);await receipt((await tick()).letters[0].id,'refused','422');
  assert.ok((await news()).failed>=1);
  /* La relance promet encore deux jours : si elle ne peut plus tenir parole, elle ne part pas. Le délai ne descend pas sous cinq jours. */
  await root("update gallery_offers set status='sent',expires_at=now()+interval '47 hours' where id=$1",[(await oslo()).id]);
  await root("update gallery_letters set status='ready',due_at=now()-interval '1 hour' where kind='reminder' and offer_id=$1",[(await oslo()).id]);
  assert.equal((await tick()).letters.length,0);
  assert.equal((await letters((await oslo()).id)).find(l=>l.kind==='reminder').status,'dropped');
  await root("update outreach_settings set value='3' where key='gallery_days'");
  assert.equal(await val("select _gallery_number('gallery_days',7,5,30)"),5);
  console.log('PASS pace: three requests per gallery, a reminder that keeps its word, news told once, then the next morning');
}

/* ── 9 · Le retour en arrière ferme les portes et garde la trace ── */
{
  const kept=(await root('select count(*)::int n from gallery_letters'))[0].n;
  await db.exec(await read('backend/supabase/rollback/20261226210000_gallery_offers.sql'));
  await as(id(4));
  const [row]=await val('select totehmization_mine()');
  assert.ok(row.id&&!('galleries' in row));
  await assert.rejects(sql("select gallery_share($1,false)",[row.id]),/permission denied/);
  await as(null,'service_role');
  for(const call of ['gallery_tick(1)','gallery_news()',`gallery_read('${id(1)}')`])await assert.rejects(sql('select '+call),/permission denied/);
  assert.equal((await root('select count(*)::int n from gallery_letters'))[0].n,kept);
  await as(id(4));
  assert.equal((await val("select totehmization_action($1,'cancel')",[row.id])).status,'cancelled','les demandes vivent sans les galeries');
  console.log('PASS rollback: doors closed, record kept, requests unchanged');
}
await db.close();
