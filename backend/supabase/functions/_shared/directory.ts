// Where the galleries and the tattoo studios of a city publish their address: OpenStreetMap (© OpenStreetMap contributors, ODbL).
// One city is read when a request needs it, then again after ninety days (20261231140000_gallery_offers.sql). Only what a house
// writes on the map itself is kept: no website is opened and no address is guessed.

export interface Town { segment: string; city: string; country: string | null }
export interface Place { ref: string; name: string; email: string | null; site: string | null }

const WHO = "TOTEHM/1.0 (+https://www.totehm.space)";   // both services ask who calls
const HOUSES: Record<string, string[]> = { gallery: ['["tourism"="gallery"]', '["shop"="art"]'], tattoo: ['["shop"="tattoo"]'] };
const MAIL = /^[^@\s]{1,100}@[^@\s]+\.[^@\s.]{2,}$/;

async function ask(fetcher: typeof fetch, url: string, seconds: number, init: RequestInit = {}): Promise<any> {
  const response = await fetcher(url, { ...init, headers: { "User-Agent": WHO, Accept: "application/json" }, signal: AbortSignal.timeout(seconds * 1000) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} ${response.status}`);
  return await response.json();
}

/** The houses of one kind inside the borders of a city, or eight kilometres around it when the map draws no border. */
export async function readCity(town: Town, fetcher: typeof fetch = fetch): Promise<Place[]> {
  const where = new URLSearchParams({ format: "jsonv2", limit: "1", featureType: "city", city: town.city, ...(town.country && { country: town.country }) });
  const [spot] = await ask(fetcher, "https://nominatim.openstreetmap.org/search?" + where, 10);
  if (!spot) throw new Error("not_on_the_map");
  const border = ({ relation: 3600000000, way: 2400000000 } as Record<string, number>)[spot.osm_type];
  const inside = border ? `(area:${border + Number(spot.osm_id)})` : `(around:8000,${Number(spot.lat)},${Number(spot.lon)})`;
  const query = `[out:json][timeout:25];(${(HOUSES[town.segment] ?? []).map((kind) => `nwr${kind}${inside};`).join("")});out tags;`;
  const said = await ask(fetcher, "https://overpass-api.de/api/interpreter", 30, { method: "POST", body: new URLSearchParams({ data: query }) });
  if (/error/i.test(said.remark ?? "")) throw new Error(String(said.remark));   // it answers 200 when it runs out of time
  return (said.elements as { type: string; id: number; tags?: Record<string, string> }[]).flatMap(({ type, id, tags = {} }) => {
    const name = tags.name?.trim();
    if (!name) return [];
    const email = (tags.email ?? tags["contact:email"] ?? "").split(/[;,\s]+/).find((one) => MAIL.test(one));
    const site = (tags.website ?? tags["contact:website"] ?? tags.url ?? "").split(";")[0].trim();
    return [{ ref: type[0] + id, name, email: email?.toLowerCase() ?? null, site: site ? (/^https?:\/\//i.test(site) ? site : "https://" + site) : null }];
  });
}
