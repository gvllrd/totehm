// higher.boutique — LA CONTINUITÉ, MESURÉE IMAGE PAR IMAGE (03/12/2026). Zéro réseau.
// Wah : « critère de réussite n° 1 : la FLUIDITÉ ». Depuis le 03/12 il n'y a plus de tour de page entre
// les écrans — il n'y a plus qu'UNE page. Ce banc mesure donc ce qui remplace le tour :
//   · le plan des vues GLISSE (une seule `transform`), il ne saute jamais ;
//   · le slogan Higher, l'ancre, ne bouge pas d'un pixel pendant le mouvement ;
//   · aucune image NOIRE, ni au passage d'une vue à l'autre, ni quand le chantier rend la main ;
//   · `tools/boutique_passage.*` ne tourne plus la page pour un écran de la boutique (il ne sert
//     plus qu'aux allers-retours avec totehm.com).
// LANCER : node boutique_passage.mjs [dossier des captures]
import { launch, page, ok, USER } from './harness.mjs';

const origin='https://www.higher.boutique';
const out=process.argv[2];
const image={name:'photo.png',mimeType:'image/png',buffer:Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')};
const photo={id:'70a7e16d-e86d-49a3-b47a-97c973061ffd',kind:'w',ref:'w1',path:USER.id+'/photo.jpg',txt:'Morning light'};
const story={id:'w1',text:'Slow is smooth',is:['focus']};
const rpc={
  my_totehm:{stories:[story]},my_media_shots:[photo],my_spot_shots:[],
  my_box_matter:{text:story.text,view:'stories',is:story.is,matter:{stories:[{text:'Start before dawn'}]}},
  my_box_shots:[{kind:'media',id:photo.id,bucket:'element-media',path:photo.path,txt:photo.txt}],
  totehm_complete:{any:true},my_streetwear_test_mode:true,name_available:true,
  luxury_access:{signed_in:true,thp:true,open:true,price_cents:77000,currency:'eur',quotes:[],admin:false,test_mode:true},
};
const tables={
  profiles:[{pseudo:'Wah'}],
  totehm_cloth_support:[{id:'s1',title:'Higher Champion Sweatshirt',max_pieces:177,claimed:0,price:170,active:true,position:1,
    image_url:'https://files.test/champion.png',printful_variant_map:{M:{sync_variant_id:2}}}],
  artistic_styles:[{id:'st1',name:'Ink Realism',active:true,status:'active',position:1,remaining_capacity:7}],
};
let lent=0;
const network=async(u,req)=>{
  if(lent&&u.pathname==='/rest/v1/totehm_cloth_support'){await new Promise(r=>setTimeout(r,lent));return null;}
  if(u.hostname==='files.test'||u.pathname.startsWith('/storage/v1/object/sign/')&&req.method()==='GET')
    return {status:200,contentType:image.mimeType,body:image.buffer};
  return null;
};
const passage=pg=>pg.evaluate(()=>window.__totehm_passage?.()||null);
async function filmer(ctx,pg){
  const cdp=await ctx.newCDPSession(pg),images=[];
  cdp.on('Page.screencastFrame',async f=>{images.push({t:f.metadata.timestamp*1000,data:f.data});
    try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(_){}});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,everyNthFrame:1});
  return {images,async stop(){await cdp.send('Page.stopScreencast').catch(()=>{});await cdp.detach().catch(()=>{});}};
}
/* Une image est NOIRE si aucun de ses pixels ne dépasse 64 sur 255. */
async function noires(browser,images){
  if(!images.length)return [];
  const p=await browser.newPage();
  const r=await p.evaluate(async lst=>{
    const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),res=[];
    for(const b64 of lst){
      const im=new Image();im.src='data:image/jpeg;base64,'+b64;await im.decode();
      c.width=im.naturalWidth;c.height=im.naturalHeight;g.drawImage(im,0,0);
      const d=g.getImageData(0,0,c.width,c.height).data;let max=0;
      for(let i=0;i<d.length;i+=4){const v=Math.max(d[i],d[i+1],d[i+2]);if(v>max){max=v;if(max>=64)break;}}
      res.push(max<64);
    }
    return res;
  },images.map(i=>i.data));
  await p.close();
  return r;
}
async function planche(browser,nom,images,t0){
  if(!out||!images.length)return;
  const p=await browser.newPage({viewport:{width:1240,height:800}});
  await p.setContent('<style>body{margin:12px;background:#222;color:#eee;font:12px monospace}.g{display:grid;grid-template-columns:repeat(8,1fr);gap:8px}'
    +'figure{margin:0}img{width:100%;display:block;border:1px solid #555}figcaption{text-align:center}</style><div class="g">'
    +images.map(i=>'<figure><img src="data:image/jpeg;base64,'+i.data+'"><figcaption>'+Math.round(i.t-t0)+' ms</figcaption></figure>').join('')+'</div>');
  await p.screenshot({path:out+'/passage_'+nom+'.png',fullPage:true});
  await p.close();
}
/* Le plan et l'ancre, relevés à CHAQUE image pendant 700 ms. */
const echantillonner=pg=>pg.evaluate(()=>{ window.__ech=[];
  const r=document.getElementById('tz-roll'), hi=document.getElementById('hi'), t0=performance.now();
  (function f(){ const m=new DOMMatrix(getComputedStyle(r).transform), q=hi.getBoundingClientRect();
    window.__ech.push([Math.round(m.m41),Math.round(m.m42),Math.round(q.x),Math.round(q.y)]);
    if(performance.now()-t0<700) requestAnimationFrame(f); })(); });
const releve=pg=>pg.evaluate(()=>window.__ech||[]);

const browser=await launch();
try{
  // ══ 1 · LE PLAN GLISSE, LE SLOGAN NE BOUGE PAS ══════════════════════════════════════════════════
  {
    const {pg,ctx,log}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true});
    await pg.goto(origin+'/?mode=totehmize');
    await pg.waitForFunction(()=>window.__totehm_boutique().tz.on);
    await pg.waitForTimeout(400);
    const film=await filmer(ctx,pg), t0=Date.now();
    await echantillonner(pg);
    await pg.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})));
    await pg.waitForTimeout(820);
    await film.stop();
    const e=await releve(pg), noir=await noires(browser,film.images);
    await planche(browser,'glisse',film.images,t0);
    const xs=e.map(p=>p[0]), pas=xs.slice(1).map((x,i)=>Math.abs(x-xs[i]));
    const etapes=new Set(xs).size, saut=Math.max(0,...pas);
    ok(e.length>20&&etapes>=8,'§6 · le plan GLISSE : '+etapes+' positions différentes en '+e.length+' images, jamais un saut sec');
    ok(saut<=130,'§6 · aucun saut : le plus grand pas d’une image à l’autre vaut '+saut+' px');
    ok(new Set(e.map(p=>p[2]+'/'+p[3])).size===1,'§0 · le slogan, l’ancre, ne bouge pas d’un pixel pendant le mouvement');
    ok(!noir.some(Boolean),'aucune image noire d’une vue à l’autre ('+film.images.length+' images)');
    ok(!log.errors.length,'aucune erreur de page ('+log.errors.slice(0,2).join(' | ')+')');
    await ctx.close();
  }

  // ══ 2 · LE CHANTIER REND LA MAIN SANS RECHARGER, SUR UN RÉSEAU LENT ═════════════════════════════
  {
    const {pg,ctx,log}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true});
    await pg.goto(origin+'/?view=box&mode=streetwear');
    await pg.waitForFunction(()=>window.__totehm_boutique&&window.__totehm_boutique().tz.on);
    await pg.click('#tz-totem');
    await pg.waitForFunction(()=>!document.getElementById('tz-papers').hidden);
    await pg.click('#bv-grind');
    await pg.waitForFunction(()=>document.getElementById('tz-papers').classList.contains('is-split'));
    await pg.getByRole('button',{name:'My story',exact:true}).click();
    await pg.waitForSelector('#tz-boxes .bv-bx');
    await pg.locator('#tz-boxes .bv-bx').click();
    const chantier=pg.locator('#tz-chantier');
    await chantier.locator('.bp-box').waitFor();
    await chantier.getByRole('button',{name:'Next · Photos'}).click();
    await chantier.getByRole('button',{name:'Morning light'}).click();
    await pg.waitForTimeout(400);
    lent=700;
    const avant=pg.url(), film=await filmer(ctx,pg), t0=Date.now();
    await chantier.getByRole('button',{name:'Continue to Streetwear'}).click();
    await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
    await pg.waitForTimeout(500);
    await film.stop(); lent=0;
    const noir=await noires(browser,film.images), d=await passage(pg);
    await planche(browser,'chantier',film.images,t0);
    ok(pg.url()===avant&&d&&d.tours===0,
      '§0 · le chantier rend la main AU LOSANGE : aucun rechargement, aucun tour de page '+JSON.stringify({url:pg.url().replace(origin,''),tours:d&&d.tours}));
    ok(!noir.some(Boolean),'réseau lent (700 ms sur les vêtements) : aucune image noire ('+film.images.length+' images)');
    ok(await pg.evaluate(()=>{const r=document.getElementById('hi').getBoundingClientRect();
        return r.width>0&&r.top<innerHeight&&r.bottom>0;}),'§0 · le slogan est encore là, la main rendue');
    ok(!log.errors.length,'aucune erreur de page ('+log.errors.slice(0,2).join(' | ')+')');
    await ctx.close();
  }

  // ══ 3 · UN SPOT REND LA MAIN DE LA MÊME FAÇON, EN HAND PAINTING ═════════════════════════════════
  {
    const {pg,ctx,log}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true});
    await pg.goto(origin+'/?view=spot&mode=luxury');
    await pg.click('#bv-add');
    const spot=pg.locator('#bv-project');
    await spot.locator('[data-bp-input="camera"]').setInputFiles(image);
    await spot.locator('[data-bp-place]').waitFor();
    await pg.waitForFunction(()=>document.querySelector('#bv-project .bp-hero img')?.naturalWidth>0);
    await spot.locator('[data-bp-place]').fill('Lisbon');
    await pg.waitForTimeout(400);
    const avant=pg.url(), film=await filmer(ctx,pg), t0=Date.now();
    await spot.getByRole('button',{name:'Continue to Hand Painting'}).click();
    await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
    await pg.waitForTimeout(500);
    await film.stop();
    const noir=await noires(browser,film.images), d=await passage(pg);
    await planche(browser,'spot',film.images,t0);
    ok(pg.url()===avant&&d.tours===0&&await pg.evaluate(()=>window.__totehm_boutique().tz.kind==='hand'),
      '→ le spot entre en Hand Painting sans quitter la page ni tourner la page');
    ok(!noir.some(Boolean),'aucune image noire pendant la reprise du spot ('+film.images.length+' images)');
    ok(!log.errors.length,'aucune erreur de page ('+log.errors.slice(0,2).join(' | ')+')');
    await ctx.close();
  }

  // ══ 4 · LE TOUR DE PAGE NE SERT PLUS QU'AUX ALLERS-RETOURS AVEC TOTEHM.COM ══════════════════════
  {
    const {pg,ctx}=await page(browser,{dir:'boutique',origin,rpc,tables,network});
    await pg.goto(origin+'/');
    await pg.waitForTimeout(400);
    await pg.evaluate(()=>{location.href='/?mode=luxury';});
    await pg.waitForURL(/mode=luxury|\/$/);
    await pg.waitForFunction(()=>window.__totehm_passage?.()?.annules>=1||document.readyState==='complete');
    await pg.waitForTimeout(400);
    const d=await passage(pg);
    ok(d.tours===0,'l’accueil vers lui-même : pas de tour de page ('+JSON.stringify({tours:d.tours,annules:d.annules})+')');
    await ctx.close();
  }
}finally{await browser.close();}
