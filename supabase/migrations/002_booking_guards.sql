-- ALAMI Villas: database-level guarantees (safe to run multiple times)
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Hard cap: the villa sleeps a maximum of four guests
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_max_four_guests;
ALTER TABLE bookings ADD CONSTRAINT bookings_max_four_guests CHECK (guests_count BETWEEN 1 AND 4);

ALTER TABLE property_settings DROP CONSTRAINT IF EXISTS property_settings_max_guests_cap;
ALTER TABLE property_settings ADD CONSTRAINT property_settings_max_guests_cap CHECK (max_guests BETWEEN 1 AND 4);

-- No two confirmed / in-house stays may overlap (checkout day is free for the next arrival)
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_no_overlap;
ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (daterange(checkin_date, checkout_date, '[)') WITH &&)
  WHERE (status IN ('Confirmed', 'Checked In'));
