// Routage de higher.boutique après l'étape A du transfert Space → boutique :
// « / » reste l'accueil de la boutique, la galerie répond sur /new-york et /lisbon-space,
// et aucun retour des expériences copiées de Space ne ramène à « / » par erreur.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const dir=new URL('../../boutique/',import.meta.url);
const config=JSON.parse(await readFile(new URL('vercel.json',dir)));
const text=name=>readFile(new URL(name,dir),'utf8');
let checks=0;const check=(condition,message)=>{assert(condition,message);checks++;};

// Les motifs Vercel utilisés ici : chemin fixe ou « /:nom(regex) » (parenthèses imbriquées comprises).
function pattern(source){
 let out='',i=0;
 while(i<source.length){
  const m=/^:(\w+)/.exec(source.slice(i));
  if(!m){out+=source[i].replace(/[.+?^${}()|[\]\\]/g,'\\$&');i++;continue;}
  i+=m[0].length;
  if(source[i]==='('){let depth=0,j=i;for(;j<source.length;j++){if(source[j]==='(')depth++;else if(source[j]===')'&&--depth===0)break;}out+='('+source.slice(i+1,j)+')';i=j+1;}
  else if(source[i]==='*'){out+='(.*)';i++;}
  else out+='([^/]+)';
 }
 return new RegExp('^'+out+'$');
}
const DESKTOP={'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'};
const PHONE={'user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'};
const HINT={...DESKTOP,'sec-ch-ua-mobile':'?1'};
const meets=(rule,headers)=>(rule.has||[]).every(c=>c.type==='header'&&headers[c.key]!==undefined&&new RegExp('^(?:'+c.value+')$').test(headers[c.key]));
const redirect=(path,headers)=>config.redirects.find(rule=>pattern(rule.source).test(path)&&meets(rule,headers));
const rewrite=path=>config.rewrites.find(rule=>pattern(rule.source).test(path));
const visitors={'ordinateur US':DESKTOP,'ordinateur PT':{...DESKTOP,'x-vercel-ip-country':'PT'},'téléphone':PHONE,'indice mobile':HINT};

// 1 · « / » reste l'accueil actuel : aucune règle ne le redirige ni ne le réécrit, quel que soit le visiteur.
const home=await text('index.html'),gallery=await text('gallery.html');
for(const path of ['/','/index','/index.html']){
 for(const [who,headers] of Object.entries(visitors))check(!redirect(path,headers),path+' n’est jamais redirigé ('+who+')');
 check(!rewrite(path),path+' n’est jamais réécrit');
}
check(!home.includes('src="/gallery-ui.mjs"')&&gallery.includes('src="/gallery-ui.mjs"'),'L’accueil reste la boutique ; la galerie vit dans gallery.html');

// 2 · La galerie répond sur /new-york et /lisbon-space (ordinateur) ; le téléphone reçoit l'avis /desktop.
for(const path of ['/new-york','/lisbon-space']){
 check(!redirect(path,visitors['ordinateur US'])&&!redirect(path,visitors['ordinateur PT']),path+' s’ouvre sans redirection sur ordinateur');
 check(rewrite(path)?.destination==='/gallery',path+' sert gallery.html');
 for(const who of ['téléphone','indice mobile'])check(redirect(path,visitors[who])?.destination==='/desktop',path+' envoie le '+who+' vers /desktop');
}
check(redirect('/gallery',visitors['ordinateur PT'])?.destination==='/lisbon-space','/gallery ouvre Lisbonne au Portugal');
check(redirect('/gallery',visitors['ordinateur US'])?.destination==='/new-york'&&redirect('/gallery',DESKTOP)?.destination==='/new-york','/gallery ouvre New York ailleurs ou sans pays');
check(config.redirects.filter(rule=>rule.source==='/gallery').every(rule=>rule.permanent===false&&!rule.destination.includes('?')),'Le choix du pays est temporaire et garde la requête');
const galleryHeaders=config.headers.find(rule=>rule.source==='/gallery')?.headers||[];
check(galleryHeaders.some(h=>h.key==='Cache-Control'&&h.value.includes('no-store'))&&galleryHeaders.some(h=>h.key==='Vary'&&h.value==='X-Vercel-IP-Country'),'Le choix du pays n’est jamais partagé entre pays par un cache');
check(redirect('/get_higher',PHONE)?.destination==='/paper'&&redirect('/get_higher',HINT)?.destination==='/paper','Get Higher ouvre Paper sur téléphone');

// 3 · Les expériences sont servies par leurs propres fichiers, sans relais ni passage par Space.
const files=new Set(await readdir(dir));
for(const page of ['get_higher','stoner','stoner_terms','stoner-preview','play_lisbon_street','discover','origin','origins','paper','market','same_but_opposite','think_same_but_opposite','desktop']){
 check(files.has(page+'.html')&&!redirect('/'+page,DESKTOP)&&!rewrite('/'+page),'/'+page+' est servi par boutique/'+page+'.html');
}
for(const page of ['paper','market','discover','origins','stoner','stoner_terms','desktop'])check(!redirect('/'+page,PHONE),'/'+page+' reste ouvert sur téléphone');
check(![...config.redirects,...config.rewrites].some(rule=>/totehm\.space|art-bridge/.test(rule.destination)),'Aucune règle ne renvoie vers Space ni vers /art-bridge');

// 4 · Les retours des expériences copiées ne ramènent jamais à « / » (sur Space, « / » était la galerie).
const copies=['gallery.html','get_higher.html','stoner.html','stoner_terms.html','stoner-preview.html','play_lisbon_street.html','discover.html','discover_lisbon.html','origin.html','paper.html','market.html','same_but_opposite.html','think_same_but_opposite.html','desktop.html','desktop-access.js','paper.mjs','origin-entry.mjs','api/_origin-world.mjs',...[...files].filter(name=>/^gallery-.*\.mjs$/.test(name))];
const root=/(?:href|action)\s*=\s*["']\/(?:["'](?!\s*\+)|[?#])|(?:\.href|location)\s*=\s*(?:["'`]\/["'`](?!\s*\+)|["'`]\/[?#])|location\.(?:assign|replace)\(\s*(?:["'`]\/["'`](?!\s*\+)|["'`]\/[?#])|(?:push|replace)State\([^)]*,\s*["'`]\/["'`]\s*\)/;
for(const name of copies){
 const source=(await text(name)).replace('<a href="/">Higher</a>','');   // la porte de sortie voulue, vers l'accueil
 check(!root.test(source),name+' ne renvoie jamais vers « / »');
}
// Le seul retour construit par concaténation : « Return to Earth » d'Origin, '/'+from.
check(/const from=new URLSearchParams\(location\.search\)\.get\('from'\)==='new-york'\?'new-york':'lisbon-space';/.test(await text('origin-entry.mjs')),'Le retour d’Origin vise toujours /new-york ou /lisbon-space');
for(const name of ['paper.html','market.html','same_but_opposite.html'])check((await text(name)).includes('href="/gallery"'),name+' revient à la galerie par /gallery');
console.log('PASS '+checks+' boutique routing checks');
