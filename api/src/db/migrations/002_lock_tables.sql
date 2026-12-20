-- Supabase serves every table in `public` over its REST API with a key that is not
-- secret. Row level security with no policies shuts that door: the anon and
-- authenticated roles see nothing. Our server connects as the owner, which bypasses RLS.
alter table hosts enable row level security;
alter table sessions enable row level security;
alter table events enable row level security;
alter table gifts enable row level security;
alter table payments enable row level security;
alter table schema_migrations enable row level security;
