-- Accra delivery is within 48 hours. The rest of Ghana is 1 to 3 working days.
-- Updates the saved delivery line only. Does not change prices, stock, orders, or payments.

update public.store_settings
set value = to_jsonb('Pickup is free at Ells Luxe Annex. Delivery is within 48 hours in Accra, and 1 to 3 working days across Ghana.'::text)
where key = 'delivery_promise';
