-- Development seed data for ParlayPulse
-- Run with: supabase db reset (applies migrations + this seed)

DO $$
DECLARE
  alice_id  UUID := '00000000-0000-0000-0000-000000000001';
  bob_id    UUID := '00000000-0000-0000-0000-000000000002';
  carol_id  UUID := '00000000-0000-0000-0000-000000000003';

  bet1_id   UUID := gen_random_uuid();
  bet2_id   UUID := gen_random_uuid();
  bet3_id   UUID := gen_random_uuid();
  bet4_id   UUID := gen_random_uuid();
  bet5_id   UUID := gen_random_uuid();
  bet6_id   UUID := gen_random_uuid();
BEGIN

  -- ============================================================
  -- AUTH USERS (required before profiles due to FK constraint)
  -- ============================================================
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data, is_super_admin
  ) VALUES
    (
      alice_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated',
      'alice@parlaypulse.dev',
      crypt('Password1!', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"alice_bets"}'::jsonb,
      FALSE
    ),
    (
      bob_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated',
      'bob@parlaypulse.dev',
      crypt('Password1!', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"bob_parlays"}'::jsonb,
      FALSE
    ),
    (
      carol_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated',
      'carol@parlaypulse.dev',
      crypt('Password1!', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"carol_picks"}'::jsonb,
      FALSE
    )
  ON CONFLICT (id) DO NOTHING;

  -- ============================================================
  -- PROFILES
  -- ============================================================
  INSERT INTO public.profiles (id, username, display_name, bio, is_verified)
  VALUES
    (alice_id, 'alice_bets',  'Alice', 'NBA sharp. Fading the public since 2021.', TRUE),
    (bob_id,   'bob_parlays', 'Bob',   'Grinder. Mostly NFL & CFB player props.',  FALSE),
    (carol_id, 'carol_picks', 'Carol', 'Casual bettor. Just here for the vibes.',  FALSE)
  ON CONFLICT (id) DO NOTHING;

  -- ============================================================
  -- FOLLOWS
  -- ============================================================
  INSERT INTO public.follows (follower_id, following_id)
  VALUES
    (bob_id,   alice_id),
    (carol_id, alice_id),
    (carol_id, bob_id)
  ON CONFLICT DO NOTHING;

  -- ============================================================
  -- BETS  (mix of won / lost / pending across sports)
  -- ============================================================

  -- Alice: 3 settled bets
  INSERT INTO public.bets (id, user_id, entry_type, entry_fee, payout, net_result, status, sport, event_date, settled_at, picks)
  VALUES
    (
      bet1_id, alice_id, 'pickem', 25.00, 45.00, 20.00, 'won', 'nba',
      '2026-03-15', '2026-03-15 23:45:00+00',
      '[
        {"player_name":"LeBron James","stat_type":"Points","line":25.5,"pick_type":"higher","result":"hit"},
        {"player_name":"Anthony Davis","stat_type":"Rebounds","line":11.5,"pick_type":"higher","result":"hit"}
      ]'::jsonb
    ),
    (
      bet2_id, alice_id, 'pickem', 10.00, 0.00, -10.00, 'lost', 'nfl',
      '2026-03-10', '2026-03-10 22:00:00+00',
      '[
        {"player_name":"Patrick Mahomes","stat_type":"Passing Yards","line":289.5,"pick_type":"higher","result":"miss"},
        {"player_name":"Travis Kelce","stat_type":"Receiving Yards","line":72.5,"pick_type":"higher","result":"hit"},
        {"player_name":"Isiah Pacheco","stat_type":"Rushing Yards","line":54.5,"pick_type":"lower","result":"miss"}
      ]'::jsonb
    ),
    (
      bet3_id, alice_id, 'pickem', 50.00, 90.00, 40.00, 'won', 'nba',
      '2026-03-20', '2026-03-20 21:30:00+00',
      '[
        {"player_name":"Stephen Curry","stat_type":"3-Pointers Made","line":3.5,"pick_type":"higher","result":"hit"},
        {"player_name":"Klay Thompson","stat_type":"Points","line":17.5,"pick_type":"higher","result":"hit"},
        {"player_name":"Draymond Green","stat_type":"Assists","line":6.5,"pick_type":"lower","result":"hit"}
      ]'::jsonb
    );

  -- Bob: 2 settled + 1 pending
  INSERT INTO public.bets (id, user_id, entry_type, entry_fee, payout, net_result, status, sport, event_date, settled_at, picks)
  VALUES
    (
      bet4_id, bob_id, 'pickem', 20.00, 0.00, -20.00, 'lost', 'nfl',
      '2026-03-16', '2026-03-16 20:00:00+00',
      '[
        {"player_name":"Josh Allen","stat_type":"Passing Touchdowns","line":1.5,"pick_type":"higher","result":"miss"},
        {"player_name":"Stefon Diggs","stat_type":"Receptions","line":5.5,"pick_type":"higher","result":"hit"}
      ]'::jsonb
    ),
    (
      bet5_id, bob_id, 'pickem', 15.00, 27.00, 12.00, 'won', 'mlb',
      '2026-03-21', '2026-03-21 02:15:00+00',
      '[
        {"player_name":"Shohei Ohtani","stat_type":"Strikeouts","line":7.5,"pick_type":"higher","result":"hit"},
        {"player_name":"Freddie Freeman","stat_type":"Hits","line":1.5,"pick_type":"higher","result":"hit"}
      ]'::jsonb
    ),
    (
      bet6_id, bob_id, 'pickem', 30.00, NULL, NULL, 'pending', 'nba',
      '2026-03-23', NULL,
      '[
        {"player_name":"Jayson Tatum","stat_type":"Points","line":27.5,"pick_type":"higher","result":null},
        {"player_name":"Jaylen Brown","stat_type":"Points","line":22.5,"pick_type":"higher","result":null},
        {"player_name":"Al Horford","stat_type":"Rebounds","line":7.5,"pick_type":"lower","result":null}
      ]'::jsonb
    );

  -- ============================================================
  -- SOCIAL: likes and comments
  -- ============================================================
  INSERT INTO public.bet_likes (user_id, bet_id)
  VALUES
    (bob_id,   bet1_id),
    (carol_id, bet1_id),
    (carol_id, bet3_id),
    (alice_id, bet5_id)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.bet_comments (user_id, bet_id, body)
  VALUES
    (bob_id,   bet1_id, 'LeBron going off again'),
    (carol_id, bet1_id, 'Nice hit! I faded that one smh'),
    (alice_id, bet5_id, 'Ohtani is always a lock');

  -- ============================================================
  -- NOTIFICATIONS
  -- ============================================================
  INSERT INTO public.notifications (user_id, type, title, body, data, is_read)
  VALUES
    (alice_id, 'new_follower', 'Bob started following you',   NULL, '{"follower_id":"00000000-0000-0000-0000-000000000002"}'::jsonb, FALSE),
    (alice_id, 'new_follower', 'Carol started following you', NULL, '{"follower_id":"00000000-0000-0000-0000-000000000003"}'::jsonb, TRUE),
    (bob_id,   'system',       'Welcome to ParlayPulse!',     'Start sharing your picks and tracking your edge.', '{}'::jsonb, FALSE);

END $$;
