import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const owner = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const grant = '10000000-0000-4000-8000-000000000003';
const read = async () => (await db.query('select public.chatgpt_activity($1,7) as chapter', [grant])).rows[0].chapter;

try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create table public.chatgpt_grants(id uuid, user_id uuid, scope text[], resource text, revoked_at timestamptz);
    create table public.tracking_settings(user_id uuid, share_chatgpt boolean);
    create function public.tracking_settings_for(uuid) returns jsonb language sql stable as
      $$select '{"timezone":"Europe/Lisbon"}'::jsonb$$;
    create table public.totehm_journal(id bigint generated always as identity, user_id uuid, at timestamptz,
      box text, kind text, label text, intention text);
    create table public.spot_plans(spot_id uuid default gen_random_uuid(), user_id uuid, habit text,
      created_at timestamptz, starts_at timestamptz, duration_min int, city text, place text,
      audience text, mode text, comment text, status text, format text, lat numeric);
    create table public.habit_outcomes(id bigint, user_id uuid, habit_text text);
    create table public.tracking_checkins(user_id uuid, outcome_id bigint, status text, reported_at timestamptz, note text);
    insert into public.chatgpt_grants values ('${grant}','${owner}',array['totehm:read'],'https://www.totehm.com/mcp',null);
    insert into public.totehm_journal(user_id,at,box,kind,label) values
      ('${owner}',now(),'h','edited','My written Habit'),
      ('${owner}',now(),'track','tracked_no_time','Private practice A'),
      ('${owner}',now(),'h','tracked_no_energy','Private practice B'),
      ('${owner}',now(),'track','legacy','Private practice C'),
      ('${other}',now(),'h','edited','Other user record');
    insert into public.habit_outcomes values (1,'${owner}','Practice Habit'),(2,'${other}','Foreign Habit');
    insert into public.tracking_checkins values
      ('${owner}',1,'no_time',now(),'Private note'),
      ('${owner}',2,'no_energy',now(),'Mismatched owner'),
      ('${other}',2,'on_it',now(),'Foreign note');
    insert into public.spot_plans(user_id,habit,created_at,starts_at,status,format,lat) values
      ('${owner}','New plan',now(),now()+interval '2 days','published','spot',38),
      ('${owner}','Earlier plan in period',now()-interval '8 days',now()-interval '1 day','published','spot',38),
      ('${owner}','Cancelled',now(),now()+interval '1 day','cancelled','spot',38),
      ('${owner}','Out of period',now()-interval '8 days',now()+interval '8 days','published','spot',38),
      ('${other}','Foreign plan',now(),now(),'published','spot',38),
      ('${owner}','Old format',now(),now(),'published','space',38);
  `);
  await db.exec(await readFile(new URL('../../backend/supabase/migrations/20261128174900_chatgpt_chapter_practice_privacy.sql', import.meta.url), 'utf8'));

  const privateChapter = await read();
  assert.equal(privateChapter.available, true);
  assert.equal(privateChapter.practice_shared, false);
  assert.equal(privateChapter.answers, null);
  assert.deepEqual(privateChapter.gestures.map(event => event.label), ['My written Habit']);
  assert.equal(privateChapter.gestures_truncated, false);
  assert.deepEqual(privateChapter.spots.map(spot => spot.habit), ['Earlier plan in period','Cancelled','New plan']);
  assert.equal(privateChapter.spots[1].url, null);
  assert.match(privateChapter.spots[2].url, /^https:\/\/www\.totehm\.com\/totehm\?open=spot&id=[a-f\d-]+$/);
  assert(privateChapter.spots.every(spot => !('lat' in spot)));
  await db.query('insert into public.tracking_settings values ($1,true)', [owner]);
  await db.exec('set role service_role');
  const sharedChapter = await read();
  assert.equal(sharedChapter.practice_shared, true);
  assert.deepEqual(sharedChapter.answers.map(row => [row.habit, row.answer]), [['Practice Habit','no_time']]);
  assert(!JSON.stringify(sharedChapter).includes('Private note'));
  assert.deepEqual(sharedChapter.gestures, privateChapter.gestures);
  await db.exec('reset role');
  await db.query('update public.tracking_settings set share_chatgpt=false where user_id=$1', [owner]);
  const privateAgain = await read();
  assert.equal(privateAgain.practice_shared, false);
  assert.equal(privateAgain.answers, null);
  assert.deepEqual(privateAgain.gestures, privateChapter.gestures);
  await db.query(`insert into public.totehm_journal(user_id,at,box,kind,label)
    select $1, now(), 'h', 'edited', i::text from generate_series(1,400) as i`, [owner]);
  const bounded = await read();
  assert.equal(bounded.gestures.length,400);
  assert.equal(bounded.gestures_truncated,true);
  await db.exec('set role authenticated');
  await assert.rejects(read, error => error.code === '42501');
  await db.exec('reset role');
  await db.query('update public.chatgpt_grants set revoked_at=now() where id=$1', [grant]);
  assert.deepEqual(await read(), {available:false,why:'unavailable'});
  console.log('My Chapter SQL: share off/on/revoked, owner isolation, bounded gestures and distinct spot plans passed');
} finally {
  await db.close();
}
