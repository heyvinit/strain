-- Link-in-bio fields for the public athlete page.
-- links: [{ "label": "Coaching", "url": "https://…" }]
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio   TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS links JSONB NOT NULL DEFAULT '[]'::jsonb;
