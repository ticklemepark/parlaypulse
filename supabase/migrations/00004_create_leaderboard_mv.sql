-- Migration: 00004_create_leaderboard_mv
-- Materialized view aggregating P&L, win counts, and totals per user
-- across four time windows. Refreshed every 5 minutes via pg_cron.

CREATE MATERIALIZED VIEW public.mv_leaderboard AS
SELECT
    p.id            AS user_id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.is_verified,

    -- 24 h window
    COALESCE(SUM(b.net_result)  FILTER (WHERE b.settled_at >= now() - INTERVAL '24 hours'), 0)                        AS profit_24h,
    COUNT(*)                    FILTER (WHERE b.settled_at >= now() - INTERVAL '24 hours' AND b.status = 'won')       AS wins_24h,
    COUNT(*)                    FILTER (WHERE b.settled_at >= now() - INTERVAL '24 hours' AND b.status IN ('won','lost')) AS total_24h,

    -- 7 d window
    COALESCE(SUM(b.net_result)  FILTER (WHERE b.settled_at >= now() - INTERVAL '7 days'), 0)                          AS profit_7d,
    COUNT(*)                    FILTER (WHERE b.settled_at >= now() - INTERVAL '7 days' AND b.status = 'won')         AS wins_7d,
    COUNT(*)                    FILTER (WHERE b.settled_at >= now() - INTERVAL '7 days' AND b.status IN ('won','lost')) AS total_7d,

    -- 30 d window
    COALESCE(SUM(b.net_result)  FILTER (WHERE b.settled_at >= now() - INTERVAL '30 days'), 0)                         AS profit_30d,
    COUNT(*)                    FILTER (WHERE b.settled_at >= now() - INTERVAL '30 days' AND b.status = 'won')        AS wins_30d,
    COUNT(*)                    FILTER (WHERE b.settled_at >= now() - INTERVAL '30 days' AND b.status IN ('won','lost')) AS total_30d,

    -- All time
    COALESCE(SUM(b.net_result), 0)                                                                                     AS profit_all,
    COUNT(*)                    FILTER (WHERE b.status = 'won')                                                        AS wins_all,
    COUNT(*)                    FILTER (WHERE b.status IN ('won','lost'))                                              AS total_all

FROM public.profiles p
LEFT JOIN public.bets b
       ON b.user_id = p.id
      AND b.status IN ('won', 'lost')
GROUP BY p.id, p.username, p.display_name, p.avatar_url, p.is_verified;

CREATE UNIQUE INDEX idx_mv_leaderboard_user      ON public.mv_leaderboard(user_id);
CREATE INDEX idx_mv_leaderboard_profit_24h ON public.mv_leaderboard(profit_24h DESC);
CREATE INDEX idx_mv_leaderboard_profit_7d  ON public.mv_leaderboard(profit_7d  DESC);
CREATE INDEX idx_mv_leaderboard_profit_30d ON public.mv_leaderboard(profit_30d DESC);
CREATE INDEX idx_mv_leaderboard_profit_all ON public.mv_leaderboard(profit_all DESC);

-- Schedule a refresh every 5 minutes (requires pg_cron extension).
-- Run manually in Supabase dashboard → Extensions to enable pg_cron first.
-- SELECT cron.schedule(
--     'refresh-leaderboard',
--     '*/5 * * * *',
--     'REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_leaderboard'
-- );
