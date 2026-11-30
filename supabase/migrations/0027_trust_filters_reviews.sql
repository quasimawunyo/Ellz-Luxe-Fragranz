-- Trust, filters, and reviews.
-- Adds empty columns and new tables. Does not change existing orders, payments, products, sizes, or stock numbers.
-- Does not fill For or scent family on any bottle.

alter table public.products
  add column if not exists audience text check (audience in ('him', 'her', 'unisex'));

alter table public.products
  add column if not exists scent_families text[] not null default '{}';

insert into public.collections (id, slug, name, description, image_url)
values
  ('col-bundles', 'bundle-deals', 'Bundle deals', 'Bottles sold together.', ''),
  ('col-body-mist', 'body-mist-and-beauty', 'Body mist and beauty', 'Body mists and beauty.', '')
on conflict (id) do nothing;

insert into public.store_settings (key, value)
values
  ('delivery_promise', '"Pickup is free at Ells Luxe Annex. Delivery across Ghana: within 48 hours in Accra and 1 to 3 days across Ghana."'),
  ('authenticity_note', '"Most of our bottles come from these houses: Afnan Perfumes, Amaran, Armaf, Fragrance World, French Avenue, Giorgio Armani, Khadlaj Perfumes, L''Affair, Lattafa, Maison Alhambra, Parfum de Mirage, and Versace. You can visit Ells Luxe Annex, Pantang, and see the bottle."'),
  ('scent_families', '["Oud and woody","Sweet and gourmand","Fresh and citrus","Floral","Spicy and amber","Aquatic","Musky and powdery","Leather","Fruity"]'),
  ('brand_of_the_month', '""')
on conflict (key) do nothing;

create table if not exists public.review_invites (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  product_id text not null references public.products(id),
  variant_id text references public.product_variants(id),
  token_hash text not null unique,
  customer_name text not null,
  size_label text not null default '',
  expires_at timestamptz not null,
  used_at timestamptz,
  requested_at timestamptz not null default now()
);

create index if not exists review_invites_order_idx on public.review_invites (order_id);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null unique references public.review_invites(id),
  product_id text not null references public.products(id),
  order_id uuid not null references public.orders(id),
  rating integer not null check (rating between 1 and 5),
  title text,
  body text not null,
  display_name text not null,
  size_label text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  reply text,
  created_at timestamptz not null default now()
);

create index if not exists reviews_product_status_idx on public.reviews (product_id, status, created_at desc);

alter table public.review_invites enable row level security;
alter table public.reviews enable row level security;

revoke all on table public.review_invites from anon, authenticated;
grant select, insert, update, delete on table public.review_invites to service_role;

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
  for select
  using (status = 'approved');

grant select on table public.reviews to anon, authenticated;
grant select, insert, update, delete on table public.reviews to service_role;
