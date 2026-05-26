DROP TABLE IF EXISTS bookmarks CASCADE;
DROP TABLE IF EXISTS categories CASCADE;

CREATE TABLE IF NOT EXISTS bookmark_annotations (
  id serial PRIMARY KEY,
  profile_id integer NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tweet_id text NOT NULL,
  notes text,
  user_tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS bookmark_annotations_profile_tweet_idx
  ON bookmark_annotations(profile_id, tweet_id);

CREATE INDEX IF NOT EXISTS bookmark_annotations_profile_idx
  ON bookmark_annotations(profile_id);
