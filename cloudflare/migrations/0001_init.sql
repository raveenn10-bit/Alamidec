-- D1 schema for ALAMI Villas (mirrors Supabase tables + platform modules)
CREATE TABLE admin_users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, full_name TEXT, role TEXT NOT NULL CHECK (role IN ('owner','manager','staff','developer')), password_hash TEXT NOT NULL, is_active INTEGER DEFAULT 1, last_login_at TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT);
CREATE TABLE guests (id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, whatsapp TEXT, country TEXT, notes TEXT, marketing_consent INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT);
CREATE TABLE bookings (id TEXT PRIMARY KEY, booking_ref TEXT UNIQUE, guest_id TEXT, guest_name TEXT, guest_email TEXT, guest_phone TEXT, guest_country TEXT, checkin_date TEXT NOT NULL, checkout_date TEXT NOT NULL, nights INTEGER, guests_count INTEGER CHECK (guests_count BETWEEN 1 AND 4), status TEXT NOT NULL, source TEXT, currency TEXT, total_amount REAL, advance_amount REAL DEFAULT 0, payment_status TEXT, special_requests TEXT, internal_notes TEXT, idempotency_key TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT);
-- One row per occupied night: UNIQUE(night) makes double booking impossible inside a D1 batch transaction.
CREATE TABLE booked_nights (night TEXT PRIMARY KEY, booking_id TEXT NOT NULL);
CREATE TABLE availability_blocks (id TEXT PRIMARY KEY, start_date TEXT, end_date TEXT, reason TEXT, source TEXT, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE pricing_rules (id TEXT PRIMARY KEY, name TEXT, rule_type TEXT, start_date TEXT, end_date TEXT, nightly_usd REAL, nightly_lkr REAL, discount_percent REAL, min_stay_nights INTEGER, is_active INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE price_history (id INTEGER PRIMARY KEY AUTOINCREMENT, rule_id TEXT, changed_by TEXT, before_json TEXT, after_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE payments (id TEXT PRIMARY KEY, booking_id TEXT, amount REAL, currency TEXT, payment_date TEXT, payment_method TEXT, payment_reference TEXT UNIQUE, verified INTEGER DEFAULT 0, notes TEXT, recorded_by TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE media_assets (id TEXT PRIMARY KEY, r2_key TEXT UNIQUE, folder TEXT, category TEXT, title TEXT, alt_text TEXT, caption TEXT, mime TEXT, bytes INTEGER, used_in TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE inquiries (id TEXT PRIMARY KEY, inquiry_type TEXT, guest_name TEXT, guest_email TEXT, guest_phone TEXT, subject TEXT, message TEXT, status TEXT, internal_notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT);
CREATE TABLE reviews (id TEXT PRIMARY KEY, guest_name TEXT, rating INTEGER, body TEXT, source TEXT, approved INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE ai_conversations (id TEXT PRIMARY KEY, channel TEXT, external_id TEXT, guest_name TEXT, guest_contact TEXT, status TEXT, ai_paused INTEGER, escalated INTEGER, assigned_to TEXT, internal_notes TEXT, last_activity TEXT, UNIQUE(channel, external_id));
CREATE TABLE ai_messages (id TEXT PRIMARY KEY, conversation_id TEXT, role TEXT, text TEXT, author TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
-- Settings-style modules (ai_settings, knowledge_base, marketing, seo, translations, checklist, project, flags, consent…)
CREATE TABLE app_documents (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE content_revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT, body TEXT, author TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE notification_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, channel TEXT, recipient TEXT, subject TEXT, status TEXT, payload TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_email TEXT, action TEXT, entity_type TEXT, entity_id TEXT, details TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE automation_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, job TEXT, ok INTEGER, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX idx_bookings_dates ON bookings(checkin_date, checkout_date);
CREATE INDEX idx_msgs_conv ON ai_messages(conversation_id);
