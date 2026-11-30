// Telegram/Webhook behavior with injected APIs. No network requests or real messages.
import assert from 'node:assert/strict';
import {trackingKeyboard,trackingReview,handleTrackingUpdate} from '../../backend/supabase/functions/_shared/tracking-bot.ts';
import {createTelegramTransport,TelegramAPIError,telegramTextParts} from '../../backend/supabase/functions/_shared/tracking-telegram.ts';
import {createTrackingTick} from '../../backend/supabase/functions/_shared/tracking-tick.ts';
let checks=0;const check=(v,m)=>{assert(v,m);checks++;};
const A='11111111-1111-4111-8111-111111111111';
const calls=[],sent=[];let draft=null,answer={ok:true,status:'no_time',id:'9007199254740993',habit:'Write'};
const db={async rpc(name,args){calls.push({name,args});return {data:name==='tracking_list'?{ok:true,items:[{habit:'Write <script>',key:'a'.repeat(32)}],has_more:false}
 :name==='tracking_open'?{ok:true,id:'9007199254740993',habit:'Write'}
 :name==='tracking_answer'||name==='tracking_correct'?answer:name==='tracking_detail'?{ok:true}:name==='tracking_bot_pause'?{ok:true,settings:{paused:true}}
 :name==='tracking_bot_summary'?{ok:true,counts:{on_it:2,no_time:1,no_energy:1,not_on_it:0,unanswered:2},trend:{state:'insufficient'},barriers:[],settings:{timezone:'UTC',quiet_from:22,quiet_to:8,max_daily:2}}:null,error:null};},
 from(table){let value,remove=false;const q={select(){return q},eq(){return q},maybeSingle(){return Promise.resolve({data:table==='profiles'?{id:A}:draft,error:null})},upsert(v){value=v;return q},delete(){remove=true;return q},then(ok,no){if(value)draft=value;if(remove)draft=null;return Promise.resolve({data:null,error:null}).then(ok,no)}};return q;}};
let ackFailure=null;
const telegram=async(method,payload)=>{sent.push({method,payload});if(method==='answerCallbackQuery'&&ackFailure)throw ackFailure;return {ok:true,result:{message_id:22}};};
const message=text=>({message:{from:{id:101},chat:{id:101,type:'private'},text}});
const callback=(data,text='Write\n\nToday · 10 Nov\nAre you on it?')=>({callback_query:{id:'cb',from:{id:101},message:{message_id:1,text,chat:{id:101,type:'private'}},data}});
for(const id of ['1','9007199254740993']){
 const kb=trackingKeyboard(id);check(kb.inline_keyboard.length===1&&kb.inline_keyboard[0].map(b=>b.text).join('|')==='On It|No Time|No Energy','23/11 · OUTPUT : On It · No Time · No Energy, plus de Prepare');
 check(kb.inline_keyboard.flat().every(b=>Buffer.byteLength(b.callback_data)<=64),'Callback identifiers fit Telegram without rounding bigint');
}
assert.throws(()=>trackingKeyboard('not-id'));checks++;
for(const command of ['/track','/suivi','/start tracking']){
 const before=calls.length;await handleTrackingUpdate(db,message(command),telegram);
 check(calls.length===before&&sent.at(-1).payload.text.includes('arrive here automatically'),'Tracking entry explains notifications without selecting or opening a Habit');
 check(sent.at(-1).payload.reply_markup.inline_keyboard.flat().every(b=>b.url&&!b.callback_data),'The entry offers settings, never truncated Habit buttons');
}
const beforeOld=calls.length;await handleTrackingUpdate(db,callback('t:n:'+'a'.repeat(32)),telegram);
check(calls.length===beforeOld,'An old Habit selector cannot create a new manual report');
answer={...answer,status:'on_it'};let beforeSend=sent.filter(s=>s.method==='sendMessage').length;
await handleTrackingUpdate(db,callback('t:a:9007199254740993:on_it'),telegram);
check(calls.at(-1).args.p_outcome==='9007199254740993'&&calls.at(-1).args.p_status==='on_it','A report uses its exact string identity');
check(sent.at(-1).method==='editMessageText'&&sent.at(-1).payload.message_id===1&&sent.at(-1).payload.text.endsWith('Saved · On It'),'A report confirms within the same message');
check(sent.filter(s=>s.method==='sendMessage').length===beforeSend,'Answering creates no follow-up messages');
check(sent.at(-1).payload.reply_markup.inline_keyboard.flat().map(b=>b.text).join()==='Saved · On It · Change','A neutral acknowledgement with Change, no Prepare');
answer={...answer,already:true,status:'no_time'};await handleTrackingUpdate(db,callback('o:9007199254740993:done'),telegram);
check(sent.at(-1).payload.text.endsWith('Saved · No Time'),'Legacy replay shows the saved fact, never the requested replacement');
 check(sent.at(-1).payload.reply_markup.inline_keyboard.flat().some(button=>button.text==='Open my Habit'&&button.url==='https://www.totehm.com/totehm?telegram=1#practice=9007199254740993'),'A blocked response links to the exact original Habit on the same message');
await handleTrackingUpdate(db,callback('t:e:9007199254740993:open','Write\n\nSaved · On It'),telegram);
check(sent.at(-1).method==='editMessageReplyMarkup'&&sent.at(-1).payload.reply_markup.inline_keyboard.at(-1).length===3&&sent.at(-1).payload.reply_markup.inline_keyboard.at(-1).every(b=>b.callback_data.startsWith('t:c:')),'Change opens the three answers again on the same message');
answer={...answer,already:false,status:'no_energy'};await handleTrackingUpdate(db,callback('t:c:9007199254740993:no_energy','Write\n\nSaved · On It'),telegram);
check(calls.at(-1).name==='tracking_correct'&&sent.at(-1).payload.text==='Write\n\nSaved · No Energy','Explicit correction replaces the prior status once');
await handleTrackingUpdate(db,callback('t:a:9007199254740993:no_energy','x'.repeat(4096)),telegram);
check(sent.at(-1).method==='editMessageReplyMarkup'&&sent.at(-1).payload.reply_markup.inline_keyboard.at(-1)[0].text==='Saved · No Energy · Change','A full legacy message keeps its text and confirms status in the short correction control');
for(const failure of [new TelegramAPIError('answerCallbackQuery',400,400,true),new TelegramAPIError('answerCallbackQuery',429,429,true),new TelegramAPIError('answerCallbackQuery',0,0,false)]){
 ackFailure=failure;const writesBefore=calls.filter(c=>c.name==='tracking_answer').length;
 await handleTrackingUpdate(db,callback('t:a:9007199254740993:no_energy'),telegram);
 check(calls.filter(c=>c.name==='tracking_answer').length===writesBefore+1,'A rejected, throttled or uncertain ACK cannot block an idempotent report');
 check(sent.at(-1).method==='editMessageText'&&sent.at(-1).payload.text.endsWith('Saved · No Energy'),'A failed ACK still confirms the saved report in the same message');
}
ackFailure=null;
const before=calls.length;
await handleTrackingUpdate(db,callback('t:a:1:invented'),telegram);check(calls.length===before,'Invalid statuses cause no database writes');
check(!await handleTrackingUpdate(db,{message:{chat:{type:'group',id:-5},from:{id:101},text:'/bilan'}},telegram),'Private reports are not shown in groups');
check(!await handleTrackingUpdate(db,{message:{chat:{type:'private',id:202},from:{id:101},text:'/bilan'}},telegram),'Chat and sender identities must agree');
check(!await handleTrackingUpdate(db,message('an unrelated thought'),telegram),'An unsolicited thought is not stored as an obstacle or Repulsion');
await handleTrackingUpdate(db,callback('t:d:9007199254740993:open'),telegram);
check(draft.kind==='tracking','A historical private detail button remains explicitly usable');
await handleTrackingUpdate(db,message('/minutes 20'),telegram);check(calls.at(-1).args.p_field==='minutes'&&calls.at(-1).args.p_value==='20'&&!draft,'Existing explicit details still record without loss');
await handleTrackingUpdate(db,message('/review'),telegram);check(sent.at(-1).payload.text.includes('unanswered: unknown')&&/2 on it · 1 no time · 1 no energy/.test(sent.at(-1).payload.text),'The review speaks On It · No Time · No Energy, and unknown stays unknown');
await handleTrackingUpdate(db,message('/pause'),telegram);check(calls.at(-1).args.p_paused===true,'Pause uses the verified linked Telegram identity');
check(!calls.some(c=>/habit|objective|repulsion|story|vision|model/i.test(c.name)),'Tracking does not write the five views or run a model');
check(trackingReview({counts:{},trend:{state:'insufficient'}}).includes('Not enough'),'Sparse data produces no invented trend');
check(trackingKeyboard('1').inline_keyboard.flat().map(b=>b.text).join('|')==='On It|No Time|No Energy','Default report controls are On It · No Time · No Energy');
await handleTrackingUpdate(db,callback('t:d:9007199254740993:open'),telegram);
await handleTrackingUpdate(db,message('/energy 4'),telegram);check(calls.at(-1).args.p_field==='energy'&&calls.at(-1).args.p_value==='4'&&!draft,'English energy command remains backward compatible');
await handleTrackingUpdate(db,callback('t:d:9007199254740993:open'),telegram);
await handleTrackingUpdate(db,message('/cancel'),telegram);check(!draft&&sent.at(-1).payload.text==='Detail cancelled.','English cancel discards an optional historical draft');
const unicode=('Habit 👩🏽‍💻 漢字 مرحبا '.repeat(600));const chunks=telegramTextParts(unicode);
check(chunks.join('')===unicode&&chunks.every(s=>s.length<=3500),'Long Unicode text is preserved exactly within message limits');
check(chunks.every(s=>!/[\uD800-\uDBFF]$/.test(s)&&!/^([\uDC00-\uDFFF])/.test(s)),'Text segmentation never splits an emoji surrogate pair');

const tickCalls=[];let sendCount=0,status=200,throwNetwork=false,bodyOk=true,habit='Write',failAt=0;const deliveredMessages=[];
let timingRows=[],timingError=false,timingThrow=false,claimFrequency='daily',claimEligible=true,claimError=false;
const timingReads=[],linkedReads=[];let linkedTables={};
const tickDb={rpc:async(name,args)=>{tickCalls.push({name,args});return {data:name==='bot_tick_consume'?args.p_token==='purpose-token':name==='tracking_delivered'?true:{send:claimEligible,id:'9007199254740993',lease:'lease',habit,frequency:claimFrequency,chat_id:'101',period_label:'Today · 10 Nov 2026 (UTC)'},error:claimError&&name==='tracking_claim'?{message:'unavailable'}:null};},
 from(table){const filters=[],conditions=[];let columns,ordering;const q={select(v){columns=v;return q},eq(k,v){filters.push([k,v]);if(k==='user_id')conditions.push(r=>r.user_id===undefined||r.user_id===v);else conditions.push(r=>r[k]===v);return q},
 or(){conditions.push(r=>!['achieved','abandoned','converted'].includes(r.status));return q},
 is(k,v){conditions.push(r=>(r[k]??null)===v);return q},not(k,op,v){assert.equal(op,'is');conditions.push(r=>(r[k]??null)!==v);return q},
 in(k,v){conditions.push(r=>v.includes(r[k]));return q},order(k,v){ordering={key:k,...v};return q},range(){return Promise.resolve({data:[{user_id:A},{user_id:A}],error:null})},
 limit(n){const timing=table==='totehms'&&columns==='habits'&&ordering?.key==='updated_at'&&n===1;
 const read={table,columns,filters,ordering,limit:n,afterClaim:tickCalls.at(-1)?.name};(timing?timingReads:linkedReads).push(read);
 if(timing&&timingThrow)throw Error('private timing error');
 return Promise.resolve({data:(table==='totehms'?timingRows:linkedTables[table]??[]).filter(r=>conditions.every(f=>f(r))).slice(0,n),error:timing&&timingError?{message:'private timing error'}:null});}};return q;}};
const fetcher=async(url,opts)=>{const name=url.split('/').at(-1);if(name==='sendMessage'){sendCount++;deliveredMessages.push(JSON.parse(opts.body));if(sendCount===failAt)return Response.json({ok:false,error_code:400},{status:400});}if(throwNetwork)throw Error('offline');
 if(name==='getMe')return Response.json({ok:true,result:{username:'TotehmBot'}});
 if(name==='getWebhookInfo')return Response.json({ok:true,result:{url:'https://project.test/functions/v1/bot-reply',pending_update_count:0}});
 return Response.json({ok:bodyOk,...(bodyOk?{result:{message_id:12}}:{error_code:status})},{status});};
const handler=createTrackingTick({db:tickDb,token:'fixture',serviceKey:'service-fixture',webhookSecret:'webhook-fixture',projectOrigin:'https://project.test',fetcher,pause:async()=>{}});
const req=(body={},auth='Bearer service-fixture',token)=>new Request('https://project.test/functions/v1/bot-tick',{method:'POST',headers:{authorization:auth,'content-type':'application/json',...(token?{'x-tick-token':token}:{})},body:JSON.stringify(body)});
check((await handler(req({},'Bearer prefix-service-fixture-suffix'))).status===403,'Service authentication requires an exact credential, not substring matching');
check((await handler(req({},'', 'wrong-token'))).status===403,'An invalid cron token cannot send');
let response=await handler(req({mode:'health'}));check((await response.json()).ready&&sendCount===0,'Health checks verify the configured bot/webhook without messaging users');
response=await handler(req({mode:'health'},'','purpose-token'));check((await response.json()).ready&&sendCount===0,'A single-use purpose-bound operator token can run only the requested read-only probe');
response=await handler(req({mode:'dry_run'}));check((await response.json()).sent===0&&sendCount===0&&!tickCalls.some(c=>c.name==='tracking_claim'),'Dry run makes no reservations or sends');
check(timingReads.length===0,'Health and dry run never read additional temporal wording');
response=await handler(req());check((await response.json()).sent===1&&sendCount===1,'Duplicate TOTEHM rows cannot duplicate a send');
check(tickCalls.at(-1).name==='tracking_delivered'&&tickCalls.at(-1).args.p_status==='sent','A confirmed Telegram response finalizes delivery');
check(deliveredMessages.at(-1).text.includes('Today · 10 Nov 2026')&&deliveredMessages.at(-1).reply_markup.inline_keyboard.at(-1).length===3,'Push includes the target period and the three answers');
status=403;bodyOk=false;await handler(req());check(tickCalls.at(-1).args.p_status==='failed','A definite rejection is not an unanswered practice');
status=500;await handler(req());check(tickCalls.at(-1).args.p_status==='uncertain','Server failures are uncertain, not safe automatic retries');
throwNetwork=true;await handler(req());check(tickCalls.at(-1).args.p_status==='uncertain','A lost response cannot trigger a duplicate');
check((await handler(req({mode:'typo'}))).status===400,'An unknown diagnostic mode never sends messages');
throwNetwork=false;status=200;bodyOk=true;habit=unicode;
let start=deliveredMessages.length;await handler(req());let parts=deliveredMessages.slice(start);
check(parts.map(x=>x.text).join('')===unicode+'\n\nToday · 10 Nov 2026 (UTC)\nAre you on it?','The push keeps the complete long Habit and target period');
check(parts.slice(0,-1).every(x=>!x.reply_markup)&&parts.at(-1).reply_markup.inline_keyboard.flat().map(x=>x.text).join('|')==='On It|No Time|No Energy','Only the final segment has the answer buttons');
check(tickCalls.at(-1).args.p_status==='sent','Full text delivery is confirmed only after all segments');
failAt=sendCount+2;await handler(req());check(tickCalls.at(-1).args.p_status==='uncertain'&&tickCalls.at(-1).args.p_code==='telegram_partial_delivery','A definite rejection after partial text delivery cannot trigger duplicates');


// Confirmed picker wording accompanies the claim, without adding place/media data or sends.
failAt=0;habit='Write';
const timingMessages=async()=>{const before=deliveredMessages.length;await handler(req());return deliveredMessages.slice(before);};
timingRows=[{habits:[{t:'OTHER HABIT',f:'daily',rhythm_text:'UNRELATED WORDING'},
 {t:habit,f:'daily',rhythm_text:'Trois fois par jour à 7h30',where:'PRIVATE PLACE',media:'PRIVATE MEDIA',notes:'PRIVATE NOTE'}]}];
let enriched=await timingMessages();
check(enriched.length===1&&enriched[0].text==='Write\n\nYour timing: Trois fois par jour à 7h30\n\nToday · 10 Nov 2026 (UTC)\nAre you on it?','The original confirmed wording appears before the immutable target period');
check(!enriched[0].parse_mode&&!JSON.stringify(enriched).includes('PRIVATE')&&!JSON.stringify(enriched).includes('UNRELATED'),'Timing is plain text; usual place, media, notes and unrelated Habits are not exported');
check(timingReads.every(r=>r.table==='totehms'&&r.columns==='habits'&&r.filters.length===1&&r.filters[0][0]==='user_id'&&r.filters[0][1]===A&&r.ordering.key==='updated_at'&&r.ordering.ascending===false&&r.ordering.nullsFirst===false&&r.limit===1&&r.afterClaim==='tracking_claim'),'Every optional read is bounded to the latest claimed owner after a real claim');
check(enriched[0].reply_markup.inline_keyboard.flat().map(x=>x.text).join('|')==='On It|No Time|No Energy','Confirmed wording keeps the same answer controls');
for(const savedHabit of [
 {t:'Write ',f:'daily',rhythm_text:'FOREIGN REF'},
 {t:habit,f:'weekly',rhythm_text:'CHANGED SAVED RHYTHM'},
 {t:habit,f:'daily',rhythm_text:123},
 {t:habit,f:'daily',rhythm_text:'x'.repeat(501)},
 {t:habit,f:'daily',rhythm_text:'bad\u0000word'},
 {t:habit,f:'daily',rhythm_text:'broken\ud800'},
 {t:habit,f:'daily',rhythm_text:'   '},
 {t:habit,f:'daily'}
]){
 timingRows=[{habits:[savedHabit]}];enriched=await timingMessages();
 check(enriched.map(x=>x.text).join('')==='Write\n\nToday · 10 Nov 2026 (UTC)\nAre you on it?','Unknown/stale/invalid temporal metadata falls back to the original canonical check-in');
}
timingRows=[{habits:[{t:habit,f:'daily',rhythm_text:'First current wording'}]},{habits:[{t:habit,f:'daily',rhythm_text:'OLDER WORDING'}]}];
enriched=await timingMessages();check(enriched[0].text.includes('First current wording')&&!enriched[0].text.includes('OLDER'),'Only the latest row participates even if a client returns extra data');
const timingLog=[],previousError=console.error;console.error=(...args)=>timingLog.push(args.join(' '));
try{
 for(const flag of ['error','throw']){
  timingError=flag==='error';timingThrow=flag==='throw';enriched=await timingMessages();
  check(enriched[0].text==='Write\n\nToday · 10 Nov 2026 (UTC)\nAre you on it?'&&tickCalls.at(-1).args.p_status==='sent','A failed optional timing read never prevents delivery or becomes uncertain practice');
 }
}finally{console.error=previousError;timingError=false;timingThrow=false;}
check(timingLog.length===2&&timingLog.every(x=>x==='[tracking] timing_read_failed'),'Metadata failure logs contain neither private wording nor provider descriptions');
const readsBeforeSkip=timingReads.length;claimEligible=false;await timingMessages();claimEligible=true;claimError=true;await timingMessages();claimError=false;
check(timingReads.length===readsBeforeSkip,'No extra timing read occurs for a skipped or failed claim');
habit=unicode;timingRows=[{habits:[{t:habit,f:'daily',rhythm_text:'🌍'.repeat(250)}]}];
enriched=await timingMessages();
check(enriched.map(x=>x.text).join('')===unicode+'\n\nYour timing: '+'🌍'.repeat(250)+'\n\nToday · 10 Nov 2026 (UTC)\nAre you on it?','Complete Habit plus a maximum-length Unicode timing keeps all authored text');
check(enriched.every(x=>x.text.length<=3500&&x.text.isWellFormed())&&enriched.slice(0,-1).every(x=>!x.reply_markup)&&!!enriched.at(-1).reply_markup,'Long text remains segmented safely, with controls only on its final segment');

const logs=[],oldError=console.error;console.error=(...args)=>logs.push(args.join(' '));
try{
 const rejected=createTelegramTransport('secret-fixture',async()=>Response.json({ok:false,error_code:400,description:'private-member-text secret-fixture'},{status:200}));
 await assert.rejects(()=>rejected('sendMessage',{}),e=>e instanceof TelegramAPIError&&e.definite&&e.code===400);checks++;
 const malformed=createTelegramTransport('secret-fixture',async()=>new Response('not json',{status:200}));
 await assert.rejects(()=>malformed('sendMessage',{}),e=>e instanceof TelegramAPIError&&!e.definite);checks++;
 const unchanged=createTelegramTransport('secret-fixture',async()=>Response.json({ok:false,error_code:400,description:'Bad Request: message is not modified'},{status:400}));
 check((await unchanged('editMessageText',{})).unchanged,'An unchanged idempotent message edit is successful');
 check(!logs.join(' ').includes('secret-fixture')&&!logs.join(' ').includes('private-member-text'),'Provider errors log no credential or member content');
}finally{console.error=oldError;}

// The ladder (30/11) accompanies an already due check-in: the Habit serves its dated objective, which leads to
// its vision — « ↺ Why: » climbs in that order. The Habit itself is never a selector.
habit='Write';timingRows=[{habits:[{t:habit,f:'daily'}]}];
const boxId=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
linkedTables={objectives:[{id:boxId(1),text:'Finish my book',target_at:'2027-06-01'},{id:boxId(2),text:'A life of writing',target_at:null},{id:boxId(3),text:'UNRELATED WHY',target_at:null}],
 objective_habits:[{habit_text:habit,objective_id:boxId(1)}],
 objective_visions:[{objective_id:boxId(1),vision_id:boxId(2)}],
 repulsions:[{id:'9',repulsion:'Scroll at night',active:true,habit_text:habit},{id:'10',repulsion:'UNRELATED TRIGGER',active:true,habit_text:'Other Habit'}]};
enriched=await timingMessages();
const linkButtons=enriched[0].reply_markup.inline_keyboard.flat().filter(b=>b.callback_data?.startsWith('t:x:'));
const plus=enriched[0].reply_markup.inline_keyboard.flat().filter(b=>b.callback_data?.startsWith('t:k:'));
check(linkButtons.map(b=>b.text).join('|')==='↺ Why: Finish my book|↺ Why: A life of writing'&&plus.map(b=>b.text).join()==='↺ +1 more','23/11 · REMEMBER : deux liens au plus (↺ Why · ↺ Trigger), puis « ↺ +1 more »');
check(enriched.length===1&&enriched[0].text==='Write\n\nToday · 10 Nov 2026 (UTC)\nAre you on it?'&&enriched[0].reply_markup.inline_keyboard.at(-1).map(b=>b.text).join('|')==='On It|No Time|No Energy'&&enriched[0].reply_markup.inline_keyboard[0][0].text.startsWith('↺ '),'REMEMBER on top, OUTPUT below; linked buttons add no message, selection menu, or change to the complete check-in');
check(linkedReads.every(r=>r.limit<=401&&r.filters.some(([k,v])=>k==='user_id'&&v===A)&&r.afterClaim==='tracking_claim'),'Linked reads are owner-bound, physically capped and occur only after an actual due claim');
check(!tickCalls.some(c=>/tracking_answer|tracking_correct|tracking_detail|story_create|habit_spot_set/.test(c.name)),'A scheduler lookup writes neither an observation nor any TOTEHM element');
const initial=callback('t:a:9007199254740993:on_it');initial.callback_query.message.reply_markup=enriched[0].reply_markup;
answer={...answer,status:'on_it'};await handleTrackingUpdate(db,initial,telegram);
check(sent.at(-1).payload.reply_markup.inline_keyboard.flat().filter(b=>/^t:[xk]:/.test(b.callback_data||'')).length===3,'Saving On It keeps the REMEMBER controls (↺ Why · ↺ Trigger)');
const change=callback('t:e:9007199254740993:open');change.callback_query.message.reply_markup=sent.at(-1).payload.reply_markup;
await handleTrackingUpdate(db,change,telegram);
check(sent.at(-1).payload.reply_markup.inline_keyboard.at(-1).every(b=>b.callback_data.startsWith('t:c:'))&&sent.at(-1).payload.reply_markup.inline_keyboard.flat().filter(b=>/^t:[xk]:/.test(b.callback_data||'')).length===3,'Change keeps the same REMEMBER controls above the three corrections');
const linkedBefore=linkedReads.length;claimEligible=false;await timingMessages();claimEligible=true;claimError=true;await timingMessages();claimError=false;
check(linkedReads.length===linkedBefore,'Ineligible and failed claims do not read linked context');
linkedTables={};enriched=await timingMessages();
check(enriched[0].reply_markup.inline_keyboard.flat().map(b=>b.text).join('|')==='On It|No Time|No Energy','Missing current links create no Why or Trigger button');

console.log(JSON.stringify({suite:'Intelligent tracking bot',checks,passed:checks}));
