// TOTEHM · gallery: a gallery, or a tattoo studio, reads a request and answers it; the letters leave.
// Public door (deploy without JWT verification): the private link of a letter is the key of its page.
//   open · answer · photo   { token }        from totehm.space/invitation; an answer with a picture comes as a form
//   deliver                 x-tick-token     from the base, when someone acts (`_gallery_wake`, a key used once)
//                           or service key   from n8n, once a day, for what depends on a date
// Nothing leaves, and no city is read, unless TOTEHM_OUTREACH_APPROVED is "enabled" and `gallery_mode` is review or auto.
import { corsHeaders, SITE_SPACE } from "../_shared/origins.ts";
import { streetwearAdmin, streetwearServiceRequest } from "../_shared/streetwear-auth.ts";
import { galleryHandler, sendLetter } from "../_shared/gallery.ts";
import { readCity } from "../_shared/directory.ts";

const admin = streetwearAdmin();
const originals = () => admin.storage.from("creation-originals");

Deno.serve(galleryHandler({
  headers: (req) => corsHeaders(req.headers.get("origin"), SITE_SPACE),
  service: streetwearServiceRequest,
  approved: () => Deno.env.get("TOTEHM_OUTREACH_APPROVED") === "enabled",
  rpc: async (name, args) => {
    const { data, error } = await admin.rpc(name, args);
    if (error) throw new Error(name + ": " + error.message);
    return data;
  },
  photo: async (path) => {
    const { data, error } = await originals().download(path);
    if (error) throw new Error("photo: " + error.message);
    return data;
  },
  keep: async (path, picture) => {
    const { error } = await originals().upload(path, picture, { contentType: "image/jpeg", upsert: true });
    if (error) throw new Error("keep: " + error.message);
  },
  city: (town) => readCity(town),
  // @ts-ignore EdgeRuntime exists in Supabase Edge Functions
  later: (work) => EdgeRuntime.waitUntil(work),
  mail: (letter) => sendLetter(letter, Deno.env.get("RESEND_API_KEY")),
  wait: (ms) => new Promise((done) => setTimeout(done, ms)),
}));
