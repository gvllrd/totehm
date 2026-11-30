import { launch, page, ok, USER } from './harness.mjs';

/* 30/11 — LE PASSAGE ENTRE UNE VUE DE L'ACCUEIL ET UN ATELIER EST UN TOUR DE PAGE (Wah : « ça manque de fluidité »),
   filmé image par image. L'atelier répond LENTEMENT (une 4G : 700 ms sur les vêtements) : l'accueil doit rester à
   l'écran — aucune image noire — jusqu'à ce que l'étape soit prête, puis monter ; le retour redescend et rouvre la
   vue, sélection intacte. */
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
  totehm_complete:{any:false},my_streetwear_test_mode:true,name_available:true,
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
/* Le tour est fini : plus d'attente, plus de classe de sens sur la racine. */
const tourFini=(pg,n)=>pg.waitForFunction(n=>{const d=window.__totehm_passage?.();
  return d&&d.tours>=n&&!d.attend&&!document.documentElement.matches('.tp-monte,.tp-descend');},n,{timeout:15000});
async function filmer(ctx,pg){
  const cdp=await ctx.newCDPSession(pg),images=[];
  cdp.on('Page.screencastFrame',async f=>{images.push({t:f.metadata.timestamp*1000,data:f.data});
    try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(_){}});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,everyNthFrame:1});
  return {images,async stop(){await cdp.send('Page.stopScreencast').catch(()=>{});await cdp.detach().catch(()=>{});}};
}
/* Une image est NOIRE si aucun de ses pixels ne dépasse 64 sur 255 (le texte blanc de l'accueil, comme celui d'une
   étape, monte à 255). */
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
const boutons=pg=>pg.evaluate(()=>[...document.querySelectorAll('#bv-project button')].filter(b=>b.offsetParent)
  .map(b=>({t:b.getAttribute('aria-label')||b.textContent.trim(),p:b.getAttribute('aria-pressed')})));

const browser=await launch();
try{
  /* ↑ UNE BOX → STREETWEAR, sur un réseau lent, puis le « précédent » du navigateur. */
  {
    const {pg,ctx,log}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true});
    await pg.goto(origin+'/?view=box&mode=streetwear');
    await pg.getByRole('button',{name:'Unfold my TOTEHM'}).tap();
    await pg.getByRole('button',{name:'My story',exact:true}).tap();
    await pg.locator('#bv-list .bv-bx').tap();
    const picker=pg.locator('#bv-project');
    await picker.getByRole('button',{name:'Start before dawn'}).tap();
    await picker.getByRole('button',{name:'Next · Photos'}).tap();
    await picker.getByRole('button',{name:'Morning light'}).tap();
    await pg.waitForTimeout(500);
    lent=700;
    const film=await filmer(ctx,pg), t0=Date.now();
    await picker.getByRole('button',{name:'Continue to Streetwear'}).tap();
    await pg.waitForURL(/streetwear\?project=/);
    await tourFini(pg,1);
    await pg.waitForTimeout(300);
    await film.stop();
    lent=0;
    const d=await passage(pg), noir=await noires(browser,film.images);
    const avant=film.images.map((im,i)=>({...im,noire:noir[i]})).filter(im=>im.t<d.relache_t);
    if(process.env.PASSAGE_DEBUG)console.log(JSON.stringify(d),'images',film.images.length,'avant le tour',avant.length,'noires',noir.filter(Boolean).length);
    await planche(browser,'streetwear',film.images,t0);
    ok(d.sens==='monte'&&d.animations.includes('tp-sort-haut')&&d.animations.includes('tp-entre-bas'),
      '↑ → Streetwear : un tour de page — la vue sort par le haut, la première étape entre par le bas');
    ok(d.relache==='pret'&&d.attente_ms>=600,
      'Streetwear lent (700 ms) : la vue RESTE à l’écran jusqu’à l’étape prête ('+d.attente_ms+' ms, puis le tour part)');
    ok(avant.length>0&&avant.every(im=>!im.noire),'aucune image noire entre le tap et le tour de page ('+avant.length+' images)');
    ok(!noir.at(-1)&&await pg.evaluate(()=>window.__totehm_cloth().stage==='cloth'&&document.querySelector('.stage[data-s="cloth"]').classList.contains('is-in')),
      'le tour fini, la première étape (le vêtement) est à l’écran');
    /* Le « précédent » : la page redescend et la vue revient, sélection intacte, l'adresse propre. */
    await pg.goBack();
    await pg.waitForFunction(()=>location.pathname==='/'&&document.querySelector('#bv.is-open #bv-project button'),null,{timeout:15000});
    await tourFini(pg,1);
    const r=await passage(pg), b=await boutons(pg);
    if(process.env.PASSAGE_DEBUG)console.log('retour',JSON.stringify(r),JSON.stringify(b),await pg.evaluate(()=>location.href),
      JSON.stringify(await pg.evaluate(()=>performance.getEntriesByType('navigation')[0]?.notRestoredReasons?.reasons||null)));
    ok(r.sens==='descend'&&r.animations.includes('tp-sort-bas')&&r.animations.includes('tp-entre-haut'),
      '« précédent » depuis Streetwear : le geste inverse — la page redescend');
    ok(b.some(x=>x.t==='Continue to Streetwear')&&b.some(x=>x.t==='Morning light'&&x.p==='true')
      &&await pg.evaluate(()=>location.search===''),
      'la vue ↑ rouvre son chantier sur ses photos, sélection intacte, à une adresse propre');
    await pg.evaluate(()=>history.back());
    await pg.waitForFunction(()=>!document.querySelector('#bv.is-open'),null,{timeout:10000});
    ok(await pg.evaluate(()=>location.pathname==='/'),'un seul « précédent » de plus referme la vue (rien d’empilé en double)');
    ok(!log.errors.length,'aucune erreur de page ('+log.errors.slice(0,2).join(' | ')+')');
    await ctx.close();
  }
  /* → UN SPOT → LUXURY, puis son [Back]. */
  {
    const {pg,ctx,log}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true});
    await pg.goto(origin+'/?view=spot&mode=luxury');
    await pg.click('#bv-add');
    const spot=pg.locator('#bv-project');
    await spot.locator('[data-bp-input="camera"]').setInputFiles(image);
    await spot.locator('[data-bp-place]').waitFor();
    await pg.waitForFunction(()=>document.querySelector('#bv-project .bp-hero img')?.naturalWidth>0);
    await spot.locator('[data-bp-place]').fill('Lisbon');
    await pg.waitForTimeout(500);
    const film=await filmer(ctx,pg), t0=Date.now();
    await spot.getByRole('button',{name:'Continue to Luxury'}).click();
    await pg.waitForURL(/luxury\?project=/);
    await tourFini(pg,1);
    await pg.waitForTimeout(300);
    await film.stop();
    const d=await passage(pg), noir=await noires(browser,film.images);
    const avant=film.images.map((im,i)=>({...im,noire:noir[i]})).filter(im=>im.t<d.relache_t);
    if(process.env.PASSAGE_DEBUG)console.log(JSON.stringify(d),'images',film.images.length,'avant le tour',avant.length);
    await planche(browser,'luxury',film.images,t0);
    ok(d.sens==='monte'&&d.relache==='pret'&&d.animations.includes('tp-entre-bas'),'→ → Luxury : le même tour de page, parti quand l’intro est prête');
    ok(avant.every(im=>!im.noire)&&!noir.at(-1),'aucune image noire avant le tour, l’intro à l’écran après');
    await pg.click('#home');
    await pg.waitForFunction(()=>location.pathname==='/'&&document.querySelector('#bv.is-open [data-bp-place]'),null,{timeout:15000});
    await tourFini(pg,1);
    const r=await passage(pg);
    if(process.env.PASSAGE_DEBUG)console.log('retour',JSON.stringify(r),await pg.evaluate(()=>location.href));
    ok(r.sens==='descend'&&await pg.locator('#bv-project [data-bp-place]').inputValue()==='Lisbon'
      &&await pg.evaluate(()=>document.querySelector('#bv').dataset.v==='d'&&location.search===''),
      '[Back] de Luxury redescend dans la vue → : la photo du spot et son lieu sont là');
    ok(!log.errors.length,'aucune erreur de page ('+log.errors.slice(0,2).join(' | ')+')');
    await ctx.close();
  }
  /* Une navigation qui n'est PAS un passage ne tourne pas la page : l'accueil vers lui-même. */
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
