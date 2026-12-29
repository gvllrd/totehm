import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import handler from '../../space/api/location.js';
const config=JSON.parse(await readFile(new URL('../../space/vercel.json',import.meta.url)));
let checks=0;const check=(condition,message)=>{assert(condition,message);checks++;};
function request(country,method='GET',otherHeaders={}){
 const response={headers:{},code:0,body:null,setHeader(key,value){this.headers[key.toLowerCase()]=value;},status(value){this.code=value;return this;},end(body){this.body=body;return this;}};
 handler({method,headers:{...otherHeaders,...(country===undefined?{}:{'x-vercel-ip-country':country})}},response);
 return response;
}
for(const country of ['PT','US','FR','BR',undefined,'','ZZ','pt','PT, US',['PT'],'PT\r\nX-Test: yes']){
 const response=request(country),body=JSON.parse(response.body),portugal=country==='PT';
 check(response.code===200,'Country inspection succeeds without a member session');
 check(body.city===(portugal?'lisbon':'new-york')&&body.path===(portugal?'/lisbon-space':'/new-york'),'Portugal alone selects Lisbon; other/absent country selects New York');
 check(body.country===(typeof country==='string'&&/^[A-Z]{2}$/.test(country)?country:null),'Malformed or multiple header values are not reflected');
 check(body.precise===false&&body.source==='vercel-ip-country','The source is explicitly IP country, without a precise-location claim');
 check(/no-store/.test(response.headers['cache-control'])&&response.headers['vercel-cdn-cache-control']==='no-store','Country response is never shared in caches');
 check(!/latitude|longitude|address|email/.test(response.body),'No coordinates, IP address or member data is returned');
}
check(request(undefined,'GET',{'x-forwarded-for':'193.136.0.1','x-country':'PT','cf-ipcountry':'PT'}).body.includes('"new-york"'),'Other providers/client IP headers never determine the country');
check(request('PT','HEAD').code===200&&request('PT','HEAD').body===undefined,'HEAD does not send a response body');
check(request('PT','POST').code===405&&request('PT','POST').headers.allow==='GET, HEAD','The diagnostic does not accept writes');

// Étape B : totehm.space s'ouvre sur Materialize et chaque expérience part vers la même page de higher.boutique.
// Les motifs « /:nom(a|b) » sont ceux de Vercel ; sans requête dans la destination, Vercel transmet celle du visiteur.
const boutique=JSON.parse(await readFile(new URL('../../boutique/vercel.json',import.meta.url)));
const boutiqueFiles=new Set(await readdir(new URL('../../boutique/',import.meta.url)));
const spaceFiles=new Set(await readdir(new URL('../../space/',import.meta.url)));
const HIGHER='https://www.higher.boutique';
const pattern=source=>new RegExp('^'+source.replace(/\.html$/,'\\.html').replace(/:page\((.*)\)/,'(?<page>$1)')+'$');
const DESKTOP={'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15'};
const PHONE={'user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148'};
const visitors=[DESKTOP,PHONE,{...DESKTOP,'x-vercel-ip-country':'PT'},{...DESKTOP,'sec-ch-ua-mobile':'?1'}];
function redirect(path,headers=DESKTOP,query=''){
 const params=new URLSearchParams(query);
 for(const rule of config.redirects){
  const match=pattern(rule.source).exec(path);
  if(!match||!(rule.has||[]).every(c=>c.type==='header'?headers[c.key]!==undefined&&new RegExp('^(?:'+c.value+')$').test(headers[c.key]):params.has(c.key)&&(c.value===undefined||params.get(c.key)===c.value)))continue;
  return {rule,to:rule.destination.replace(':page',match.groups?.page??'')};
 }
}
for(const headers of visitors)for(const path of ['/','/index.html'])check(redirect(path,headers,'sso=abc')?.to==='/materialize',path+' ouvre Materialize pour tous, sans choix par pays');
const moved=['get_higher','stoner','stoner_terms','stoner-preview','market','discover','origin','origins','play_lisbon_street','same_but_opposite','think_same_but_opposite','new-york','lisbon-space'];
for(const page of moved){
 for(const headers of visitors)for(const suffix of ['','.html'])check(redirect('/'+page+suffix,headers)?.to===HIGHER+'/'+page,'/'+page+suffix+' part vers la même page de la boutique');
 check(boutiqueFiles.has(page+'.html')||boutique.rewrites.some(rule=>rule.source==='/'+page),'/'+page+' existe bien sur la boutique');
}
// Le TOTEHM Paper se découvre sur totehm.com ; un retour de paiement, lui, revient toujours à la vente.
for(const headers of visitors)for(const path of ['/paper','/paper.html']){
 check(redirect(path,headers)?.to==='https://www.totehm.com/paper'&&redirect(path,headers,'for=artwork')?.to==='https://www.totehm.com/paper',path+' part vers la page du Paper');
 for(const back of ['success','cancelled'])check(redirect(path,headers,'payment='+back)?.to===HIGHER+'/paper',path+'?payment='+back+' revient à la vente');
}
for(const path of ['/lisbon','/lisbon.html','/discover_lisbon','/discover_lisbon.html'])check(redirect(path)?.to===HIGHER+'/play_lisbon_street',path);
check(redirect('/global')?.to===HIGHER+'/discover','/global');
check(config.redirects.every(rule=>rule.permanent===false&&!/[?#]/.test(rule.destination)),'Rien n’est permanent : le retour arrière reste possible, et la requête (paiement, œuvre) suit le visiteur');
for(const page of ['materialize','artwork-totehmisation','luxury-totehmisation','studio','story','galleries','invitation','social','desktop'])check(!redirect('/'+page)&&(spaceFiles.has(page+'.html')||config.rewrites.some(rule=>rule.source==='/'+page)),'/'+page+' reste sur totehm.space');
// Les deux branches ont leur adresse ; l'ancienne y mène, requête gardée, sauf une demande ou un retour de paiement, qui ouvrent My requests.
for(const headers of visitors)for(const kind of ['artwork','luxury'])for(const suffix of ['','.html']){
 check(redirect('/'+kind+suffix,headers)?.to==='/'+kind+'-totehmisation'&&redirect('/'+kind+suffix,headers,'wear=vision:v1')?.to==='/'+kind+'-totehmisation','/'+kind+suffix+' mène à sa branche');
 for(const key of ['requests','request_payment','paid','cancel'])check(redirect('/'+kind+suffix,headers,key+'=1')?.to==='/materialize','/'+kind+suffix+'?'+key+' ouvre My requests');
}
for(const page of ['materialize','artwork-totehmisation','luxury-totehmisation','studio','story','galleries','invitation'])check(!redirect('/'+page,PHONE),'/'+page+' reste ouvert sur téléphone');
for(const path of ['/','/index.html'])for(const key of ['embed','spot','u','v','habit','take'])check(redirect(path,DESKTOP,key+'=x')?.to==='/social','Un lien partagé ?'+key+'= ouvre toujours Social');
check(config.rewrites.some(rule=>rule.source==='/s/:id'&&rule.destination==='/api/card?id=:id'),'La carte partagée reste servie');
// com et club chargent encore ces fichiers depuis totehm.space : aucune règle ne les déplace.
for(const path of ['/vendor/hls.min.js','/video-capture.mjs','/cities.json','/assets/signs/stop.svg','/lisbon-street-access.mjs'])check(!redirect(path),path+' reste servi');
// Un code SSO n'ouvre que le domaine qu'il nomme : les liens internes visent la boutique directement, jamais une redirection de Space.
const old=new RegExp('https://www\\.totehm\\.space/(?:paper|'+moved.join('|')+')(?![\\w-])');
for(const file of ['com/totehm.html','com/paper.html','boutique/index.html','boutique/higher.html','boutique/atelier.html','space/materialize.html','space/totehmize.html','space/pieces.html','space/studio.html','space/desktop.html'])check(!old.test(await readFile(new URL('../../'+file,import.meta.url),'utf8')),file+' ne passe plus par une page déplacée');
// Le Discover est sur l'entrée ; la pièce Streetwear, sur higher.boutique.
check(redirect('/pieces',PHONE,'piece=road')?.to==='/materialize'&&!redirect('/materialize',PHONE,'piece=road'),'Les liens ?piece=road ouvrent la pièce sur l’entrée');
for(const page of ['materialize','pieces'])check(redirect('/'+page,PHONE,'piece=hope')?.to===HIGHER+'/','/'+page+'?piece=hope part vers la boutique');
console.log('PASS '+checks+' totehm.space routing checks');
