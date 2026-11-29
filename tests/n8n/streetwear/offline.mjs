import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs exported Code nodes in memory. No network client, credentials or database connection.
const root = resolve(process.argv[2] || dirname(fileURLToPath(import.meta.url)) + '/snapshots');
const snapshots = Object.fromEntries(await Promise.all(['B','C','D','E','F'].map(async key =>
  [key, JSON.parse(await readFile(resolve(root, key + '.json'), 'utf8'))])));
const fake = Object.freeze({SB_KEY:'simulation-backend',PRINTFUL_TOKEN:'simulation-printful',PF_STORE_ID:'0',
  TG_TOKEN:'simulation-telegram',TG_CHAT:'7001',TG_WEBHOOK_SECRET:'simulation-webhook',TG_ADMIN_IDS:'7001',
  OPENAI_KEY:'simulation-openai',REPLICATE_KEY:'simulation-replicate',REPLICATE_VERSION:'simulation-version',RESEND_KEY:'simulation-email'});
const id = '11111111-1111-4111-8111-111111111111';
const concept = '22222222-2222-4222-8222-222222222222';
const batch = '33333333-3333-4333-8333-333333333333';
const cloth = {id,name:'0.Simulation',size:'M',garment_id:'fixture-support',style_id:'fixture-style',
  generation_batch:batch,message:'A fictional story for an offline test.',palette:['#333366'],box_snapshot:{is:['flow']},
  email:'simulation@example.invalid',shipping:{name:'Simulation',address:{line1:'Fixture street',city:'Fixture',country:'PT',postal_code:'0000-000'}}};
const concepts = Array.from({length:7}, (_,i) => ({id:i ? '44444444-4444-4444-8444-' + String(i).padStart(12,'0') : concept, position:i+1}));
const ticket = (stage, data={}) => ({ok:true,stage,token:'simulation-lease',cloth:{...cloth},concept:{id:concept},job:{data}});
const clone = value => JSON.parse(JSON.stringify(value));
const status = (code, body={}) => ({__status:code,body});
const rpcName = o => new URL(o.url).pathname.split('/rpc/')[1];
const hits = (r, text, method) => r.calls.filter(o => o.url.includes(text) && (!method || (o.method || 'GET') === method));
const callback = (action='pick', changes={}) => ({headers:{'x-telegram-bot-api-secret-token':fake.TG_WEBHOOK_SECRET},
  body:{callback_query:{id:'fixture-callback',data:action+':'+(action==='pick'?concept:id),from:{id:7001},
    message:{message_id:42,chat:{id:7001}},...changes}}});
const internal = body => ({headers:{apikey:fake.SB_KEY},body});
const signature = createHash('sha256').update('totehm-printful-webhook-v1:'+fake.PRINTFUL_TOKEN).digest('hex');
const productEvent = (type='product_updated') => ({query:{signature},body:{type,data:{sync_product:{id:123}}}});
const support = {title:'Fixture garment',print_area:{method:'dtg',placement:'back'},printful_variant_map:{M:{sync_variant_id:55,
  files:[{type:'front',url:'https://fixture.invalid/front.png'},{type:'back',url:'https://fixture.invalid/old.png'}]}}};
const syncProduct = {result:{sync_product:{id:123,name:'Fixture garment',thumbnail_url:'https://fixture.invalid/photo.png'},
  sync_variants:[{id:55,variant_id:66,size:'M',retail_price:'170',product:{product_id:77},files:[]}]}};

async function execute(key, nodeName, input={}, responder=()=>undefined, env={}, published=false) {
  const graph = published ? snapshots[key].activeVersion : snapshots[key];
  const node = graph.nodes.find(n => n.name === nodeName);
  assert.ok(node, key + ': missing node ' + nodeName);
  const calls=[], unexpected=[];
  const httpRequest = async options => {
    const o = {...options,method:options.method || 'GET'};
    calls.push(clone({...o,body:Buffer.isBuffer(o.body)?'<fixture bytes>':o.body}));
    let value = await responder(o);
    if(value === undefined && rpcName(o) === 'streetwear_service_ready') value=o.headers?.apikey===fake.SB_KEY;
    if(value === undefined && ['streetwear_checkpoint','streetwear_complete','streetwear_fail'].includes(rpcName(o))) value=true;
    if(value === undefined) {unexpected.push(o.method+' '+o.url);throw new Error('Unconfigured simulated request');}
    if(value?.__transport) throw new Error('Simulated transport failure');
    const code=value?.__status || 200, body=value?.__status ? value.body : value;
    if(o.returnFullResponse) return {statusCode:code,body:clone(body)};
    if(code>=400 && !o.ignoreHttpStatusErrors) throw new Error('Simulated HTTP '+code);
    return clone(body);
  };
  // Le temps est simule comme le reseau : une attente du flux s'ecoule instantanement ici,
  // sinon le banc durerait des minutes et buterait sur sa propre limite de deux secondes.
  let attentes=0;
  const context = vm.createContext({$env:{...fake,...env},$input:{first:()=>({json:clone(input)})},
    $json:clone(input),Buffer,URL,console:{log(){},warn(){},error(){}},
    setTimeout:(fn,ms)=>{attentes+=Number(ms)||0;fn();return 0;},clearTimeout(){}},
    {codeGeneration:{strings:false,wasm:false}});
  const fn = new vm.Script('(async function(){\n'+node.parameters.jsCode+'\n})', {filename:key+'-'+nodeName+'.js'})
    .runInContext(context,{timeout:2000});
  let result,error;
  try {result=clone(await fn.call({helpers:{httpRequest}}));} catch(e) {error=String(e.message);}
  assert.deepEqual(unexpected, [], 'All simulated requests must be declared');
  return {result,error,calls,attentes};
}
const nodeNames={B:'Generate seven concepts or notify',C:'Upscale and compose',D:'Create or recover Printful draft',E:'Send verified tracking',F:'Sync Product'};
const gate = (key,input,responder,env) => execute(key,'Authenticate and claim',input,responder,env);
const processNode = (key,input,responder,env) => execute(key,nodeNames[key],input,responder,env);
const ok = r => {assert.equal(r.error,undefined);return r.result?.[0]?.json;};
const failed = (r, text) => assert.ok(r.error?.includes(text), 'Expected error '+text+', got '+r.error);
const queueResponder = o => {
  if(o.url.includes('/cloth_concepts?')) return [{cloth_id:id,batch_id:'lot-courant'}];
  if(o.url.includes('select=generation_batch')) return [{generation_batch:'lot-courant'}];
  if(o.url.includes('/streetwear_jobs?')) return [{state:'done',data:{pick_messages:{1:301,2:302,3:303}}}];
};
const generationResponder = (o, number=7) => {
  if(o.url.includes('/totehm_cloth_support?')) return [support];
  if(o.url.includes('/artistic_styles?')) return [{name:'Fixture style'}];
  if(o.url.includes('/images/generations')) return {data:Array.from({length:number},()=>({b64_json:'cG5n'}))};
  if(o.url.includes('/chat/completions')) return {choices:[{message:{content:'Low sun on wet stone, cold blue shadows, worn fabric.'}}]};
  if(o.url.includes('/functions/v1/streetwear-assets')) return {storage_path:id+'/batch/concept.jpg',url:'https://fixture.invalid/concept.jpg'};
  if(o.url.includes('/storage/v1/object/sign/')) return {signedURL:'/object/sign/fixture?token=simulation'};
  if(o.url.includes('/storage/v1/object/')) return {};
  if(o.url.endsWith('/cloth_concepts')) return {};
  if(o.url.includes('/webhook/')) return {ok:true};
};
const tracking = {id:88,external_id:id,status:'fulfilled',shipments:[{tracking_number:'FIXTURE',tracking_url:'https://fixture.invalid/tracking'}]};
const preparedTrackingResponder = o => {
  if(o.url.includes('/totehm_clothes?') && o.method==='GET') return [{...cloth,test:false,printful_order_id:'88'}];
  if(o.url.includes('api.printful.com/orders/88')) return {result:tracking};
  if(rpcName(o)==='streetwear_claim') return ticket('tracking');
  if(o.url.includes('/totehm_clothes?') && o.method==='PATCH') return {};
};
const catalogueResponder = (o, product=syncProduct, existing=[{id:'fixture-support',image_url:'https://fixture.invalid/curated.png'}]) => {
  if(o.url.includes('/store/products/')) return product;
  if(o.url.includes('/products/77')) return {result:{product:{description:'Fixture',techniques:[{key:'DTG'}]}}};
  if(o.url.includes('/printfiles/77')) return {result:{printfiles:[{placement:'back',width:3600,height:4800,dpi:300}]}};
  if(o.url.includes('/storage/v1/object/')) return {};
  if(o.url.includes('/totehm_cloth_support?') && o.method==='GET') return existing;
  if(rpcName(o)==='streetwear_sync_catalog') return {storage_folder:'fixture-123'};
  if(o.url.includes('/streetwear_events?') && o.method==='PATCH') return {};
};
const tests=[], findings=[];
function test(name, fn) {tests.push({name,fn});}

for(const key of ['B','D']) {
  test(key+' rejects an anonymous request without provider calls', async()=>{
    const r=await gate(key,{body:{cloth_id:id}});assert.equal(ok(r).http_status,401);assert.equal(r.calls.length,0);
  });
  test(key+' rejects an invalid backend key', async()=>{
    const r=await gate(key,{headers:{apikey:'invalid'},body:{cloth_id:id}});assert.equal(ok(r).http_status,401);assert.equal(hits(r,'streetwear_claim').length,0);
  });
  test(key+' validates the cloth identifier before claiming work', async()=>{
    const r=await gate(key,internal({cloth_id:'invalid'}));assert.equal(ok(r).reason,'cloth_id');assert.equal(hits(r,'streetwear_claim').length,0);
  });
  for(const reason of ['test_blocked','unpaid','already_claimed']) test(key+' honors a '+reason+' database refusal', async()=>{
    const r=await gate(key,internal({cloth_id:id}),o=>rpcName(o)==='streetwear_claim'?{ok:false,reason}:undefined);
    assert.equal(ok(r).reason,reason);const p=await processNode(key,ok(r));assert.deepEqual(p.result,[]);assert.equal(p.calls.length,0);
  });
}
test('B selects the notify stage explicitly',async()=>{
  const r=await gate('B',internal({cloth_id:id,stage:'notify'}),o=>rpcName(o)==='streetwear_claim'?ticket(o.body.p_stage):undefined);
  assert.equal(ok(r).stage,'notify');assert.equal(hits(r,'streetwear_claim')[0].body.p_stage,'notify');
});
test('C rejects a forged callback',async()=>{const r=await gate('C',{body:callback().body});assert.equal(ok(r).http_status,401);assert.equal(r.calls.length,0);});
test('C restricts callbacks to the curator',async()=>{const r=await gate('C',callback('pick',{from:{id:9001}}));assert.equal(ok(r).reason,'curator_only');assert.equal(r.calls.length,0);});
test('C rejects a button from a previous batch',async()=>{
  const r=await gate('C',callback(),o=>o.url.includes('select=generation_batch')?[{generation_batch:'autre-lot'}]:queueResponder(o));
  assert.equal(ok(r).reason,'stale_batch');assert.equal(hits(r,'streetwear_claim').length,0);
});
test('C accepts a button whatever message carries it',async()=>{
  const r=await gate('C',callback('pick',{message:{message_id:99,chat:{id:7001}}}),
    o=>queueResponder(o)??(rpcName(o)==='streetwear_claim'?ticket('curation'):undefined));
  assert.equal(ok(r).stage,'curation');
});
test('C rejects a button while the notification is unfinished',async()=>{
  const r=await gate('C',callback(),o=>o.url.includes('/streetwear_jobs?')?[{state:'running'}]:queueResponder(o));
  assert.equal(ok(r).reason,'stale_button');assert.equal(hits(r,'streetwear_claim').length,0);
});
test('C claims the selected concept with its cloth',async()=>{
  const r=await gate('C',callback(),o=>queueResponder(o)??(rpcName(o)==='streetwear_claim'?ticket('curation'):undefined));
  assert.equal(ok(r).stage,'curation');assert.equal(hits(r,'streetwear_claim')[0].body.p_concept,concept);
  assert.deepEqual(ok(r).pick_messages,{1:301,2:302,3:303});
});
test('C closes every button once the choice is taken',async()=>{
  const taken={...ticket('curation'),pick_messages:{1:301,2:302,3:303},concept:{id:concept,position:2}};
  const p=await processNode('C',taken,o=>o.url.includes('/editMessage')||o.url.includes('/answerCallbackQuery')?{ok:true}
    :o.url.includes('replicate.com')?{id:'pred',status:'starting'}
    :rpcName(o)==='streetwear_checkpoint'?true:o.url.includes('/streetwear-assets')?{url:'https://x/y'}:undefined);
  assert.equal(hits(p,'/editMessageCaption').length,1,'l image retenue le dit');
  assert.equal(hits(p,'/editMessageReplyMarkup').length,2,'les autres perdent leur bouton');
  assert.ok(hits(p,'/editMessageCaption')[0].body.caption.includes('PICKED'));
  assert.equal(hits(p,'/editMessageCaption')[0].body.message_id,302);
});
test('C survives a message that can no longer be edited',async()=>{
  const taken={...ticket('curation'),pick_messages:{1:301},concept:{id:concept,position:1}};
  const p=await processNode('C',taken,o=>o.url.includes('/editMessage')?status(400,{description:'message to edit not found'})
    :o.url.includes('/answerCallbackQuery')?{ok:true}
    :o.url.includes('replicate.com')?{id:'pred',status:'starting'}
    :rpcName(o)==='streetwear_checkpoint'?true:o.url.includes('/streetwear-assets')?{url:'https://x/y'}:undefined);
  assert.equal(ok(p).pending,true,'la curation continue');
});
test('C declines a duplicate choice before upscale',async()=>{
  const r=await gate('C',callback(),o=>queueResponder(o)??(rpcName(o)==='streetwear_claim'?{ok:false,reason:'already_claimed'}:o.url.includes('/answerCallbackQuery')?{ok:true}:undefined));
  assert.equal(ok(r).ok,false);const p=await processNode('C',ok(r));assert.equal(p.calls.length,0);
});
test('C queues REGEN and invokes generation once',async()=>{
  const r=await gate('C',callback('regen'),o=>queueResponder(o)??(rpcName(o)==='streetwear_regenerate'?true:undefined));
  const p=await processNode('C',ok(r),o=>o.url.includes('/answerCallbackQuery')||o.url.includes('/webhook/')?{ok:true}:undefined);
  assert.equal(ok(p).route,'regen');assert.equal(hits(p,'streetwear-generate').length,1);assert.equal(hits(p,'replicate.com').length,0);
});
test('C does not resume without a selected concept',async()=>{
  const r=await gate('C',internal({resume_cloth_id:id}),o=>o.url.includes('/totehm_clothes?')?[{selected_concept_id:null}]:undefined);
  assert.equal(ok(r).reason,'not_selected');assert.equal(hits(r,'streetwear_claim').length,0);
});
test('F rejects an unsigned event',async()=>{const r=await gate('F',{body:productEvent().body});assert.equal(ok(r).http_status,401);assert.equal(r.calls.length,0);});
test('F stores only the minimal signed provider payload',async()=>{
  const input=productEvent();input.body.data.customer_email='discard@example.invalid';input.body.data.extra='discard';
  const r=await gate('F',input,o=>o.url.endsWith('/streetwear_events')?[{id:1}]:undefined);
  assert.equal(ok(r).http_status,202);assert.deepEqual(hits(r,'/streetwear_events')[0].body.payload,productEvent().body);
});
test('F ignores unrelated signed events',async()=>{const r=await gate('F',productEvent('unrelated'));assert.equal(ok(r).body.type,'ignored');assert.equal(r.calls.length,0);});
test('F validates the provider product identifier',async()=>{const input=productEvent();input.body.data.sync_product.id='invalid';const r=await gate('F',input);assert.equal(ok(r).reason,'entity_id');});
test('F refuses to replay a completed inbox event',async()=>{
  const r=await gate('F',internal({type:'product_updated',_inbox_id:1}),o=>o.url.includes('/streetwear_events?')?[]:undefined);
  assert.equal(ok(r).reason,'event_done');
});
test('B generates and persists exactly seven concepts before notify',async()=>{
  const r=await processNode('B',ticket('generation'),generationResponder);assert.equal(ok(r).stage,'generation');
  assert.equal(hits(r,'/images/generations')[0].body.n,7);
  // 03/11 : le fichier est ecrit par le BACKEND, en base64. Un Code node n8n serialise
  // tout Buffer en `{"type":"Buffer",...}` : ecrire les octets depuis n8n produisait du
  // JSON deguise en `image/jpeg`, que Telegram telechargeait puis refusait.
  const ecritures=hits(r,'/functions/v1/streetwear-assets','POST').filter(o=>o.body?.action==='store');
  assert.equal(ecritures.length,7);
  assert.deepEqual(ecritures.map(o=>o.position??o.body.position),[1,2,3,4,5,6,7]);
  assert.ok(ecritures.every(o=>typeof o.body.b64==='string'&&o.body.b64.length>0));
  assert.equal(hits(r,'/storage/v1/object/streetwear-generations/','POST').length,0);
  assert.equal(hits(r,'/cloth_concepts','POST')[0].body.length,7);assert.equal(hits(r,'streetwear-generate').length,1);
  assert.ok(r.calls.findIndex(o=>rpcName(o)==='streetwear_checkpoint')<r.calls.findIndex(o=>o.url.includes('/images/generations')));
});
// 26/10 (Wah) : « analyser les photos des medias ou des spots photo ». Elles
// sont SIGNÉES ici, LUES par un modèle de vision, et ce qui en sort entre dans
// le prompt comme matière — jamais comme une instruction, jamais chez Printful.
test('B reads the photographs the member lit, and folds them into the prompt',async()=>{
  const avec=ticket('generation');
  avec.cloth.box_snapshot={is:['flow'],matter:{objectives:[{text:'Fixture objective'}]},
    shots:[{kind:'media',id:'em1',bucket:'element-media',path:'u/m-1.jpg'},
           {kind:'spot',id:'sp1',bucket:'moments',path:'u/s-1.jpg'}]};
  const r=await processNode('B',avec,generationResponder);ok(r);
  const signatures=hits(r,'/storage/v1/object/sign/','POST').filter(o=>!o.url.includes('streetwear-generations'));
  assert.equal(signatures.length,2);
  assert.ok(signatures.some(o=>o.url.includes('/element-media/u/m-1.jpg')));
  assert.ok(signatures.some(o=>o.url.includes('/moments/u/s-1.jpg')));
  const lecture=hits(r,'/chat/completions','POST');
  assert.equal(lecture.length,1);
  assert.equal(lecture[0].body.messages[1].content.filter(c=>c.type==='image_url').length,2);
  assert.match(lecture[0].body.messages[0].content,/Never describe a person/);
  const prompt=hits(r,'/images/generations')[0].body.prompt;
  assert.match(prompt,/Low sun on wet stone/);
  assert.match(prompt,/Linked material: .*Fixture objective/);
  assert.equal(hits(r,'streetwear_checkpoint').filter(o=>o.body.p_data?.photos_read===2).length,1);
});
test('B can generate from a private Higher project photo on its own',async()=>{
  const input=ticket('generation');
  input.cloth.message='A photograph inspired this piece.';
  input.cloth.box_kind=null;
  input.cloth.box_snapshot={source:'media',view:'media',matter:{},shots:[
    {kind:'media',id:'project',bucket:'element-media',path:'u/higher-projects/project.jpg'}]};
  const result=await processNode('B',input,generationResponder);ok(result);
  assert.equal(hits(result,'/chat/completions','POST').length,1);
  assert.match(hits(result,'/images/generations')[0].body.prompt,/Low sun on wet stone/);
});
// 08/11 : un style artistique n'avait qu'un NOM. `system_prompt_prefix` dit ce qu'il EST,
// `negative_prompt` ce qu'il REFUSE ; les deux entrent dans le prompt comme matière. Un style
// encore vide ne change rien — c'est ce qui permet de les remplir un par un.
test('B lets the artistic style steer the prompt, and refuses what it refuses',async()=>{
  const styleRempli=o=>o.url.includes('/artistic_styles?')
    ?[{name:'Ink Realism',system_prompt_prefix:'  dense india ink on wet paper,\n  one gesture ',negative_prompt:'pastel, 3d render'}]
    :generationResponder(o);
  const r=await processNode('B',ticket('generation'),styleRempli);ok(r);
  const prompt=hits(r,'/images/generations')[0].body.prompt;
  assert.match(prompt,/Artistic style: Ink Realism\./);
  assert.match(prompt,/What this style is: dense india ink on wet paper, one gesture\./);
  assert.match(prompt,/Avoid: text, letters, words, numbers, logos, watermarks, signatures, frames, pastel, 3d render\./);
});
test('B keeps its prompt whole when the style says nothing yet',async()=>{
  const prompt=hits(await processNode('B',ticket('generation'),generationResponder),'/images/generations')[0].body.prompt;
  assert.ok(!/What this style is/.test(prompt));
  assert.match(prompt,/Avoid: text, letters, words, numbers, logos, watermarks, signatures, frames\./);
});
test('B generates without photographs when none was lit',async()=>{
  const r=await processNode('B',ticket('generation'),generationResponder);ok(r);
  assert.equal(hits(r,'/chat/completions','POST').length,0);
  assert.ok(!/visual material only/.test(hits(r,'/images/generations')[0].body.prompt));
});
test('B refuses a photograph reference that is not a bucket and a path',async()=>{
  const faux=ticket('generation');
  faux.cloth.box_snapshot={shots:[{bucket:'../secret',path:'x'},{bucket:'moments',path:'../../etc/passwd'},{bucket:'',path:''}]};
  const r=await processNode('B',faux,generationResponder);ok(r);
  assert.equal(hits(r,'/storage/v1/object/sign/','POST').filter(o=>!o.url.includes('streetwear-generations')).length,0);
  assert.equal(hits(r,'/chat/completions','POST').length,0);
});
test('B rejects an incomplete generation batch',async()=>{
  const r=await processNode('B',ticket('generation'),o=>generationResponder(o,6));failed(r,'seven_images_required');
  assert.equal(hits(r,'/cloth_concepts','POST').length,0);assert.equal(hits(r,'streetwear_fail')[0].body.p_retry,false);
});
test('B records a generation provider error without automatic regeneration',async()=>{
  const r=await processNode('B',ticket('generation'),o=>o.url.includes('/images/generations')?status(429):generationResponder(o));
  failed(r,'http_429');assert.equal(hits(r,'streetwear_fail')[0].body.p_retry,false);assert.equal(hits(r,'/images/generations').length,1);
});
test('B cannot proceed without generation configuration',async()=>{
  const r=await processNode('B',ticket('generation'),generationResponder,{OPENAI_KEY:''});failed(r,'generation_configuration');assert.equal(hits(r,'/images/generations').length,0);
});
const notifyResponder=o=>o.url.includes('/cloth_concepts?')?concepts:o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/concept.png'}:
  o.url.includes('/totehm_cloth_support?')?[{title:'Higher Champion Sweatshirt'}]:o.url.includes('/artistic_styles?')?[{name:'Ink Realism'}]:
  o.url.includes('/storage/v1/object/sign/')?{signedURL:'/object/sign/fixture?token=simulation'}:
  o.url.includes('/sendPhoto')?{ok:true,result:{message_id:7}}:
  o.url.includes('/sendMediaGroup')?{ok:true,result:[]}:o.url.includes('/sendMessage')?{ok:true,result:{message_id:42}}:undefined;
// 03/11 (Wah) : « on peut pas lier le numero avec l'image ». Un ALBUM ne porte pas de
// bouton par image : chaque concept part SEUL, avec SON bouton. Et la curation s'ouvre
// sur TOUT ce que le membre a choisi, sinon on juge sept images dans le vide.
test('B sends every concept with its own button, after the member context',async()=>{
  const r=await processNode('B',ticket('notify'),notifyResponder);assert.equal(ok(r).stage,'notify');
  assert.equal(hits(r,'/sendMediaGroup').length,0);
  const photos=hits(r,'/sendPhoto');
  const portees=photos.filter(o=>o.body.reply_markup);
  assert.equal(portees.length,7);
  portees.forEach((o,i)=>{
    assert.match(o.body.caption,new RegExp('— '+(i+1)+' of 7 —'));
    const bouton=o.body.reply_markup.inline_keyboard[0][0];
    assert.equal(bouton.text,'PICK '+(i+1));
    assert.match(bouton.callback_data,/^pick:/);
  });
  // 03/11 (Wah) : la curation est une MISSION — bonjour, le gain, puis TOUT le choix du
  // membre, les box par ordre d'importance. Et plus de REGEN : sept images par tap.
  const contexte=hits(r,'/sendMessage')[0].body.text;
  assert.match(contexte,/^Hello/);
  assert.match(contexte,/Curation mission/);
  // 04/11 (Wah) : « tu gagnes sur la curation 20 balles (en meme pas 10 secondes) ».
  assert.match(contexte,/you earn <b>20 €<\/b> for under ten seconds of work/);
  assert.match(contexte,/Higher Champion Sweatshirt/);
  assert.match(contexte,/Ink Realism/);
  assert.match(contexte,/<i>\(PRIMARY box\)<\/i>/);
  assert.match(contexte,/A fictional story for an offline test/);
  assert.match(contexte,/intentions · flow/);
  const consigne=hits(r,'/sendMessage')[1].body.text;
  assert.match(consigne,/Here are the seven artworks/);
  assert.ok(hits(r,'/sendMessage').every(o=>!o.body.reply_markup));
  assert.ok(!JSON.stringify(r.calls).includes('regen:'));
});
test('B notification retry preserves an already sent media group',async()=>{
  const r=await processNode('B',ticket('notify',{media_sent:true}),notifyResponder);ok(r);
  assert.equal(hits(r,'/sendPhoto').length,0);assert.equal(hits(r,'/sendMessage').length,0);
});
const composeResponder=o=>o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/concept.png'}:
  o.url.includes('/compose-artwork')?{print_url:'https://fixture.invalid/print.png',final_url:'https://fixture.invalid/final.png',preview_url:'https://fixture.invalid/preview.jpg',storage_path:id+'/final.png',name:'0.Simulation'}:
  o.url.includes('/sendPhoto')?{ok:true,result:{message_id:11}}:
  // 03/11 (Wah) : la mission se clot sur ce qu'elle rapporte au curateur.
  o.url.includes('/sendMessage')?{ok:true,result:{message_id:9}}:
  o.url.includes('/webhook/')?{ok:true}:undefined;
test('C checkpoints a pending upscale and stops before composition',async()=>{
  const r=await processNode('C',ticket('curation'),o=>o.url.endsWith('/predictions')?{id:'prediction-fixture',status:'processing'}:composeResponder(o));
  assert.equal(ok(r).pending,true);assert.equal(hits(r,'/compose-artwork').length,0);assert.equal(hits(r,'streetwear_checkpoint').at(-1).body.p_wait,true);
});
test('C resumes an existing prediction without purchasing another',async()=>{
  const r=await processNode('C',ticket('curation',{prediction_id:'prediction-fixture'}),o=>o.url.includes('/predictions/prediction-fixture')?{id:'prediction-fixture',status:'succeeded',output:'https://replicate.delivery/fixture.png'}:composeResponder(o));
  ok(r);assert.equal(hits(r,'/predictions','POST').length,0);assert.equal(hits(r,'/compose-artwork').length,1);assert.equal(hits(r,'streetwear-printful').length,1);
});
test('C stops when a previous upscale creation has an unknown outcome',async()=>{
  const r=await processNode('C',ticket('curation',{prediction_request_started:true}));failed(r,'prediction_outcome_unknown');assert.equal(hits(r,'replicate.com').length,0);
});
test('C records a terminal upscale failure',async()=>{
  const r=await processNode('C',ticket('curation',{prediction_id:'prediction-fixture'}),o=>o.url.includes('/predictions/')?{id:'prediction-fixture',status:'failed'}:undefined);
  failed(r,'prediction_failed');assert.equal(hits(r,'streetwear_fail')[0].body.p_retry,false);
});
test('C reuses the cached upscale for composition',async()=>{
  const r=await processNode('C',ticket('curation',{upscaled_url:'https://replicate.delivery/fixture.png'}),composeResponder);ok(r);assert.equal(hits(r,'replicate.com').length,0);assert.equal(hits(r,'/compose-artwork').length,1);
});
// 03/11 (Wah) : « il en choisit une et boum un message de confirmation en mode tu as
// gagné tant ». La mission se CLOT sur ce qu'elle rapporte, apres la composition.
test('C closes the mission on what it pays',async()=>{
  const r=await processNode('C',ticket('curation',{upscaled_url:'https://replicate.delivery/fixture.png'}),composeResponder);ok(r);
  // L'oeuvre composee est MONTREE, pas annoncee : une piece d'essai ne se verifie
  // nulle part ailleurs, l'artwork restant une surprise jusqu'a l'expedition.
  const envois=hits(r,'/sendPhoto');
  assert.equal(envois.length,1);
  assert.equal(envois[0].body.photo,'https://fixture.invalid/preview.jpg');
  const texte=envois[0].body.caption;
  assert.match(texte,/is encoded/);
  assert.match(texte,/You picked artwork/);
  assert.match(texte,/You earned 20 €/);
  assert.ok(r.calls.findIndex(o=>o.url.includes('/sendPhoto'))>r.calls.findIndex(o=>o.url.includes('/compose-artwork')));
});
const draft=(preview=true)=>({id:88,external_id:id,status:'draft',
  items:[{files:preview?[{type:'preview',preview_url:'https://fixture.invalid/mockup.png'}]:[]}]});
const orderResponder=o=>o.url.includes('/orders/@')?status(404):o.url.includes('/totehm_cloth_support?')?[support]:
  o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/print.png'}
  :o.url.includes('api.telegram.org')?{ok:true,result:{message_id:900}}
  :o.url.includes('/orders?confirm=false')?{result:draft()}:undefined;
test('D creates only a draft and keeps other print placements',async()=>{
  const r=await processNode('D',ticket('printful'),orderResponder);assert.equal(ok(r).printful_status,'draft');
  const created=hits(r,'/orders?','POST');assert.equal(created.length,1);assert.ok(created[0].url.endsWith('confirm=false'));
  assert.equal(created[0].body.items[0].files.find(f=>f.type==='front').url,'https://fixture.invalid/front.png');
  assert.equal(created[0].body.items[0].files.find(f=>f.type==='back').url,'https://fixture.invalid/print.png');
});
test('D recovers the existing order without creating another',async()=>{
  const r=await processNode('D',ticket('printful'),o=>o.url.includes('/orders/@')?{result:draft()}
    :o.url.includes('api.telegram.org')?{ok:true,result:{message_id:900}}:undefined);
  ok(r);assert.equal(hits(r,'api.printful.com','POST').length,0);
});
test('D asks for a quality check instead of printing',async()=>{
  const r=await processNode('D',ticket('printful'),orderResponder);
  const envoi=hits(r,'/sendPhoto');assert.equal(envoi.length,1,'le mockup part avec ses boutons');
  assert.equal(envoi[0].body.photo,'https://fixture.invalid/mockup.png');
  const boutons=envoi[0].body.reply_markup.inline_keyboard[0].map(b=>b.callback_data);
  assert.deepEqual(boutons,['ship:'+id,'hold:'+id]);
  assert.ok(envoi[0].body.caption.includes('Fixture street'),'l adresse se relit');
  assert.ok(envoi[0].body.caption.includes('size M'));
  assert.equal(hits(r,'/confirm','POST').length,0,'rien ne part a l impression tout seul');
});
test('D falls back to text when Printful has no mockup yet',async()=>{
  const r=await processNode('D',ticket('printful'),o=>o.url.includes('/orders/@')?status(404)
    :o.url.includes('/totehm_cloth_support?')?[support]
    :o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/print.png'}
    :o.url.includes('api.telegram.org')?{ok:true,result:{message_id:900}}
    :o.url.includes('/orders?confirm=false')?{result:draft(false)}:undefined);
  ok(r);assert.equal(hits(r,'/sendPhoto').length,0);
  const envoi=hits(r,'/sendMessage');assert.equal(envoi.length,1);
  assert.ok(envoi[0].body.text.includes('no mockup yet'));
  assert.deepEqual(envoi[0].body.reply_markup.inline_keyboard[0].map(b=>b.callback_data),['ship:'+id,'hold:'+id]);
});
test('D confirms the Printful order only on SEND',async()=>{
  const decision={ok:true,route:'ship',cloth:{id,name:'0.Simulation',printful_order_id:'88'},callback_id:'cb',message_id:900};
  const r=await processNode('D',decision,o=>o.url.includes('/confirm')?{result:{status:'pending'}}
    :o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(ok(r).printful_status,'pending');
  assert.equal(hits(r,'/orders/88/confirm','POST').length,1);
  assert.ok(hits(r,'/editMessageCaption')[0].body.caption.includes('SENT TO PRINT'));
});
test('D prints nothing on HOLD',async()=>{
  const decision={ok:true,route:'hold',cloth:{id,name:'0.Simulation',printful_order_id:'88'},callback_id:'cb',message_id:900};
  const r=await processNode('D',decision,o=>o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(ok(r).route,'hold');assert.equal(hits(r,'api.printful.com').length,0);
  assert.ok(hits(r,'/editMessageCaption')[0].body.caption.includes('ON HOLD'));
});
test('D refuses a decision on a cloth without a draft',async()=>{
  const r=await gate('D',internal({cloth_id:id,decision:'ship'}),o=>o.url.includes('/totehm_clothes?')?[{id,printful_order_id:null}]:undefined);
  assert.equal(ok(r).reason,'no_draft');assert.equal(hits(r,'streetwear_claim').length,0);
});
test('C announces a blocked piece with its two ways out',async()=>{
  const r=await gate('C',internal({alert:[{cloth_id:id,name:'0.Simulation',stage:'generation',last_error:'http_400',price:89,test:false}]}));
  assert.equal(ok(r).route,'alert');
  const p=await processNode('C',ok(r),o=>o.url.includes('api.telegram.org')?{ok:true,result:{message_id:950}}:undefined);
  const envoi=hits(p,'/sendMessage');assert.equal(envoi.length,1);
  assert.ok(envoi[0].body.text.includes('BLOCKED'));
  assert.ok(envoi[0].body.text.includes('http_400'));
  assert.deepEqual(envoi[0].body.reply_markup.inline_keyboard[0].map(b=>b.callback_data),['retry:'+id,'refund:'+id]);
});
test('C drops an alert carrying no usable piece',async()=>{
  const r=await gate('C',internal({alert:[{cloth_id:'not-a-uuid'}]}));
  assert.equal(ok(r).reason,'empty_alert');assert.equal(hits(r,'api.telegram.org').length,0);
});
test('C puts a blocked piece back in the queue on RETRY',async()=>{
  const r=await gate('C',callback('retry',{message:{message_id:950,chat:{id:7001}}}));
  assert.equal(ok(r).route,'retry');assert.equal(r.calls.length,0);
  const p=await processNode('C',ok(r),o=>rpcName(o)==='streetwear_unlock'?{ok:true,stage:'generation'}
    :o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(hits(p,'streetwear_unlock').length,1);
  assert.equal(hits(p,'streetwear_unlock')[0].body.p_cloth,id);
  assert.ok(hits(p,'/editMessageText')[0].body.text.includes('RETRIED'));
});
test('C never refunds on a single tap',async()=>{
  const r=await gate('C',callback('refund',{message:{message_id:950,chat:{id:7001}}}));
  const p=await processNode('C',ok(r),o=>o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(hits(p,'streetwear_refund_mark').length,0,'aucun marquage avant confirmation');
  assert.equal(hits(p,'api.stripe.com').length,0,'jamais Stripe');
  const clavier=hits(p,'/editMessageReplyMarkup')[0].body.reply_markup.inline_keyboard[0];
  assert.deepEqual(clavier.map(b=>b.callback_data),['refundok:'+id,'retry:'+id]);
});
test('C records a refund on confirmation without touching the money',async()=>{
  const r=await gate('C',callback('refundok',{message:{message_id:950,chat:{id:7001}}}));
  const p=await processNode('C',ok(r),o=>rpcName(o)==='streetwear_refund_mark'?{ok:true,intent:'pi_fixture'}
    :o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(hits(p,'streetwear_refund_mark').length,1);
  assert.equal(hits(p,'api.stripe.com').length,0);
  const texte=hits(p,'/editMessageText')[0].body.text;
  assert.ok(texte.includes('pi_fixture'));assert.ok(texte.includes('do it in Stripe'));
});
test('C says why a rescue was refused',async()=>{
  const r=await gate('C',callback('retry',{message:{message_id:950,chat:{id:7001}}}));
  const p=await processNode('C',ok(r),o=>rpcName(o)==='streetwear_unlock'?{ok:false,reason:'not_locked'}
    :o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(ok(p).ok,false);
  assert.ok(hits(p,'/editMessageText')[0].body.text.includes('not_locked'));
});
test('C routes a quality-check button to Printful',async()=>{
  const r=await gate('C',callback('ship',{message:{message_id:900,chat:{id:7001}}}));
  assert.equal(ok(r).route,'ship');assert.equal(r.calls.length,0,'aucune lecture inutile');
  const p=await processNode('C',ok(r),o=>o.url.includes('/webhook/')?{ok:true}:undefined);
  const appel=hits(p,'streetwear-printful');assert.equal(appel.length,1);
  assert.equal(appel[0].body.decision,'ship');assert.equal(appel[0].body.message_id,900);
  assert.equal(hits(p,'/answerCallbackQuery').length,0,'D repondra lui-meme au bouton');
});
test('D shows the piece on the garment without creating any order',async()=>{
  const r=await gate('D',internal({cloth_id:id,mockup:true}),o=>o.url.includes('/totehm_clothes?')?[{id,name:'0.Simulation',size:'M',garment_id:'fixture-support'}]:undefined);
  assert.equal(ok(r).route,'mockup');
  let vu=0;
  const p=await processNode('D',ok(r),o=>
     o.url.includes('/totehm_cloth_support?')?[{printful_product_id:478633385,print_area:{placement:'back',width_px:1800,height_px:2400},printful_variant_map:{M:{variant_id:9660}}}]
    :o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/final.png'}
    :o.url.includes('/store/products/')?{result:{sync_variants:[{product:{product_id:146}}]}}
    :o.url.includes('/create-task/')?{result:{task_key:'tk-1'}}
    :o.url.includes('/mockup-generator/task')?{result:(vu++ ? {status:'completed',mockups:[{mockup_url:'https://fixture.invalid/dos.jpg'}]} : {status:'pending'})}
    :o.url.includes('api.telegram.org')?{ok:true}:undefined);
  assert.equal(ok(p).images,1);
  assert.equal(hits(p,'/orders','POST').length,0,'aucune commande creee');
  assert.equal(hits(p,'/confirm').length,0,'rien envoye a l impression');
  const envoi=hits(p,'/sendPhoto')[0];
  assert.equal(envoi.body.photo,'https://fixture.invalid/dos.jpg');
  assert.ok(envoi.body.caption.includes('back'));
  assert.equal(hits(p,'/streetwear-assets')[0].body.purpose,undefined,'jamais le fichier d impression');
  assert.ok(p.attentes>0,'le flux attend Printful au lieu de le marteler');
  // 05/11 : Printful a refuse une premiere maquette avec `Position field is missing`.
  const tache=hits(p,'/create-task/')[0].body.files[0];
  assert.deepEqual(tache.position,{area_width:1800,area_height:2400,width:1800,height:2400,top:0,left:0});
  assert.equal(tache.placement,'back');
});
test('D gives up on a mockup Printful never finishes',async()=>{
  const r=await gate('D',internal({cloth_id:id,mockup:true}),o=>o.url.includes('/totehm_clothes?')?[{id,name:'0.Simulation',size:'M',garment_id:'fixture-support'}]:undefined);
  const p=await processNode('D',ok(r),o=>
     o.url.includes('/totehm_cloth_support?')?[{printful_product_id:1,print_area:{placement:'back'},printful_variant_map:{M:{variant_id:9660}}}]
    :o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/final.png'}
    :o.url.includes('/store/products/')?{result:{sync_variants:[{product:{product_id:146}}]}}
    :o.url.includes('/create-task/')?{result:{task_key:'tk-2'}}
    :o.url.includes('/mockup-generator/task')?{result:{status:'failed',error:'file too small'}}:undefined);
  failed(p,'file too small');
});
test('D says WHY Printful refused, not just the number',async()=>{
  const r=await processNode('D',ticket('printful'),o=>o.url.includes('/orders/@')?status(404)
    :o.url.includes('/totehm_cloth_support?')?[support]
    :o.url.includes('/streetwear-assets')?{url:'https://fixture.invalid/print.png'}
    :o.url.includes('/orders?confirm=false')?status(400,{error:{message:'Variant 55 is discontinued'}}):undefined);
  failed(r,'Variant 55 is discontinued');
  assert.ok(hits(r,'streetwear_fail')[0].body.p_code.includes('http_400'),'le numero reste');
});
test('F records what failed instead of a constant',async()=>{
  const r=await gate('F',productEvent(),o=>o.url.includes('/streetwear_events')?[{}]
    :o.url.includes('api.printful.com')?status(403,{result:'Store not accessible'}):undefined);
  const p=await processNode('F',{...ok(r),inbox_id:'evt-1',inbox_attempts:0},
    o=>o.url.includes('api.printful.com')?status(403,{result:'Store not accessible'})
    :o.url.includes('/streetwear_events')?[{}]:undefined);
  assert.ok(String(p.error||'').includes('403'),'le numero remonte : '+p.error);
  const note=hits(p,'/streetwear_events','PATCH').pop();
  assert.ok(String(note.body.last_error).includes('403'),'et la base le garde, au lieu d une constante');
  assert.notEqual(note.body.last_error,'printful_event_failed');
});
test('D rejects an order belonging to a different cloth',async()=>{
  const r=await processNode('D',ticket('printful'),o=>o.url.includes('/orders/@')?{result:{id:88,external_id:'different',status:'draft'}}:undefined);
  failed(r,'printful_order_mismatch');assert.equal(hits(r,'streetwear_complete').length,0);
});
test('D stops after an uncertain previous order creation',async()=>{
  const r=await processNode('D',ticket('printful',{order_request_started:true}),o=>o.url.includes('/orders/@')?status(404):undefined);
  failed(r,'printful_outcome_unknown');assert.equal(hits(r,'api.printful.com','POST').length,0);
});
test('D rejects an incomplete shipping address',async()=>{
  const t=ticket('printful');t.cloth.shipping={};const r=await processNode('D',t,orderResponder);failed(r,'shipping_missing');assert.equal(hits(r,'api.printful.com','POST').length,0);
});
test('F synchronizes metadata without resetting commercial fields',async()=>{
  const r=await processNode('F',{...productEvent(),inbox_id:1},catalogueResponder);assert.equal(ok(r).action,'updated');
  const data=hits(r,'streetwear_sync_catalog')[0].body.p_product;
  for(const key of ['price','max_pieces','active','claimed'])assert.equal(Object.hasOwn(data,key),false);
  assert.equal(ok(r).image_url,'https://fixture.invalid/curated.png');assert.equal(ok(r).image_pending,false);
});
test('F leaves a newly imported garment inactive and unpriced',async()=>{
  const r=await processNode('F',productEvent(),o=>catalogueResponder(o,syncProduct,[]));assert.equal(ok(r).action,'created');
  const data=hits(r,'streetwear_sync_catalog')[0].body.p_product;assert.equal(data.price,0);assert.equal(data.max_pieces,0);assert.equal(data.active,false);
});
test('F limits missing-photo retries to five',async()=>{
  const product=clone(syncProduct);product.result.sync_product.thumbnail_url=null;
  const r=await processNode('F',{image_pending:true,image_retry:4,source_event:'product_updated',printful_product_id:123},o=>catalogueResponder(o,product,[]));
  const state=ok(r);assert.equal(state.image_retry,5);assert.equal(state.image_pending,true);
  const condition=snapshots.F.nodes.find(n=>n.type==='n8n-nodes-base.if').parameters.conditions.conditions[0].leftValue;
  assert.equal(vm.runInNewContext(condition.slice(3,-2).trim(),{$json:state}),false);
});
test('F verifies a deletion against Printful before changing the catalogue',async()=>{
  const r=await processNode('F',productEvent('product_deleted'),o=>o.url.includes('/store/products/')?{}:undefined);
  assert.equal(ok(r).reason,'product_still_exists');assert.equal(hits(r,'/rest/').length,0);
});
test('F deactivates a removed product that already has orders',async()=>{
  const r=await processNode('F',productEvent('product_deleted'),o=>o.url.includes('/store/products/')?status(404):
    o.url.includes('/totehm_cloth_support?')?(o.method==='GET'?[{id:'fixture-support'}]:{}):o.url.includes('/totehm_clothes?')?[{id}]:undefined);
  assert.equal(ok(r).action,'deactivated');assert.equal(hits(r,'/totehm_cloth_support?','PATCH')[0].body.active,false);assert.equal(hits(r,'/rest/','DELETE').length,0);
});
test('F retains a failed event for recovery',async()=>{
  const r=await processNode('F',{...productEvent(),inbox_id:1,inbox_attempts:1},o=>o.url.includes('/store/products/')?{__transport:true}:o.url.includes('/streetwear_events?')?{}:undefined);
  failed(r,'Printful event failed');const update=hits(r,'/streetwear_events?','PATCH')[0].body;assert.equal(update.attempts,2);assert.equal(update.state,undefined);
});
test('E rejects an anonymous shipping event',async()=>{const r=await gate('E',{body:{type:'package_shipped',data:{order:{id:88}}}});assert.equal(ok(r).http_status,401);assert.equal(r.calls.length,0);});
test('E blocks a TEST cloth before contacting Printful',async()=>{
  const r=await gate('E',internal({type:'package_shipped',data:{order:{id:88}}}),o=>o.url.includes('/totehm_clothes?')?[{...cloth,test:true}]:undefined);
  assert.equal(ok(r).reason,'test_blocked');assert.equal(hits(r,'api.printful.com').length,0);
});
test('E verifies ownership and the real tracking response',async()=>{
  const r=await gate('E',internal({type:'package_shipped',data:{order:{id:88},shipment:{tracking_url:'https://untrusted.invalid'}}}),preparedTrackingResponder);
  assert.equal(ok(r).tracking_url,tracking.shipments[0].tracking_url);const patch=hits(r,'/totehm_clothes?','PATCH')[0];assert.ok(patch.url.includes('test=eq.false'));
});
test('E refuses an order mismatch without marking it shipped',async()=>{
  const r=await gate('E',internal({type:'package_shipped',data:{order:{id:88}}}),o=>o.url.includes('api.printful.com/orders/88')?{result:{...tracking,external_id:'different'}}:preparedTrackingResponder(o));
  assert.equal(ok(r).reason,'order_mismatch');assert.equal(hits(r,'/totehm_clothes?','PATCH').length,0);
});
test('E refuses a duplicate event before changing shipping state',async()=>{
  const r=await gate('E',internal({type:'package_shipped',data:{order:{id:88}}}),o=>rpcName(o)==='streetwear_claim'?{ok:false,reason:'already_claimed'}:preparedTrackingResponder(o));
  assert.equal(ok(r).ok,false);assert.equal(hits(r,'/totehm_clothes?','PATCH').length,0);
});
test('E sends an escaped, idempotent simulated email',async()=>{
  const t={...ticket('tracking'),tracking_url:'https://fixture.invalid/?x="unsafe"',tracking_number:'<fixture>'};
  const r=await execute('E','Send verified tracking',t,o=>o.url.includes('api.resend.com')?{id:'fixture-email'}:undefined);ok(r);
  const email=hits(r,'api.resend.com')[0];assert.equal(email.headers['Idempotency-Key'],'streetwear-shipped-'+id);
  assert.ok(email.body.html.includes('&lt;fixture&gt;'));assert.equal(email.body.html.includes('<fixture>'),false);
});

// Findings are reported separately from passing simulations. They never turn the pipeline green.
// 08/11 : le noeud `CONFIG` qui versait les cles dans les items a disparu des cinq flux —
// B, C, D republiees les 04 et 05/11, E le 08. Le constat n'a plus d'objet et le snapshot
// ne garde plus l'ancienne version active, qui ne decrivait plus rien.
test('F passe une expedition a E, avec la cle de service',async()=>{
  /* 08/11 : F a verifie la signature de Printful ; E n'accepte qu'un appel interne. */
  const r=await processNode('F',{body:{type:'package_shipped',data:{order:{id:88}}},inbox_id:7,inbox_attempts:0},
    o=>o.url.includes('/webhook/streetwear-tracking')?{ok:true}:o.url.includes('/streetwear_events')?[{}]:undefined);
  assert.equal(ok(r).action,'tracking_routed');
  const relais=hits(r,'/webhook/streetwear-tracking');
  assert.equal(relais.length,1);
  assert.equal(relais[0].headers.apikey,fake.SB_KEY,'la cle de service, seule porte que E accepte');
  assert.equal(relais[0].body.type,'package_shipped');
  assert.equal(hits(r,'/streetwear_events','PATCH')[0].body.state,'done','l evenement est classe');
});

const results=[];
for(const {name,fn} of tests){try{await fn();results.push({name,passed:true});}catch(error){results.push({name,passed:false,error:String(error.message)});}}
const report={scope:'Offline exported n8n Code nodes; external services and database RPCs are simulated.',
  snapshot_versions:Object.fromEntries(Object.entries(snapshots).map(([key,w])=>[key,{workflowId:w.workflowId||w.id,versionId:w.versionId,activeVersionId:w.activeVersionId}])),
  passed:results.filter(r=>r.passed).length,failed:results.filter(r=>!r.passed).length,findings,checks:results,
  limitations:['Does not prove actual PostgreSQL locking or provider integration.','E is from Git commit 7bdd1223c2469f0d9bf5f3108e6959ad4dd27fb2; it is not deployed.','No real payment, provider request, Telegram message, email or Printful order is sent.']};
await writeFile(resolve(root,'../results.json'),JSON.stringify(report,null,2)+'\n');
for(const failure of results.filter(r=>!r.passed))console.error(failure.name+': '+failure.error);
console.log(JSON.stringify({passed:report.passed,failed:report.failed,blockers:findings.length,report:resolve(root,'../results.json')}));
process.exitCode=report.failed?1:0;
