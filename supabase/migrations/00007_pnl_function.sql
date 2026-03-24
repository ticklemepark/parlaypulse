-- Migration: 00007_pnl_function
-- Returns cumulative P&L time-series data for the profile chart.

CREATE OR REPLACE FUNCTION public.get_pnl_timeseries(
    p_user_id   UUID,
    p_interval  TEXT DEFAULT '7d'   -- '24h' | '7d' | '30d' | 'all'
)
RETURNS TABLE (
    bucket      TIMESTAMPTZ,
    period_pnl  NUMERIC,
    cum_pnl     NUMERIC
)
LANGUAGE plpgsql STABLE
AS $$
DECLARE
    v_start        TIMESTAMPTZ;
    v_trunc_unit   TEXT;
BEGIN
    CASE p_interval
        WHEN '24h' THEN v_start := now() - INTERVAL '24 hours'; v_trunc_unit := 'hour';
        WHEN '7d'  THEN v_start := now() - INTERVAL '7 days';   v_trunc_unit := 'hour';
        WHEN '30d' THEN v_start := now() - INTERVAL '30 days';  v_trunc_unit := 'day';
        WHEN 'all' THEN v_start := '2020-01-01'::timestamptz;   v_trunc_unit := 'week';
        ELSE RAISE EXCEPTION 'Invalid interval: %', p_interval;
    END CASE;

    -- For '7d' we bucket by 6-hour intervals; adjust after truncation to 'hour'
    RETURN QUERY
    WITH bucketed AS (
        SELECT
            CASE
                WHEN p_interval = '7d'
                THEN date_trunc('hour', b.settled_at)
                     - (EXTRACT(hour FROM b.settled_at)::int % 6) * INTERVAL '1 hour'
                ELSE date_trunc(v_trunc_unit, b.settled_at)
            END                      AS bucket,
            SUM(b.net_result)        AS period_pnl
        FROM public.bets b
        WHERE b.user_id    = p_user_id
          AND b.settled_at >= v_start
          AND b.status     IN ('won', 'lost')
        GROUP BY 1
    )
    SELECT
        bk.bucket,
        bk.period_pnl,
        SUM(bk.period_pnl) OVER (ORDER BY bk.bucket ROWS UNBOUNDED PRECEDING) AS cum_pnl
    FROM bucketed bk
    ORDER BY bk.bucket;
END;
$$;
