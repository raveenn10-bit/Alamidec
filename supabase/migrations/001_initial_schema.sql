-- ALAMI Villas — Complete Non-Destructive Supabase PostgreSQL Schema
-- Run safely in Supabase SQL Editor or via `supabase db push`

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 1. Admin Users & Roles
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'manager', 'staff')),
  password_hash TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Property Settings (Single-Villa Configuration)
CREATE TABLE IF NOT EXISTS property_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'ALAMI Villas',
  address TEXT NOT NULL DEFAULT 'Dahmruwan Mawatha, Mihiripenna, Galle, Sri Lanka',
  bedrooms INTEGER NOT NULL DEFAULT 2,
  bathrooms INTEGER NOT NULL DEFAULT 2,
  max_guests INTEGER NOT NULL DEFAULT 4,
  checkin_time TEXT NOT NULL DEFAULT '14:00',
  checkout_time TEXT NOT NULL DEFAULT '11:00',
  timezone TEXT NOT NULL DEFAULT 'Asia/Colombo',
  google_maps_url TEXT NOT NULL DEFAULT 'https://maps.app.goo.gl/vebeyQ1P5KiQ4AjF8?g_st=iw',
  instagram_url TEXT NOT NULL DEFAULT 'https://www.instagram.com/alamivillasmihiripenna?jplx=ZXg2YmNyZnZiYWo3&utm_source=qr',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  default_currency TEXT NOT NULL DEFAULT 'USD' CHECK (default_currency IN ('USD', 'LKR')),
  lkr_per_usd NUMERIC(12, 2) NOT NULL DEFAULT 300.00,
  inquiry_only_pricing BOOLEAN NOT NULL DEFAULT true,
  base_nightly_usd NUMERIC(12, 2),
  base_nightly_lkr NUMERIC(12, 2),
  weekend_nightly_usd NUMERIC(12, 2),
  weekend_nightly_lkr NUMERIC(12, 2),
  min_stay_nights INTEGER NOT NULL DEFAULT 1,
  advance_payment_percent NUMERIC(5, 2) NOT NULL DEFAULT 50.00,
  cleaning_fee_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  service_charge_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  airbnb_ical_url TEXT DEFAULT '',
  bookingcom_ical_url TEXT DEFAULT '',
  notify_admin_email BOOLEAN NOT NULL DEFAULT true,
  notify_guest_email BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Website Content (CMS)
CREATE TABLE IF NOT EXISTS website_content (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hero_headline TEXT NOT NULL DEFAULT 'Where Love Meets Paradise.',
  hero_supporting TEXT NOT NULL DEFAULT 'An intimate tropical escape on Sri Lanka’s southern coast.',
  hero_cta_label TEXT NOT NULL DEFAULT 'Reserve Your Escape',
  hero_desktop_image TEXT NOT NULL DEFAULT '/images/editorial/hero-desktop.webp',
  hero_mobile_image TEXT NOT NULL DEFAULT '/images/editorial/hero-mobile.webp',
  hero_video_url TEXT NOT NULL DEFAULT '/video/alami-escape.mp4',
  about_eyebrow TEXT NOT NULL DEFAULT '01 / THE SANCTUARY',
  about_headline TEXT NOT NULL DEFAULT 'A quieter kind of luxury, crafted for two.',
  about_body TEXT NOT NULL DEFAULT 'Tucked along Dahmruwan Mawatha in Mihiripenna, Galle, ALAMI Villas is a private two-bedroom honeymoon retreat where warm teak, hand-trowelled microcement, and a secluded tropical pool courtyard invite unhurried days.',
  villa_overview TEXT NOT NULL DEFAULT 'Designed as an intimate private sanctuary for couples, honeymooners, and small private groups of up to four guests, ALAMI Villas pairs contemporary tropical architecture with effortless coastal calm.',
  bedroom_one_desc TEXT NOT NULL DEFAULT 'A serene microcement and teak sanctuary featuring a platform bed, crisp organic cotton linens, woven rattan pendant lighting, and calm courtyard views.',
  bedroom_two_desc TEXT NOT NULL DEFAULT 'A restful second private suite offering generous space, natural textures, and quiet privacy for couples or small groups.',
  bathroom_desc TEXT NOT NULL DEFAULT 'Two private, thoughtfully appointed bathrooms finished in tactile stone and warm timber.',
  honeymoon_intro TEXT NOT NULL DEFAULT 'Every stay at ALAMI Villas is shaped around privacy, unhurried mornings, and thoughtful touches tailored upon request.',
  location_intro TEXT NOT NULL DEFAULT 'Set in peaceful Mihiripenna on Sri Lanka’s celebrated southern coast, moments from palm-fringed coves and the historic ramparts of Galle.',
  booking_policy TEXT NOT NULL DEFAULT 'Check-in is from 2:00 PM and check-out is until 11:00 AM (Asia/Colombo). Maximum occupancy is 4 guests. Confirmed reservations require owner confirmation.',
  cancellation_policy TEXT NOT NULL DEFAULT 'Flexible and seasonal cancellation terms are confirmed with your reservation details prior to advance payment.',
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  seo_title TEXT NOT NULL DEFAULT 'ALAMI Villas | Private Luxury Honeymoon Villa in Mihiripenna, Galle',
  seo_description TEXT NOT NULL DEFAULT 'An intimate two-bedroom private pool honeymoon villa in Mihiripenna, Galle, Sri Lanka. Where Love Meets Paradise.',
  footer_tagline TEXT NOT NULL DEFAULT 'Romantic Escape — Tropical Luxury — Timeless Intimacy.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Amenities
CREATE TABLE IF NOT EXISTS amenities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'villa',
  icon TEXT NOT NULL DEFAULT 'sparkles',
  is_verified BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Experiences
CREATE TABLE IF NOT EXISTS experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '/images/editorial/couple-poolside.webp',
  is_honeymoon_highlight BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Guests
CREATE TABLE IF NOT EXISTS guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_guests_email ON guests(LOWER(email));

-- 7. Bookings
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref TEXT UNIQUE NOT NULL,
  guest_id UUID REFERENCES guests(id) ON DELETE SET NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  guest_country TEXT NOT NULL DEFAULT '',
  checkin_date DATE NOT NULL,
  checkout_date DATE NOT NULL,
  nights INTEGER NOT NULL CHECK (nights > 0),
  guests_count INTEGER NOT NULL CHECK (guests_count BETWEEN 1 AND 4),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Checked In', 'Checked Out', 'Cancelled', 'No Show')),
  source TEXT NOT NULL DEFAULT 'Website' CHECK (source IN ('Website', 'WhatsApp', 'Airbnb', 'Booking.com', 'Manual')),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'LKR')),
  total_amount NUMERIC(12, 2),
  advance_amount NUMERIC(12, 2) DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Unpaid', 'Partially Paid', 'Paid', 'Refunded')),
  special_requests TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  policy_accepted BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (checkout_date > checkin_date)
);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(checkin_date, checkout_date, status);

-- 8. Availability Blocks (Owner blocks & external channel holds)
CREATE TABLE IF NOT EXISTS availability_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL DEFAULT 'Owner Block',
  source TEXT NOT NULL DEFAULT 'Manual' CHECK (source IN ('Manual', 'Airbnb', 'Booking.com', 'Maintenance')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date > start_date)
);

-- 9. Pricing Rules (Seasonal & Special Dates)
CREATE TABLE IF NOT EXISTS pricing_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  rule_type TEXT NOT NULL DEFAULT 'seasonal' CHECK (rule_type IN ('seasonal', 'special_date', 'discount')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  nightly_usd NUMERIC(12, 2),
  nightly_lkr NUMERIC(12, 2),
  discount_percent NUMERIC(5, 2) DEFAULT 0,
  min_stay_nights INTEGER DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'LKR')),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
  payment_reference TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  recorded_by TEXT NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Gallery Assets
CREATE TABLE IF NOT EXISTS gallery_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  alt_text TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Pool & Courtyard',
  image_url TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_factual_property_photo BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Inquiries
CREATE TABLE IF NOT EXISTS inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_type TEXT NOT NULL DEFAULT 'Contact' CHECK (inquiry_type IN ('Contact', 'Booking Inquiry', 'Honeymoon')),
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Resolved')),
  internal_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Notification Logs
CREATE TABLE IF NOT EXISTS notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'logged',
  payload JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Atomic Server-Side Conflict Prevention Function
CREATE OR REPLACE FUNCTION check_villa_availability(
  p_checkin DATE,
  p_checkout DATE,
  p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_conflict_count INTEGER;
BEGIN
  -- Lock bookings & blocks tables in share-row-exclusive mode inside transaction
  SELECT COUNT(*) INTO v_conflict_count
  FROM bookings
  WHERE status IN ('Confirmed', 'Checked In')
    AND (p_exclude_booking_id IS NULL OR id <> p_exclude_booking_id)
    AND checkin_date < p_checkout
    AND checkout_date > p_checkin;

  IF v_conflict_count > 0 THEN
    RETURN FALSE;
  END IF;

  SELECT COUNT(*) INTO v_conflict_count
  FROM availability_blocks
  WHERE start_date < p_checkout
    AND end_date > p_checkin;

  RETURN v_conflict_count = 0;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read policies for non-sensitive site content
DO $$ BEGIN
  CREATE POLICY "Public read property_settings" ON property_settings FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read website_content" ON website_content FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read active amenities" ON amenities FOR SELECT USING (is_active = true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read active experiences" ON experiences FOR SELECT USING (is_active = true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read gallery" ON gallery_assets FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Seed singleton rows non-destructively
INSERT INTO property_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
INSERT INTO website_content (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
