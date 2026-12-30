-- The website reads and writes with the service role, which skips these rules.
-- They stop anyone holding the app's public key from using the tables directly.

-- No policies on purpose: only the server needs these three.
ALTER TABLE race_photos      ENABLE ROW LEVEL SECURITY;
ALTER TABLE run_clubs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE run_club_members ENABLE ROW LEVEL SECURITY;

-- users holds emails, so a row is readable only by its owner. The email match
-- lets the iOS app find a web account the first time its owner signs in.
DROP POLICY IF EXISTS "Public profiles are viewable" ON users;
CREATE POLICY "Owners can read their user row" ON users
  FOR SELECT TO authenticated
  USING (auth_user_id = (SELECT auth.uid()) OR email = (SELECT auth.jwt() ->> 'email'));
