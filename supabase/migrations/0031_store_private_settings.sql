-- Keep MoMo merchant and bank details off the public settings table.

create table if not exists public.store_private_settings (
  key text primary key,
  value text
);

alter table public.store_private_settings enable row level security;

revoke all on table public.store_private_settings from anon, authenticated;

insert into public.store_private_settings (key, value)
select
  key,
  case
    when jsonb_typeof(value) = 'string' then value #>> '{}'
    else value::text
  end
from public.store_settings
where key in ('momo_merchant_id', 'bank_name', 'bank_account')
on conflict (key) do update set value = excluded.value;

delete from public.store_settings
where key in ('momo_merchant_id', 'bank_name', 'bank_account');

drop policy if exists "settings_public_read" on public.store_settings;

create policy "settings_public_read"
on public.store_settings
for select
to anon, authenticated
using (
  key in (
    'about_story',
    'announcement',
    'authenticity_note',
    'brand_of_the_month',
    'contact_email',
    'contact_phone',
    'currency_code',
    'delivery_methods',
    'delivery_promise',
    'hero_eyebrow',
    'hero_headline',
    'hero_image_alt',
    'hero_image_url',
    'hero_primary_label',
    'hero_secondary_label',
    'hero_subline',
    'instagram_url',
    'location',
    'privacy_note',
    'returns_note',
    'scent_families',
    'shipping_note',
    'snapchat_handle',
    'terms_note',
    'tiktok_url'
  )
);
