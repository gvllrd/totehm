import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import handler, { readCity, footer } from '../../space/api/houses.mjs';

/* totehm.space/api/houses : la ville que la base nomme, ses maisons, et rien d'autre. Un annuaire en miniature (tests/fixtures/houses.py)
   tient la place d'Overture Maps, rien ne sort d'ici. Demande les deux bibliothèques de space : `npm install` à la racine. */
const shelf=new Uint8Array(await readFile(new URL('../fixtures/houses.parquet',import.meta.url)));
const square={lat:'5',lon:'5',geojson:{type:'MultiPolygon',coordinates:[[[[0,0],[10,0],[10,10],[0,10],[0,0]],[[4,4],[6,4],[6,6],[4,6],[4,4]]],[[[20,20],[21,20],[21,21],[20,21],[20,20]]]]}};
const earth=({spot=square,file=shelf,busy}={})=>{
  const asked=[],open='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/stac/',other='https://stac.overturemaps.org/';
  const sheet=(id,bbox)=>({id,bbox,assets:{aws:{href:'https://shelf.example.test/'+id+'.parquet','file:size':file.length}}});
  return {asked,get:async(url,o={})=>{
    asked.push({url,range:o.headers.Range,who:o.headers['User-Agent']});
    if(busy&&url.includes(busy))return new Response('busy',{status:503});
    if(url.startsWith('https://nominatim.openstreetmap.org/search?'))return Response.json(spot?[spot]:[]);
    if(url===open+'catalog.json')return Response.json({latest:'2030-01-01.0'});
    if(url===open+'2030-01-01.0/places/place/collection.json')return Response.json({links:[{rel:'root',href:other+'catalog.json'},...['here','away'].map(n=>({rel:'item',href:other+'2030-01-01.0/places/place/'+n+'.json'}))]});
    if(url.endsWith('/here.json'))return Response.json(sheet('here',[0,0,120,60]));
    if(url.endsWith('/away.json'))return Response.json(sheet('away',[-120,-60,-1,-1]));
    const [,from,to]=/^bytes=(\d+)-(\d+)$/.exec(o.headers.Range);
    return new Response(file.slice(+from,+to+1),{status:206});
  }};
};
const town={segment:'gallery',city:'Square',country:'Flatland'},names=list=>list.map(h=>h.name);

/* ── Qui est dans la ville ── */
{
  const {asked,get}=earth(),houses=await readCity(town,get);
  assert.deepEqual(houses.map(({ref,...h})=>h),[
    {name:'Gallery South',email:'south@example.test',site:null},{name:'Gallery Quiet',email:null,site:'https://quiet.example.test/'},
    {name:'Gallery Island',email:'island@example.test',site:null},{name:'Gallery North',email:'hello@north.example.test',site:'https://north.example.test/'}],
    'la plus sûre d’abord ; ni le trou, ni le dehors, ni une maison fermée, douteuse ou sans nom, ni une boulangerie');
  assert.equal(new Set(houses.map(h=>h.ref)).size,4);assert.ok(houses.every(h=>h.ref.startsWith('2030-01-01.0/here/')&&h.ref.length<=40));
  const where=new URL(asked[0].url).searchParams;
  assert.deepEqual([where.get('city'),where.get('country'),where.get('featureType'),where.get('limit')],['Square','Flatland','city','1']);
  assert.ok(asked.every(a=>a.who==='TOTEHM/1.0 (+https://www.totehm.space)'),'la carte sait qui la lit');
  assert.ok(!asked.some(a=>a.url.includes('/away.parquet')),'un fichier d’un autre bout du monde reste fermé');
  /* Seuls les blocs de la ville s'ouvrent, et dans ces blocs les seules colonnes utiles. */
  const length=new DataView(shelf.buffer,shelf.byteLength-8).getUint32(0,true),{blocks}=footer(shelf.subarray(shelf.length-8-length,shelf.length-8));
  assert.deepEqual(blocks.map(b=>b.rows),[50,41,21]);
  const far=Math.min(...Object.values(blocks[2].columns).map(c=>c[11]||c[9]));
  const [end,...cuts]=asked.filter(a=>a.range).map(a=>/^bytes=(\d+)-(\d+)$/.exec(a.range).slice(1).map(Number));
  assert.equal(end[1],shelf.length-1,'la fin du fichier dit où sont les blocs');
  assert.ok(cuts.length===8&&cuts.every(([,to])=>to<far),'deux blocs, leurs colonnes utiles, jamais le bloc lointain');
  console.log('PASS city: its own borders, its hole and its island, the surest house first, and only the blocks and columns it needs');
}
/* ── Les salons, et une ville sans frontière dessinée ── */
{
  assert.deepEqual(names(await readCity({...town,segment:'tattoo'},earth().get)),['Ink North','Ink and Ring']);
  const {asked,get}=earth({spot:{lat:'5',lon:'5.05'}});
  assert.deepEqual(names(await readCity({segment:'gallery',city:'Square',country:null},get)),['Gallery of the Hole'],'huit kilomètres autour du centre');
  assert.ok(!new URL(asked[0].url).searchParams.has('country'),'un pays inconnu ne se devine pas');
  console.log('PASS kinds: studios for a piece to customise, and eight kilometres around a city that the map does not draw');
}
/* ── Ce qui échoue se dit, jamais une ville vide ── */
{
  await assert.rejects(readCity(town,earth({spot:null}).get),/^Error: not_on_the_map$/);
  await assert.rejects(readCity(town,earth({busy:'nominatim'}).get),/nominatim\.openstreetmap\.org 503/);
  await assert.rejects(readCity(town,earth({busy:'/here.parquet'}).get),/shelf\.example\.test 503/);
  const moved=Uint8Array.from(shelf),word=Buffer.from(moved.buffer).lastIndexOf('taxonomy');
  for(let i=Buffer.from(moved.buffer).indexOf('taxonomy');i>=0&&i<=word;i=Buffer.from(moved.buffer).indexOf('taxonomy',i+1))moved.set(Buffer.from('taxonomi'),i);
  await assert.rejects(readCity(town,earth({file:moved}).get),/directory_changed/,'une colonne qui change de nom arrête la lecture');
  console.log('PASS failures: an unknown city, a busy map, a busy shelf and a changed directory are said as they are');
}
/* ── La porte ── */
{
  const key='10000000-0000-4000-8000-00000000000a',{get}=earth();let said=town,status=200;const base=[];
  globalThis.fetch=async(url,o={})=>{
    if(!String(url).includes('supabase'))return get(url,o);
    base.push([new URL(url).pathname,JSON.parse(o.body),o.headers.authorization==='Bearer '+o.headers.apikey]);return Response.json(said,{status});
  };
  const call=async(req)=>{const out={h:{},setHeader(k,v){this.h[k.toLowerCase()]=v;},status(c){this.code=c;return this;},json(b){this.body=b;return this;}};await handler(req,out);assert.equal(out.h['cache-control'],'no-store');return out;};
  const post=body=>call({method:'POST',body});
  assert.deepEqual([(await call({method:'GET'})).code,(await call({method:'GET'})).h.allow],[405,'POST']);
  for(const body of [undefined,{},{key:'x'},{key:[key,key]}])assert.equal((await post(body)).code,404);
  assert.equal((await call({method:'POST',get body(){throw new Error('Invalid JSON');}})).code,404);
  assert.equal(base.length,0,'sans clé, la base n’est pas dérangée');
  const open=await post({key});
  assert.deepEqual([open.code,names(open.body.places)],[200,['Gallery South','Gallery Quiet','Gallery Island','Gallery North']]);
  assert.deepEqual(base,[['/rest/v1/rpc/gallery_town',{p_key:key},true]],'la base dit la ville, avec la seule clé publique');
  said=null;assert.deepEqual([(await post({key})).code,(await post({key})).body],[404,{error:'not_found'}],'une clé éteinte n’ouvre rien');
  said=town;status=503;assert.deepEqual([(await post({key})).code,(await post({key})).body],[502,{error:'base 503'}]);
  console.log('PASS door: a live key reads one city, the one the base names; without it nothing is read');
}
