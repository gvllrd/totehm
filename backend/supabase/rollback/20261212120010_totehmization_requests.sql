-- Operational rollback after approval. Keep the migration, tables, existing history and Stripe settlement.
-- Close new Checkout creation through the Edge Function configuration TOTEHMIZATION_CHECKOUT_MODE=off.
-- Leave stripe-webhook and the request checkout settlement RPCs available for already-created sessions.
-- Accepted quotes remain recorded. Reopening Checkout and intake requires approval.
begin;
revoke execute on function public.totehmization_submit(text,text,text,text,bigint,text,uuid,bigint,jsonb),
  public.totehmization_handoff(text,text),public.totehmization_redeem(uuid) from authenticated;
commit;

-- To restore intake after revalidation, reapply the same EXECUTE grants to authenticated.
-- LEGACY_STREETWEAR_CHECKOUT and LEGACY_HAND_PAINTING_REQUESTS remain disabled unless separately approved.
