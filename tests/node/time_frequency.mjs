import assert from 'node:assert/strict';
import {checkInRhythm, FREQS} from '../../com/habit-rhythm.mjs';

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
console.log(JSON.stringify({suite:'Time Frequency check-in decisions',checks:examples.length+FREQS.length+unclear.length+10}));
