// TOTEHM · gallery — a gallery reads a request, answers it or changes it; the letters leave.
// Public door (deploy without JWT verification): the private link of a letter is the key of its page.
//   open · answer · photo   { token }        from totehm.space/invitation
//   deliver                 x-tick-token     from the base, when someone acts (`_gallery_wake`, a key used once)
//                           or service key   from n8n, once a day, for what depends on a date
// Nothing leaves unless TOTEHM_OUTREACH_APPROVED is "enabled" and `gallery_mode` is review or auto.
import { corsHeaders, SITE_SPACE } from "../_shared/origins.ts";
import { streetwearAdmin, streetwearServiceRequest } from "../_shared/streetwear-auth.ts";
import { galleryHandler, sendLetter } from "../_shared/gallery.ts";

const admin = streetwearAdmin();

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
    const { data, error } = await admin.storage.from("creation-originals").download(path);
    if (error) throw new Error("photo: " + error.message);
    return data;
  },
  mail: (letter) => sendLetter(letter, Deno.env.get("RESEND_API_KEY")),
  wait: (ms) => new Promise((done) => setTimeout(done, ms)),
}));
