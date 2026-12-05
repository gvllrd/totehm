// FIND A SPOT WITH CHATGPT (Wah, 05/12). totehm.com sends ChatGPT ONE opaque reference (sr_…), never the Habit
// text, a coordinate or an id. This module reads it on the server, for the member of THIS grant only, then returns
// the Habit box (WHO · WHAT · WHERE · WHEN, intentions, sound, objectives, visions, repulsions, media metadata),
// the approximate area the member agreed to share at the click, and the permitted Figher Club spots near it —
// Silent or Social, similar Habits, practice slots. ChatGPT asks ONLY for what `ask_only_for` lists.
import {ContextReadError,retrieveElement,getSounds,elementKey,type ElementRef} from './chatgpt-context.ts';
import {enrichPersonalResources} from './chatgpt-resources.ts';
import {clubSpots} from './chatgpt-ecosystem.ts';
type Row=Record<string,any>;
export const SPOT_REQUEST=/^sr_[0-9a-f]{24}$/;
export type FindSpotArgs={request:string;mode?:'social'|'silent';period?:'now'|'future';radius_km?:number;
  from?:string;to?:string;city?:string;similar?:boolean};
const INSTANT=(v:unknown)=>typeof v==='string'&&v.length<=40&&Number.isFinite(Date.parse(v));

export function validFindSpot(a:Row):a is FindSpotArgs{
  if(typeof a.request!=='string'||!SPOT_REQUEST.test(a.request))return false;
  if(a.mode!==undefined&&a.mode!=='social'&&a.mode!=='silent')return false;
  if(a.period!==undefined&&a.period!=='now'&&a.period!=='future')return false;
  if(a.radius_km!==undefined&&!(Number.isFinite(a.radius_km)&&a.radius_km>=1&&a.radius_km<=100))return false;
  if((a.from!==undefined&&!INSTANT(a.from))||(a.to!==undefined&&!INSTANT(a.to)))return false;
  if(a.city!==undefined&&(typeof a.city!=='string'||!a.city.trim()||a.city.length>120))return false;
  if(a.similar!==undefined&&typeof a.similar!=='boolean')return false;
  return true;
}

/** What ChatGPT may still ask: only what neither the box, the click nor the conversation gave. */
export function missing(habit:Row|undefined,request:Row,a:FindSpotArgs){
  const ask:string[]=[];
  if(!request.located&&!a.city&&!habit?.usual_place)ask.push('place: their city or neighbourhood');
  if(!a.from&&!a.to&&!habit?.rhythm_text&&!habit?.freq)ask.push('when: the day or time they want to practise');
  return ask;
}

// The readers are injected so tests can replace them; production uses the connector's own readers.
const READERS={retrieveElement,enrichPersonalResources,getSounds,clubSpots};
export async function findSpot(db:any,grant:{id:string;ecosystem:boolean},uid:string,a:FindSpotArgs,r=READERS){
  const read=await db.rpc('chatgpt_spot_request_read',{p_grant:grant.id,p_ref:a.request});
  if(read.error)throw new ContextReadError('read_failed');
  const q=read.data||{};
  if(q.ok!==true)return {available:false,why:q.why==='expired'?'expired':'unknown',
    next:'Ask the person to tap Find a Spot with ChatGPT again in their Habit box on totehm.com.'};
  const focus:ElementRef={kind:'habit',ref:String(q.habit)};
  const context=await r.enrichPersonalResources(db,uid,await r.retrieveElement(db,uid,focus,8),true);
  const habit=(context.items||[]).find((x:Row)=>x.key===elementKey(focus));
  const sound=habit?.intentions?.length?await r.getSounds(db,uid,habit.intentions.slice(0,1)):{items:[]};
  const located=q.located===true&&Number.isFinite(q.lat)&&Number.isFinite(q.lng);
  const area=located?{lat:q.lat,lng:q.lng,precision_km:11,source:'device_at_click'}:null;
  let spots:Row={available:false,why:'ecosystem_consent_required'};
  if(grant.ecosystem){
    const slot=(res:Row)=>{
      if(!a.from&&!a.to)return res;
      const lo=a.from?Date.parse(a.from):-Infinity,hi=a.to?Date.parse(a.to):Infinity;
      const items=(res.items||[]).filter((x:Row)=>{const t=Date.parse(x.starts_at);return Number.isFinite(t)&&t>=lo&&t<=hi;});
      return {...res,items};
    };
    const one=async(period:'now'|'future')=>{
      try{
        return slot(await r.clubSpots(db,grant.id,{period,mode:a.mode,city:a.city?.trim(),
          habit_ref:a.similar===false?undefined:String(q.habit),habit_match:a.similar===false?undefined:'similar',
          ...(area?{lat:area.lat,lng:area.lng,radius_km:a.radius_km??25}:{}),limit:6}));
      }catch{return {available:false,why:'unavailable',items:[],has_more:false};}
    };
    const periods:('now'|'future')[]=a.period?[a.period]:['now','future'];
    const got=await Promise.all(periods.map(one));
    spots={available:true,...Object.fromEntries(periods.map((p,i)=>[p,got[i]])),
      filters:{mode:a.mode||'all',similar_habits:a.similar!==false,near:!!area||!!a.city,radius_km:area?(a.radius_km??25):null,
        from:a.from||null,to:a.to||null}};
  }
  return {available:true,source:'totehm_find_a_spot',expires_at:q.expires_at,
    habit:context,sound,area,
    ask_only_for:missing(habit,{located},a),
    spots,
    interpretation:'The Habit box is the member\'s own record: WHO, WHAT, WHERE and WHEN come from it before any question. '
      +'The area is the rounded point they shared when they tapped the button (about 11 km), never a live position. '
      +'Club spots are permitted plans, not proof of presence or verified opening hours. Social means meeting people; '
      +'silent means practising quietly near others. Verify real places, hours and weather with search before proposing them.'};
}
