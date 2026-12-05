-- Shared rate limit for checkout, contact, coupons, reviews, and order tracking.

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;

revoke all on table public.rate_limits from anon, authenticated;

create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed boolean;
begin
  delete from public.rate_limits where reset_at < now() - interval '1 day';

  insert into public.rate_limits as existing (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
  set
    count = case when existing.reset_at <= now() then 1 else existing.count + 1 end,
    reset_at = case
      when existing.reset_at <= now() then now() + make_interval(secs => p_window_seconds)
      else existing.reset_at
    end
  returning count <= p_limit into allowed;

  return coalesce(allowed, false);
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
