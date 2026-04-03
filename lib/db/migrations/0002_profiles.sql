CREATE TABLE IF NOT EXISTS profiles (
  id serial PRIMARY KEY,
  twitter_user_id text,
  handle text NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_handle_unique_idx ON profiles(handle);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_twitter_user_id_unique_idx
  ON profiles(twitter_user_id)
  WHERE twitter_user_id IS NOT NULL;

INSERT INTO profiles (handle, display_name)
SELECT 'legacy', 'Acervo legado'
WHERE NOT EXISTS (SELECT 1 FROM profiles)
  AND (
    EXISTS (SELECT 1 FROM bookmarks)
    OR EXISTS (SELECT 1 FROM categories)
  );

ALTER TABLE categories ADD COLUMN IF NOT EXISTS profile_id integer;
ALTER TABLE bookmarks ADD COLUMN IF NOT EXISTS profile_id integer;

UPDATE categories
SET profile_id = legacy_profile.id
FROM (
  SELECT id
  FROM profiles
  ORDER BY id
  LIMIT 1
) AS legacy_profile
WHERE categories.profile_id IS NULL;

UPDATE bookmarks
SET profile_id = legacy_profile.id
FROM (
  SELECT id
  FROM profiles
  ORDER BY id
  LIMIT 1
) AS legacy_profile
WHERE bookmarks.profile_id IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'categories_profile_id_fkey'
  ) THEN
    ALTER TABLE categories
      ADD CONSTRAINT categories_profile_id_fkey
      FOREIGN KEY (profile_id)
      REFERENCES profiles(id)
      ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'bookmarks_profile_id_fkey'
  ) THEN
    ALTER TABLE bookmarks
      ADD CONSTRAINT bookmarks_profile_id_fkey
      FOREIGN KEY (profile_id)
      REFERENCES profiles(id)
      ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE categories ALTER COLUMN profile_id SET NOT NULL;
ALTER TABLE bookmarks ALTER COLUMN profile_id SET NOT NULL;

ALTER TABLE bookmarks DROP CONSTRAINT IF EXISTS bookmarks_tweet_id_key;

DROP INDEX IF EXISTS bookmarks_created_at_idx;

CREATE INDEX IF NOT EXISTS categories_profile_id_idx ON categories(profile_id);
CREATE UNIQUE INDEX IF NOT EXISTS bookmarks_profile_tweet_id_unique_idx ON bookmarks(profile_id, tweet_id);
CREATE INDEX IF NOT EXISTS bookmarks_profile_created_at_idx ON bookmarks(profile_id, created_at);
