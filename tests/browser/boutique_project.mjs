import { launch, page, ok, USER } from './harness.mjs';

const origin='https://www.higher.boutique', checkout='https://checkout.stripe.test/project';
const out=process.argv[2];
const image={name:'photo.png',mimeType:'image/png',buffer:Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')};
const photoId='70a7e16d-e86d-49a3-b47a-97c973061ffd';
const photo={id:photoId,kind:'w',ref:'w1',path:USER.id+'/photo.jpg',txt:'Morning light'};
const story={id:'w1',text:'Slow is smooth',is:['focus']};
const rpc={
  my_totehm:{stories:[story]},my_media_shots:[photo],my_spot_shots:[],
  my_box_matter:{text:story.text,view:'stories',is:story.is,matter:{stories:[{text:'Start before dawn'}]}},
  my_box_shots:[{kind:'media',id:photo.id,bucket:'element-media',path:photo.path,txt:photo.txt}],
  totehm_complete:{any:false},my_streetwear_test_mode:true,name_available:true,
  luxury_access:{signed_in:true,thp:true,open:true,price_cents:77000,currency:'eur',quotes:[],admin:false,test_mode:true},
};
const tables={
  profiles:[{pseudo:'Wah'}],
  totehm_cloth_support:[{id:'s1',title:'Higher Champion Sweatshirt',max_pieces:177,claimed:0,price:170,active:true,position:1,
    image_url:'https://files.test/champion.png',printful_variant_map:{M:{sync_variant_id:2}}}],
  artistic_styles:[{id:'st1',name:'Ink Realism',active:true,status:'active',position:1,remaining_capacity:7}],
};
const network=(u,req)=>{
  if(u.href===checkout)return {status:200,contentType:'text/html',body:'<title>Test checkout</title>'};
  if(u.hostname==='files.test'||u.pathname.startsWith('/storage/v1/object/sign/')&&req.method()==='GET')
    return {status:200,contentType:image.mimeType,body:image.buffer};
  return null;
};
async function next(pg,stage,diagnostic){
  await pg.click(['order','pay'].includes(stage)?'#st-next':'.atelier-dir[data-atelier-go="'+stage+'"]');
  await pg.waitForFunction(([d,s])=>window[d]().stage===s,[diagnostic,stage]);
}
async function name(pg){
  await pg.fill('#nm-input','softlight');
  await pg.waitForFunction(()=>/available/.test(document.querySelector('#nm-note,#name-note').textContent));
}
const browser=await launch();
try{
  let sent;
  const {pg,log,ctx}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'create-checkout':b=>{sent=b;return {url:checkout};}}});
  await pg.goto(origin+'/?view=box&mode=streetwear');
  await pg.getByRole('button',{name:'Unfold my TOTEHM'}).tap();
  await pg.getByRole('button',{name:'My story',exact:true}).tap();
  await pg.locator('#bv-list .bv-bx').tap();
  const picker=pg.locator('#bv-project');
  await picker.getByRole('button',{name:'Start before dawn'}).tap();
  if(out)await pg.screenshot({path:out+'/higher_project_box.png'});
  ok(await picker.locator('.bp-box').locator('.bp-image').count()===0, '↑ la box affiche ses sous-boxes et la photo a son étape');
  await picker.getByRole('button',{name:'Next · Photos'}).tap();
  await picker.getByRole('button',{name:'Morning light'}).tap();
  await picker.getByRole('button',{name:'+ Photo'}).tap();
  await picker.locator('[data-bp-input="library"]').setInputFiles(image);
  await picker.getByRole('button',{name:'Project photo'}).waitFor();
  ok(log.upload.some(x=>x.path.startsWith('element-media/'+USER.id+'/higher-projects/'))
    && !log.rpc.some(x=>/element_media_add|spot_create/.test(x.name)), 'l’ajout Higher produit une photo de projet');
  await picker.getByRole('button',{name:'Continue to Streetwear'}).tap();
  await pg.waitForURL(/streetwear\?project=/);
  await next(pg,'cloth','__totehm_cloth');
  await pg.click('#cl-sizes .sz[data-s="M"]');
  await next(pg,'style','__totehm_cloth');
  await pg.locator('#st-rail .st-card').click();
  await next(pg,'element','__totehm_cloth');
  const review=pg.locator('#project-review');
  ok(await review.getByRole('button',{name:'Start before dawn'}).getAttribute('aria-pressed')==='true'
    && await review.getByRole('button',{name:'Photos · 2'}).isVisible(), 'Streetwear reprend les sous-boxes et les photos');
  await review.getByRole('button',{name:'Photos · 2'}).click();
  await review.getByRole('button',{name:'Morning light'}).click();
  await next(pg,'name','__totehm_cloth');
  await name(pg);
  await next(pg,'order','__totehm_cloth');
  await pg.click('#od-go');
  await pg.waitForURL(checkout);
  ok(sent.box.kind==='story'&&sent.project.source==='box'&&sent.project.uploads.length===1
    && sent.pick.shots[0]===sent.project.uploads[0].id&&sent.pick.matter[0].text==='Start before dawn',
    'Streetwear transmet la sélection révisée au paiement');
  await ctx.close();

  let media;
  const left=await page(browser,{dir:'boutique',origin,rpc,tables,network,
    functions:{'create-checkout':b=>{media=b;return {url:checkout};}}});
  const street=left.pg;
  await street.goto(origin+'/?view=media&mode=streetwear');
  await street.locator('#bv-list .sh-t').click();
  const compose=street.locator('#bv-project');
  await compose.getByRole('button',{name:'Include the box'}).click();
  await compose.getByRole('button',{name:'Start before dawn'}).click();
  await compose.getByRole('button',{name:'Include the box'}).click();
  await compose.getByRole('button',{name:'Continue to Streetwear'}).click();
  await street.waitForURL(/streetwear\?project=/);
  await next(street,'cloth','__totehm_cloth');
  await street.click('#cl-sizes .sz[data-s="M"]');
  await next(street,'style','__totehm_cloth');
  await street.locator('#st-rail .st-card').click();
  await next(street,'element','__totehm_cloth');
  ok(await street.locator('#project-review .bp-hero').isVisible()
    && await street.locator('#project-review .bp-box').count()===0, '← la photo seule arrive au premier plan');
  await next(street,'name','__totehm_cloth');
  await name(street);
  await next(street,'order','__totehm_cloth');
  await street.click('#od-go');
  await street.waitForURL(checkout);
  ok(media.box===null&&media.project.source==='media'&&media.project.primary.id===photoId&&media.pick.matter.length===0&&media.public===false,
    'Streetwear accepte la photo seule et exclut la box et ses sous-boxes');
  await left.ctx.close();

  let quote;
  const right=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'luxury-quote':b=>{if(b.action==='request'){quote=b;return {ok:true,id:'q1'};}return {};},'luxury-checkout':()=>({url:checkout})}});
  const luxe=right.pg;
  await luxe.goto(origin+'/?view=spot&mode=luxury');
  await luxe.click('#bv-add');
  const spot=luxe.locator('#bv-project');
  await spot.locator('[data-bp-input="camera"]').setInputFiles(image);
  await spot.locator('[data-bp-place]').waitFor();
  await luxe.waitForFunction(()=>document.querySelector('#bv-project .bp-hero img')?.naturalWidth>0);
  ok(await spot.getByRole('button',{name:'Continue to Luxury'}).isDisabled(),'→ le lieu se choisit dans Higher avec la photo du spot');
  await spot.locator('[data-bp-place]').fill('Lisbon');
  if(out)await luxe.screenshot({path:out+'/higher_project_spot.png'});
  await spot.getByRole('button',{name:'Continue to Luxury'}).click();
  await luxe.waitForURL(/luxury\?project=/);
  await next(luxe,'piece','__totehm_luxury');
  await luxe.setInputFiles('#ph-file',image);
  await luxe.click('#br-chips .chip:nth-child(1)');
  await luxe.fill('#product','Birkin 30');
  await luxe.fill('#city','Lisbon');
  await next(luxe,'style','__totehm_luxury');
  await luxe.locator('#st-rail .st-card').click();
  await next(luxe,'element','__totehm_luxury');
  ok(await luxe.locator('#project-review .bp-image.is-spot').isVisible()
    && await luxe.locator('#project-review [data-bp-place]').inputValue()==='Lisbon','Luxury reprend la photo ronde et le lieu');
  await next(luxe,'style','__totehm_luxury');
  await luxe.click('#bg-chips .chip:nth-child(2)');
  await next(luxe,'name','__totehm_luxury');
  await name(luxe);
  await next(luxe,'pay','__totehm_luxury');
  await luxe.check('#terms');
  await luxe.click('#ask');
  await luxe.waitForURL(checkout);
  ok(quote.box===null&&quote.public===false&&quote.project.primary.uploaded&&quote.project.primary.place==='Lisbon'
    && quote.photo.includes(USER.id)&&!quote.photo.includes(quote.project.primary.id),'Luxury transmet séparément la référence d’inspiration et la photo de la pièce');
  await right.ctx.close();
}finally{await browser.close();}
