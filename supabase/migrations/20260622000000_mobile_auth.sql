-- Adds Supabase Auth linkage to public.users and a generic provider_connections
-- table for Strava / Garmin / Coros OAuth tokens. Decouples Strava from login
-- (mobile uses Apple + Google for login; Strava becomes a post-login data sync).

-- ─── users.auth_user_id ───────────────────────────────────────────────────────

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_users_auth_user_id ON users(auth_user_id);

-- Strava was previously NOT NULL on existing users; new Apple/Google signups
-- won't have a strava_id, so drop the NOT NULL constraint.
ALTER TABLE users ALTER COLUMN strava_id DROP NOT NULL;

-- ─── provider_connections ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS provider_connections (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  provider          TEXT NOT NULL CHECK (provider IN ('strava', 'garmin', 'coros')),
  provider_user_id  TEXT,
  access_token      TEXT NOT NULL,
  refresh_token     TEXT,
  expires_at        TIMESTAMPTZ,
  scope             TEXT,
  connected_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_provider_connections_user_id ON provider_connections(user_id);

ALTER TABLE provider_connections ENABLE ROW LEVEL SECURITY;

-- Owner-only access (matched via the auth_user_id link on the users table).
CREATE POLICY "Owners can read their connections" ON provider_connections
  FOR SELECT
  USING (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Owners can insert their connections" ON provider_connections
  FOR INSERT
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Owners can update their connections" ON provider_connections
  FOR UPDATE
  USING (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Owners can delete their connections" ON provider_connections
  FOR DELETE
  USING (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

-- ─── users: owner write policies for mobile (Supabase Auth) ──────────────────
-- Existing SELECT policy is public (passports are public). Mobile clients also
-- need to UPDATE their own row (avatar, email, theme, club_name, prefs).

CREATE POLICY "Owners can update their user row" ON users
  FOR UPDATE
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

-- ─── user_races: owner write policies for mobile ─────────────────────────────

CREATE POLICY "Owners can insert their races" ON user_races
  FOR INSERT
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Owners can update their races" ON user_races
  FOR UPDATE
  USING (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

CREATE POLICY "Owners can delete their races" ON user_races
  FOR DELETE
  USING (
    user_id IN (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );
