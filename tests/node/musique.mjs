// LA MUSIQUE D'UNE INTENTION (31/12) : `tools/musique.js` (totehm.com, figher.club) et `boutique/music.mjs` lisent les mêmes liens,
// et n'en laissent entrer aucun autre dans un cadre.   LANCER : node tests/node/musique.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readMusic } from '../../boutique/music.mjs';
const source=await readFile(new URL('../../tools/musique.js',import.meta.url),'utf8');
const M=new Function('window','document',source+'\nreturn MUSIQUE;')({},{querySelectorAll:()=>[]});
const T='4uLU6hMCjMI75M1A2tKUQC',Y='dQw4w9WgXcQ';
const oui=['https://open.spotify.com/track/'+T,'https://open.spotify.com/intl-fr/playlist/'+T+'?si=1','https://www.youtube.com/watch?v='+Y,'https://youtu.be/'+Y,'https://m.youtube.com/watch?v='+Y+'&t=3',
  'https://music.youtube.com/watch?v='+Y,'https://www.youtube.com/shorts/'+Y,'https://www.youtube.com/playlist?list=PLabcdefghijkl','https://soundcloud.com/artist/track','https://m.soundcloud.com/artist/sets/one'];
const non=['','http://youtu.be/'+Y,'https://open.spotify.com.evil.example/track/'+T,'https://evil.example/?u=https://youtu.be/'+Y,'javascript:alert(1)','https://user:pass@open.spotify.com/track/'+T,'https://www.youtube.com/watch?v=short',
  'https://open.spotify.com/user/me','https://soundcloud.com/artist','data:text/html,x',null,undefined,'Deep house'];
const court=m=>m&&{platform:m.platform,url:m.url,hote:new URL(m.src).host};
for(const u of [...oui,...non]) assert.deepEqual(court(M.lire(u)),court(readMusic(u)),String(u));
for(const u of oui) assert.ok(M.lire(u),u);
for(const u of non) assert.equal(M.lire(u),null,String(u));
assert.equal(M.hote('https://evil.example/x','x'),''); assert.match(M.hote('https://youtu.be/'+Y,'My "Focus" music'),/^<span class="mus" data-mus="https:\/\/www\.youtube\.com\/watch\?v=dQw4w9WgXcQ" data-mot="My &quot;Focus&quot; music"><\/span>$/);
console.log('PASS La musique : mêmes liens sur les trois sites, rien d\'autre dans un cadre');
