// HTTP + actual OAuth SQL integration, isolated PostgreSQL WASM and synthetic site sessions.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createConnectorHandler} from '../../backend/supabase/functions/_shared/chatgpt-server.ts';
import {hashOpaque} from '../../backend/supabase/functions/_shared/chatgpt-protocol.ts';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const pg=new PGlite();let checks=0;
const check=(v,msg)=>{assert(v,msg);checks++;};
const ORIGIN='https://www.totehm.com',BASE=ORIGIN+'/functions/v1/chatgpt-connector',CALLBACK='https://chatgpt.example.test/oauth/callback',RESOURCE=ORIGIN+'/mcp';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',O='33333333-3333-4333-8333-333333333333';
const ownerReads=[];
const data={totehms:[{user_id:A,habits:[{t:'Draw ten minutes',is:['express'],f:'every_evening'}]},{user_id:B,habits:[{t:'Private other member habit'}]}],objectives:[{user_id:A,id:O,text:'Finish my sketchbook',status:'active',target_at:'2099-01-01T00:00:00Z'}],objective_habits:[{user_id:A,objective_id:O,habit_text:'Draw ten minutes'}],repulsions:[],stories:[],repulsion_habits:[],repulsion_stories:[],story_objectives:[],habit_spots:[],spot_plans:[],intention_music:[],element_media:[]};
const tableName=n=>{assert(/^[a-z_]+$/.test(n));return 'public.'+n;};
class Query{
 constructor(table){this.table=table;this.filters=[];this.n=Infinity;}
 select(columns,opts){this.columns=columns;this.opts=opts;return this;}
 insert(value){this.value=value;return this;}
 eq(k,v){this.filters.push([k,x=>x===v]);return this;}
 is(k,v){this.filters.push([k,x=>x===v]);return this;}
 not(k,operator,v){assert.equal(operator,'is');assert.equal(v,null);this.filters.push([k,x=>x!==null&&x!==undefined]);return this;}
 or(v){assert(['status.is.null,status.not.in.(achieved,abandoned,converted)','status.is.null,status.eq.active'].includes(v));this.filters.push(['status',x=>v==='status.is.null,status.eq.active'?x==null||x==='active':!['achieved','abandoned','converted'].includes(x)]);return this;}
 lte(k,v){this.filters.push([k,x=>x<=v]);return this;}
 gt(k,v){this.filters.push([k,x=>x>v]);return this;}
 gte(k,v){this.filters.push([k,x=>x>=v]);return this;}
 in(k,v){this.filters.push([k,x=>v.includes(x)]);return this;}
 order(k,{ascending=true}={}){this.sort=[k,ascending];return this;}
 limit(n){this.n=n;return this;}
 maybeSingle(){this.single=true;return this;}
 async run(){try{
  let rows;
  if(this.table.startsWith('chatgpt_')){
   if(this.value){const keys=Object.keys(this.value);keys.forEach(k=>assert(/^[a-z_]+$/.test(k)));rows=(await pg.query(`insert into ${tableName(this.table)} (${keys.join(',')}) values (${keys.map((_,i)=>'$'+(i+1)).join(',')}) returning *`,keys.map(k=>this.value[k]))).rows;}
   else rows=(await pg.query('select * from '+tableName(this.table))).rows;
   if(this.table==='chatgpt_tokens')for(const row of rows)row.grant=(await pg.query('select * from public.chatgpt_grants where id=$1',[row.grant_id])).rows[0];
  }else {ownerReads.push(this.table);rows=structuredClone(data[this.table]||[]);}
  rows=JSON.parse(JSON.stringify(rows));
  rows=rows.filter(row=>this.filters.every(([key,test])=>test(key.split('.').reduce((v,k)=>v?.[k],row))));
  if(this.sort){const [k,asc]=this.sort;rows.sort((a,b)=>String(a[k]??'').localeCompare(String(b[k]??''))*(asc?1:-1));}
  const count=rows.length;rows=rows.slice(0,this.n);return {data:this.opts?.head?null:this.single?(rows[0]||null):rows,error:null,count};
 }catch(e){return {data:null,error:{message:e.message}};}}
 then(ok,no){return this.run().then(ok,no);}
}
const practiceReads=[];let sharePractice=false,practiceUnavailable=false;
const practiceSummary=args=>({source:'self_report',period:{start:args.p_days===7?'2026-11-04':'2026-10-14',end:'2026-11-10',timezone:'Europe/Lisbon',days:args.p_days},
 coverage:{total_habits:2,observed_habits:1,answered:3,delivered:5,unanswered:1,pending:1},
 counts:{done:1,missed:1,partial:1,skipped:0,unanswered:1,pending:1,answered:3},
 habits:(args.p_habits??['Draw ten minutes']).map(ref=>({ref,done:1,missed:1,partial:1,days:['d'],day_counts:[{day:'2026-11-10',done:1,missed:1,partial:1,skipped:0,unanswered:0,pending:0}]}))});
const db={from:table=>new Query(table),auth:{getUser:async token=>token==='site-session-A-valid-credential'?{data:{user:{id:A,is_anonymous:false}},error:null}:{data:{user:null},error:{message:'bad'}}},rpc:async(name,args)=>{if(name==='chatgpt_tracking_period'){practiceReads.push(args);return practiceUnavailable?{data:null,error:{message:'fixture_unavailable'}}:{data:sharePractice?{available:true,summary:practiceSummary(args)}:{available:false,why:'not_enabled'},error:null};}try{const keys=Object.keys(args);assert(/^[a-z_]+$/.test(name));const result=await pg.query(`select public.${name}(${keys.map((k,i)=>k+'=> $'+(i+1)).join(',')}) as result`,keys.map(k=>args[k]));return {data:result.rows[0].result,error:null};}catch(e){return {data:null,error:{message:e.message}};}}};
const handler=createConnectorHandler(db,{publicOrigin:ORIGIN,enabled:true,allowedRedirectUris:[CALLBACK]});
async function send(path,{method='GET',body,site=false,token,form=false,headers={}}={}){
 const h=new Headers(headers);if(site){h.set('origin',ORIGIN);h.set('authorization','Bearer site-session-A-valid-credential');}if(token)h.set('authorization','Bearer '+token);
 if(body!==undefined)h.set('content-type',form?'application/x-www-form-urlencoded':'application/json');
 const r=await handler(new Request(BASE+path,{method,headers:h,body:body===undefined?undefined:form?new URLSearchParams(body):JSON.stringify(body)}));
 const text=await r.text();return {status:r.status,headers:r.headers,data:text?JSON.parse(text):null};
}
const verifier='dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',challenge='E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const mcpHeaders={accept:'application/json, text/event-stream','mcp-protocol-version':'2025-06-18'};
const tool=(token,name,args)=>send('/mcp',{method:'POST',token,headers:mcpHeaders,body:{jsonrpc:'2.0',id:3,method:'tools/call',params:{name,arguments:args}}});
try{
 await pg.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${A}'),('${B}');`);
 await pg.exec(await readFile(new URL('../../backend/supabase/migrations/20261101090000_chatgpt_connector.sql',import.meta.url),'utf8'));
 await pg.exec(await readFile(new URL('../../backend/supabase/migrations/20261104140000_chatgpt_ecosystem.sql',import.meta.url),'utf8'));
 const status=(await send('?action=status')).data;check(status.ready&&status.issuer===ORIGIN,'Ready only after migration and configuration, with canonical issuer');
 const disabled=createConnectorHandler(db,{publicOrigin:ORIGIN,enabled:true,allowedRedirectUris:[]});
 check((await (await disabled(new Request(BASE+'?action=status'))).json()).ready===false,'No guessed callback enables the connector');
 let r=await send('/oauth-resource');check(r.data.resource===RESOURCE&&r.data.scopes_supported[0]==='totehm:read','RFC9728 exact resource metadata');
 r=await send('/oauth-server');check(r.data.issuer===ORIGIN&&r.data.authorization_response_iss_parameter_supported===true,'Advertise RFC9207 issuer identification for the stable ChatGPT callback');
 r=await send('/mcp',{method:'POST',headers:mcpHeaders,body:{jsonrpc:'2.0',id:1,method:'initialize'}});check(r.status===401&&r.headers.get('www-authenticate').includes('oauth-protected-resource/mcp'),'MCP challenges unauthenticated callers');
 r=await send('/mcp',{method:'POST',token:'site-session-A-valid-credential',headers:mcpHeaders,body:{jsonrpc:'2.0',id:1,method:'tools/list'}});check(r.status===401,'A normal site session cannot authenticate MCP');
 r=await send('/register',{method:'POST',body:{redirect_uris:['https://evil.example/callback']}});check(r.status===400,'Reject untrusted registration callback');
 r=await send('/register',{method:'POST',body:{redirect_uris:[CALLBACK],client_name:'Fixture ChatGPT'}});check(r.status===201&&!r.data.client_secret,'DCR public client without secret');const cid=r.data.client_id;
 const query=new URLSearchParams({response_type:'code',client_id:cid,redirect_uri:CALLBACK,code_challenge:challenge,code_challenge_method:'S256',scope:'totehm:read',resource:RESOURCE,state:'fixed-fixture-state'});
 let redirect=await handler(new Request(BASE+'/authorize?'+query));check(redirect.status===302,'Start OAuth authorization');
 const consent=new URL(redirect.headers.get('location'));check(consent.pathname==='/chatgpt'&&!consent.searchParams.has('code'),'Only opaque request ID reaches consent UI');const rid=consent.searchParams.get('request_id');
 r=await send('?action=request&id='+rid);check(r.data.app_name==='Fixture ChatGPT'&&r.data.scopes[0]==='totehm:read','Consent loads authoritative request metadata');
 r=await send('?action=authorize',{method:'POST',body:{request_id:rid}});check(r.status===403,'No implicit consent without origin/session');
 r=await send('?action=authorize',{method:'POST',site:true,body:{request_id:rid}});check(r.status===200,'Explicit consent under site session');const granted=new URL(r.data.redirect_url),code=granted.searchParams.get('code');check(granted.origin+granted.pathname===CALLBACK&&granted.searchParams.get('state')==='fixed-fixture-state','Return code and exact state to registered callback');
 check(granted.searchParams.getAll('iss').length===1&&granted.searchParams.get('iss')===ORIGIN,'RFC9207 authorization response carries the exact advertised issuer');
 check((await send('?action=connection',{site:true})).data.connected===false,'Unredeemed consent is not called connected');
 check((await send('?action=connection',{token:'site-session-A-valid-credential'})).status===200,'Same-origin browser GET needs no Origin header, with verified session');
 check((await send('?action=connection',{token:'site-session-A-valid-credential',headers:{origin:'https://evil.example'}})).status===403,'Connection status rejects an explicitly untrusted Origin');
 check((await send('?action=revoke',{method:'POST',token:'site-session-A-valid-credential',body:{}})).status===403,'Session-bearing mutations still require the trusted Origin');
 const exchange={grant_type:'authorization_code',client_id:cid,redirect_uri:CALLBACK,resource:RESOURCE,code_verifier:verifier,code};
 r=await send('/token',{method:'POST',form:true,body:{...exchange,code_verifier:'X'.repeat(43)}});check(r.data.error==='invalid_grant','Wrong PKCE cannot redeem code');
 r=await send('/token',{method:'POST',form:true,body:exchange});check(r.status===200&&r.data.access_token.startsWith('th_access_'),'Exchange creates isolated opaque access token');let access=r.data.access_token,refresh=r.data.refresh_token;
 check(r.data.scope==='totehm:read'&&!access.includes('.'),'No general JWT/Supabase session is exposed');
 check((await send('?action=connection',{site:true})).data.connected===true,'Connection confirmed only after token exchange');
 r=await send('/mcp',{method:'POST',token:access,headers:mcpHeaders,body:{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18'}}});check(r.data.result.protocolVersion==='2025-06-18','MCP initialize negotiates supported protocol');
 r=await send('/mcp',{method:'POST',token:access,headers:mcpHeaders,body:{jsonrpc:'2.0',method:'notifications/initialized'}});check(r.status===202,'MCP notifications acknowledged without JSON-RPC response');
 r=await send('/mcp',{method:'POST',token:access,headers:mcpHeaders,body:{jsonrpc:'2.0',id:2,method:'tools/list'}});check(r.data.result.tools.length===12&&r.data.result.tools.every(t=>t.annotations.readOnlyHint)&&r.data.result.tools.some(t=>t.name==='get_my_activity')&&r.data.result.tools.some(t=>t.name==='find_spot'),'Twelve read-only tools (get_my_activity for My Chapter, 05/12 find_spot), no publish/write tools');
 r=await tool(access,'get_context',{query:'draw',purpose:'action',limit:6});const context=r.data.result.structuredContent;check(context.items.some(x=>x.text==='Draw ten minutes'),'Tool returns the authenticated owner’s Habit');check(context.edges.some(x=>x.relation==='serves'),'Tool preserves recorded relationship provenance');check(!JSON.stringify(context).includes('Private other member'),'No other member data returned');
 check(new URL(context.items[0].url).hash.includes('element=habit'),'MCP results link the exact original element');
 check(context.items.some(i=>i.kind==='objective'&&i.ref===O&&i.target_at==='2099-01-01T00:00:00Z'),'A dated native why is returned in the objective view');
 check(!ownerReads.some(t=>['visions','wisdom','story_objectives','repulsion_teachings','teaching_objectives'].includes(t))&&ownerReads.includes('objective_visions'),'Owner context reads native sources (the ladder link objective_visions included) without retired bridge tables');
 check(practiceReads.length===0,'Ordinary context does not read practice history automatically');
 const mediaID='44444444-4444-4444-8444-444444444444',spotID='55555555-5555-4555-8555-555555555555';
 data.element_media=[{user_id:A,id:mediaID,kind:'h',ref:'Draw ten minutes',mime:'image/png',name:'My sketch reference',bytes:123,created_at:'2026-11-01',removed_at:null,path:'NEVER_PRIVATE_STORAGE_PATH'},
  {user_id:B,id:spotID,kind:'h',ref:'Draw ten minutes',mime:'image/png',name:'NEVER_OTHER_OWNER',removed_at:null}];
 data.spot_plans=[{user_id:A,spot_id:spotID,habit:'Draw ten minutes',starts_at:'2099-01-01T10:00:00Z',duration_min:60,format:'spot',status:'published',place:'My studio',city:'Lisbon',mode:'silent',comment:'Bring my sketchbook',intentions:['express'],lat:38.7123,lng:-9.1234},
  {user_id:A,spot_id:O,habit:'Draw ten minutes',starts_at:'2099-01-01T10:00:00Z',duration_min:60,format:'space',status:'published',place:'NEVER_OLD_SPACE'},
  {user_id:B,spot_id:mediaID,habit:'Draw ten minutes',starts_at:'2099-01-01T10:00:00Z',duration_min:60,format:'spot',status:'published',place:'NEVER_OTHER_PLACE'}];
 const readsBeforeResources=ownerReads.filter(t=>t==='element_media'||t==='spot_plans').length;
 await tool(access,'get_context',{query:'draw',purpose:'action',include_resources:false});
 check(ownerReads.filter(t=>t==='element_media'||t==='spot_plans').length===readsBeforeResources,'False resources flag performs no attachment or venue reads');
 for(const invalid of ['true',null,1]){
  r=await tool(access,'get_context',{query:'draw',purpose:'action',include_resources:invalid});
  check(r.data.error?.code===-32602,'Malformed resource flag is rejected before retrieval');
 }
 check(ownerReads.filter(t=>t==='element_media'||t==='spot_plans').length===readsBeforeResources,'Invalid resource flags do not cause private resource reads');
 const readsBeforeResourcePractice=practiceReads.length;
 r=await tool(access,'get_context',{query:'draw',purpose:'action',include_resources:true});
 const enriched=r.data.result.structuredContent,resources=enriched.resources;
 check(resources.metadata_only&&resources.scope==='selected_elements'&&resources.elements.length<=3,'Context resources are explicit and bounded to selected elements');
 const attachment=resources.elements.find(e=>e.element.kind==='habit');
 check(attachment.media.items[0].name==='My sketch reference'&&attachment.media.items[0].url===enriched.items.find(i=>i.kind==='habit').url,'An illustrative attachment opens its exact personal original element');
 check(attachment.spots.future.items.length===1&&attachment.spots.future.items[0].place==='My studio'&&attachment.spots.future.items[0].comment==='Bring my sketchbook','Selected Habit includes only its published spots with useful saved context');
 check(!JSON.stringify(resources).includes('NEVER_')&&!JSON.stringify(resources).includes('38.7123')&&!JSON.stringify(resources).includes('-9.1234'),'Bundle excludes another owner, old spaces, storage paths and coordinates');
 check(practiceReads.length===readsBeforeResourcePractice,'Reading media and spots never opts into practice sharing');
 check(JSON.stringify(enriched.items)===JSON.stringify(context.items)&&JSON.stringify(enriched.edges)===JSON.stringify(context.edges),'Adding resources preserves personal choices, ordering and graph relationships');
 r=await tool(access,'read_element',{kind:'habit',ref:'Draw ten minutes',include_resources:true});
 check(r.data.result.structuredContent.resources.elements[0].media.items[0].content_shared===false,'An exact read can deepen its attachments without image contents');
 data.element_media=[];data.spot_plans=[];

 r=await tool(access,'get_context',{query:'my practice',purpose:'action',search_terms:[],include_tracking:true});
 check(r.data.result.structuredContent.practice.why==='not_enabled','An existing grant is not a separate sharing choice');
 check(practiceReads[0].p_days===28&&practiceReads[0].p_habits.length===1&&practiceReads[0].p_habits[0]==='Draw ten minutes'&&!('p_user' in practiceReads[0]),'Practice is selected from personal context and bound to the verified grant, not a tool-supplied user');
 sharePractice=true;
 r=await tool(access,'read_element',{kind:'habit',ref:'Draw ten minutes',include_tracking:true});
 check(r.data.result.structuredContent.practice.available,'Explicitly requested practice can accompany the exact personal element');
 check(r.data.result.structuredContent.practice.summary.period.days===28,'Default practice window remains explicit in the returned evidence');
 r=await tool(access,'get_context',{query:'draw',purpose:'action',limit:6,include_tracking:true,tracking_days:7});
 const contextualPractice=r.data.result.structuredContent;
 check(JSON.stringify(contextualPractice.items)===JSON.stringify(context.items)&&JSON.stringify(contextualPractice.edges)===JSON.stringify(context.edges),'Practice augments the saved personal graph without rewriting ranks, choices, recorded links or original URLs');

 r=await tool(access,'get_context',{query:'Review my week',purpose:'explicit',review:true,include_tracking:true,tracking_days:7});
 const weekly=r.data.result.structuredContent.practice.summary;
 check(practiceReads.at(-1).p_days===7&&practiceReads.at(-1).p_habits===null,'Only an explicit overall review requests the full personal reporting window');
 check(weekly.period.days===7&&weekly.period.timezone==='Europe/Lisbon'&&weekly.period.start==='2026-11-04','Period and timezone from the common summary reach Higher without reinterpretation');
 check(weekly.coverage.answered===3&&weekly.coverage.delivered===5&&weekly.counts.pending===1&&weekly.counts.unanswered===1,'Coverage, open questions and unknown observations remain distinct from completion');
 check(weekly.habits[0].day_counts[0].done===1&&weekly.habits[0].day_counts[0].missed===1&&weekly.counts.partial===1,'Same-day occurrences and historic partial reports are preserved, not flattened into binary success');
 r=await tool(access,'read_element',{kind:'habit',ref:'Draw ten minutes',include_tracking:true,tracking_days:7});
 check(practiceReads.at(-1).p_days===7&&practiceReads.at(-1).p_habits.length===1&&practiceReads.at(-1).p_habits[0]==='Draw ten minutes','Exact element practice keeps both the chosen period and the selected original reference');
 const readsBeforeDisabled=practiceReads.length;
 await tool(access,'get_context',{query:'draw',purpose:'action',include_tracking:false,tracking_days:7});
 await tool(access,'read_element',{kind:'habit',ref:'Draw ten minutes',tracking_days:7});
 check(practiceReads.length===readsBeforeDisabled,'Choosing a period never silently enables history retrieval');
 for(const tracking_days of [0,1,14,90,'7',null,7.5]){
  const before=practiceReads.length;
  r=await tool(access,'get_context',{query:'practice',purpose:'action',include_tracking:true,tracking_days});
  check(r.data.error?.code===-32602&&practiceReads.length===before,'Invalid reporting windows fail before practice is read');
 }
 const readsBeforeForeign=practiceReads.length;
 r=await tool(access,'read_member_element',{member:B,kind:'habit',ref:'Private other member habit',include_tracking:true,tracking_days:7});
 check(r.data.error?.code===-32602&&practiceReads.length===readsBeforeForeign,'Member-element tools cannot accept tracking flags or read another member’s practice');
 practiceUnavailable=true;
 r=await tool(access,'read_element',{kind:'habit',ref:'Draw ten minutes',include_tracking:true,tracking_days:7});
 check(r.data.result.structuredContent.practice.available===false&&r.data.result.structuredContent.practice.why==='temporarily_unavailable','Unavailable evidence stays unavailable rather than becoming an invented empty or missed history');
 practiceUnavailable=false;
 sharePractice=false;
 r=await tool(access,'read_element',{kind:'habit',ref:'Draw ten minutes',include_tracking:true,tracking_days:7});
 check(r.data.result.structuredContent.practice.why==='not_enabled','Turning sharing off immediately blocks the new reporting-window path');
 sharePractice=true;

 r=await tool(access,'get_context',{query:'practice',purpose:'action',include_tracking:'yes'});
 check(r.data.error?.code===-32602,'Practice retrieval rejects malformed sharing flags');
 sharePractice=false;

 r=await tool(access,'get_context',{query:'Review my system',purpose:'explicit',review:true});
 check(r.data.result.structuredContent.review.complete,'Explicit system review is available through the existing personal tool');
 r=await tool(access,'get_context',{query:'another option',purpose:'action',search_terms:[],exclude:[{kind:'habit',ref:'Draw ten minutes'}],kinds:['habit']});
 check(r.data.result.structuredContent.items.length===0,'Declined starting elements are not silently recommended again');
 data.stories=[{user_id:A,id:O,text:'My experience. '.repeat(50)+'The decisive ending.'}];
 r=await tool(access,'read_element',{kind:'story',ref:O});
 check(r.data.result.structuredContent.items[0].text.endsWith('The decisive ending.'),'HTTP exact read preserves a long narrative ending');
 check(r.data.result.structuredContent.items[0].kind==='story'&&new URL(r.data.result.structuredContent.items[0].url).hash.includes('element=story'),'Native narrative results and source links use story');
 r=await tool(access,'read_element',{kind:'wisdom',ref:O});
 check(r.data.result.structuredContent.items[0].kind==='story'&&r.data.result.structuredContent.items[0].text.endsWith('The decisive ending.'),'A legacy incoming narrative kind is normalized to the native story response');
 const longHabit='h'.repeat(3999)+'🌍習慣 '.repeat(300)+'An exact final detail.';
 data.totehms[0].habits.push({t:longHabit,is:['focus'],f:'daily'});
 let longRestored='',longOffset=0;
 do{
  r=await tool(access,'read_element',{kind:'habit',ref:longHabit,text_offset:longOffset});
  const item=r.data.result.structuredContent.items[0];
  check(item.ref===longHabit&&item.text.isWellFormed()&&item.text.length<=4000,'HTTP accepts an exact long Unicode Habit and returns intact bounded pages');
  check(new URLSearchParams(new URL(item.url).hash.slice(1)).get('ref')===longHabit,'HTTP source URLs retain the exact long original reference');
  longRestored+=item.text;longOffset=item.next_text_offset;
 }while(longOffset!==undefined);
 check(longRestored===longHabit,'HTTP pagination reconstructs the long Habit without losing emoji or its ending');
 r=await tool(access,'read_element',{kind:'objective',ref:longHabit});
 check(r.data.error?.code===-32602,'A long Habit cannot masquerade as an objective UUID');
 r=await tool(access,'read_element',{kind:'habit',ref:longHabit,text_offset:4000});
 check(r.data.error?.code===-32602,'An offset splitting an emoji is rejected, not returned as malformed Unicode');
 const readsBeforeOversized=practiceReads.length;
 r=await tool(access,'read_element',{kind:'habit',ref:'x'.repeat(17000),include_tracking:true});
 check(r.status===400&&r.data.error?.code===-32600&&practiceReads.length===readsBeforeOversized,'The existing global HTTP body bound stays enforced before any practice read');
 data.totehms[0].habits.pop();

 for(const invalid of [{text_offset:-1},{text_offset:'4000'},{text_offset:64001}]){
  r=await tool(access,'read_element',{kind:'story',ref:O,...invalid});check(r.data.error?.code===-32602,'Invalid continuation offsets are rejected');
 }
 r=await tool(access,'get_context',{query:'review',purpose:'action',review:true});check(r.data.error?.code===-32602,'A review must be explicitly requested as inspection');
 r=await tool(access,'list_club_spots',{period:'future',intentions:['productive']});check(r.data.error?.code===-32602,'Unknown Club intentions cannot become a broader filter');
 for(const invalid of [{mode:'anywhere'},{habit_match:'similar'},{habit_match:'approximate',habit_ref:'Draw'},{habit_match:'similar',habit_ref:'x'.repeat(201)}]){
  r=await tool(access,'list_club_spots',{period:'future',...invalid});
  check(r.data.error?.code===-32602,'Invalid Club mode or Habit match is refused before reading');
 }
 data.intention_music=[{user_id:A,intention:'express',title:'Jazz',url:'https://example.test/playlist?lang=ja',active:true},{user_id:B,intention:'express',title:'Private other member',url:'https://example.test/private',active:true}];
 r=await tool(access,'get_context',{query:'創作したい',purpose:'action',intentions:['express'],kinds:['habit'],search_terms:[],include_sound:true});
 check(r.data.result.structuredContent.selection==='intentions','Canonical intention retrieves owner records across query languages');
 check(r.data.result.structuredContent.sounds.items.length===1&&r.data.result.structuredContent.sounds.items[0].url==='https://example.test/playlist?lang=ja','Context sound includes only the owner’s exact saved playlist');
 for(const invalid of [{intentions:['productive']},{intentions:'express'},{kinds:['unknown']},{search_terms:['']},{include_sound:'true'}]){
  r=await tool(access,'get_context',{query:'x',purpose:'action',...invalid});
  check(r.data.error?.code===-32602,'Malformed multilingual filters return invalid arguments');
 }
 const gid=(await pg.query('select grant_id from public.chatgpt_tokens where token_hash=$1',[await hashOpaque(access)])).rows[0].grant_id;
 await pg.query('delete from public.chatgpt_ecosystem_consents where grant_id=$1',[gid]);
 const legacy=await send('/mcp',{method:'POST',token:access,headers:mcpHeaders,body:{jsonrpc:'2.0',id:2,method:'tools/list'}});
 check(legacy.data.result.tools.length===7&&legacy.data.result.tools.some(t=>t.name==='get_my_activity')&&legacy.data.result.tools.some(t=>t.name==='find_spot'),'Old grants retain only owner tools (get_my_activity and find_spot included; its Club part needs the ecosystem consent)');
 const denied=await tool(access,'get_ecosystem_context',{query:'draw',purpose:'action'});
 check(denied.data.result.isError&&denied.data.result.content[0].text.includes('Reconnect'),'Broader access requires explicit renewed consent');
 await pg.query('insert into public.chatgpt_ecosystem_consents(grant_id,version) values ($1,1)',[gid]);
 r=await tool(access,'get_context',{query:'draw',purpose:'action',user_id:B});check(r.data.error.code===-32602,'User ID supplied in arguments rejected');
 r=await tool(access,'publish_spot',{});check(r.data.error.code===-32602,'No undeclared write tool');
 r=await send('/mcp',{method:'POST',token:access,headers:{...mcpHeaders,origin:'https://evil.example'},body:{jsonrpc:'2.0',id:1,method:'tools/list'}});check(r.status===403,'Untrusted browser Origin rejected');
 r=await send('/token',{method:'POST',form:true,body:{grant_type:'refresh_token',client_id:cid,resource:RESOURCE,refresh_token:refresh}});check(r.status===200&&r.data.refresh_token!==refresh,'Refresh token rotated');const nextAccess=r.data.access_token,nextRefresh=r.data.refresh_token;
 r=await send('/token',{method:'POST',form:true,body:{grant_type:'refresh_token',client_id:cid,resource:RESOURCE,refresh_token:refresh}});check(r.data.error==='invalid_grant','Refresh replay rejected and grant revoked');
 r=await tool(nextAccess,'get_context',{query:'draw',purpose:'action'});check(r.status===401,'Refresh replay invalidates the token family');
 const resourceReadsBeforeRevoked=ownerReads.length;
 r=await tool(nextAccess,'get_context',{query:'draw',purpose:'action',include_resources:true});
 check(r.status===401&&ownerReads.length===resourceReadsBeforeRevoked,'Revocation blocks resource retrieval before owner table reads');
 const readsBeforeRevoked=practiceReads.length;
 r=await tool(nextAccess,'get_context',{query:'my week',purpose:'explicit',review:true,include_tracking:true,tracking_days:7});
 check(r.status===401&&practiceReads.length===readsBeforeRevoked,'Revocation blocks period-based practice before any history RPC');

 check((await send('?action=connection',{site:true})).data.connected===false,'Revoked grant no longer appears connected');
 const stored=await pg.query('select token_hash from public.chatgpt_tokens');check(stored.rows.every(x=>/^[a-f0-9]{64}$/.test(x.token_hash))&&!JSON.stringify(stored.rows).includes(nextRefresh),'Only hashes stored');
 // A second grant exercises RFC7009 revoke separately from browser-session revoke.
 redirect=await handler(new Request(BASE+'/authorize?'+query));const rid2=new URL(redirect.headers.get('location')).searchParams.get('request_id');
 const grant2=await send('?action=authorize',{method:'POST',site:true,body:{request_id:rid2}});const code2=new URL(grant2.data.redirect_url).searchParams.get('code');
 const pair2=await send('/token',{method:'POST',form:true,body:{...exchange,code:code2}});
 r=await send('/revoke',{method:'POST',form:true,body:{client_id:cid,token:pair2.data.refresh_token}});check(r.status===200,'RFC7009 token revocation supported');
 r=await tool(pair2.data.access_token,'get_context',{query:'draw',purpose:'action'});check(r.status===401,'RFC7009 revoke immediately blocks access');
 r=await send('/token',{method:'POST',form:true,body:exchange});check(r.data.error==='invalid_grant','Authorization code replay rejected');
 console.log(checks+' HTTP/OAuth/MCP integration checks passed');
}finally{await pg.close();}
