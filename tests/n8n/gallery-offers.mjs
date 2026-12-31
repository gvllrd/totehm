// Le passage du jour des galeries, joué hors ligne : sa requête exacte entre dans la vraie fonction `gallery`, son contrôle lit le vrai reçu.
// Les gestes réveillent la machine sans n8n (tests/fn/gallery-function.mjs) ; ce flux ne porte que ce qui dépend d'une date.
// Aucun appel réseau, aucun email. LANCER : node tests/n8n/gallery-offers.mjs
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { openGalleries } from '../fn/gallery-fixture.mjs';

const source=(await readFile(new URL('../../backend/n8n/workflows/n8n_gallery_offers.js',import.meta.url),'utf8')).replace(/^import .+\n/,'').replace('export default ','flow=');
const steps=[],chain={add:step=>(steps.push(step),chain),to:step=>(steps.push(step),chain)},plan={trigger:x=>x,node:x=>x,workflow:(id,name)=>(plan.named=[id,name],chain),flow:null};
vm.runInNewContext(source,plan);
const [clock,call,check]=steps;
assert.deepEqual(steps.map(s=>s.type),['n8n-nodes-base.scheduleTrigger','n8n-nodes-base.httpRequest','n8n-nodes-base.code'],'un rythme, une porte, un contrôle');
assert.deepEqual([clock.config.parameters.rule.interval.length,clock.config.parameters.rule.interval[0].field,clock.config.parameters.rule.interval[0].daysInterval],[1,'days',1],'un passage par jour, jamais une boucle');
assert.ok(!/eyJ|sb_secret|re_[A-Za-z0-9]{8}/.test(source),'aucune clé dans la source');

/* Les expressions de n8n, avec une clé de service factice : n8n la lit dans son propre environnement. */
const scope={$env:{SB_KEY:'service'},$vars:{}};
const read=value=>{const whole=/^=\{\{([\s\S]+)\}\}$/.exec(value);return whole?vm.runInNewContext(whole[1],scope):value.replace(/^=/,'').replace(/\{\{([\s\S]+?)\}\}/g,(_,code)=>vm.runInNewContext(code,scope));};
const p=call.config.parameters,headers=Object.fromEntries(p.headerParameters.parameters.map(h=>[h.name,read(h.value)]));
assert.equal(p.url,'https://abujjbkbbiumxrokozph.supabase.co/functions/v1/gallery');assert.deepEqual(headers,{apikey:'service',Authorization:'Bearer service'});
const beat=async(go)=>{
  const answer=await go(new Request(p.url,{method:p.method,headers,body:read(p.jsonBody)}));
  assert.equal(answer.status,200);const json=await answer.json();
  return vm.runInNewContext('(()=>{'+check.config.parameters.jsCode+'})()',{$input:{first:()=>({json})}})[0].json;
};
const {as,root,ana,founder,request,gallery,act,share,desk,door}=await openGalleries();
await gallery('Lisbon One','Lisbon','Portugal');
await as(founder);await act('footer',null,'TOTEHM, 1 Example Street');await act('terms',null,'The gallery sells and invoices.');
const id=await request(ana,'artwork_minimal');   // payée avant l’ouverture : le membre l’ouvre lui-même plus tard

assert.equal((await beat(door({approved:()=>false}))).mode,'locked','verrou serveur fermé : le flux tourne à vide');
assert.equal((await beat(door())).mode,'off','éteint : le flux tourne à vide');
await as(founder);await act('mode',null,'review');await share(ana,id);
assert.deepEqual({...await beat(door())},{ok:true,mode:'review',planned:1,sent:0,waiting:0,failed:0},'la lettre est écrite, elle attend le fondateur');
await act('call',id,JSON.stringify((await desk()).calls[0].offers.map(o=>o.letter.id)));
assert.deepEqual((await desk()).leaving.map(l=>[l.gallery,l.kind,l.error]),[['Lisbon One','invitation',null]],'approuvée, le bureau dit qu’elle attend de partir');
const refused={mail:async()=>({result:'later',error:'403 domain not verified',halt:true})};
await assert.rejects(beat(door(refused)),/No letter could leave\. 1 waiting/,'une panne d’email fait échouer l’exécution au lieu de se taire');
assert.deepEqual((await desk()).leaving.map(l=>l.error),['403 domain not verified'],'le bureau dit pourquoi');
await root("update gallery_letters set due_at=now()-interval '1 day' where status='ready' and kind='invitation'");
assert.equal((await beat(door())).sent,1,'le lendemain, elle repart d’elle-même');
assert.deepEqual([(await desk()).leaving,(await desk()).history.length],[[],1],'partie une fois, rangée dans l’historique');
assert.equal((await beat(door())).sent,0,'le passage suivant n’écrit rien de plus');
/* Les dates : la relance à trois jours de la fin, puis la place qui se libère. */
await gallery('Lisbon Two','Lisbon','Portugal',{rank:0});await root("update gallery_letters set due_at=now() where kind='reminder' and status='ready'");
assert.deepEqual({...await beat(door())},{ok:true,mode:'review',planned:1,sent:1,waiting:0,failed:0},'la relance part, la maison arrivée depuis est écrite et attend le fondateur');
await root("update gallery_offers set expires_at=now()-interval '1 second' where status='sent'");
await beat(door());assert.deepEqual((await root("select closed_why from gallery_offers where status='closed'")).map(o=>o.closed_why),['expired']);
for(const wrong of [{},{ok:true,mode:'review'},{ok:true,mode:'unknown',planned:0,sent:0,waiting:0,failed:0},{error:'forbidden'}])
  assert.throws(()=>vm.runInNewContext('(()=>{'+check.config.parameters.jsCode+'})()',{$input:{first:()=>({json:wrong})}}),/did not confirm/);
console.log('PASS n8n galleries: once a day, locked, off, written, approved, outage said aloud, sent once, reminder, end');
