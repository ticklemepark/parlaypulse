-- Development seed data for ParlayPulse
-- Run with: supabase db reset (applies migrations + this seed)

-- Insert test profiles (note: in a real setup these would need auth.users rows first)
-- For local dev, create users via Supabase Auth UI at localhost:54323

-- Sample notification types for testing
-- INSERT INTO public.notifications (user_id, type, title, body) VALUES
--   ('<your-user-id>', 'system', 'Welcome to ParlayPulse!', 'Start sharing your picks and tracking your edge.');
