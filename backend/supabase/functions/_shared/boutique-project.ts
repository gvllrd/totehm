import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

const BOX_KINDS = ['habit', 'objective', 'repulsion', 'story', 'vision'];
const MEDIA_KINDS: Record<string, string> = { h: 'habit', o: 'objective', r: 'repulsion', w: 'story', v: 'vision' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Reference = { kind: string; ref: string };
type Photo = { kind: 'media' | 'spot'; id: string; bucket: string; path: string; txt: string };
type Source = 'box' | Photo['kind'];

export class BoutiqueProjectError extends Error {
  constructor(readonly code: string, readonly status: number) { super(code); }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function fail(code: string, status: number): never {
  throw new BoutiqueProjectError(code, status);
}

function ref(value: unknown): Reference | null {
  if (value == null) return null;
  const input = record(value);
  const kind = input.kind === 'wisdom' ? 'story' : String(input.kind ?? '');
  const key = String(input.ref ?? '');
  if (!BOX_KINDS.includes(kind) || !key) fail('choose_a_box', 422);
  return { kind, ref: key };
}

async function uploadedPhoto(db: SupabaseClient, user: string, input: Record<string, unknown>, kind: Photo['kind']): Promise<Photo> {
  const id = String(input.id ?? '').toLowerCase();
  if (!UUID.test(id)) fail('source_photo', 422);
  const txt = kind === 'spot' ? (typeof input.place === 'string' ? input.place.trim().slice(0, 100) : '') : 'Project photo';
  if (kind === 'spot' && txt.length < 2) fail('source_photo', 422);
  const bucket = 'element-media', path = `${user}/higher-projects/${id}.jpg`;
  // The path is derived here. No upload is written to element_media or spot_plans.
  const { data, error } = await db.storage.from(bucket).info(path);
  if (error || !data || data.contentType !== 'image/jpeg' || !data.size || data.size > 6_000_000) fail('source_photo', 422);
  return { kind, id, bucket, path, txt };
}

async function existingPhoto(db: SupabaseClient, user: string, id: string, kind: Photo['kind']): Promise<{ photo: Photo; box: Reference }> {
  if (kind === 'media') {
    const { data, error } = await db.from('element_media').select('kind,ref,path,name')
      .eq('id', id).eq('user_id', user).is('removed_at', null).like('mime', 'image/%').maybeSingle();
    if (error) throw error;
    if (!data?.path || !MEDIA_KINDS[data.kind]) fail('source_photo', 422);
    return { photo: { kind, id, bucket: 'element-media', path: data.path, txt: data.name || 'Photo' },
      box: { kind: MEDIA_KINDS[data.kind], ref: String(data.ref) } };
  }
  const { data, error } = await db.from('spot_plans').select('habit,photo,place,venue,city')
    .eq('spot_id', id).eq('user_id', user).eq('status', 'published').maybeSingle();
  if (error) throw error;
  if (!data?.photo || !data.habit) fail('source_photo', 422);
  return { photo: { kind, id, bucket: 'moments', path: data.photo, txt: data.place || data.venue || data.city || 'Spot' },
    box: { kind: 'habit', ref: data.habit } };
}

/** Rebuild the artwork input from references and the authenticated owner's data. */
export async function boutiqueProject(db: SupabaseClient, user: string, body: Record<string, unknown>) {
  const project = record(body.project);
  const source = (body.project == null ? 'box' : project.source) as Source;
  if (source !== 'box' && source !== 'media' && source !== 'spot') fail('source_photo', 422);
  const box = ref(body.box);
  let primary: Photo | null = null;
  if (source === 'box') {
    if (!box) fail('choose_a_box', 422);
  } else {
    const input = record(project.primary), id = String(input.id ?? '').toLowerCase();
    if (!UUID.test(id)) fail('source_photo', 422);
    if (input.uploaded === true) {
      if (box) fail('choose_a_box', 422);
      primary = await uploadedPhoto(db, user, input, source);
    } else {
      const linked = await existingPhoto(db, user, id, source);
      if (box && (box.kind !== linked.box.kind || box.ref !== linked.box.ref)) fail('choose_a_box', 422);
      primary = linked.photo;
      if (!primary.path.startsWith(user + '/') || primary.path.includes('..')) fail('source_photo', 422);
      const { data: exists } = await db.storage.from(primary.bucket).exists(primary.path);
      if (!exists) fail('source_photo', 422);
    }
  }

  const pick = record(body.pick);
  const shots: Photo[] = primary ? [primary] : [];
  const snap: Record<string, unknown> = {
    kind: source, view: source, text: 'A photograph inspired this piece.', is: [], palette: [], matter: {},
  };
  if (box) {
    const args = { p_user: user, p_kind: box.kind, p_ref: box.ref };
    const { data, error } = await db.rpc('_box_matter', args);
    if (error) throw error;
    if (!data?.text) fail('box_not_found', 404);
    Object.assign(snap, data);

    const selected = new Set((Array.isArray(pick.matter) ? pick.matter.slice(0, 60) : []).map(record)
      .filter(x => typeof x.kind === 'string' && typeof x.text === 'string').map(x => `${x.kind}\u0000${x.text}`));
    snap.matter = Object.fromEntries(Object.entries(record(snap.matter)).map(([kind, items]) => [kind,
      (Array.isArray(items) ? items : []).filter(x => selected.has(`${kind}\u0000${record(x).text ?? ''}`))]));

    if (source === 'box') {
      const uploads = Array.isArray(project.uploads) ? project.uploads.slice(0, 24).map(record) : [];
      shots.push(...await Promise.all(uploads.map(input => uploadedPhoto(db, user, input, 'media'))));
      const ids = new Set(Array.isArray(pick.shots) ? pick.shots.slice(0, 24).map(String) : []);
      if (ids.size) {
        const { data: linked, error: photosError } = await db.rpc('_box_shots', args);
        if (photosError) throw photosError;
        shots.push(...(Array.isArray(linked) ? linked as Photo[] : []).filter(x => ids.has(x.id)));
      }
    }
  }
  snap.source = source;
  snap.shots = [...new Map(shots.map(x => [x.id, x])).values()].slice(0, 24);
  return { box, snap };
}
