CREATE TABLE IF NOT EXISTS assets (slug text PRIMARY KEY, title text NOT NULL, category text NOT NULL DEFAULT 'Brochure', published boolean NOT NULL DEFAULT false, active_version uuid, visits bigint NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS versions (id uuid PRIMARY KEY, slug text NOT NULL REFERENCES assets(slug), pathname text NOT NULL UNIQUE, url text NOT NULL, filename text NOT NULL, size bigint NOT NULL, created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS audit_log (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug text NOT NULL, action text NOT NULL, actor text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS versions_slug_idx ON versions(slug,created_at DESC);

CREATE TABLE IF NOT EXISTS visit_events (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug text NOT NULL REFERENCES assets(slug), version_id uuid NOT NULL REFERENCES versions(id), visited_at timestamptz NOT NULL DEFAULT now(), country text, city text, device text NOT NULL, browser text NOT NULL, os text NOT NULL, referrer_host text, source text NOT NULL, action text NOT NULL, is_bot boolean NOT NULL DEFAULT false);
CREATE INDEX IF NOT EXISTS visit_events_date_idx ON visit_events(visited_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS visit_events_slug_date_idx ON visit_events(slug,visited_at DESC,id DESC);

ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS visitor_timezone text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS browser_version text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS os_version text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS language text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS traffic_class text NOT NULL DEFAULT 'Legacy / unclassified';
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS http_status integer;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS request_kind text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS geo_quality text;
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS agent_quality text;
CREATE INDEX IF NOT EXISTS visit_events_traffic_date_idx ON visit_events(traffic_class,visited_at DESC);

ALTER TABLE assets ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE TABLE IF NOT EXISTS campaigns (code text PRIMARY KEY, slug text NOT NULL REFERENCES assets(slug), name text NOT NULL, channel text NOT NULL, created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz, enabled boolean NOT NULL DEFAULT true);
ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS campaign_code text;
CREATE INDEX IF NOT EXISTS visit_events_campaign_idx ON visit_events(campaign_code,visited_at DESC);
CREATE TABLE IF NOT EXISTS publication_requests (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug text NOT NULL REFERENCES assets(slug), version_id uuid NOT NULL REFERENCES versions(id), requested_by text NOT NULL, requested_at timestamptz NOT NULL DEFAULT now(), scheduled_at timestamptz, status text NOT NULL DEFAULT 'pending', decided_by text, decided_at timestamptz);
CREATE INDEX IF NOT EXISTS publication_requests_due_idx ON publication_requests(status,scheduled_at);
CREATE TABLE IF NOT EXISTS document_index (version_id uuid PRIMARY KEY REFERENCES versions(id), body_text text NOT NULL DEFAULT '', thumbnail text, indexed_at timestamptz NOT NULL DEFAULT now(), page_count integer, partial boolean NOT NULL DEFAULT false, summary text, tags jsonb NOT NULL DEFAULT '[]'::jsonb);
CREATE INDEX IF NOT EXISTS document_index_search_idx ON document_index USING gin(to_tsvector('simple',body_text));
CREATE TABLE IF NOT EXISTS managed_editors (email text PRIMARY KEY, enabled boolean NOT NULL, changed_by text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS health_checks (slug text PRIMARY KEY REFERENCES assets(slug), checked_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL, http_status integer);
CREATE TABLE IF NOT EXISTS operations_runs (kind text NOT NULL, period text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(kind,period));

CREATE UNIQUE INDEX IF NOT EXISTS campaigns_share_alias_idx ON campaigns (left(md5(code),20));

CREATE TABLE IF NOT EXISTS contact_cards (
  slug text PRIMARY KEY CHECK (slug <> 'team' AND slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  first_name text NOT NULL,
  last_name text NOT NULL,
  title text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  published boolean NOT NULL DEFAULT true
);
INSERT INTO contact_cards (slug,first_name,last_name,title,phone,email) VALUES
  ('emre','Emre','Telci','CTO & Co-Founder','+90 (532) 396 46 86','emre@telegrapher.com'),
  ('erce','Erce','Kaşlıoğlu','CEO & Founder','+90 (533) 486 86 43','erce@telegrapher.com')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS card_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text REFERENCES contact_cards(slug),
  visited_at timestamptz NOT NULL DEFAULT now(),
  action text NOT NULL CHECK (action IN ('View','Save contact','Call','Email','Website')),
  country text, region text, city text, device text, browser text, os text,
  language text, referrer_host text, source text, traffic_class text
);
CREATE INDEX IF NOT EXISTS card_events_date ON card_events(visited_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS card_events_slug_date ON card_events(slug,visited_at DESC,id DESC);

ALTER TABLE contact_cards ADD COLUMN IF NOT EXISTS photo text;
ALTER TABLE card_events ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE card_events ADD COLUMN IF NOT EXISTS contact_email text;
ALTER TABLE card_events ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE card_events ADD COLUMN IF NOT EXISTS company text;
ALTER TABLE card_events ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE card_events DROP CONSTRAINT IF EXISTS card_events_action_check;
ALTER TABLE card_events ADD CONSTRAINT card_events_action_check CHECK (
  action IN ('View','Save contact','Call','Email','Website','Brochure','Exchange','Facebook','Instagram','YouTube','WhatsApp')
);
ALTER TABLE card_events ADD COLUMN IF NOT EXISTS exchange_scope text;
CREATE INDEX IF NOT EXISTS exchange_scope_expiry ON card_events(visited_at) WHERE exchange_scope IS NOT NULL;

-- NULL means no portrait has been set. An empty string records an explicit removal.
UPDATE contact_cards SET photo='/erce.webp'
WHERE slug='erce' AND email='erce@telegrapher.com' AND photo IS NULL;
UPDATE contact_cards SET photo='/emre.webp'
WHERE slug='emre' AND email='emre@telegrapher.com' AND photo IS NULL;
-- Only replace Özlem's original center crop, preserving subsequent admin edits.
UPDATE contact_cards SET photo='/ozlem.webp'
WHERE slug='name' AND first_name='Özlem' AND last_name='Kaşlıoğlu'
  AND md5(photo)='43d88bebbe72e57f9a6f7a0e56bfbcda';
