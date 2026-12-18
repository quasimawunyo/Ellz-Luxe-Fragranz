-- Public FAQ reads should not include items still waiting for owner review.
drop policy if exists faq_public_read on public.faq_items;
create policy faq_public_read
  on public.faq_items
  for select
  to anon, authenticated
  using (requires_owner_review = false);

-- Customers may edit their own name and phone. Role changes stay blocked.
revoke update (role, id, created_at) on public.profiles from authenticated;

-- RLS already denies these tables to clients. Revoke leftover table grants as well.
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;

revoke all on public.order_events from anon, authenticated;
grant select on public.order_events to authenticated;

revoke all on public.stock_movements from anon, authenticated;
grant select on public.stock_movements to authenticated;

revoke all on public.whatsapp_inbound from anon, authenticated;
