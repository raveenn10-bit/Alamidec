-- Platform modules (AI concierge, inbox, marketing/SEO, CMS pages, checklist, project admin, flags)
CREATE TABLE IF NOT EXISTS app_documents (
  key TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE app_documents ENABLE ROW LEVEL SECURITY; -- server (service role) access only
ALTER TABLE admin_users DROP CONSTRAINT IF EXISTS admin_users_role_check;
ALTER TABLE admin_users ADD CONSTRAINT admin_users_role_check CHECK (role IN ('owner','manager','staff','developer'));
