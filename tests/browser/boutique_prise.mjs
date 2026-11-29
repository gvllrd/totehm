// La capture lancée depuis Higher reprend les formulaires COM et conserve le mode et la prise au retour.
import {launch,page,ok} from './harness.mjs';
const browser=await launch();const origin='https://www.totehm.com';
const UID='11111111-1111-4111-8111-111111111111';
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const STEPS=[{t:'Run the hill',t0:'Run the hill',is:['fight'],f:'every_morning'},{t:'Call mum',t0:'Call mum',is:['love']}];
const VILLES={cities:[['Porto',41.15,-8.61,1,'PT'],['Lisbon',38.72,-9.14,1,'PT']]};
const MOMENT=new RegExp('^moments/'+UID+'/[0-9a-f-]{36}\\.(jpg|mp4|webm|mov)$');
/* 14/11 — les niveaux de box entrent dans le questionnaire (le PLAFOND d'un spot) : « Run the hill » est
   ouverte aux abonnés, « Call mum » reste privée. `box_audience_set` l'ouvre, sur confirmation. */
let AUD_BOX={'Run the hill':'subscribers'};
const RPC={my_landing:{signed_in:true,pseudo:'wahigher'},
  my_box_audiences:()=>({ok:true,h:Object.assign({},AUD_BOX),t:{},r:{},w:{},v:{}}),
  box_audience_set:b=>{ AUD_BOX[b.p_id]=b.p_audience; return {ok:true,kind:b.p_kind,audience:b.p_audience}; },
  my_totehm:{signed_in:true,objectives:[],repulsions:[],stories:[],visions:[]},
  habit_spaces:{ok:true,mine:true,habits:[]},
  club_spots_of:b=>({ok:true,period:b.p_period,items:[],total:0,has_more:false,next_offset:0,as_of:'2026-10-27T10:00:00Z'}),
  spot_rules:{clip_seconds:33,clip_max_bytes:48000000,duration_min:5,duration_max:720,horizon_days:90},
  spot_create_audience:b=>MOMENT.test('moments/'+b.p_video)?{ok:true,id:'sp9',audience:b.p_audience}:{ok:false,why:'video'},
  spot_schedule_audience:b=>({ok:true,id:'sp10',state:'will',audience:b.p_audience}),
  spot_video_attach:{ok:true}, spot_box_set:{ok:true,objectives:false,repulsions:false,hidden:0}};
try{
 for(const source of ['media','spot']){
  const {pg,ctx}=await page(browser,{dir:'com',origin,rpc:{...RPC,
    element_media_add:{ok:true,id:'em5'},element_media_list:{ok:true,items:[]}},
    tables:{profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:STEPS,vis:'private'}]},
    network:u=>u.host==='www.higher.boutique'?{status:200,contentType:'text/html',body:'<title>Higher</title>'}:null});
  await pg.route('**/cities.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(VILLES)}));
  await pg.goto(origin+'/totehm?boutique='+source+'&mode=luxury');
  const panel=pg.locator(source==='media'?'#lv-sh-sf':'#rdr-new');
  const importPhoto=panel.locator('[data-capk=file]');
  await importPhoto.waitFor({timeout:12000});
  ok(await panel.locator('[data-capk=video]').isHidden()&&await panel.locator('[data-ns=skip]').count()===0,'la prise '+source+' de la boutique demande une photo');
  const fc=pg.waitForEvent('filechooser');
  await importPhoto.click();
  const input=await fc;
  ok(await input.element().getAttribute('accept')==='image/*','le sélecteur système filtre les photos');
  await input.setFiles({name:'test.png',mimeType:'image/png',buffer:PNG});
  if(source==='media'){
    await panel.locator('[data-sf="vue"][data-v="habits"]').waitFor({state:'attached'});
    await panel.locator('[data-sf="grind"]').click();
    await panel.locator('[data-sf="vue"][data-v="habits"]').click();
    await panel.locator('.sfb').filter({hasText:'Run the hill'}).click();
    await panel.locator('[data-sf="aj-save"]').click();
  }else{
    await panel.locator('[data-ns="media-next"]').click();
    await panel.locator('.sfb').filter({hasText:'Run the hill'}).click();
    await panel.locator('[data-ns="quand"][data-v="now"]').click();
    await panel.locator('.ns-tag').filter({hasText:'Lisbon'}).waitFor({timeout:10000});
    await panel.locator('[data-ns="continue"]').click();
    await panel.locator('[data-ns="aud"][data-v="figher"]').click();
    await panel.locator('[data-ns="continue"]').click();
    await panel.locator('[data-ns="mode"][data-v="social"]').click();
    await panel.locator('[data-ns="dur"][data-v="60"]').click();
    await panel.locator('[data-ns="go"]').click();
  }
  await pg.waitForURL('https://www.higher.boutique/?view='+source+'&mode=luxury&shot='+(source==='media'?'em5':'sp9'));
  ok(true,source+' · le formulaire retourne à Higher avec le mode et l’identifiant de la prise');
  await ctx.close();
 }
}finally{await browser.close();}
