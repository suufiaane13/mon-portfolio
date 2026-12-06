-- ═══════════════════════════════════════════════════════════════════════════════
-- Security & Analytics Hardening
-- 1. Column-level SELECT restriction to truly hide ip_hash from anon on
--    memory_scores and chess_games (compatible with security_invoker views).
-- 2. Rate-limit indexes on newsletter_subscribers(ip_hash, subscribed_at) and
--    portfolio_events(ip_hash, created_at).
-- 3. Widen portfolio_events.event_type CHECK to match frontend & track-event.
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Hide ip_hash from anonymous API callers at the column privilege level
revoke select on public.memory_scores from anon;
grant select (id, player_name, grid_size, moves, seconds, locale, created_at)
  on public.memory_scores to anon;

revoke select on public.chess_games from anon;
grant select (
  id,
  player_name,
  difficulty,
  player_color,
  result,
  ply_count,
  opening_name,
  uci_moves,
  move_notation,
  hints_used,
  seconds,
  locale,
  created_at
) on public.chess_games to anon;

-- 2. Missing rate-limit indexes
create index if not exists newsletter_subscribers_ip_subscribed_at_idx
  on public.newsletter_subscribers (ip_hash, subscribed_at desc)
  where ip_hash is not null;

create index if not exists portfolio_events_ip_created_at_idx
  on public.portfolio_events (ip_hash, created_at desc)
  where ip_hash is not null;

-- 3. Sync portfolio_events.event_type constraint with frontend & track-event
alter table public.portfolio_events
  drop constraint if exists portfolio_events_event_type_check;

alter table public.portfolio_events
  add constraint portfolio_events_event_type_check
  check (
    event_type in (
      'page_view',
      'section_view',
      'project_click',
      'cv_download',
      'contact_submit',
      'game_win',
      'game_score_submit',
      'game_chess_start',
      'game_chess_win',
      'game_chess_draw',
      'lang_switch',
      'theme_switch',
      'chat_query',
      'guide_topic'
    )
  );
