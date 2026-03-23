# CLAUDE.md — ParlayPulse (Social Betting Platform)

## 1. Project Vision

ParlayPulse is a social platform for Underdog Fantasy bettors. Users share picks, follow profitable bettors, track performance via Robinhood-style dashboards, and discover trending plays. Think "Instagram meets Robinhood" for the sports betting community.

**Core thesis:** Bettors want social proof. Showing real, verified P&L builds trust and community in a space plagued by fake tout culture. Every feature should reinforce transparency and accountability.

---

## 2. Architecture Overview

### 2.1 High-Level System Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                        CLIENT (React Native)                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌──────────────┐  │
│  │   Feed      │ │Leaderboard  │ │  Search     │ │  Profile     │  │
│  │  (Home)     │ │(Friends/    │ │             │ │ (Dashboard   │  │
│  │             │ │ Global)     │ │             │ │  History)    │  │
│  └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────┬───────┘  │
│         └───────────────┴───────────────┴────────────────┘          │
│                               │                                      │
│                    React Query (TanStack)                             │
│                     + Zustand (global state)                         │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │ HTTPS / WSS
                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       API GATEWAY (Express.js)                        │
│              Rate limiting · JWT validation · Request logging         │
└──────────┬───────────────┬───────────────┬───────────────┬───────────┘
           │               │               │               │
           ▼               ▼               ▼               ▼
    ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────────────┐
    │  Auth      │ │  Social    │ │  Bets      │ │  Leaderboard     │
    │  Service   │ │  Service   │ │  Service   │ │  Service         │
    │(Supabase)  │ │(follows,   │ │(import,    │ │(ranking,         │
    │            │ │ search)    │ │ history)   │ │ aggregation)     │
    └──────┬─────┘ └──────┬─────┘ └──────┬─────┘ └───────┬──────────┘
           │               │               │                │
           └───────────────┴───────────────┴────────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │   Supabase (Postgres)   │
                    │   + Supabase Realtime   │
                    │   + Supabase Storage    │
                    │   + Edge Functions      │
                    └─────────────────────────┘
```

### 2.2 Tech Stack Decisions

| Layer            | Choice               | Why                                                                                                |
|------------------|----------------------|----------------------------------------------------------------------------------------------------|
| Mobile Framework | React Native (Expo)  | Cross-platform. Expo Router for file-based navigation. EAS Build for CI/CD. Huge ecosystem.       |
| Navigation       | Expo Router          | File-based routing, deep linking out of the box, tab navigation primitive.                        |
| State Management | Zustand + TanStack Query | Zustand: lightweight global state (auth, theme). TanStack Query: server state, caching, refetch. |
| Backend / DB     | Supabase (Postgres)  | Auth, Realtime subscriptions, Row Level Security, Storage, Edge Functions — all in one. Avoids managing infra early on. Postgres is the right DB for relational social data (follows, bets, leaderboards). |
| Realtime         | Supabase Realtime    | WebSocket-based. Subscribe to new bets in feed without polling. Free tier is generous.            |
| Charts           | Victory Native       | React Native charting lib built on d3-shape. Performant on mobile. Supports line, area, animations. |
| Search           | Postgres trigram + `ts_vector` | Good enough for username/display name search at our scale. Move to Typesense/Meilisearch if >100k users. |
| Image Storage    | Supabase Storage     | Profile pics, bet screenshots. CDN-backed. Signed URLs for private content.                      |
| Push Notifs      | Expo Notifications   | Works with EAS. FCM/APNs under the hood. Sufficient for v1.                                     |
| CI/CD            | EAS Build + GitHub Actions | EAS for native builds. GH Actions for linting, tests, type-checking on every PR.               |

### 2.3 Key Architectural Tradeoffs

**Supabase vs. Custom Backend (Node/Express + Postgres)**
- *Chose Supabase* because it eliminates 80% of boilerplate: auth, realtime, storage, RLS policies. For an early-stage app, velocity matters more than flexibility.
- *Tradeoff:* We're coupled to Supabase's abstractions. Complex business logic (leaderboard aggregation, bet verification) will live in Supabase Edge Functions (Deno runtime) or a thin Express API layer if Edge Functions become limiting.
- *Migration path:* Supabase is just Postgres. If we outgrow it, we take the Postgres connection string and point our own backend at it. The data model is portable.

**Expo Managed Workflow vs. Bare React Native**
- *Chose Expo* because EAS Build handles native compilation, OTA updates via `expo-updates`, and Expo Router gives us file-based navigation.
- *Tradeoff:* Some native modules (e.g., advanced Bluetooth, custom native UI) aren't available. Acceptable — we don't need them.
- *Escape hatch:* `npx expo prebuild` ejects to bare workflow if needed.

**TanStack Query vs. Redux Toolkit Query**
- *Chose TanStack Query* because it's purpose-built for server state. Automatic cache invalidation, background refetch, optimistic updates, pagination — all built in.
- *Tradeoff:* Two state systems (Zustand for client state, TanStack for server state). But this is a feature, not a bug — conflating client and server state is the #1 cause of state management hell.

---

## 3. Data Models (Postgres via Supabase)

### 3.1 Core Tables

```sql
-- ========================================
-- USERS
-- ========================================
CREATE TABLE public.profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username        TEXT UNIQUE NOT NULL CHECK (username ~ '^[a-zA-Z0-9_]{3,20}$'),
    display_name    TEXT NOT NULL CHECK (char_length(display_name) <= 50),
    avatar_url      TEXT,
    bio             TEXT CHECK (char_length(bio) <= 160),
    is_verified     BOOLEAN DEFAULT FALSE,
    is_public       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Trigram index for search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_profiles_username_trgm ON public.profiles USING gin (username gin_trgm_ops);
CREATE INDEX idx_profiles_display_name_trgm ON public.profiles USING gin (display_name gin_trgm_ops);

-- ========================================
-- FOLLOWS (Social Graph)
-- ========================================
CREATE TABLE public.follows (
    follower_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    following_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (follower_id, following_id),
    CHECK (follower_id != following_id)
);

CREATE INDEX idx_follows_follower ON public.follows(follower_id);
CREATE INDEX idx_follows_following ON public.follows(following_id);

-- ========================================
-- BETS (Core Business Entity)
-- ========================================
-- Each row is a single Underdog Fantasy entry (could be a pick'em, best ball, etc.)
CREATE TABLE public.bets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    -- Underdog Fantasy fields
    ud_entry_id     TEXT,                          -- Underdog's internal ID if available
    entry_type      TEXT NOT NULL CHECK (entry_type IN ('pickem', 'best_ball', 'rivals')),
    entry_fee       NUMERIC(10,2) NOT NULL CHECK (entry_fee >= 0),
    payout          NUMERIC(10,2),                 -- NULL if pending
    net_result      NUMERIC(10,2),                 -- payout - entry_fee, NULL if pending
    status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost', 'push', 'void')),
    -- Picks within this entry (JSONB array)
    -- Each pick: { player_name, stat_type, line, pick_type: "higher"|"lower", result: "hit"|"miss"|null }
    picks           JSONB NOT NULL DEFAULT '[]'::jsonb,
    -- Metadata
    sport           TEXT NOT NULL,                 -- 'nba', 'nfl', 'mlb', etc.
    event_date      DATE NOT NULL,                 -- date of the sporting event(s)
    settled_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_bets_user_id ON public.bets(user_id);
CREATE INDEX idx_bets_created_at ON public.bets(created_at DESC);
CREATE INDEX idx_bets_status ON public.bets(status);
CREATE INDEX idx_bets_user_settled ON public.bets(user_id, settled_at DESC) WHERE settled_at IS NOT NULL;

-- ========================================
-- LEADERBOARD MATERIALIZED VIEW
-- ========================================
-- Precomputed, refreshed via cron (pg_cron) or Edge Function on a schedule.
-- Avoids expensive aggregation queries on every leaderboard page load.
CREATE MATERIALIZED VIEW public.mv_leaderboard AS
SELECT
    p.id AS user_id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.is_verified,
    -- 24h
    COALESCE(SUM(b.net_result) FILTER (WHERE b.settled_at >= now() - INTERVAL '24 hours'), 0) AS profit_24h,
    COUNT(*) FILTER (WHERE b.settled_at >= now() - INTERVAL '24 hours' AND b.status = 'won') AS wins_24h,
    COUNT(*) FILTER (WHERE b.settled_at >= now() - INTERVAL '24 hours' AND b.status IN ('won','lost')) AS total_24h,
    -- 7d
    COALESCE(SUM(b.net_result) FILTER (WHERE b.settled_at >= now() - INTERVAL '7 days'), 0) AS profit_7d,
    COUNT(*) FILTER (WHERE b.settled_at >= now() - INTERVAL '7 days' AND b.status = 'won') AS wins_7d,
    COUNT(*) FILTER (WHERE b.settled_at >= now() - INTERVAL '7 days' AND b.status IN ('won','lost')) AS total_7d,
    -- 30d
    COALESCE(SUM(b.net_result) FILTER (WHERE b.settled_at >= now() - INTERVAL '30 days'), 0) AS profit_30d,
    COUNT(*) FILTER (WHERE b.settled_at >= now() - INTERVAL '30 days' AND b.status = 'won') AS wins_30d,
    COUNT(*) FILTER (WHERE b.settled_at >= now() - INTERVAL '30 days' AND b.status IN ('won','lost')) AS total_30d,
    -- All time
    COALESCE(SUM(b.net_result), 0) AS profit_all,
    COUNT(*) FILTER (WHERE b.status = 'won') AS wins_all,
    COUNT(*) FILTER (WHERE b.status IN ('won','lost')) AS total_all
FROM public.profiles p
LEFT JOIN public.bets b ON b.user_id = p.id AND b.status IN ('won', 'lost')
GROUP BY p.id, p.username, p.display_name, p.avatar_url, p.is_verified;

CREATE UNIQUE INDEX idx_mv_leaderboard_user ON public.mv_leaderboard(user_id);
CREATE INDEX idx_mv_leaderboard_profit_24h ON public.mv_leaderboard(profit_24h DESC);
CREATE INDEX idx_mv_leaderboard_profit_7d ON public.mv_leaderboard(profit_7d DESC);
CREATE INDEX idx_mv_leaderboard_profit_30d ON public.mv_leaderboard(profit_30d DESC);
CREATE INDEX idx_mv_leaderboard_profit_all ON public.mv_leaderboard(profit_all DESC);

-- Refresh every 5 minutes via pg_cron:
-- SELECT cron.schedule('refresh-leaderboard', '*/5 * * * *', 'REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_leaderboard');

-- ========================================
-- NOTIFICATIONS
-- ========================================
CREATE TABLE public.notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type            TEXT NOT NULL CHECK (type IN ('new_follower', 'bet_settled', 'trending', 'system')),
    title           TEXT NOT NULL,
    body            TEXT,
    data            JSONB DEFAULT '{}'::jsonb,     -- deep link params, bet_id, etc.
    is_read         BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id, created_at DESC);

-- ========================================
-- LIKES (on bets — social engagement)
-- ========================================
CREATE TABLE public.bet_likes (
    user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    bet_id          UUID NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, bet_id)
);

-- ========================================
-- COMMENTS (on bets)
-- ========================================
CREATE TABLE public.bet_comments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    bet_id          UUID NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
    body            TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_comments_bet ON public.bet_comments(bet_id, created_at ASC);
```

### 3.2 Row Level Security Policies

```sql
-- Profiles: anyone can read public profiles, only owner can update
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone"
    ON public.profiles FOR SELECT USING (is_public = TRUE);

CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Bets: anyone can read (public feed), only owner can insert/update
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Bets are viewable by everyone"
    ON public.bets FOR SELECT USING (TRUE);

CREATE POLICY "Users can insert own bets"
    ON public.bets FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bets"
    ON public.bets FOR UPDATE USING (auth.uid() = user_id);

-- Follows: authenticated users can manage their own follows
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can see follows"
    ON public.follows FOR SELECT USING (TRUE);

CREATE POLICY "Users can follow others"
    ON public.follows FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow"
    ON public.follows FOR DELETE USING (auth.uid() = follower_id);
```

### 3.3 Dashboard Time-Series Data

For the Robinhood-style P&L chart, we query bets grouped by time bucket. Rather than a separate table, we compute it on the fly with a function:

```sql
-- Returns cumulative P&L data points for a user within a time range
CREATE OR REPLACE FUNCTION get_pnl_timeseries(
    p_user_id UUID,
    p_interval TEXT DEFAULT '7d'  -- '24h', '7d', '30d', 'all'
)
RETURNS TABLE (
    bucket      TIMESTAMPTZ,
    period_pnl  NUMERIC,
    cum_pnl     NUMERIC
) AS $$
DECLARE
    v_start TIMESTAMPTZ;
    v_bucket_width TEXT;
BEGIN
    -- Determine range and bucket granularity
    CASE p_interval
        WHEN '24h' THEN v_start := now() - INTERVAL '24 hours'; v_bucket_width := '1 hour';
        WHEN '7d'  THEN v_start := now() - INTERVAL '7 days';   v_bucket_width := '6 hours';
        WHEN '30d' THEN v_start := now() - INTERVAL '30 days';  v_bucket_width := '1 day';
        WHEN 'all' THEN v_start := '2020-01-01'::timestamptz;   v_bucket_width := '1 week';
        ELSE RAISE EXCEPTION 'Invalid interval: %', p_interval;
    END CASE;

    RETURN QUERY
    WITH bucketed AS (
        SELECT
            date_trunc(
                CASE v_bucket_width
                    WHEN '1 hour'  THEN 'hour'
                    WHEN '6 hours' THEN 'hour'  -- we'll further bucket below
                    WHEN '1 day'   THEN 'day'
                    WHEN '1 week'  THEN 'week'
                END,
                b.settled_at
            ) AS bucket,
            SUM(b.net_result) AS period_pnl
        FROM public.bets b
        WHERE b.user_id = p_user_id
            AND b.settled_at >= v_start
            AND b.status IN ('won', 'lost')
        GROUP BY 1
    )
    SELECT
        bk.bucket,
        bk.period_pnl,
        SUM(bk.period_pnl) OVER (ORDER BY bk.bucket) AS cum_pnl
    FROM bucketed bk
    ORDER BY bk.bucket;
END;
$$ LANGUAGE plpgsql STABLE;
```

---

## 4. Frontend Architecture (React Native / Expo)

### 4.1 Directory Structure

```
parlaypulse/
├── app/                           # Expo Router file-based routes
│   ├── (auth)/                    # Auth group (login, signup, forgot-password)
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   └── _layout.tsx
│   ├── (tabs)/                    # Main tab navigator
│   │   ├── feed/                  # Tab 1: Trending Feed (Home)
│   │   │   ├── index.tsx          # Feed screen
│   │   │   └── [betId].tsx        # Bet detail (modal or push)
│   │   ├── leaderboard/           # Tab 2: Leaderboard
│   │   │   └── index.tsx          # Contains Friends / Global sub-tabs
│   │   ├── search/                # Tab 3: Search
│   │   │   └── index.tsx          # Search bar + results
│   │   ├── profile/               # Tab 4: My Profile
│   │   │   ├── index.tsx          # Dashboard + History
│   │   │   └── settings.tsx       # Account settings
│   │   └── _layout.tsx            # Tab bar configuration
│   ├── user/
│   │   └── [userId].tsx           # Other user's profile (pushed from search/feed)
│   ├── notifications.tsx          # Notification center
│   ├── _layout.tsx                # Root layout (auth guard, providers)
│   └── +not-found.tsx
├── src/
│   ├── components/
│   │   ├── ui/                    # Design system primitives
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Input.tsx
│   │   │   └── Skeleton.tsx       # Loading placeholders
│   │   ├── feed/
│   │   │   ├── BetCard.tsx        # Single bet in feed (picks, P&L, user info)
│   │   │   └── FeedList.tsx       # Virtualized list of BetCards
│   │   ├── leaderboard/
│   │   │   ├── LeaderboardRow.tsx
│   │   │   ├── LeaderboardList.tsx
│   │   │   └── TimePeriodTabs.tsx # 24h / 7d / 30d / All toggle
│   │   ├── profile/
│   │   │   ├── ProfileHeader.tsx  # Avatar, username, bio, follow counts
│   │   │   ├── PnLChart.tsx       # Robinhood-style line chart (Victory Native)
│   │   │   ├── BetHistoryList.tsx # Collapsible history (top 5 + "Show All")
│   │   │   └── StatsRow.tsx       # Win rate, ROI, total wagered
│   │   ├── search/
│   │   │   └── SearchResultRow.tsx
│   │   └── common/
│   │       ├── ErrorBoundary.tsx
│   │       ├── EmptyState.tsx
│   │       └── PullToRefresh.tsx
│   ├── hooks/
│   │   ├── useAuth.ts             # Supabase auth state
│   │   ├── useBets.ts             # TanStack Query hooks for bets
│   │   ├── useLeaderboard.ts
│   │   ├── useProfile.ts
│   │   ├── useFollow.ts           # Follow/unfollow with optimistic update
│   │   ├── usePnLChart.ts         # Fetch + format chart data
│   │   └── useSearch.ts           # Debounced search
│   ├── lib/
│   │   ├── supabase.ts            # Supabase client singleton
│   │   ├── queryClient.ts         # TanStack Query client config
│   │   └── utils.ts               # Formatters (currency, date, percentages)
│   ├── stores/
│   │   └── authStore.ts           # Zustand: session, user profile cache
│   ├── types/
│   │   ├── database.ts            # Generated from Supabase (supabase gen types)
│   │   ├── bet.ts
│   │   ├── profile.ts
│   │   └── leaderboard.ts
│   └── constants/
│       ├── theme.ts               # Colors, spacing, typography tokens
│       └── config.ts              # API URLs, feature flags
├── supabase/
│   ├── migrations/                # SQL migration files (numbered)
│   │   ├── 00001_create_profiles.sql
│   │   ├── 00002_create_follows.sql
│   │   ├── 00003_create_bets.sql
│   │   ├── 00004_create_leaderboard_mv.sql
│   │   └── ...
│   ├── functions/                 # Supabase Edge Functions
│   │   ├── import-bets/           # Parse Underdog Fantasy bet history
│   │   ├── refresh-leaderboard/   # REFRESH MATERIALIZED VIEW trigger
│   │   └── send-notification/     # Push notification dispatcher
│   └── seed.sql                   # Dev seed data
├── __tests__/                     # Test files mirror src/ structure
│   ├── components/
│   ├── hooks/
│   └── lib/
├── app.json                       # Expo config
├── tsconfig.json
├── .env.local                     # EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY
├── .eslintrc.js
├── .prettierrc
└── CLAUDE.md                      # This file
```

### 4.2 Screen Specifications

#### Tab 1: Feed (Home — Trending)
- **Purpose:** Chronological feed of recently placed/settled bets from all users (or optionally, only followed users via a toggle).
- **Data:** `bets` table joined with `profiles`, ordered by `created_at DESC`. Cursor-based pagination (keyset on `created_at` + `id`).
- **Realtime:** Subscribe to `INSERT` events on `public.bets` via Supabase Realtime. New bets appear at top with a "New bets" toast — user taps to scroll up (don't auto-scroll, it's jarring).
- **Interactions:** Like, comment, tap user avatar to visit profile, tap bet card to see detail view.
- **Key component:** `<BetCard>` — shows user avatar/name, sport icon, pick details (player, stat, line, higher/lower), entry fee, payout/status, like count, comment count. Settled bets show green (won) or red (lost) treatment.
- **Performance:** `FlashList` (from Shopify) over `FlatList`. 60fps scrolling. Image caching via `expo-image`.

#### Tab 2: Leaderboard
- **Sub-tabs:** "Friends" and "Global" (top-level horizontal tabs, not nested navigators).
- **Friends leaderboard:** Query `mv_leaderboard` WHERE `user_id IN (SELECT following_id FROM follows WHERE follower_id = auth.uid())`.
- **Global leaderboard:** Query `mv_leaderboard` ordered by the selected time period's profit column.
- **Time period selector:** Segmented control — `24h | 7d | 30d | All Time`. Default to `7d`.
- **Each row:** Rank number, avatar, username, verified badge, profit amount (green/red), win rate.
- **Pull to refresh** triggers `REFRESH MATERIALIZED VIEW CONCURRENTLY`.

#### Tab 3: Search
- **Input:** Debounced text input (300ms). Queries `profiles` via trigram similarity on `username` and `display_name`.
- **Query:** `SELECT * FROM profiles WHERE username % $1 OR display_name % $1 ORDER BY similarity(username, $1) DESC LIMIT 20`.
- **Results:** Avatar, display name, username, follower count, follow/unfollow button.
- **Empty state:** Show suggested users (top 10 from leaderboard) when search is empty.
- **Keyboard:** Auto-focus on tab press. Dismiss on scroll.

#### Tab 4: Profile (My Account)
- **Header:** Avatar (tappable to change), display name, username, bio, "Edit Profile" button, follower/following counts (tappable — list).
- **Dashboard (Robinhood-style):**
  - Total P&L number (large, green/red).
  - Time period selector: `24h | 7d | 30d | All Time`.
  - Line chart (Victory Native `VictoryArea` with gradient fill). Touch to scrub along the line and see point-in-time P&L.
  - Summary stats row: Win Rate, Total Wagered, ROI, Best Win.
- **Bet History:**
  - Shows 5 most recent settled bets by default.
  - "View All History" button expands to full list (or pushes to a dedicated screen with filters by sport, status, date range).
  - Each row: Date, sport icon, pick summary (truncated), entry fee, result (green/red amount), status badge.
- **Settings:** Pushed from gear icon in header. Contains: Edit profile, notification preferences, privacy (public/private), linked accounts, sign out, delete account.

#### Notifications (Accessible from bell icon in header)
- **Types:** New follower, bet settled (your bet resolved), trending (your bet got 50+ likes), system announcements.
- **Mark as read** on tap. Batch "Mark all read" button.
- **Deep linking:** Tapping a notification navigates to the relevant screen (bet detail, user profile, etc).

### 4.3 Component Design Patterns

```typescript
// Pattern: TanStack Query hook with typed Supabase response
// src/hooks/useLeaderboard.ts

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { LeaderboardEntry, TimePeriod } from '@/types/leaderboard';

const SORT_COLUMNS: Record<TimePeriod, string> = {
  '24h': 'profit_24h',
  '7d': 'profit_7d',
  '30d': 'profit_30d',
  'all': 'profit_all',
};

export function useGlobalLeaderboard(period: TimePeriod) {
  return useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', 'global', period],
    queryFn: async () => {
      const col = SORT_COLUMNS[period];
      const { data, error } = await supabase
        .from('mv_leaderboard')
        .select('*')
        .order(col, { ascending: false })
        .limit(100);

      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 min — matches MV refresh cadence
  });
}

export function useFriendsLeaderboard(period: TimePeriod, userId: string) {
  return useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', 'friends', period, userId],
    queryFn: async () => {
      // Get followed user IDs first
      const { data: follows } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId);

      const followedIds = (follows ?? []).map(f => f.following_id);
      if (followedIds.length === 0) return [];

      const col = SORT_COLUMNS[period];
      const { data, error } = await supabase
        .from('mv_leaderboard')
        .select('*')
        .in('user_id', followedIds)
        .order(col, { ascending: false });

      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
```

```typescript
// Pattern: Optimistic follow/unfollow
// src/hooks/useFollow.ts

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useToggleFollow(targetUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ isFollowing }: { isFollowing: boolean }) => {
      if (isFollowing) {
        const { error } = await supabase
          .from('follows')
          .delete()
          .match({ follower_id: (await supabase.auth.getUser()).data.user!.id, following_id: targetUserId });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('follows')
          .insert({ follower_id: (await supabase.auth.getUser()).data.user!.id, following_id: targetUserId });
        if (error) throw error;
      }
    },
    // Optimistic update: immediately flip the UI
    onMutate: async ({ isFollowing }) => {
      await queryClient.cancelQueries({ queryKey: ['profile', targetUserId] });
      const prev = queryClient.getQueryData(['profile', targetUserId]);
      queryClient.setQueryData(['profile', targetUserId], (old: any) => ({
        ...old,
        is_following: !isFollowing,
        follower_count: old.follower_count + (isFollowing ? -1 : 1),
      }));
      return { prev };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['profile', targetUserId], context?.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard', 'friends'] });
    },
  });
}
```

### 4.4 Bet Import Strategy

Users need to get their Underdog Fantasy bets into ParlayPulse. Three approaches, in order of implementation priority:

1. **Manual Entry (v1 MVP):** Form where users input picks, entry fee, result. Low friction to ship but high friction to use.
2. **Screenshot OCR (v1.5):** User uploads a screenshot of their Underdog entry. We run OCR (Google Cloud Vision or on-device ML via `expo-ml`) to extract pick details. Requires verification step.
3. **Underdog API Integration (v2 — if available):** Direct API integration. Underdog doesn't have a public API as of 2025, but they may expose one or we can explore OAuth-based account linking. This is the ideal end state.
4. **CSV/Export Parse (v1.5 alternative):** If Underdog provides bet history export, parse the CSV via an Edge Function.

For v1, start with manual entry + CSV upload. Build the UI and data model to be import-method-agnostic — the `bets` table doesn't care how the data arrived.

---

## 5. API Contracts

All client-server communication goes through Supabase client SDK (which calls PostgREST under the hood) or Supabase Edge Functions for custom logic.

### 5.1 Edge Functions

```
POST /functions/v1/import-bets
  Body: { entries: BetInput[] }          // Batch import
  Returns: { imported: number, errors: ImportError[] }

POST /functions/v1/refresh-leaderboard
  Body: {}                               // Triggered by cron or admin
  Returns: { refreshed_at: string }

POST /functions/v1/send-notification
  Body: { user_id, type, title, body, data }
  Returns: { sent: boolean }
```

### 5.2 Realtime Subscriptions

```typescript
// Feed: listen for new bets
supabase
  .channel('public-bets')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'bets',
  }, (payload) => {
    // Prepend to feed query cache
  })
  .subscribe();

// Notifications: listen for user-specific notifications
supabase
  .channel(`notifications:${userId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'notifications',
    filter: `user_id=eq.${userId}`,
  }, (payload) => {
    // Show in-app notification toast
  })
  .subscribe();
```

---

## 6. Additional Feature Ideas

### 6.1 "Tail" a Bet (Copy Trading Lite)
- When viewing someone's pending bet, show a "Tail This" button that deep-links to the Underdog Fantasy app with pre-filled picks (if their app supports deep links / URL schemes).
- If not, show the picks in a copyable format so users can manually enter them.
- Track "tail count" on each bet as a social signal.

### 6.2 Bet Streaks & Achievements
- Track consecutive wins. Display a fire emoji streak counter on profiles and in the feed.
- Achievement badges: "5-Leg Parlay Hit", "10 Win Streak", "Top 10 Weekly", "$1000 Club".
- Stored in a `user_achievements` table. Computed via database triggers or a nightly batch job.

### 6.3 "Hot Takes" — Short-Form Text Posts
- Let users post short text takes (280 chars) about upcoming games, player props, etc. — separate from bet cards.
- Creates engagement even when users aren't actively betting.
- Think Twitter-style takes mixed into the feed.

### 6.4 Group Challenges
- Create a private group, invite friends, everyone posts bets for a week, winner gets bragging rights (or a pot if we handle payments — v3+).
- Data model: `groups`, `group_members`, `group_bets` (FK to `bets` + `group_id`).

### 6.5 Smart Notifications
- "Your friend @username just hit a 5-leg parlay for +$450!"
- "You're #3 on the weekly leaderboard — 2 spots from #1."
- "Trending: 40 users are higher on Jokic assists tonight."

### 6.6 Sport Filters on Feed
- Filter the trending feed by sport (NBA, NFL, MLB, etc.).
- Implemented as a horizontal scrollable chip bar at the top of the feed.

---

## 7. Git Workflow

### 7.1 Branch Strategy

```
main              → Production. Protected. Deploy on merge.
  └── develop     → Integration branch. PRs merge here first.
       ├── feature/feed-screen
       ├── feature/leaderboard-global
       ├── fix/search-debounce
       └── chore/setup-eslint
```

### 7.2 Commit Convention (Conventional Commits)

```
feat(feed): add realtime new-bet toast notification
fix(leaderboard): correct friends filter returning empty for new users
refactor(profile): extract PnLChart into standalone component
chore(deps): add victory-native for charting
test(hooks): add useFriendsLeaderboard empty-state test
docs: update CLAUDE.md with import strategy
```

### 7.3 Commit Discipline

**Push to git after every meaningful change.** This means:
- After completing each sub-task in a multi-step plan
- After any file creation, deletion, or rename
- After fixing a bug (with the test that proves it)
- After adding or removing a dependency
- After updating configuration files

**Do not batch unrelated changes into a single commit.** One logical change = one commit. If you completed the leaderboard UI and also fixed a typo in the search screen, that's two commits.

```bash
# Workflow after every change:
git add -A
git status                    # Verify staged files are correct
git commit -m "feat(scope): description"
git push origin <branch>
```

### 7.4 PR Requirements
- All PRs require passing CI (lint + typecheck + tests)
- Squash merge into develop
- Delete branch after merge
- PR description must include: What changed, Why, How to test, Screenshots (for UI changes)

---

## 8. Engineering Practices

### 8.1 Change Approval Protocol

**For tasks that touch core business logic, change data models, or could affect multiple components:**
1. Describe the approach in plain English.
2. List every file that will be created or modified.
3. **Wait for explicit approval before writing any code.**

**For isolated, well-scoped changes** (fixing a typo, adding a CSS class, implementing a function with a clear spec):
Just do it. Commit and push.

### 8.2 Multi-File Task Breakdown

If a task requires changes to more than 3 files:
1. **Stop.** Present a numbered task breakdown.
2. Each sub-task must be independently testable and independently committable.
3. Wait for approval on the plan before starting sub-task 1.
4. Complete each sub-task fully (including verification and git push) before moving to the next.

Example:
```
Task: Add "Tail This Bet" feature

Sub-tasks:
  1. Add `tail_count` column to `bets` table (migration + type regen)
  2. Create `TailButton` component with optimistic count update
  3. Integrate TailButton into BetCard
  4. Add deep link generation logic to utils
  5. Write tests for tail count mutation and deep link builder
```

### 8.3 Risk Assessment (Post-Completion)

After completing a feature or significant change, write a brief assessment:

```
## Risk Assessment: [Feature Name]

**Assumptions that could be wrong:**
- [e.g., "Assumes Supabase realtime delivers messages in <2s. If latency spikes, feed feels stale."]

**Most likely production failure:**
- [e.g., "Materialized view refresh during high traffic could lock reads for ~500ms."]

**Tests written:**
- Happy path: [description]
- Failure mode: [description]
```

### 8.4 Bug Fix Protocol

When there's a bug:
1. **Write a failing test** that reproduces the bug. Be specific about the expected vs actual behavior.
2. **Run the test.** Confirm it fails for the right reason (not a test setup issue).
3. **Fix the code** until the test passes.
4. **Run the full test suite** to check for regressions.
5. Commit with `fix(scope): description` and push.

Do not skip any of these steps.

### 8.5 Dependency Approval

Before adding any new dependency to `package.json`:
1. **What it does:** One sentence.
2. **Why existing deps can't handle it:** Be specific.
3. **Bundle size / maintenance status:** Check bundlephobia.com or npm stats. Note last publish date, weekly downloads, and open issues.
4. **Wait for approval.**

Pre-approved dependencies (no approval needed):
- Anything in the Expo SDK
- `@supabase/supabase-js`
- `@tanstack/react-query`
- `zustand`
- `victory-native` (charting)
- `@shopify/flash-list` (performant lists)
- `expo-image` (image caching)
- `react-native-reanimated` (animations, required by many libs)
- `react-native-gesture-handler` (gesture system)

### 8.6 Code Preservation

**Never delete code you don't understand.** If you encounter code that seems unnecessary but you're not sure why it exists, ask before removing it. Legacy code often encodes business logic that isn't obvious from reading it. Add a `// TODO: verify if still needed — [reason for uncertainty]` comment instead.

### 8.7 Testing Strategy

- **Unit tests:** Hooks, utility functions, data transformations. Use `@testing-library/react-native`.
- **Component tests:** Render components with mock data, verify correct output. Snapshot tests for UI regression.
- **Integration tests:** Test Supabase queries against a local Supabase instance (`supabase start` spins up local Postgres + Auth + Storage).
- **E2E tests (v2):** Detox or Maestro for critical flows (sign up, post bet, view leaderboard).

Minimum coverage targets:
- Hooks: 80%
- Utils/lib: 90%
- Components: 60% (snapshots + key interaction tests)

---

## 9. Development Setup

```bash
# Prerequisites
# - Node.js >= 18
# - Expo CLI: npm install -g expo-cli
# - Supabase CLI: brew install supabase/tap/supabase
# - iOS Simulator (macOS) or Android Emulator

# 1. Clone and install
git clone <repo-url>
cd parlaypulse
npm install

# 2. Start local Supabase
supabase start          # Spins up local Postgres, Auth, Storage, Realtime
supabase db reset       # Runs migrations + seed data

# 3. Configure env
cp .env.example .env.local
# Fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
# (from `supabase status` output)

# 4. Start Expo dev server
npx expo start

# 5. Run on simulator
# Press 'i' for iOS simulator, 'a' for Android emulator

# 6. Generate types after schema changes
supabase gen types typescript --local > src/types/database.ts
```

---

## 10. Performance Targets

| Metric                          | Target      | How to Measure                              |
|---------------------------------|-------------|---------------------------------------------|
| Feed scroll FPS                 | 60fps       | React Native Perf Monitor                   |
| Feed initial load (cold)        | < 2s        | TanStack Query devtools + Flipper           |
| Leaderboard load                | < 500ms     | Materialized view query time                |
| Search results appear           | < 300ms     | After debounce fires                        |
| Profile chart render            | < 1s        | Victory Native render time                  |
| App bundle size (JS)            | < 5MB       | `npx expo export` output                    |
| Supabase MV refresh             | < 2s        | `EXPLAIN ANALYZE REFRESH MATERIALIZED VIEW` |

---

## 11. Security Considerations

- **RLS everywhere.** Every table has Row Level Security enabled. No table is accessible without a policy.
- **Input validation.** All user inputs validated both client-side (Zod schemas) and server-side (Postgres CHECK constraints + Edge Function validation).
- **Bet verification.** Bets posted by users are user-reported in v1. Add a "verified" badge system in v2 where bets imported via API/screenshot OCR get a checkmark. Unverified bets are flagged in the UI to prevent fake P&L flexing.
- **Rate limiting.** Supabase Edge Functions support rate limiting. Apply to: bet creation (max 50/day), follow actions (max 100/day), search (max 30/min).
- **Auth.** Supabase Auth with email/password + Google OAuth + Apple Sign-In (required for iOS App Store). JWT tokens with 1hr expiry, refresh token rotation enabled.

---

## 12. Deployment & Release Strategy

1. **Development:** Local Supabase + Expo Dev Client.
2. **Staging:** Supabase project (staging) + EAS Build (internal distribution).
3. **Production:** Supabase project (production) + EAS Build (App Store / Play Store submission).

```bash
# Build for internal testing
eas build --platform all --profile preview

# Submit to stores
eas submit --platform ios
eas submit --platform android

# OTA update (JS-only changes, no native module changes)
eas update --branch production --message "fix: correct leaderboard sort order"
```

---

## 13. Lessons Learned

*This section is updated as patterns of mistakes emerge. Max 15 rules.*

1. *(Empty — populated during development as issues arise.)*

<!--
TEMPLATE for adding lessons:
N. **[Root cause category]:** [Concise rule].
   Triggered by: [Brief description of the repeated mistake pattern].
-->
