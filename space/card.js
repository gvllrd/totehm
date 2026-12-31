/* LA CARTE TOTEHM (Wah, 23/12) — une seule carte, deux usages : le résultat d'une recherche, et le Discover, où elle
   montre la customisation à travers la pièce elle-même. Chargée par /materialize, /pieces et /studio, avant leur script. */
const $=id=>document.getElementById(id);
if(!$('lg-rail'))document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="lg-rail" viewBox="20.689 0.225 17.203 223.630" preserveAspectRatio="none"><defs><clipPath id="sfr_3a710ebbbe"><path d="M 20.652344 0.261719 L 37.839844 0.261719 L 37.839844 223.816406 L 20.652344 223.816406 Z M 20.652344 0.261719 " clip-rule="nonzero"/></clipPath><clipPath id="sfr_1b01f8474a"><path d="M 0.652344 0.261719 L 17.839844 0.261719 L 17.839844 223.816406 L 0.652344 223.816406 Z M 0.652344 0.261719 " clip-rule="nonzero"/></clipPath><clipPath id="sfr_95349ecf51"><rect x="0" width="18" y="0" height="224"/></clipPath></defs><g clip-path="url(#sfr_3a710ebbbe)"><g transform="matrix(1, 0, 0, 1, 20, -0.000000000000020428)"><g clip-path="url(#sfr_95349ecf51)"><g clip-path="url(#sfr_1b01f8474a)"><path fill="#626286" d="M 0.652344 0.261719 L 17.839844 0.261719 L 17.839844 223.808594 L 0.652344 223.808594 Z M 0.652344 0.261719 " fill-opacity="1" fill-rule="nonzero"/></g></g></g></g></symbol><symbol id="lg-t" viewBox="79.832 47.921 66.789 66.932" preserveAspectRatio="none"><defs><clipPath id="sft_ad60c268aa"><path d="M 0.871094 1.027344 L 67.59375 1.027344 L 67.59375 10.664062 L 0.871094 10.664062 Z M 0.871094 1.027344 " clip-rule="nonzero"/></clipPath><clipPath id="sft_f37d153e97"><path d="M 0.871094 0.0273438 L 67.59375 0.0273438 L 67.59375 9.664062 L 0.871094 9.664062 Z M 0.871094 0.0273438 " clip-rule="nonzero"/></clipPath><clipPath id="sft_0eae0d8cca"><rect x="0" width="68" y="0" height="10"/></clipPath><clipPath id="sft_d380122ed3"><path d="M 29.410156 1.027344 L 39.050781 1.027344 L 39.050781 67.75 L 29.410156 67.75 Z M 29.410156 1.027344 " clip-rule="nonzero"/></clipPath><clipPath id="sft_75ca9fbfbb"><path d="M 0.410156 0.0273438 L 10.050781 0.0273438 L 10.050781 66.75 L 0.410156 66.75 Z M 0.410156 0.0273438 " clip-rule="nonzero"/></clipPath><clipPath id="sft_92fddf9f0e"><rect x="0" width="11" y="0" height="67"/></clipPath><clipPath id="sft_1e85f52e0e"><path d="M 21.183594 63.386719 L 47.28125 63.386719 L 47.28125 67.75 L 21.183594 67.75 Z M 21.183594 63.386719 " clip-rule="nonzero"/></clipPath><clipPath id="sft_6c7bfd0f9f"><path d="M 0.183594 0.386719 L 26.28125 0.386719 L 26.28125 4.75 L 0.183594 4.75 Z M 0.183594 0.386719 " clip-rule="nonzero"/></clipPath><clipPath id="sft_7d4c700d36"><rect x="0" width="27" y="0" height="5"/></clipPath><clipPath id="sft_ffb4264ddd"><rect x="0" width="68" y="0" height="68"/></clipPath></defs><g transform="matrix(1, 0, 0, 1, 79, 47)"><g clip-path="url(#sft_ffb4264ddd)"><g clip-path="url(#sft_ad60c268aa)"><g transform="matrix(1, 0, 0, 1, 0.000000000000014211, 1)"><g clip-path="url(#sft_0eae0d8cca)"><g clip-path="url(#sft_f37d153e97)"><path fill="#ffffff" d="M 0.871094 0.0273438 L 67.582031 0.0273438 L 67.582031 9.664062 L 0.871094 9.664062 Z M 0.871094 0.0273438 " fill-opacity="1" fill-rule="nonzero"/></g></g></g></g><g clip-path="url(#sft_d380122ed3)"><g transform="matrix(1, 0, 0, 1, 29, 1)"><g clip-path="url(#sft_92fddf9f0e)"><g clip-path="url(#sft_75ca9fbfbb)"><path fill="#ffffff" d="M 10.050781 0.0273438 L 10.050781 66.738281 L 0.410156 66.738281 L 0.410156 0.0273438 Z M 10.050781 0.0273438 " fill-opacity="1" fill-rule="nonzero"/></g></g></g></g><g clip-path="url(#sft_1e85f52e0e)"><g transform="matrix(1, 0, 0, 1, 21, 63)"><g clip-path="url(#sft_7d4c700d36)"><g clip-path="url(#sft_6c7bfd0f9f)"><path fill="#ffffff" d="M 26.28125 4.75 L 0.183594 4.75 L 0.183594 0.386719 L 26.28125 0.386719 Z M 26.28125 4.75 " fill-opacity="1" fill-rule="nonzero"/></g></g></g></g></g></g></symbol><symbol id="lg-wm" viewBox="74.997 121.602 77.584 46.683" preserveAspectRatio="none"><defs><g/><clipPath id="sfw_98fd27636e"><rect x="0" width="84" y="0" height="39"/></clipPath></defs><g fill="#ffffff" fill-opacity="1"><g transform="translate(87.377054, 137.358137)"><g><path d="M 5.546875 -14.09375 L 0.09375 -14.09375 L 0.09375 -15.515625 L 12.640625 -15.515625 L 12.640625 -14.09375 L 7.1875 -14.09375 L 7.1875 0 L 5.546875 0 Z M 5.546875 -14.09375 "/></g></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(99.483952, 137.358137)"><g/></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(104.6725, 137.358137)"><g><path d="M 9.3125 0.140625 C 7.769531 0.140625 6.375 -0.203125 5.125 -0.890625 C 3.882812 -1.578125 2.910156 -2.519531 2.203125 -3.71875 C 1.503906 -4.914062 1.15625 -6.265625 1.15625 -7.765625 C 1.15625 -9.253906 1.503906 -10.597656 2.203125 -11.796875 C 2.910156 -12.992188 3.882812 -13.9375 5.125 -14.625 C 6.375 -15.3125 7.769531 -15.65625 9.3125 -15.65625 C 10.851562 -15.65625 12.238281 -15.3125 13.46875 -14.625 C 14.707031 -13.945312 15.679688 -13.003906 16.390625 -11.796875 C 17.097656 -10.597656 17.453125 -9.253906 17.453125 -7.765625 C 17.453125 -6.265625 17.097656 -4.910156 16.390625 -3.703125 C 15.679688 -2.503906 14.707031 -1.5625 13.46875 -0.875 C 12.238281 -0.195312 10.851562 0.140625 9.3125 0.140625 Z M 9.3125 -1.328125 C 10.539062 -1.328125 11.648438 -1.601562 12.640625 -2.15625 C 13.628906 -2.71875 14.40625 -3.488281 14.96875 -4.46875 C 15.53125 -5.445312 15.8125 -6.546875 15.8125 -7.765625 C 15.8125 -8.972656 15.53125 -10.066406 14.96875 -11.046875 C 14.40625 -12.035156 13.628906 -12.804688 12.640625 -13.359375 C 11.648438 -13.910156 10.539062 -14.1875 9.3125 -14.1875 C 8.082031 -14.1875 6.96875 -13.910156 5.96875 -13.359375 C 4.976562 -12.804688 4.195312 -12.035156 3.625 -11.046875 C 3.050781 -10.066406 2.765625 -8.972656 2.765625 -7.765625 C 2.765625 -6.546875 3.050781 -5.445312 3.625 -4.46875 C 4.195312 -3.488281 4.976562 -2.71875 5.96875 -2.15625 C 6.96875 -1.601562 8.082031 -1.328125 9.3125 -1.328125 Z M 9.3125 -1.328125 "/></g></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(122.655559, 137.358137)"><g/></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(127.844108, 137.358137)"><g><path d="M 5.546875 -14.09375 L 0.09375 -14.09375 L 0.09375 -15.515625 L 12.640625 -15.515625 L 12.640625 -14.09375 L 7.1875 -14.09375 L 7.1875 0 L 5.546875 0 Z M 5.546875 -14.09375 "/></g></g></g><g transform="matrix(1, 0, 0, 1, 71, 138)"><g clip-path="url(#sfw_98fd27636e)"><g fill="#ffffff" fill-opacity="1"><g transform="translate(0.838799, 30.275545)"><g><path d="M 18.59375 -2.640625 L 18.59375 0 L 3.1875 0 L 3.1875 -21.234375 L 18.171875 -21.234375 L 18.171875 -18.59375 L 6.21875 -18.59375 L 6.21875 -12.078125 L 16.875 -12.078125 L 16.875 -9.5 L 6.21875 -9.5 L 6.21875 -2.640625 Z M 18.59375 -2.640625 "/></g></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(19.582399, 30.275545)"><g/></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(26.163451, 30.275545)"><g><path d="M 21.453125 -21.234375 L 21.453125 0 L 18.421875 0 L 18.421875 -9.46875 L 6.21875 -9.46875 L 6.21875 0 L 3.1875 0 L 3.1875 -21.234375 L 6.21875 -21.234375 L 6.21875 -12.109375 L 18.421875 -12.109375 L 18.421875 -21.234375 Z M 21.453125 -21.234375 "/></g></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(49.213997, 30.275545)"><g/></g></g><g fill="#ffffff" fill-opacity="1"><g transform="translate(55.79505, 30.275545)"><g><path d="M 22.875 0 L 22.84375 -15.46875 L 15.171875 -2.578125 L 13.78125 -2.578125 L 6.09375 -15.390625 L 6.09375 0 L 3.1875 0 L 3.1875 -21.234375 L 5.671875 -21.234375 L 14.53125 -6.3125 L 23.28125 -21.234375 L 25.765625 -21.234375 L 25.796875 0 Z M 22.875 0 "/></g></g></g></g></g></symbol>
</defs></svg>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="lookup" aria-label="Find a piece">
<header class="line"><span id="cardName"></span><form id="search19"><input aria-label="Find by name" placeholder="Example name" autocomplete="off" spellcheck="false" autocapitalize="off"><button aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg></button></form><div id="class20"></div><button id="element27" hidden></button><button class="side-close" id="dismiss19" aria-label="Close result" autofocus><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg></button></header>
<div id="matches" hidden></div>
<article id="record19"><button id="shot" aria-label="Next chapter"></button>
<div id="file20"></div></article><div id="base20"><div id="stage20"></div><footer id="demo19"></footer></div></dialog>`);
const motionAllowed=matchMedia('(prefers-reduced-motion:no-preference)');
const generic26={art:'0.totehmartworkname',bag:'0.totehmluxuryname',street:'0.totehmstreetwearname'};
const items={
bag:{name:'0.timekiller',kind:'Luxury',brand:'TOTEHM',person:'Wahigher',artist:'Anastasia Vandycheva',title:'Hermès · Sac à dépêches 21',tech:'Acrylic painted by hand on Epsom calfskin',sig:'Laser-engraved terracotta leather',short:'No more social media.',full:'No more social media. One short video turns into an hour I’ll never get back. I can’t remember a single clip. I can still hear myself saying “just a second” to someone I love. Put the phone down. Be there.',src:'/assets/materialize/bag.webp',labels:['Piece','Signature'],url:'https://www.totehm.space/luxury-totehmisation'},
street:{name:'0.hope',kind:'Streetwear',brand:'Higher',person:'Wahigher',artist:'Higher',title:'Champion S149',tech:'AI-assisted textile illustration',sig:'Embroidered patch',short:'I am getting married and starting a family with the great love of my life.',full:'I am getting married and starting a family with the great love of my life. We live happily, through travel and the most beautiful things that life has to offer.',src:'/assets/materialize/street.webp',labels:['Back','Front'],url:'https://www.higher.boutique/streetwear'},
art:{name:'0.road',kind:'Artwork',brand:'TOTEHM',person:'Wahigher',artist:'Emmanuelle Levesque',title:'On the Road',tech:'Oil on canvas',sig:'Laser-engraved brass · 0.5 mm',short:'Paris, just before nightfall.',full:'I dream of walking through Paris at dusk, hand in hand with the love of my life. The rain has stopped. A courtyard door swings open and for a moment I can’t tell where the scent of jasmine ends and your perfume begins. You pull me into the doorway. I feel you smile against my lips.',src:'/assets/materialize/art.webp',labels:['Piece','Signature'],url:'https://www.totehm.space/artwork-totehmisation'}
};
const plaqueFinishes = {
 art: [['brass', 'Bright brass'], ['dark-brass', 'Antique brass'], ['steel', 'Brushed steel']],
 bag: [['terracotta', 'Terracotta leather'], ['cognac', 'Cognac leather'], ['black', 'Black leather']]
};
const archive19=$('lookup'),query19=$('search19').querySelector('input');
const finishes19={art:'brass',bag:'terracotta',street:'navy'};
let current19='art';
const TOTEHM_VIEWS=(()=>{
  const names={stories:'My Story',objectives:'Objectives',habits:'Actions',repulsions:'Repulsions',visions:'My Vision'};
  const grindViews=['objectives','habits','repulsions'];
  const ids={stories:' id="bv-story"',visions:' id="bv-vision"'};
  const touch=view=>'<span class="k2 sf-key"'+(ids[view]||'')+' data-v="'+view+'" data-bv-view="'+view+'" aria-pressed="false"><span>'+names[view]+'</span></span>';
  function mount(host,{onView,onUnfold=()=>true,onOpen=()=>{}}={}){
    host.classList.add('totehm-views');
    host.innerHTML=`<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="selector-absorption" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur id="selector-ink-wet" stdDeviation="0" result="wet"/>
        <feTurbulence type="fractalNoise" baseFrequency=".16 .34" numOctaves="2" seed="11" result="fibers"/>
        <feDisplacementMap id="selector-ink-fibers" in="wet" in2="fibers" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter></defs></svg>
      <div class="sfcmd sf-touch" role="group" aria-label="My TOTEHM">
        <div class="sfv sfv-sq sfv-s">${touch('stories')}</div>
        <div class="sfv sfv-sq sfv-g">
          <span class="k2 sf-key" id="tz-totem" aria-label="Unfold my TOTEHM" aria-expanded="false"><span class="sf-lg" aria-hidden="true"><svg class="gl g-rail"><use href="#lg-rail"/></svg><svg class="gl g-t"><use href="#lg-t"/></svg><svg class="gl g-wm"><use href="#lg-wm"/></svg></span></span>
          <span class="k2 sf-key" id="bv-grind-toggle" hidden aria-expanded="false"><span>My Strategic Action</span></span>
          <div class="sfpile" id="bv-grind-views" aria-label="Strategic Action views" role="group">${grindViews.map(touch).join('')}</div>
        </div>
        <div class="sfv sfv-sq sfv-v">${touch('visions')}</div>
      </div>`;
    const q=s=>host.querySelector(s), shape=q('.sfcmd'), logo=q('#tz-totem'), ink=q('.sf-lg');
    const sides=[q('.sfv-s'),q('.sfv-v')], layers=q('.sfpile'), grind=q('#bv-grind-toggle');
    const wet=q('#selector-ink-wet'), fibers=q('#selector-ink-fibers');
    const buttons=[...host.querySelectorAll('[data-bv-view]')];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let opened=false, layered=false, chosen='', frame=0;
    function paint(){
      shape.classList.toggle('is-logo',!opened);
      shape.classList.toggle('is-split',opened);
      shape.classList.toggle('is-grind',opened&&layered);
      host.classList.toggle('is-grind-open',opened&&layered);
      host.classList.toggle('is-split',opened);
      sides.forEach(el=>{el.inert=!opened;});
      logo.inert=opened;
      logo.setAttribute('aria-expanded',String(opened));
      grind.hidden=!opened||layered;
      grind.setAttribute('aria-expanded',String(layered));
      layers.inert=!(opened&&layered);
      for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.bvView===chosen));
    }
    function phase(value){
      ink.style.opacity=1-Math.pow(value,1.35);
      ink.classList.toggle('is-diffusing',value>0&&value<1);
      wet.setAttribute('stdDeviation',(value*3.4).toFixed(2));
      fibers.setAttribute('scale',(Math.sin(value*Math.PI/2)*15).toFixed(2));
    }
    function set({open=false,layer=false,view=''}={}){
      cancelAnimationFrame(frame); frame=0;
      opened=open; layered=layer; chosen=view;
      phase(open?1:0); paint();
    }
    logo.addEventListener('click',e=>{
      if(opened||frame||onUnfold()===false) return;
      const keyboard=e.detail===0;
      if(reduced.matches){set({open:true,layer:layered,view:chosen}); onOpen();  return;}
      const start=performance.now();
      function tick(now){
        const p=Math.min(1,(now-start)/1050);
        phase(p);
        if(p>=.68&&!opened){ opened=true; paint(); onOpen();  }
        frame=p<1?requestAnimationFrame(tick):0;
      }
      frame=requestAnimationFrame(tick);
    });
    grind.addEventListener('click',e=>{
      layered=true; paint();
      
    });
    for(const button of buttons) button.addEventListener('click',()=>{
      chosen=button.dataset.bvView; paint(); onView(chosen);
    });
    set();
    return {set,state:()=>({open:opened,layer:layered,view:chosen})};
  }
  return {mount,grindViews};
})();

const roles22={
 art:['Wah','Emmanuelle Levesque','TOTEHM'],
 bag:['Wah','Anastasia Vandycheva','TOTEHM'],
 street:['Wah','Monochrome','Higher']
};
/* LA CARTE EN MODE DISCOVER : chaque chapitre est une étape de la customisation, montrée sur la pièce, en une phrase. */
const examples27={
 art:{
  view:'visions',bridge:'Choose one Element of your TOTEHM.',
  note:'Example only. No commission or artist partnership is implied.',
  chapters:[
   ['Artist','Painting','On the Road','An artist turns it into an original work.',[['Artist','Emmanuelle Levesque'],['Technique','Oil on canvas']]],
   ['Signature','Signature','Your name in brass','Engraved on the plaque, it leads back to your words.',[['Name','0.road'],['Plaque','Laser-engraved brass']]],
   ['Gallery','Room','The first viewing','You see it for the first time at the artist’s gallery.',[['Setting','Lisbon · Illustration']]],
   ['Yours','Artwork','One of one','You approve the quote before the artist begins.',[['Artwork','From €1,500'],['TOTEHM Paper','€500 · Required']]]
  ]
 },
 bag:{
  view:'stories',learned:['Scrolling through short videos on social media.'],
  bridge:'Choose one Element of your TOTEHM.',
  note:'Example only. Artist participation unconfirmed. No affiliation with Hermès, Louis Vuitton or Gucci.',
  chapters:[
   ['Piece','Before','A piece you own','The artist checks its leather and finish first.',[['Piece','Hermès Sac à dépêches 21'],['Surface','Epsom calfskin']]],
   ['Artist','Paint','Painted by hand','The hours Wah lost to scrolling, across the flap.',[['Artist reference','Anastasia Vandycheva'],['Technique','Hand-painted acrylic']]],
   ['Signature','Signature','Your name in leather','Engraved on the label, it leads back to your words.',[['Name','0.timekiller'],['Label','Laser-engraved terracotta leather']]],
   ['Gallery','Room','Back at the gallery','You collect your piece where you left it.',[['Setting','Lisbon · Illustration']]],
   ['Yours','After','One of one','You approve the quote before the artist begins.',[['Hand-painting','From €500'],['TOTEHM Paper','€500 · Required']]]
  ]
 },
 street:{
  view:'visions',bridge:'Choose one Element of your TOTEHM.',
  note:'Concept preview. No official partnership is implied.',
  chapters:[
   ['Style','Portrait','A portrait of hope','Choose a style. Higher selects one of seven AI-assisted illustrations.',[['Style','Monochrome portrait'],['Selection','Higher']]],
   ['Print','Back','Worn on the back','The illustration is printed on your Totehm Cloth.',[['Garment','Champion S149'],['Placement','Back panel']]],
   ['Signature','Signature','Your name on the patch','Anyone who reads it can decode your words.',[['Name','0.hope'],['Patch','Perforated navy label']]],
   ['Yours','Front','Higher over the heart','Choose your Cloth and make it yours.',[['Collection','Champion 2026'],['Planned edition','700 pieces'],['TOTEHM Paper','€500 · Required']]]
  ]
 }
};
function example27(k){
 const e=examples27[k];
 return {...items[k],...e,example:true,key:k,owner:'Wah',
  roles:roles22[k].map((p,i)=>[['Storyteller',k==='street'?'Style':'Artist','Brand'][i],p,i]),
  chapters:[['Words','Origin'],...e.chapters]};
}
const VIEWS27={
 visions:['Vision','#36498c','v'],stories:['My Story','#743169','w'],
 habits:['Action','#333366','h'],repulsions:['Repulsion','#743169','r'],objectives:['Objective','#36498c','o']
};
/* Ce qu'un Totehm Cloth peut aussi porter : un message d'avant les box, une photo, un spot. */
const PLAIN27={message:['Message','#333366'],media:['Photo','#333366'],spot:['Spot','#333366']};
const view27=it=>VIEWS27[it.view]||PLAIN27[it.view];
const INT27={fight:'#E24B4A',flow:'#e48b31',enrich:'#fcbe21',focus:'#378ADD',express:'#1D9E75',celebrate:'#7F77DD',love:'#639922'};
const node27=(type,cls='',value='')=>{
 const n=document.createElement(type);n.className=cls;n.textContent=value;return n;
};
const string27=v=>typeof v==='string'?v.trim():'';
function scene27(it){
 const el=node27('span','origin27'),visual=node27('span','native27'),beam=node27('span','beam27');
 el.append(visual,beam);
 const view=it.view,ctrl=TOTEHM_VIEWS.mount(visual);
 const chosen=visual.querySelector('[data-v="'+view+'"]'),square=chosen.closest('.sfv-sq');
 el.setAttribute('aria-hidden','true');
 const settle=()=>{
  ctrl.set({open:true,layer:true,view});
  square.classList.add('is-on');chosen.classList.add('picked27');visual.classList.add('settled27');
  archive19.dispatchEvent(new Event('projected'));
 };
 if(!motionAllowed.matches)settle();
 else setTimeout(()=>{
  // the name finishes opening before the ink dissolves
  if(!el.isConnected||!archive19.open)return;
  visual.querySelector('#tz-totem').dispatchEvent(new Event('click'));
  setTimeout(()=>{if(el.isConnected&&archive19.open)settle()},1240);
 },880);
 return el;
}
/* La box, telle que totehm.com la montre : ses mots, ses intentions, ce qu'elle a appris. */
function element26(it){
 const box=node27('div','box27'),marks=node27('span','marks27'),words=node27('div','words27',it.full);
 words.dir='auto';words.classList.toggle('short27',it.full.length<170);box.setAttribute('role','group');box.setAttribute('aria-label',view27(it)[0]);
 if(it.closed)box.classList.add('closed27');
 for(const i of it.intentions||[]){
  if(!Object.hasOwn(INT27,i))continue;
  const line=node27('i');line.style.background=INT27[i];marks.append(line);
 }
 box.append(marks,words);
 for(const [label,texts] of [['Learned from',it.learned||[]],...it.linked||[]]){
  if(!texts.length)continue;
  const list=node27('div','learned27');list.append(node27('b','',label));
  for(const l of texts)list.append(node27('span','',l));
  box.append(list);
 }
 return box;
}
function formatDate27(value){
 const t=Date.parse(value);
 return Number.isFinite(t)?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(t):'';
}
function figures27(page,rows,it){
 const details=node27('div','grid20');
 for(const [key,value] of rows){
  if(!value)continue;
  const row=node27('div');
  row.append(node27('span','',key),node27('b',value===it.name?'typed27':'',value));details.append(row);
 }
 if(details.childElementCount)page.append(details);
}
function certificate27(it){
 const box=node27('span','seal27');
 box.append(node27('b','',it.name),node27('span','',it.brand));
 return box;
}
/* [image, texte, façon] : `piece27` pose la pièce sur le noir, `photo27` la montre pleine largeur. */
const PHOTOS27={
 art:{Painting:['/assets/story/art-cut.webp','On the Road, framed, with its brass plaque','piece27'],Artwork:['/assets/story/art-cut.webp','On the Road, framed, with its brass plaque','piece27'],
  Signature:['/assets/story/art-plaque.webp','Brass plaque engraved 0.road','photo27']},
 bag:{Before:['/assets/materialize/before.webp','Hermès Sac à dépêches 21 before customization','photo27','50% 62%'],Paint:['/assets/story/bag-cut.webp','The painted flap, concept preview','piece27'],
  After:['/assets/story/bag-cut.webp','The painted Sac à dépêches 21, concept preview','piece27'],Signature:['/assets/story/bag-plaque.webp','Leather label engraved 0.timekiller','photo27']},
 street:{Portrait:['/assets/story/street-back.webp','The portrait printed on the back','photo27','50% 34%'],Back:['/assets/story/street-back.webp','Champion S149, back','piece27'],
  Front:['/assets/story/street-front.webp','Champion S149, front, with the Higher label','piece27 lit27'],Signature:['/assets/story/street-patch.webp','0.hope on its navy perforated label','photo27']}
};
function media27(it,media){
 if(media==='Origin')return scene27(it);
 if(media==='Certificate')return certificate27(it);
 if(it.pictures?.[media])return later27(it.name+' · '+media,it.pictures[media]);
 if(!it.example)return exhibit27(it,media);
 const [src,alt,cls,at]=media==='Room'?['/assets/materialize/gallery.webp','Illustrative gallery interior in Lisbon','photo27']:PHOTOS27[it.key][media];
 const host=node27('span',cls),img=new Image();img.src=src;img.alt=alt;if(at)img.style.objectPosition=at;
 if(media==='Portrait')img.style.cssText='object-fit:cover;object-position:50% 0;transform:scale(1.5);transform-origin:50% 38%';
 host.append(img);return host;
}
function record19(input){
 const it=typeof input==='string'?example27(input):input;
 const k=it.key,chapters=it.chapters,record=$('record19'),shot=$('shot'),f=$('file20');
 current19=k;
 archive19.dataset.k=k;
 archive19.dataset.mode=it.example?'example':it.draft?'draft':'published';
 $('cardName').textContent=it.name;
 $('cardName').classList.toggle('long27',it.name.length>14);
 archive19.setAttribute('aria-label',it.name+' · TOTEHM Card');
 $('search19').dataset.finish=finishes19[k];query19.value=it.name;
 $('matches').hidden=true;record.hidden=false;$('base20').hidden=false;
 archive19.dataset.view=it.view;
 archive19.style.setProperty('--skin',view27(it)[1]);
 $('class20').textContent=it.example?'Example':it.draft?'Draft':it.kind;
 const reminder=$('element27');reminder.textContent=(it.view==='stories'||it.view==='visions'?'My ':'')+view27(it)[0].replace('My ','');reminder.setAttribute('aria-label',view27(it)[0]+', read the words');
 f.innerHTML='<div id="page21" aria-live="polite"></div><div id="roles22"></div><nav class="trail20" aria-label="Chapters"><div class="dots20"></div></nav>';
 const page=$('page21'),nav=f.querySelector('.dots20');
 let index=0,lock=0,start=null,block=0;
 const credits=it.roles.map(([role,person,chapter],i)=>{
  const b=node27('button');b.type='button';
  b.append(node27('span','',role),node27('span','',person));
  b.onclick=()=>show(chapter);
  $('roles22').append(b);return b
 });
 const buttons=chapters.map(([title],i)=>{const b=node27('button','',title);b.type='button';b.onclick=()=>show(i);nav.append(b);return b});
 function show(n,animate=true){
  if(n<0||n>=chapters.length||closing23)return;
  const dir=n>index?1:-1;index=n;record.scrollTop=0;
  const [chapter,media,title,desc,detail,build]=chapters[n];
  if(!it.example && !it.draft)mediaTask27?.abort();
  const visual=media27(it,media);
  shot.dataset.media=archive19.dataset.media=media;
  reminder.hidden=n===0;
  shot.replaceChildren(visual);
  shot.setAttribute('aria-label','View '+chapters[(n+1)%chapters.length][0]);
  credits.forEach((b,i)=>b.setAttribute('aria-pressed',String(it.roles[i][2]===n)));
  const heading=node27('div','',n===0?view27(it)[0]:title);heading.id='work20';
  page.replaceChildren(heading);
  if(n===0){
    const box=element26(it);page.append(box);
    // the words are printed by the light of the chosen paper
    if(media==='Origin'&&motionAllowed.matches){
      box.style.clipPath='inset(0 0 100% 0)';
      archive19.addEventListener('projected',()=>{box.style.clipPath='';box.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:900,delay:180,fill:'backwards',easing:'cubic-bezier(.3,.6,.2,1)'})},{once:true});
    }
    if(it.bridge)page.append(node27('div','bridge27',it.bridge));
    if(it.by){const line=node27('div','bridge27','Totehmized by '),a=node27('a','by27',it.by[0]);a.href=it.by[1];a.rel='noopener';line.append(a);page.append(line);}
  }else{
    if(desc)page.append(node27('div','prose21',desc));
    if(Array.isArray(detail))figures27(page,detail,it);
    build?.(page);
  }
  if(it.connect&&(n===chapters.length-1||it.closed&&n===0)){
    const b=node27('button','begin27','Connect with my TOTEHM');b.type='button';b.dataset.ecoConnect='1';page.append(b);
  }
  buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===n));b.classList.toggle('past27',i<=n)});
  nav.scrollLeft=buttons[n].offsetLeft-nav.offsetLeft-60;
  if(it.example&&n===chapters.length-1){
    const go=node27('a','begin27','Totehmize');go.href=it.url;
    const preview=window.frameElement?.id==='space-discovery'?window.frameElement.closest('dialog'):null;
    if(preview)go.onclick=e=>{e.preventDefault();preview.close()};
    page.append(go);
  }
  if(animate&&motionAllowed.matches){
    const timing={duration:390,easing:'cubic-bezier(.2,.8,.25,1)'};
    page.getAnimations().forEach(a=>a.cancel());
    page.animate([{opacity:0,transform:'translateX('+dir*30+'px)'},{opacity:1,transform:'none'}],timing);
    visual.animate([{opacity:.12,translate:dir*20+'px 0'},{opacity:1,translate:'0 0'}],timing);
  }
 }
 show(0,false);
 reminder.onclick=()=>show(0);
 /* Une vraie photo s'ouvre en grand là où la page sait le faire ; sinon, toucher la scène avance. */
 shot.onclick=()=>{const img=it.zoom&&shot.querySelector('.workPhoto27 img');img?it.zoom(img.src):show((index+1)%chapters.length)};
 $('stage20').textContent=it.example?'':it.draft?'Local preview':it.stage?it.stage:'Published · '+formatDate27(it.published);
 $('demo19').textContent=it.note;
 record.scrollTop=0;
 archive19.onkeydown=e=>{
  if(e.target===query19||closing23||flight26)return;
  if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();show(({Home:0,End:chapters.length-1,ArrowRight:index+1,ArrowLeft:index-1})[e.key])}
 };
 record.onpointerdown=e=>{start=[e.clientX,e.clientY]};
 record.onpointercancel=()=>start=null;
 record.onpointerup=e=>{
  if(!start)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.25){block=performance.now()+270;show(index-Math.sign(dx))}
 };
 record.preventGhost?.();
 const guard=e=>{if(e.detail && performance.now()<block){e.preventDefault();e.stopImmediatePropagation()}};
 record.addEventListener('click',guard,true);
 record.preventGhost=()=>record.removeEventListener('click',guard,true);
 record.onwheel=e=>{
  if(e.ctrlKey||e.metaKey)return;
  const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
  if(!horizontal && record.scrollHeight>record.clientHeight+3)return;
  const delta=horizontal?e.deltaX:e.deltaY;
  if(!delta)return;
  e.preventDefault();
  const t=performance.now();
  if(t>lock && Math.abs(delta)>=1){show(index+Math.sign(delta));lock=t+430}
  else if(t<lock)lock=Math.max(lock,t+110);
 }
}
function unfold19(){
 if(!motionAllowed.matches || !archive19.open)return;
 const box=(archive19.classList.contains('isSearch')?$('search19'):$('cardName')).getBoundingClientRect(),card=$('record19'),dest=card.getBoundingClientRect();
 card.style.transformOrigin='0 0';
 card.animate([{transform:'translate('+(box.left-dest.left)+'px,'+(box.top-dest.top)+'px) scale('+box.width/dest.width+','+box.height/dest.height+')',opacity:0},{opacity:.9,offset:.46},{transform:'none',opacity:1}],{duration:570,easing:'cubic-bezier(.22,.74,.23,1)'});
}
let origin23=null, focus23=null, closing23=false;
let flight26=null;
function validOrigin(from){
 const r=from?.getBoundingClientRect?.() || from;
 return r?.width>1 && r.height>1 && Number.isFinite(r.left) && Number.isFinite(r.top) ? r : null;
}
function growCard26(from,reverse,done){
 const src=validOrigin(from);
 if(!motionAllowed.matches || !src || !archive19.animate){done();return;}
 const dest=archive19.getBoundingClientRect();
 const target=$('cardName'),end=target.getBoundingClientRect();
 const centerX=src.left+src.width/2-end.left-end.width/2;
 const centerY=src.top+src.height/2-end.top-end.height/2;
 const nameSize=Math.min(src.width*.86/end.width,src.height*.77/end.height);
 const start='translate('+(src.left-dest.left)+'px,'+(src.top-dest.top)+'px) scale('+src.width/dest.width+','+src.height/dest.height+')';
 const beginName='translate('+centerX+'px,'+centerY+'px) scale('+nameSize+')';
 const nodes=Array.from(archive19.children).filter(el=>!el.hidden);
 function layer(cls,r){
  const node=document.createElement('span');
  node.className=cls;
  node.setAttribute('aria-hidden','true');
  Object.assign(node.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  archive19.append(node);
  return node;
 }
 const seed=layer('seed26',dest),word=layer('flyingName',end);
 word.textContent=target.textContent;
 word.style.setProperty('font-size',getComputedStyle(target).fontSize,'important');
 archive19.classList.add('animating26');
 const t={duration:reverse?480:910,fill:'both',direction:reverse?'reverse':'normal'};
 const ease='cubic-bezier(.36,.03,.13,1)';
 const a=seed.animate([{transform:start},{transform:start,offset:.12,easing:ease},{transform:'none',offset:.90},{transform:'none'}],t);
 const b=word.animate([{transform:beginName},{transform:beginName,offset:.12,easing:ease},{transform:'none',offset:.90},{transform:'none'}],t);
 const animations=[a,b,...nodes.map(n=>n.animate([{opacity:0},{opacity:0,offset:.51},{opacity:1}],t))];
 function clean(){
  a.onfinish=null;
  animations.forEach(x=>x.cancel());
  seed.remove();word.remove();
  archive19.classList.remove('animating26');
  flight26=null;
 }
 flight26=clean;
 a.onfinish=()=>{clean();done()};
}
function find19(k,from=null){
 if(closing23)return;
 const opened=archive19.open;
 if(!opened){
  focus23=document.activeElement;
  origin23=from;
  archive19.classList.remove('isSearch');
 }
 record19(k);
 if(!opened)archive19.showModal();
 if(!from||opened){unfold19();return}
 growCard26(from,false,()=>{});
}
function dismiss23(){
 if(!archive19.open||closing23)return;
 closing23=true;
 const finish=()=>{
  archive19.close();archive19.classList.remove('closing23','isSearch');
  origin23=null;closing23=false;
  if(focus23?.isConnected)focus23.focus({preventScroll:true});
 };
 if(flight26){flight26();finish();return}
 if(!motionAllowed.matches||!origin23){finish();return}
 rest27();archive19.classList.add('closing23');
 growCard26(origin23,true,finish);
}
/* La carte est un objet : elle s'incline sous le doigt et la lumière glisse dessus. */
function tilt27(e){
 if(!motionAllowed.matches||flight26||closing23)return;
 const r=archive19.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,st=archive19.style;
 if(x<0||x>1||y<0||y>1){rest27();return}
 archive19.classList.add('is-held');
 st.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');st.setProperty('--rx',((.5-y)*7).toFixed(2)+'deg');
 st.setProperty('--mx',(x*100).toFixed(1)+'%');st.setProperty('--my',(y*100-20).toFixed(1)+'%');
}
function rest27(){
 archive19.classList.remove('is-held');
 for(const p of ['--rx','--ry','--mx','--my'])archive19.style.removeProperty(p);
}
archive19.addEventListener('pointermove',tilt27);
for(const e of ['pointerleave','pointercancel'])archive19.addEventListener(e,rest27);
archive19.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')rest27()});
$('dismiss19').setAttribute('aria-label','Close TOTEHM Card');
$('dismiss19').onclick=dismiss23;
archive19.oncancel=e=>{e.preventDefault();dismiss23()};
archive19.addEventListener('click',e=>{
 if(e.target!==archive19||closing23)return;
 const r=archive19.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss23();
});

/* Public Decode only. Never look up a request, private profile or original upload.
   A public record is not a signature from the artist or an independent appraisal. */
const PROJECT27='https://abujjbkbbiumxrokozph.supabase.co';
const KEY27='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFidWpqYmtiYml1bXhyb2tvenBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTUyODIsImV4cCI6MjA5MDUzMTI4Mn0.1baPwPzAeT91Re9xj6afBrNso-Ri46fvIIwvATZL2us';
const lines27={artwork:'art',luxury:'bag',streetwear:'street'};
async function read27(path,payload,abort){
 const timer=setTimeout(()=>abort.abort(),12500);
 try{
  const result=await fetch(PROJECT27+path,{
   method:'POST',headers:{apikey:KEY27,'Content-Type':'application/json'},
   body:JSON.stringify(payload),signal:abort.signal,credentials:'omit',
   cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
  });
  if(!result.ok)throw Error('Unavailable');
  return await result.json();
 }finally{clearTimeout(timer)}
}
function public27(d){
 if(!d||d.found!==true||d.manual!==true||d.public!==true||d.level!=='public'||
   d.stage!=='shipped'||!string27(d.public_id)||!string27(d.name)||!string27(d.text)||
   !Object.hasOwn(lines27,d.line)||!Object.hasOwn(VIEWS27,d.view)||!formatDate27(string27(d.published_at)))return null;
 const key=lines27[d.line], owner=string27(d.owner),artist=string27(d.artist);
 const kind=items[key].kind,brand=items[key].brand, title=string27(d.title)||d.name;
 const role=key==='street'?'Illustrator':'Artist';
 const it={key,kind,name:d.name,brand,owner,artist,view:d.view,full:d.text,ref:d.public_id,
  intentions:Array.isArray(d.is)?d.is:[],published:d.published_at,
  files:Object.create(null),chapters:[['Words','Origin']],
  roles:[['Storyteller',owner||'Private',0],[role,artist||'Uncredited',1],['Brand',brand,2]],
  note:key==='bag'?'TOTEHM record. No affiliation with Hermès, Louis Vuitton or Gucci.':'Public TOTEHM record · '+kind,
  linked:linked27(d.matter),
  bridge:artist?artist+' interpreted this element of '+(owner?owner+'’s':'a member’s')+' TOTEHM in '+title+'.':'These words are the source of the piece recorded by '+brand+'.'
 };
 if(it.view==='stories' && Array.isArray(d.matter?.repulsion)){
  it.learned=d.matter.repulsion.map(m=>string27(m?.text)).filter(Boolean);
 }
 const slots=key==='art'?['original','final','detail','patch']:['illustration','final','back','front','detail','patch','original'];
 for(const slot of slots){
  const path=string27(d.exhibits?.[slot]);
  if(path && path.startsWith(it.ref+'/') && path.split('/').every(segment=>segment&&segment!=='.'&&segment!=='..'&&!/[\\\x00-\x1F]/.test(segment)))it.files[slot]=path;
 }
 const main=slots.find(slot=>it.files[slot]&&!['patch','detail'].includes(slot))||'Certificate';
 const support=string27(d.garment);
 const workDate=string27(d.created_at);
 const technique=string27(d.technique);
 const about=artist?artist+' translated '+(owner?owner+'’s':'the storyteller’s')+' words into '+(key==='art'?'an original artwork.':key==='bag'?'a painting on a personal object.':'a textile illustration.'):'The public record does not name the artist.';
 it.chapters.push([artist?'Artist':'Work',main,title,about,[[role,artist],['Technique',technique],['Support',support],['Dimensions',string27(d.dimensions)],['Date',workDate]]]);
 const extra=slots.filter(s=>it.files[s]&&s!==main);
 const signature=extra.find(s=>s==='patch')||extra.find(s=>s==='detail');
 it.chapters.push(['Signature',signature||'Certificate',it.name,'The name on the piece links its physical signature to this public record.',[['Brand',brand],['Category',kind],['Work',title]]]);
 for(const slot of extra.filter(s=>s!==signature)){
  const label={original:'Original',front:'Front',back:'Back',detail:'Detail',final:'Piece',illustration:'Print'}[slot];
  if(label)it.chapters.push([label,slot,title,'',[[role,artist],['Technique',technique],['Support',support]]]);
 }
 it.chapters.push(['Record','Certificate',artist?'Certificate of provenance':'Public record',
  artist?'This TOTEHM Card documents how '+artist+' interpreted '+(owner?owner+'’s':'a member’s')+' words in '+title+'.':'This publication links the chosen element to the finished piece. No artist credit is published.',
  [['Public ID',it.ref],['Published',formatDate27(it.published)],['Element',VIEWS27[it.view][0]],['Piece',it.name]]]);
 return it;
}
let mediaTask27=null;
/* Une image qui n'existe pas encore : sa place d'abord, puis elle, ou l'aveu qu'elle manque. */
function later27(alt,source,live=()=>true){
 const host=node27('span','workPhoto27'),unavailable=()=>host.replaceChildren(node27('span','missing27','Image unavailable'));
 host.append(node27('span','missing27','Opening image…'));
 Promise.resolve(source).then(src=>{
  if(!live())return;
  if(!src)throw Error();
  const img=new Image();img.alt=alt;img.referrerPolicy='no-referrer';
  img.onerror=unavailable;img.onload=()=>host.replaceChildren(img);img.src=src;
 }).catch(unavailable);
 return host;
}
function exhibit27(it,slot){
 mediaTask27?.abort();
 const src=it.files[slot],abort=mediaTask27=new AbortController();
 if(!src)return later27('',null);
 const imagePath='/object/sign/creation-gallery/'+src.split('/').map(encodeURIComponent).join('/');
 return later27(it.name+' · '+slot,read27('/storage/v1'+imagePath,{expiresIn:300},abort).then(out=>{
  const signed=string27(out.signedURL||out.signedUrl);
  const target=new URL(signed.startsWith('/object/')?'/storage/v1'+signed:signed,PROJECT27);
  if(target.origin!==PROJECT27||!target.pathname.startsWith('/storage/v1/object/sign/creation-gallery/')||!target.searchParams.has('token'))throw Error();
  return target.href;
 }),()=>!abort.signal.aborted);
}
/* Les mini-box liées, telles que le membre les a allumées. */
function linked27(matter,today=v=>v){
 return Object.entries(matter||{}).map(([key,items])=>{
  const view=today(key);
  return Object.hasOwn(VIEWS27,view)&&Array.isArray(items)?[view==='stories'?'Learned from':VIEWS27[view][0],items.map(m=>string27(m?.text)).filter(Boolean)]:null;
 }).filter(row=>row?.[1].length);
}
/* UN TOTEHM CLOTH DÉCODÉ SUR HIGHER (Wah, 23/12) : la même carte noire. `d` vient de `cloth_page` ; `host` apporte ce que
   seule la page sait faire : l'œuvre signée, mes photos, le dope, la page d'un membre, l'image en grand, le nom du jour d'une vue. */
function cloth27(d,host={}){
 let it;
 if(d?.manual)it=public27(d);
 else if(d?.found===true&&string27(d.name)){
  const luxury=d.line==='luxury',owner=string27(d.owner),style=string27(d.style),garment=string27(d.garment);
  const asked=d.legacy?'message':(host.view||String)(d.view),view=VIEWS27[asked]||PLAIN27[asked]?asked:'message';
  const stage={making:'In the making',production:'In production',shipped:'Shipped',cancelled:'Cancelled'}[d.stage]||'';
  const closed=d.level==='locked';
  it={key:luxury?'bag':'street',kind:luxury?'Luxury':'Streetwear',brand:luxury?'TOTEHM':'Higher',name:d.name,owner,view,closed,stage,
   full:closed?'This element is reserved for its owner and their subscribers.':d.legacy?'“'+string27(d.message)+'”':string27(d.text),
   intentions:closed?[]:d.is||[],linked:closed?[]:linked27(d.matter,host.view),pictures:{},note:luxury?'TOTEHM record. No affiliation with Hermès, Louis Vuitton or Gucci.':'',
   chapters:[['Words',VIEWS27[view]?'Origin':'Certificate']],
   roles:[['Storyteller',owner||'Private',0],...(style?[['Style',style,1]]:[]),['Brand',luxury?'TOTEHM':'Higher',2]]};
  if(d.art)it.pictures.Print=host.art;
  if(d.garment_image)it.pictures.Garment=d.garment_image;
  it.chapters.push(['Print',d.art?'Print':'Certificate',style||'The artwork',d.art?'':d.stage==='shipped'?'Artwork unavailable.':'The artwork lands with the cloth.']);
  it.chapters.push([luxury?'Piece':'Cloth',it.pictures.Garment?'Garment':'Certificate',garment||'Totehm Cloth',string27(d.garment_details),
   [['Size',string27(d.size)],['In this style',d.style_no?'#'+d.style_no+' of '+d.style_of:''],['Created',formatDate27(d.created_at)]]]);
  (host.shots||[]).forEach((shot,i)=>{
   it.pictures['Photo '+(i+1)]=shot.src;
   if(!i)it.chapters.push(['Photos','Photo 1','My photos','',null,page=>{
    const row=node27('div','shots27'),said=node27('div','prose21',string27(shot.txt));
    host.shots.forEach((other,j)=>{const b=node27('button');b.type='button';b.setAttribute('aria-label',string27(other.txt)||'Photo '+(j+1));b.setAttribute('aria-pressed',String(!j));
     b.append(later27('',other.src));
     b.onclick=()=>{$('shot').replaceChildren(later27(string27(other.txt),other.src));said.textContent=string27(other.txt);for(const x of row.children)x.setAttribute('aria-pressed',String(x===b));};
     row.append(b);});
    page.append(said);if(host.shots.length>1)page.append(row);
   }]);
  });
 }
 if(!it)return null;
 if(it.owner&&host.page)it.by=[it.owner,host.page(it.owner)];
 if(host.dope){
  const said=n=>{n=Math.max(0,Math.floor(Number(n)||0));const short=n<1e3?n:n<1e6?+(n/1e3).toFixed(n<1e4?1:0)+'k':+(n/1e6).toFixed(n<1e7?1:0)+'M';return n?short+(n===1?' dope':' dopes'):'Be the first'};
  let count=d.dopes,mine=!!d.i_doped;
  it.chapters.push(['Dope','Certificate',said(count),'',null,page=>{
   const b=node27('button','begin27 dope27','Dope'),names=node27('div','dopers27'),paint=()=>{b.setAttribute('aria-pressed',String(mine));$('work20').textContent=said(count)};
   const list=()=>host.dope.names?.().then(all=>names.replaceChildren(...all.map(n=>{const a=node27('a','',n);a.href=host.page(n);a.rel='noopener';return a})));
   b.type='button';b.onclick=async()=>{b.disabled=true;const out=await host.dope.press();b.disabled=false;if(!out)return;count=out.count;mine=out.doped;paint();list()};
   paint();page.append(b,names);list();
  }]);
 }
 it.connect=!!host.connect;it.zoom=host.zoom;
 return it;
}
/* LE GESTE (Wah, 23/12) : on touche la pièce, elle zoome sur son étiquette ; on touche le nom gravé, la TOTEHM Card s'ouvre
   depuis lui. Aucune étape entre les deux, aucun texte hors de la pièce. Cadres en parts de l'image. */
const TOURS={
 art:{close:'/assets/story/art-plaque.webp',ratio:1128/1350,label:[.073,.463,.93,.813],engraved:[.32,.502,.685,.622]},
 bag:{close:'/assets/story/bag-plaque.webp',ratio:1128/912,label:[.203,.324,.782,.68],engraved:[.304,.365,.697,.496]},
 street:{close:'/assets/story/street-patch.webp',ratio:1440/1160,label:[.35,.469,.65,.601],engraved:[.35,.469,.65,.601]}
};
const cardStyle=document.querySelector('link[href="/card.css"]')?Promise.resolve():new Promise(done=>{
 const link=document.createElement('link');link.rel='stylesheet';link.href='/card.css';link.onload=link.onerror=done;document.head.append(link);
});
let touring=null;
/* `piece` : l'élément de la page qui grandit ; `tag` : son étiquette, en parts de ce cadre. */
async function tour(k,piece,tag,onclose){
 if(touring)return;
 const T=TOURS[k],name=items[k].name,calm=!motionAllowed.matches,d=document.createElement('dialog');
 touring=d;d.className='tour';d.dataset.k=k;d.setAttribute('aria-label',name);
 d.innerHTML='<button type="button" class="tour-close" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13"/></svg></button><button type="button" class="tour-near"><img alt=""><i></i></button>';
 const near=d.querySelector('.tour-near'),img=near.querySelector('img'),halo=near.querySelector('i');
 near.setAttribute('aria-label',(k==='bag'?'Label':k==='street'?'Patch':'Plaque')+' engraved '+name+', open its TOTEHM Card');
 img.src=T.close;
 await Promise.all([cardStyle,img.decode().catch(()=>{})]);
 document.body.append(d);d.showModal();near.focus({preventScroll:true});
 function place(){
  const W=innerWidth,H=innerHeight,[x0,y0,x1,y1]=T.label;
  const label=Math.min(W*.82,470,H*.3*(x1-x0)*T.ratio/(y1-y0));
  const w=label/(x1-x0),h=w/T.ratio;
  Object.assign(near.style,{width:w+'px',height:h+'px',left:W/2-w*(x0+x1)/2+'px',top:H*.4-h*(y0+y1)/2+'px'});
  const [a,b,c,e]=T.engraved;Object.assign(halo.style,{left:a*100+'%',top:b*100+'%',width:(c-a)*100+'%',height:(e-b)*100+'%'});
 }
 place();addEventListener('resize',place);
 /* le même mouvement pour les deux images : l'étiquette de l'une se pose exactement sur celle de l'autre */
 function moves(){
  const p=piece.getBoundingClientRect(),n=near.getBoundingClientRect(),[a,b,c]=tag,[x,y,z]=T.label;
  const s=n.width*(z-x)/(p.width*(c-a)),mid=(r,q)=>[r.left+r.width*(q[0]+q[2])/2,r.top+r.height*(q[1]+q[3])/2];
  const P=mid(p,tag),N=mid(n,T.label),at=(r,m)=>(m[0]-r.left)+'px '+(m[1]-r.top)+'px';
  return {s,p:at(p,P),n:at(n,N),dx:N[0]-P[0],dy:N[1]-P[1]};
 }
 function zoom(back){
  if(calm)return Promise.resolve();
  const m=moves(),t={duration:back?620:860,easing:'cubic-bezier(.5,0,.16,1)',direction:back?'reverse':'normal',fill:'both'};
  piece.style.transformOrigin=m.p;near.style.transformOrigin=m.n;
  const all=[piece.animate([{transform:'none'},{transform:`translate(${m.dx}px,${m.dy}px) scale(${m.s})`}],t),
   near.animate([{transform:`translate(${-m.dx}px,${-m.dy}px) scale(${1/m.s})`,opacity:0},{opacity:0,offset:.35},{opacity:1,offset:.75},{transform:'none',opacity:1}],t),
   d.animate([{backgroundColor:'#0000'},{backgroundColor:'#0000',offset:.3},{backgroundColor:'#000',offset:.8},{backgroundColor:'#000'}],t)];
  return Promise.all(all.map(x=>x.finished)).catch(()=>{}).then(()=>{all.forEach(x=>x.cancel());piece.style.transformOrigin='';});
 }
 const arrive=zoom(false).then(()=>d.classList.add('is-near'));
 let leaving=false;
 async function leave(){
  if(leaving)return;leaving=true;
  await arrive;
  d.classList.remove('is-near');d.classList.add('is-leaving');
  await zoom(true);
  removeEventListener('resize',place);d.close();d.remove();touring=null;
  piece.closest('a,button')?.focus({preventScroll:true});
  onclose?.();
 }
 near.onclick=async()=>{
  await arrive;
  if(leaving||archive19.open)return;
  d.classList.add('is-named');
  archive19.addEventListener('close',leave,{once:true});
  find19(k,halo);
 };
 d.querySelector('.tour-close').onclick=leave;
 d.oncancel=e=>{e.preventDefault();leave();};
 d.onclick=e=>{if(e.target===d)leave();};
}
globalThis.TOTEHM_CARD={tour,open:find19,record:public27,cloth:cloth27,ready:cardStyle,close:dismiss23,touring:()=>touring?(archive19.open?'card':'near'):archive19.open?'card':null};
