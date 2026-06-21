-- Enable the pg_trgm extension for trigram matching
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create GIN indexes for faster ILIKE searches
CREATE INDEX IF NOT EXISTS stories_content_trgm_idx ON stories USING gin (content gin_trgm_ops);
CREATE INDEX IF NOT EXISTS profiles_username_trgm_idx ON profiles USING gin (username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS profiles_full_name_trgm_idx ON profiles USING gin (full_name gin_trgm_ops); 