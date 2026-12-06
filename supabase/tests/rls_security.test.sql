-- =============================================================================
-- pgTAP Security & RLS Verification Suite for mon-portfolio
-- Run via Supabase CLI (`supabase test db`) or SQL transaction rollback
-- =============================================================================
begin;

set local search_path = extensions, public, pg_catalog;

select plan(16);

-- 1. Verify RLS is enabled on all critical public tables
select ok(
  (select relrowsecurity from pg_class where oid = 'public.contact_messages'::regclass),
  'RLS enabled on contact_messages'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.newsletter_subscribers'::regclass),
  'RLS enabled on newsletter_subscribers'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.portfolio_events'::regclass),
  'RLS enabled on portfolio_events'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.memory_scores'::regclass),
  'RLS enabled on memory_scores'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.chess_games'::regclass),
  'RLS enabled on chess_games'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.guide_scripts'::regclass),
  'RLS enabled on guide_scripts'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.projects'::regclass),
  'RLS enabled on projects'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.site_profile'::regclass),
  'RLS enabled on site_profile'
);

-- 2. Verify public.is_admin() is SECURITY INVOKER (never SECURITY DEFINER)
select is(
  (select prosecdef from pg_proc where oid = 'public.is_admin()'::regprocedure),
  false,
  'public.is_admin() uses SECURITY INVOKER'
);

-- 3. Verify column-level privilege hiding ip_hash from anon
select is(
  has_column_privilege('anon', 'public.memory_scores', 'ip_hash', 'SELECT'),
  false,
  'anon CANNOT select ip_hash on memory_scores'
);
select is(
  has_column_privilege('anon', 'public.chess_games', 'ip_hash', 'SELECT'),
  false,
  'anon CANNOT select ip_hash on chess_games'
);
select is(
  has_column_privilege('anon', 'public.memory_scores', 'player_name', 'SELECT'),
  true,
  'anon CAN select public leaderboard columns on memory_scores'
);

-- 4. Verify anon runtime isolation via SET LOCAL ROLE anon
set local role anon;

select is(
  public.is_admin(),
  false,
  'is_admin() returns false for anon'
);

select is(
  (select count(*)::int from public.contact_messages),
  0,
  'anon sees 0 rows in contact_messages'
);

select is(
  (select count(*)::int from public.newsletter_subscribers),
  0,
  'anon sees 0 rows in newsletter_subscribers'
);

select is(
  (select count(*)::int from public.guide_scripts),
  0,
  'anon sees 0 rows in guide_scripts'
);

reset role;

select * from finish();

rollback;
