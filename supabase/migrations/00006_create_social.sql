-- Migration: 00006_create_social
-- Likes and comments on bet cards.

-- Likes (one per user per bet)
CREATE TABLE public.bet_likes (
    user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    bet_id      UUID NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, bet_id)
);

CREATE INDEX idx_bet_likes_bet ON public.bet_likes(bet_id);

ALTER TABLE public.bet_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read likes"
    ON public.bet_likes FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can like"
    ON public.bet_likes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike"
    ON public.bet_likes FOR DELETE
    USING (auth.uid() = user_id);

-- Comments
CREATE TABLE public.bet_comments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    bet_id      UUID NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
    body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_bet ON public.bet_comments(bet_id, created_at ASC);

ALTER TABLE public.bet_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read comments"
    ON public.bet_comments FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can comment"
    ON public.bet_comments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
    ON public.bet_comments FOR DELETE
    USING (auth.uid() = user_id);
