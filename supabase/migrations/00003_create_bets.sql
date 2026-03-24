-- Migration: 00003_create_bets
-- Core bet entries. Each row is one Underdog Fantasy entry.
-- picks is a JSONB array of pick objects:
--   { player_name, stat_type, line, pick_type: "higher"|"lower", result: "hit"|"miss"|null }

CREATE TABLE public.bets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    ud_entry_id     TEXT,
    entry_type      TEXT NOT NULL CHECK (entry_type IN ('pickem', 'best_ball', 'rivals')),
    entry_fee       NUMERIC(10,2) NOT NULL CHECK (entry_fee >= 0),
    payout          NUMERIC(10,2) CHECK (payout >= 0),
    net_result      NUMERIC(10,2),    -- payout - entry_fee; NULL while pending
    status          TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'won', 'lost', 'push', 'void')),
    picks           JSONB NOT NULL DEFAULT '[]'::jsonb,
    sport           TEXT NOT NULL,
    event_date      DATE NOT NULL,
    settled_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bets_user_id      ON public.bets(user_id);
CREATE INDEX idx_bets_created_at   ON public.bets(created_at DESC);
CREATE INDEX idx_bets_status       ON public.bets(status);
CREATE INDEX idx_bets_sport        ON public.bets(sport);
CREATE INDEX idx_bets_user_settled ON public.bets(user_id, settled_at DESC)
    WHERE settled_at IS NOT NULL;

-- Auto-update updated_at
CREATE TRIGGER trg_bets_updated_at
    BEFORE UPDATE ON public.bets
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Bets are viewable by everyone"
    ON public.bets FOR SELECT
    USING (TRUE);

CREATE POLICY "Users can insert own bets"
    ON public.bets FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bets"
    ON public.bets FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own pending bets"
    ON public.bets FOR DELETE
    USING (auth.uid() = user_id AND status = 'pending');
