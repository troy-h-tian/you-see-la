-- Makes a plain Postgres look like a fresh Supabase project for the parts our migrations rely on:
-- the API roles, the extensions schema, and Supabase's default grants to anon and authenticated
-- (so the tests prove the migrations take them away). Used only by scripts/db/test.sh.
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create schema extensions;
create extension pgtap schema extensions;
grant usage on schema public, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
