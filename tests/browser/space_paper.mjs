import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {launch, page} from './harness.mjs';

const origin = 'https://www.totehm.space';
const out = process.argv[2] || '/tmp/totehm-space-paper';
const stripe = 'https://checkout.stripe.com/c/pay/cs_test_fixture';
const desktop = {width:1440, height:980};
const phone = {width:393, height:852};
const consentVersion = 'paper-immediate-access-2026-12-12';
const guestQuote = {amount:30000,currency:'eur',left:776990,primary_open:true,resale_open:false,
  consent_version:consentVersion, consent_text:'I request immediate access to the digital content and acknowledge that I lose my right of withdrawal once access begins.'};
const missing = {owned:false,edition_id:null,edition_no:null,stoner:false,totehmize:false,art_experiences:false,primary_open:true};
const owned = {owned:true,edition_id:'ed-FIXTURE',edition_no:11,stoner:true,totehmize:true,art_experiences:true,primary_open:true};
await mkdir(out, {recursive:true});
const browser = await launch();
function fixture(options = {}) {
  return page(browser, {
    dir:'space', origin, viewport:options.mobile ? phone : desktop, hasTouch:options.mobile === true,
    session:options.session !== false,
    rpc:{paper_status:options.rights || missing},
    functions:{'higher-checkout':body=>body.quote ? (options.quote || guestQuote) : (options.checkout || {url:stripe})},
    network:url=>url.href===stripe ? {contentType:'text/html',body:'<h1>Stripe test checkout</h1>'}
      : url.origin==='https://www.totehm.com'&&url.pathname==='/auth' ? {contentType:'text/html',body:'<h1>Central SSO fixture</h1>'} : null,
  });
}
const buys = log => log.functions.filter(call=>call.name==='higher-checkout'&&!call.body.quote);
const stoner = pg => pg.getByRole('link',{name:'Practise with Stoner'});
try {
  const guest = await fixture({session:false});
  await guest.pg.goto(origin+'/paper?utm_source=gallery');
  await guest.pg.getByText('€300',{exact:true}).waitFor();
  await guest.pg.screenshot({path:out+'/paper-discovery-desktop.png'});
  assert.equal(await guest.pg.locator('canvas').count(),0);
  await guest.pg.getByRole('button',{name:'Connect with my TOTEHM'}).click();
  await guest.pg.waitForURL(/www\.totehm\.com\/auth\?/);
  const sso = new URL(guest.pg.url()).searchParams;
  assert.equal(sso.get('client'),'space');
  assert.equal(sso.get('return'),'/paper?utm_source=gallery');
  assert.match(sso.get('challenge'),/^[a-zA-Z0-9_-]{43}$/);
  assert.equal(buys(guest.log).length,0);
  console.log('PASS guest sees the EUR quote and enters central PKCE with the mobile-capable return path');
  await guest.ctx.close();

  const member = await fixture({mobile:true});
  await member.pg.goto(origin+'/paper');
  const checkout = member.pg.getByRole('button',{name:'Continue to checkout'});
  await checkout.waitFor();
  assert(await member.pg.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  assert.equal(await member.pg.locator('canvas').count(),0);
  await member.pg.screenshot({path:out+'/paper-checkout-mobile.png'});
  await checkout.click();
  assert.equal(buys(member.log).length,0);
  await member.pg.getByRole('checkbox').check();
  await checkout.click();
  await member.pg.waitForURL(stripe);
  assert.equal(buys(member.log).length,1);
  const sent = buys(member.log)[0].body;
  assert.equal(sent.from,'paper');
  assert.equal(sent.waiver,true);
  assert(Number.isFinite(Date.parse(sent.waiver_ts)));
  assert.equal(sent.consent_version,consentVersion);
  assert.deepEqual(Object.keys(sent).sort(),['consent_version','from','waiver','waiver_ts']);
  console.log('PASS mobile opens Stripe only after separate consent, with no price or identity supplied by the browser');
  await member.ctx.close();

  const closed = await fixture({mobile:true,quote:{...guestQuote,primary_open:false},rights:{...missing,primary_open:false}});
  await closed.pg.goto(origin+'/paper');
  await closed.pg.getByText('Paper checkout is currently closed.').waitFor();
  assert.equal(await closed.pg.getByRole('button',{name:'Continue to checkout'}).count(),0);
  assert.equal(buys(closed.log).length,0);
  await closed.pg.screenshot({path:out+'/paper-closed-mobile.png'});
  console.log('PASS closed rollout keeps discovery and price visible while withholding checkout');
  await closed.ctx.close();

  const mismatch = await fixture({mobile:true,quote:{...guestQuote,consent_version:'different-consent'}});
  await mismatch.pg.goto(origin+'/paper');
  await mismatch.pg.getByText('Checkout terms could not be verified. Try again.').waitFor();
  assert.equal(await mismatch.pg.getByRole('checkbox').count(),0);
  assert.equal(buys(mismatch.log).length,0);
  console.log('PASS a changed server consent version closes checkout until the displayed text matches');
  await mismatch.ctx.close();

  let right = missing;
  const delayed = await fixture({mobile:true,rights:()=>right});
  await delayed.pg.goto(origin+'/paper?payment=success');
  await delayed.pg.getByText('Checking your Paper…').waitFor();
  assert(!await stoner(delayed.pg).isVisible());
  assert.equal(await delayed.pg.getByRole('button',{name:'Continue to checkout'}).count(),0);
  right = owned;
  await stoner(delayed.pg).waitFor();
  await delayed.pg.getByText('Your Paper № 11').waitFor();
  assert.equal(new URL(delayed.pg.url()).search,'');
  assert.equal(buys(delayed.log).length,0);
  await delayed.pg.screenshot({path:out+'/paper-owner-mobile.png'});
  right = {...missing,stoner:true,legacy_stoner:true};
  await delayed.pg.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await delayed.pg.getByRole('button',{name:'Continue to checkout'}).waitFor();
  assert(await stoner(delayed.pg).isVisible());
  assert.equal(await delayed.pg.getByText('Your Paper № 11').count(),0);
  console.log('PASS Stripe return waits for ownership, regular resale drops ownership and keeps an independent legacy Stoner grant');
  await delayed.ctx.close();

  const cancel = await fixture({mobile:true,checkout:{error:'paper_purchase_pending'}});
  await cancel.pg.goto(origin+'/paper?payment=cancelled');
  await cancel.pg.getByText('You returned from checkout. You can try again when ready.').waitFor();
  assert(!await stoner(cancel.pg).isVisible());
  await cancel.pg.getByRole('checkbox').check();
  await cancel.pg.getByRole('button',{name:'Continue to checkout'}).click();
  await cancel.pg.getByText(/already in progress/).waitFor();
  assert.equal(buys(cancel.log).length,1);
  console.log('PASS cancel and reservation failure leave rights unchanged and give a usable status');
  await cancel.ctx.close();
} finally { await browser.close(); }
