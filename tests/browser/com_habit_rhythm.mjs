// Real native box/editor, fake accounts and persistence. No production writes or models.
// The Time Frequency is asked in ONE place, its button in the Habit box: the member's words are the
// Time Frequency, the recognised option is what TotehmBot follows, said underneath.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {launch,page,USER} from './harness.mjs';
import {elementURL} from '../../backend/supabase/functions/_shared/chatgpt-context.ts';
import {CHECK_IN_CHOICES} from '../../com/habit-rhythm.mjs';
const out=process.argv[2]||'work/habit-rhythm';fs.mkdirSync(out,{recursive:true});
const origin='https://www.totehm.com',browser=await launch();let checks=0;
const check=(v,m)=>{assert(v,m);checks++;};
const original='Lire vingt minutes chaque soir';
const tree={signed_in:true,objectives:[],repulsions:[],stories:[],visions:[],objs:{}};
async function sample(width,member=false,words=null){
 let stored=[{t:original,f:'weekly',is:['focus'],o:null,...(words?{rhythm_text:words}:{})}];const writes=[];
 const p=await page(browser,{dir:'com',origin,viewport:{width,height:844},hasTouch:width<700,
  tables:{profiles:[{pseudo:'fixture'}],totehms:()=>[{user_id:USER.id,habits:stored,updated_at:'2026-11-12T12:00:00Z'}]},
  rpc:{my_totehm:tree,totehm_read:{...tree,ok:true,pseudo:'artist',habits:stored},my_landing:{signed_in:true,pseudo:'fixture'},element_orders_for:{ok:true,orders:{}},habit_rename_links:{ok:true}},
  network:(url,req)=>{if(url.pathname==='/rest/v1/totehms'&&req.method()==='POST'){
   const body=JSON.parse(req.postData());stored=body.habits;writes.push(structuredClone(body.habits));return {status:200,contentType:'application/json',body:'[]'};
  }return null;}});
 await p.pg.goto(elementURL({kind:'habit',ref:original},member?'artist':null));
 await p.pg.waitForFunction(()=>window.__totehm_element_link?.().state==='opened',null,{timeout:15000});
 return {...p,writes,stored:()=>stored};
}
const opened=async(pg,ref)=>{await pg.goto(elementURL({kind:'habit',ref}));await pg.waitForFunction(()=>window.__totehm_element_link?.().state==='opened');};
try{
 for(const width of [390,1280]){
  const {pg,ctx,log,writes,stored}=await sample(width);
  const box=pg.locator('#habits .habit.open'),button=pg.locator('#habits .habit.open [data-pk^="freq:h:"]');
  const says=()=>box.locator('.pk-say').allTextContents();
  check(!await pg.locator('[data-rhythm],[data-rhythm-preview],[data-rhythm-ignore]').count(),'The Habit title proposes nothing: one place asks the Time Frequency');
  check(await button.textContent()==='weekly ▾','Without words, the button shows the stored option');
  check((await says()).includes('TotehmBot asks: weekly'),'The box says what TotehmBot follows');
  check(writes.length===0,'Opening an existing Habit never changes its Time Frequency');
  const current=pg.locator('#habits .habit.open [data-edit]');
  await current.fill('毎朝20分間読む');
  check(await current.evaluate(e=>document.activeElement===e),'Typing in the title keeps the editor and the caret');
  await pg.waitForTimeout(2800);
  check(stored()[0].f==='weekly'&&stored()[0].t==='毎朝20分間読む','A timing inside the title never changes the Time Frequency');
  check(log.rpc.some(r=>r.name==='habit_rename_links'&&r.body.p_old===original&&r.body.p_new==='毎朝20分間読む'),'Native rename flow retains links and tracking history');
  await current.fill('Read every day at 07:30');await pg.waitForTimeout(2800);
  check(stored()[0].f==='weekly','A clock time in the title is not a Time Frequency either');

  await button.click();
  let words=pg.locator('[data-fqin]');
  const on=()=>pg.locator('.pk-o.on[data-fq]').evaluateAll(l=>l.map(b=>b.dataset.fq.split('|')[1]));
  const offered=await pg.locator('[data-fq]').evaluateAll(l=>l.map(b=>b.dataset.fq.split('|')[1]));
  check(offered.join()===CHECK_IN_CHOICES.flat().join(),'The list offers only what TotehmBot follows');
  check(!offered.some(id=>['every_minute','hourly','every_birthday','every_1st_month','every_15th_month','randomly'].includes(id)),'Options the bot never keeps are not offered');
  const days=await pg.locator('.pk-days .pk-o').evaluateAll(l=>l.map(b=>Math.round(b.getBoundingClientRect().top)));
  check(days.length===7&&days.every(t=>t===days[0]),'The seven days share one row');
  check((await pg.locator('.pk-days .pk-o').first().getAttribute('aria-label'))==='every monday','A short day still says its full option');
  await pg.locator('.pk-days').scrollIntoViewIfNeeded();await pg.screenshot({path:out+'/list-'+width+'.png'});
  await words.fill('2x/week at 7am');
  check(await pg.locator('[data-fq-feedback]').textContent()==='TotehmBot asks: twice a week'&&(await on()).join()==='twice_week','Typing previews what TotehmBot will ask');
  check(stored()[0].f==='weekly','A preview is not a save');
  const originalEditor=await words.elementHandle();await words.fill('3x/week at 7am');
  check((await on()).join()==='weekly'&&await words.evaluate((e,old)=>e===old,originalEditor),'Three sessions stay one weekly check-in, and the editor stays in place');
  await words.press('Enter');await pg.waitForTimeout(1100);
  check(stored()[0].f==='weekly'&&stored()[0].rhythm_text==='3x/week at 7am'&&stored()[0].t==='Read every day at 07:30','Enter keeps the words and the option, the Habit unchanged');
  check(await button.textContent()==='3x/week at 7am ▾','The button shows the member’s own words');
  check((await says()).includes('TotehmBot asks: weekly'),'Under the words, what TotehmBot follows');
  check(!/check-in|rhythm/i.test(await box.textContent()),'The box speaks one word: Time Frequency');
  await pg.screenshot({path:out+'/words-'+width+'.png'});

  await opened(pg,'Read every day at 07:30');
  await button.click();words=pg.locator('[data-fqin]');
  check(await words.inputValue()==='3x/week at 7am','The words reload from cloud/cache through the native box');
  await pg.locator('[data-fq$="|weekly"]').click();await pg.waitForTimeout(1100);
  check(stored()[0].rhythm_text==='3x/week at 7am','Selecting the existing option preserves the words');
  await button.click();words=pg.locator('[data-fqin]');
  for(const [mot,id] of [['deux fois par mois','twice_month'],['todas as manhãs','every_morning'],['zweimal pro Woche','twice_week'],['los domingos','every_sunday']]){
    await words.fill(mot);await words.blur();await pg.waitForTimeout(1100);
    check(stored()[0].f===id&&stored()[0].rhythm_text===mot,'Leaving the field saves « '+mot+' » with '+id);
  }
  await words.fill('2x/week');
  await words.evaluate(el=>{el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));el.value='毎朝';el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText'}));});
  check(!(await pg.locator('[data-fq-feedback]').textContent()).includes('every morning'),'An IME composition is not parsed mid-word');
  await words.dispatchEvent('compositionend');
  check(await words.evaluate(e=>document.activeElement===e)&&(await pg.locator('[data-fq-feedback]').textContent()).includes('every morning'),'Composition completion updates the choice while keeping the caret');
  await words.fill('le lundi');await pg.waitForTimeout(1000);
  check(stored()[0].f==='every_sunday','A pause on a recognized prefix cannot change the saved option');
  await words.fill('pas le lundi');
  check((await on()).join()==='every_sunday'&&await pg.locator('[data-fq-feedback]').textContent()==='TotehmBot asks: every sunday','A negative weekday phrase keeps the current option, and says it');
  await words.press('Enter');await pg.waitForTimeout(1100);
  check(stored()[0].f==='every_sunday'&&stored()[0].rhythm_text==='pas le lundi','The exact words are saved without flipping the schedule');
  await button.click();
  await pg.locator('[data-fq$="|monthly"]').click();await pg.waitForTimeout(1100);
  check(stored()[0].f==='monthly'&&stored()[0].rhythm_text==='pas le lundi','A tap corrects what TotehmBot follows and keeps the words');
  await pg.reload();await pg.waitForFunction(()=>window.__totehm_lv);
  await opened(pg,'Read every day at 07:30');
  check(await button.textContent()==='pas le lundi ▾'&&(await says()).includes('TotehmBot asks: monthly'),'A reload keeps the words and the explicit option');
  await button.click();
  await pg.locator('[data-fq$="|sometimes"]').click();await pg.waitForTimeout(1100);
  check(stored()[0].f==='sometimes'&&(await says()).includes('TotehmBot never asks'),'Sometimes says plainly that TotehmBot never asks');

  await pg.locator('#habits .habit.open .w-x').click();
  await pg.locator('[data-add="h"]').click();
  const fresh=pg.locator('#habits .habit.open [data-edit]');
  await fresh.evaluate(el=>{
   el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));el.textContent='أقرأ كل يوم';
   el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText'}));
  });
  await fresh.dispatchEvent('compositionend');
  check(await fresh.evaluate(e=>e.dir==='auto'&&getComputedStyle(e).direction==='rtl'),'The native text field follows Arabic direction without changing the box');
  await pg.waitForTimeout(2800);check(stored().at(-1).f===null,'A new Habit gets no Time Frequency from its title');
  check(!(await box.textContent()).includes('TotehmBot'),'Nothing is said about TotehmBot before a Time Frequency exists');
  await pg.screenshot({path:out+'/arabic-'+width+'.png'});
  check(await button.evaluate(b=>b.classList.contains('vit')),'An empty Time Frequency invites the tap');
  await button.click();words=pg.locator('[data-fqin]');
  await words.fill('quand il pleut');await words.press('Enter');await pg.waitForTimeout(1100);
  check(stored().at(-1).f===null&&stored().at(-1).rhythm_text==='quand il pleut','Words without a clear option are kept, and TotehmBot follows nothing');
  check(await button.textContent()==='quand il pleut ▾'&&await button.evaluate(b=>b.classList.contains('vit'))&&(await says()).includes('TotehmBot asks nothing yet'),'Words without an option keep inviting the choice (an adopted Habit arrives like this)');
  await button.click();words=pg.locator('[data-fqin]');
  await words.fill('كل يوم');await words.press('Enter');await pg.waitForTimeout(1100);
  check(stored().at(-1).t==='أقرأ كل يوم'&&stored().at(-1).f==='daily'&&stored().at(-1).rhythm_text==='كل يوم','New multilingual Habits use the same Time Frequency field');
  check(!await button.evaluate(b=>b.classList.contains('vit'))&&(await says()).includes('TotehmBot asks: daily'),'Once TotehmBot has an option, the invitation stops');
  check(!await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),'Words, list and buttons fit the viewport');
  check(!log.functions.length&&!log.network.some(u=>/openai|anthropic/i.test(String(u))),'Recognition never invokes an Edge Function or external model');
  check(!log.rpc.some(r=>r.name==='tracking_settings_set'),'A Time Frequency cannot change bot settings or consent');
  check(!log.errors.some(e=>e.startsWith('pageerror')),'No runtime errors');
  await ctx.close();
 }
 {const words='chaque soir après le travail';
  const {pg,ctx,writes,log}=await sample(390,true,words);
  check(await pg.locator('#habits .habit.open').count()===1,'A subscriber opens the creator’s Habit');
  check(!await pg.locator('[data-fqin],[data-edit],[data-pk^="freq:"]').count(),'Member content stays read-only with no Time Frequency controls');
  check((await pg.locator('#habits .habit.open .pk-say').allTextContents()).includes(words),'A subscriber reads the creator’s own words');
  check(!(await pg.locator('#habits .habit.open').textContent()).includes('TotehmBot'),'A subscriber never reads the creator’s bot setting');
  check(writes.length===0&&!log.rpc.some(r=>/rename|_set/.test(r.name)),'Reading a creator Habit never sets a Time Frequency or changes its source');await ctx.close();
 }
 console.log(JSON.stringify({suite:'Time Frequency in the Habit box',checks,passed:checks}));
}finally{await browser.close();}
