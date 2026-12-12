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
