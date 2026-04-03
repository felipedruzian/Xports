CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY,
  name text NOT NULL,
  color text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id serial PRIMARY KEY,
  tweet_id text NOT NULL UNIQUE,
  text text NOT NULL,
  author_name text NOT NULL,
  author_handle text NOT NULL,
  author_avatar text,
  tweet_url text NOT NULL,
  bookmarked_at text,
  media_urls text[] NOT NULL DEFAULT '{}',
  like_count integer,
  retweet_count integer,
  reply_count integer,
  category_id integer REFERENCES categories(id) ON DELETE SET NULL,
  notes text,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookmarks_category_id_idx ON bookmarks(category_id);
CREATE INDEX IF NOT EXISTS bookmarks_created_at_idx ON bookmarks(created_at);
