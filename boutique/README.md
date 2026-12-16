# Higher Boutique

Higher Boutique signs Streetwear. The home uses the Higher sleeve from `1b53fa8`, the version live on 14 December. Play, Decode and the board stay under the Higher paper. A swipe or scroll leads to Cloth. The original atelier moves through Cloth, Element, Artist, Name and Review. `/streetwear` opens at the five-view Element selector and `/streetwear?view=collection` opens Cloth. The curated garment views and sizes stay in Cloth. Discover turns the S149 from its Higher front to the portrait on the back. The edition label uses the confirmed collection total when available.

Cloth lets the member save a size preference from the active catalog and continue. The private reference artwork can be added in Cloth or from Review. The member chooses a local or international artist and can name a gallery. The artistic budget starts at €300. The €300 TOTEHM Paper authorizes a request. The Higher paper turns for the signature preview. Review confirms the artwork, verified size and Paper access before submitting to the V2 request queue. Streetwear verification is recorded by garment and size in Conquer. COM passes the Element through an authenticated, single-use token. The member can reopen the paper to change it.

Legacy Luxury entries forward to `totehm.space/luxury`, keeping the selection and return parameters. Decode and the private board remain available. Existing Cloth and Luxury records keep their history. The queue in `/conquer` serves all three branches and records research, decisions and the final quote.

## Local verification and rollback

Run `node tests/browser/boutique_pochette.mjs`, `node tests/fn/totehmization-sql.mjs`, `node tests/browser/totehm-diamond.mjs <capture-directory>`, `node tests/browser/creation-v2.mjs <capture-directory>` with the browser harness, and `node tests/n8n/streetwear/offline.mjs`. The browser fixtures use no member data or payments. The [rollback](../backend/supabase/rollback/20261215120000_creation_v2.sql) closes intake while preserving request and payment history.
