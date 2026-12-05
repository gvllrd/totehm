// FIND A SPOT WITH CHATGPT (05/12) : la référence opaque, le contexte de la box Habit, la proximité, les créneaux,
// Silent/Social, Habits semblables, et ce que ChatGPT a encore le droit de demander. Lecteurs remplacés par des bouchons.
import assert from 'node:assert/strict';
import {findSpot,validFindSpot,missing} from '../../backend/supabase/functions/_shared/chatgpt-find-spot.ts';
import {CHATGPT_TOOLS} from '../../backend/supabase/functions/_shared/chatgpt-server.ts';
import {elementKey} from '../../backend/supabase/functions/_shared/chatgpt-context.ts';
let checks=0;const check=(v,m)=>{assert(v,m);checks++;};
const REF='sr_'+'a1'.repeat(12), HABIT='Run the hill';
const calls=[];
const db={rpc:async(fn,args)=>{calls.push([fn,args]);
  if(fn!=='chatgpt_spot_request_read')throw new Error('unexpected '+fn);
  if(args.p_ref!==REF)return {data:{ok:false,why:'unknown'}};
  return {data:db.next};}};
const readers=(habit={})=>({
  retrieveElement:async(_db,uid,focus)=>{calls.push(['element',uid,focus]);return {items:[{kind:'habit',ref:HABIT,key:elementKey({kind:'habit',ref:HABIT}),text:HABIT,intentions:['fight'],...habit}],edges:[],truncated:false};},
  enrichPersonalResources:async(_db,_uid,res,flag)=>{calls.push(['resources',flag]);return {...res,resources:{media:[]}};},
  getSounds:async(_db,_uid,ints)=>{calls.push(['sound',ints]);return {items:[{intention:ints[0],kind:'Run playlist'}]};},
  clubSpots:async(_db,grant,o)=>{calls.push(['club',grant,o]);return {items:[
    {ref:'s1',starts_at:'2026-12-06T08:00:00Z',mode:'silent'},{ref:'s2',starts_at:'2026-12-09T18:00:00Z',mode:'social'}],has_more:false};},
});
const grant={id:'g1',ecosystem:true};

// 1 · la porte : seule une référence opaque passe
check(validFindSpot({request:REF})&&!validFindSpot({request:HABIT})&&!validFindSpot({request:REF,mode:'loud'})
  &&!validFindSpot({request:REF,radius_km:500})&&!validFindSpot({request:REF,from:'demain'}),'Only an opaque sr_ reference and bounded filters are accepted');
const tool=CHATGPT_TOOLS.find(t=>t.name==='find_spot');
check(tool&&tool.annotations.readOnlyHint===true&&tool.inputSchema.required.join()==='request','find_spot is a read-only tool whose only required input is the reference');

// 2 · la référence relue côté serveur, pour CETTE autorisation ; jamais le texte dans les arguments
db.next={ok:true,habit:HABIT,lat:38.7,lng:-9.1,located:true,expires_at:'2026-12-06T01:00:00Z'};
let r=await findSpot(db,grant,'u1',{request:REF},readers());
check(calls[0][0]==='chatgpt_spot_request_read'&&calls[0][1].p_grant==='g1'&&calls[0][1].p_ref===REF,'The request is read by the server with the grant id');
check(calls.some(c=>c[0]==='element'&&c[2].kind==='habit'&&c[2].ref===HABIT)&&calls.some(c=>c[0]==='resources'&&c[1]===true),'The Habit box comes with its linked media metadata');
check(r.sound.items[0].intention==='fight','The sound of its first intention comes with it');
check(r.area.lat===38.7&&r.area.precision_km===11&&r.area.source==='device_at_click','The shared area is the rounded point from the click');
const club=calls.filter(c=>c[0]==='club');
check(club.length===2&&club.map(c=>c[2].period).join()==='now,future','Club spots: now and future');
check(club.every(c=>c[2].lat===38.7&&c[2].lng===-9.1&&c[2].radius_km===25&&c[2].habit_match==='similar'&&c[2].habit_ref===HABIT),'Near the area (25 km), similar Habits by default');
check(r.ask_only_for.length===1&&/^when/.test(r.ask_only_for[0]),'With a place but no timing in the box, ChatGPT may only ask WHEN');

// 3 · Silent/Social, créneau, rayon, Habits semblables ou non
calls.length=0;
r=await findSpot(db,grant,'u1',{request:REF,mode:'social',period:'future',radius_km:10,from:'2026-12-09T00:00:00Z',to:'2026-12-10T00:00:00Z',similar:false},readers({rhythm_text:'every morning'}));
const c=calls.find(x=>x[0]==='club')[2];
check(c.mode==='social'&&c.period==='future'&&c.radius_km===10&&c.habit_ref===undefined,'Mode, period and radius pass through; similar:false drops the Habit match');
check(r.spots.future.items.map(x=>x.ref).join()==='s2','The practice slot keeps only the spots inside from/to');
check(r.ask_only_for.length===0,'Place shared and timing in the box: nothing left to ask');

// 4 · sans point : la ville vient de la conversation, sinon ChatGPT demande la ville ou le quartier
db.next={ok:true,habit:HABIT,lat:null,lng:null,located:false};
calls.length=0;
r=await findSpot(db,grant,'u1',{request:REF},readers({freq:'daily'}));
check(r.area===null&&calls.filter(x=>x[0]==='club').every(x=>x[2].lat===undefined),'Refused location: no point is sent to the Club');
check(r.ask_only_for.length===1&&/^place/.test(r.ask_only_for[0]),'Refused location: ChatGPT asks only for a city or neighbourhood');
calls.length=0;
r=await findSpot(db,grant,'u1',{request:REF,city:'Lisboa'},readers({freq:'daily'}));
check(calls.filter(x=>x[0]==='club').every(x=>x[2].city==='Lisboa')&&r.ask_only_for.length===0,'Once given, the city filters the Club and nothing is asked again');
check(missing({usual_place:{text:'Monsanto'}},{located:false},{request:REF}).every(x=>!/^place/.test(x)),'A usual place in the box is a WHERE: no question');

// 5 · consentement Club absent, demande expirée ou étrangère
db.next={ok:true,habit:HABIT,located:false};
r=await findSpot(db,{id:'g1',ecosystem:false},'u1',{request:REF},readers());
check(r.available===true&&r.spots.available===false&&r.spots.why==='ecosystem_consent_required','Without the Club consent the box still answers, the spots say why');
db.next={ok:false,why:'expired'};
r=await findSpot(db,grant,'u1',{request:REF},readers());
check(r.available===false&&r.why==='expired'&&/tap Find a Spot with ChatGPT again/.test(r.next),'An expired request asks for a new tap');
r=await findSpot(db,grant,'u1',{request:'sr_'+'b2'.repeat(12)},readers());
check(r.available===false&&r.why==='unknown','A reference of another member or grant reads nothing');

console.log(JSON.stringify({suite:'Find a Spot with ChatGPT',checks,passed:checks}));
