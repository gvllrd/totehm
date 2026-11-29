import { deepStrictEqual, rejects, strictEqual } from 'node:assert';
import { boutiqueProject, BoutiqueProjectError } from './boutique-project.ts';

const user = '11111111-1111-4111-8111-111111111111';
const id = '70a7e16d-e86d-49a3-b47a-97c973061ffd';
const box = { kind: 'story', ref: 'lesson' };
const path = user + '/higher-projects/' + id + '.jpg';

function database() {
  const lookups: Record<string, unknown>[] = [], rpc: string[] = [], uploads: string[] = [];
  const db = {
    from(table: string) {
      strictEqual(table, 'element_media');
      const eq: Record<string, unknown> = {};
      const q = {
        select: () => q,
        eq: (k: string, v: unknown) => { eq[k] = v; return q; },
        is: () => q,
        like: () => q,
        maybeSingle: () => {
          lookups.push(eq);
          return Promise.resolve({ error: null, data: eq.user_id === user && eq.id === id
            ? { kind: 'w', ref: box.ref, path: user + '/existing.jpg', name: 'Morning' } : null });
        },
      };
      return q;
    },
    rpc(name: string) {
      rpc.push(name);
      return Promise.resolve({ error: null, data: name === '_box_shots' ? [] : {
        text: 'Slow is smooth', view: 'stories', matter: { stories: [{ text: 'Start early' }, { text: 'Rest well' }] },
      } });
    },
    storage: { from(bucket: string) {
      strictEqual(bucket, 'element-media');
      return {
        exists: (file: string) => Promise.resolve({ data: file === user + '/existing.jpg' }),
        info: (file: string) => {
          uploads.push(file);
          return Promise.resolve({ error: null, data: file === path ? { contentType: 'image/jpeg', size: 500 } : null });
        },
      };
    } },
  };
  return { db: db as unknown as Parameters<typeof boutiqueProject>[0], lookups, rpc, uploads };
}

Deno.test('a saved photo can drive a piece with or without its own linked box', async () => {
  const { db, lookups, rpc } = database();
  const project = { source: 'media', primary: { id } };
  const without = await boutiqueProject(db, user, { project, box: null, pick: { matter: [{ kind: 'stories', text: 'Start early' }] } });
  strictEqual(without.box, null);
  strictEqual(without.snap.view, 'media');
  deepStrictEqual(without.snap.matter, {});
  deepStrictEqual(lookups[0], { id, user_id: user });
  deepStrictEqual(rpc, []);
  const withBox = await boutiqueProject(db, user, { project, box, pick: { matter: [{ kind: 'stories', text: 'Start early' }] } });
  strictEqual(withBox.snap.view, 'stories');
  deepStrictEqual(withBox.snap.matter, { stories: [{ text: 'Start early' }] });
  deepStrictEqual(withBox.snap.shots, without.snap.shots);
  await rejects(() => boutiqueProject(db, user, { project, box: { ...box, ref: 'different' } }),
    (e) => e instanceof BoutiqueProjectError && e.code === 'choose_a_box');
});

Deno.test('a new photo can enter a project by verified storage reference only', async () => {
  const { db, uploads } = database();
  const made = await boutiqueProject(db, user, { project: { source: 'box', uploads: [{ id, path: 'someone-else/photo.jpg' }] }, box });
  strictEqual((made.snap.shots as { path: string }[])[0].path, path);
  const project = { source: 'spot', primary: { id, uploaded: true, place: 'Lisbon' } };
  const spot = await boutiqueProject(db, user, { project });
  deepStrictEqual(spot.snap.shots, [{ kind: 'spot', id, bucket: 'element-media', path, txt: 'Lisbon' }]);
  deepStrictEqual(uploads, [path, path]);
  await rejects(() => boutiqueProject(db, user, { project: { ...project, primary: { id, uploaded: true } } }),
    (e) => e instanceof BoutiqueProjectError && e.code === 'source_photo');
  await rejects(() => boutiqueProject(db, 'other-uid', { project }),
    (e) => e instanceof BoutiqueProjectError && e.code === 'source_photo');
});
