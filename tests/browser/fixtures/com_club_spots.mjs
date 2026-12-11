// Données fictives communes à la comparaison des deux vues Spots.
export const ID = '11111111-1111-4111-8111-111111111111';
export const PHOTO = 'recette/lisbon-1.webp';
export const POSITION = {latitude:38.7223,longitude:-9.1393};
export const ADRESSES = [{lat:'38.7167',lon:'-9.1411',display_name:'Praça do Rossio, Lisbon, Portugal'}];

export function fixtureSpots({refusPublication=false,session=true}={}){
  const maintenant=Date.now(), iso=decalage=>new Date(maintenant+decalage).toISOString();
  const objectif={id:'o1',text:'Run a half marathon',target_at:iso(30*864e5),is:['fight']};
  const vision={id:'v1',text:'A life outdoors',is:['flow'],vision:true};
  const repulsion={id:1,text:'Skip the training',hs:['Run the hill'],is:['fight']};
  const habit={name:'Run the hill',audience:'subscribers',freq:'every_morning',ints:['fight','focus'],
    objectives:[objectif,vision],repulsions:[repulsion]};
  const perso={name:'Walk at sunrise',audience:'private',freq:'every_morning',ints:['flow'],objectives:[],repulsions:[]};
  const habitAudience=()=>Object.fromEntries([habit,perso].map(h=>[h.name,h.audience]));
  const habits=[{t:habit.name,t0:habit.name,is:habit.ints,f:habit.freq,o:objectif.id},
    {t:perso.name,t0:perso.name,is:perso.ints,f:perso.freq}];
  function spot(id,quand,h,place,lat,lng,comment,extra={}){
    return {id,habit:h.name,intentions:h.ints,creator:id==='now'?'KAI':'NIA',mine:id==='now',city:'Lisbon',
      audience:'figher',mode:'social',location:'on',starts_at:iso(quand),ends_at:iso(quand+36e5),duration_min:60,
      exact:{lat,lng,place},habit_box:h,comment,...extra};
  }
  const spots={now:[spot('now',-6e4,habit,'Jardim da Alameda',38.7372,-9.1367,'Meet at the trail entrance.',{photo:PHOTO})],
    past:[spot('past',-864e5,{...habit,name:'Read by the river',ints:['focus'],objectives:[],repulsions:[]},
      'Ribeira das Naus',38.709,-9.141,'One chapter by the river.')],
    future:[spot('future',864e5,{...habit,name:'Walk with a friend',ints:['love'],objectives:[],repulsions:[]},
      'Miradouro da Graça',38.717,-9.131,'Bring walking shoes.')]};
  const feed=b=>{
    const items=spots[b.p_period]||[];
    return {ok:true,period:b.p_period,items,total:items.length,has_more:false,next_offset:items.length,as_of:iso(0)};
  };
  let prochain=1;
  function publier(b,periode){
    if(!session) return {ok:false,why:'signin'};
    const h=[habit,perso].find(h=>h.name===b.p_habit);
    if(!h) return {ok:false,why:'habit'};
    if(h.audience==='private'&&b.p_audience!=='private') return {ok:false,why:'box_private'};
    if(refusPublication){ refusPublication=false; return {ok:false,why:'box_private'}; }
    const id='recette-'+prochain++;
    spots[periode].unshift(spot(id,periode==='now'?-1000:Date.parse(b.p_starts_at)-maintenant,h,b.p_place||'Lisbon',
      b.p_lat,b.p_lng,b.p_comment,{creator:'KAI',mine:true,audience:b.p_audience,mode:b.p_mode}));
    return {ok:true,id,audience:b.p_audience};
  }
  return {
    tables:{profiles:[{pseudo:'KAI'}],totehms:[{user_id:ID,habits,vis:'private'}]},
    rpc:{
      my_landing:{signed_in:session,pseudo:'KAI',figher:true},my_totehm:{signed_in:session,objectives:[objectif],visions:[vision],
        repulsions:[repulsion],stories:[],objs:{[habit.name]:[objectif.id]}},
      sso_epoch:1,spot_rules:{clip_seconds:33,clip_max_bytes:48000000,duration_min:5,duration_max:720,horizon_days:90},
      element_media_list:{ok:true,items:[]},habit_spaces:{ok:true,mine:true,habits:[]},
      club_spots:feed,club_spots_of:feed,space_habits:()=>({ok:true,habits:[habit,perso]}),
      club_vitrine:()=>({ok:true,items:Object.keys(spots).map(when=>({city:'Lisbon',when,intentions:spots[when][0].intentions}))}),
      spot_get:b=>{const s=Object.values(spots).flat().find(s=>s.id===b.p_id);return session&&s?{ok:true,spot:s}:{ok:false,why:'not_found'};},
      my_box_audiences:()=>({ok:true,h:habitAudience(),t:{},r:{},w:{},v:{}}),
      box_audience_set:b=>{
        const h=[habit,perso].find(h=>h.name===b.p_id);
        if(!h||!session) return {ok:false,why:'box'};
        h.audience=b.p_audience;
        return {ok:true,kind:b.p_kind,audience:h.audience};
      },
      spot_create_audience:b=>publier(b,'now'),spot_schedule_audience:b=>publier(b,'future'),spot_box_set:{ok:true}
    }
  };
}
