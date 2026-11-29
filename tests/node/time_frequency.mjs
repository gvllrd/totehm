import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkInRhythm, FREQS, CHECK_IN_CHOICES, NEVER_ASKED, totehmBotAsks} from '../../com/habit-rhythm.mjs';

const examples = [
  ['tous les matins','every_morning'],['chaque soir','every_evening'],['le lundi','every_monday'],
  ['deux fois par mois','twice_month'],['de temps en temps','sometimes'],['du lundi au vendredi','every_weekday'],
  ['every day at 7am','daily'],['every other day','every_other_day'],['twice a week','twice_week'],
  ['2x/week at 7am','twice_week'],['todas as manhãs','every_morning'],['duas vezes por semana','twice_week'],
  ['todas as segundas-feiras','every_monday'],['aos domingos','every_sunday'],['em dias alternados','every_other_day'],
  ['jeden Morgen','every_morning'],['zweimal pro Woche','twice_week'],['montags bis freitags','every_weekday'],
  ['cada día','daily'],['dos veces por semana','twice_week'],['los domingos','every_sunday'],
  ['毎朝','every_morning'],['أقرأ كل يوم','daily'],
];
for(const [words,frequency] of examples)assert.equal(checkInRhythm(words).frequency,frequency,words);
for(const {label,id} of FREQS)assert.equal(checkInRhythm(label).frequency,id,label);
const unclear = [
  'lundi, mercredi et vendredi à 18 h','segunda, quarta e sexta às 18h','às segundas e quartas',
  'pas le lundi','not on Mondays','no los lunes','nicht montags','45 minutes','à 19h',
  'a cada 15 dias','avant de dormir','quand il pleut',"n'importe quoi sans rythme",'',
];
for(const words of unclear)assert.equal(checkInRhythm(words).frequency,null,words);
for(const words of ['trois fois par semaine à 7h','three times a week','três vezes por semana','tres veces por semana','dreimal pro Woche']){
  const rhythm=checkInRhythm(words);
  assert.equal(rhythm.frequency,'weekly',words);
  assert.equal(rhythm.target?.count,3,words);
}

// The box never promises what TotehmBot does not do: read the bot's own SQL, latest definition first.
const dir=new URL('../../backend/supabase/migrations/',import.meta.url);
const latest=re=>fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()
  .map(f=>fs.readFileSync(new URL(f,dir),'utf8')).filter(s=>re.test(s)).at(-1);
const minutes=new Set([...latest(/function public\._freq_minutes/).matchAll(/when '([a-z0-9_]+)'\s+then\s+\d+/g)].map(m=>m[1]));
const refused=new Set([...latest(/function public\.tracking_due/).matchAll(/mins is null or p_frequency='([a-z0-9_]+)'/g)].map(m=>m[1]));
assert(minutes.size>20&&refused.size>0,'the bot rules are read from SQL');
const asked=id=>minutes.has(id)&&!refused.has(id);
let truths=0;
for(const {id} of FREQS){assert.equal(totehmBotAsks(id)==='TotehmBot never asks',!asked(id),id);truths++;}
assert.deepEqual([...NEVER_ASKED].sort(),FREQS.map(f=>f.id).filter(id=>!asked(id)).sort());
const offered=CHECK_IN_CHOICES.flat();
assert.equal(new Set(offered).size,offered.length,'each option once');
for(const id of offered)assert(FREQS.some(f=>f.id===id),id);
for(const id of offered.filter(id=>id!=='sometimes'))assert(asked(id),'offered but never asked: '+id);
assert(offered.length<FREQS.length,'the box offers a shorter list than the 33');
assert.equal(totehmBotAsks(null),'TotehmBot asks nothing yet');
assert.equal(totehmBotAsks('unknown'),'TotehmBot asks nothing yet');
assert.equal(totehmBotAsks('weekly'),'TotehmBot asks: weekly');
assert.equal(totehmBotAsks('every_minute'),'TotehmBot asks: several times a day');
assert.equal(totehmBotAsks('seasonal'),'TotehmBot asks: every quarter');
console.log(JSON.stringify({suite:'Time Frequency check-in decisions',checks:examples.length+FREQS.length+unclear.length+10+truths+offered.length+7}));
