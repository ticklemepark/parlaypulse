/**
 * Edge Function: import-bets
 *
 * Accepts a batch of bet entries from the client and inserts them into
 * the bets table after validation. Called from the manual-entry flow (v1)
 * and will power CSV/OCR import in v1.5.
 *
 * POST /functions/v1/import-bets
 * Authorization: Bearer <user-jwt>
 * Body: { entries: BetInput[] }
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PickInput {
  player_name: string;
  stat_type: string;
  line: number;
  pick_type: 'higher' | 'lower';
  result: 'hit' | 'miss' | null;
}

interface BetInput {
  ud_entry_id?: string;
  entry_type: 'pickem' | 'best_ball' | 'rivals';
  entry_fee: number;
  payout?: number;
  net_result?: number;
  status: 'pending' | 'won' | 'lost' | 'push' | 'void';
  picks: PickInput[];
  sport: string;
  event_date: string;   // ISO date string YYYY-MM-DD
  settled_at?: string;  // ISO timestamp, omit if pending
}

interface ImportError {
  index: number;
  message: string;
}

function validate(entry: BetInput, index: number): ImportError | null {
  if (!['pickem', 'best_ball', 'rivals'].includes(entry.entry_type)) {
    return { index, message: `Invalid entry_type: ${entry.entry_type}` };
  }
  if (typeof entry.entry_fee !== 'number' || entry.entry_fee < 0) {
    return { index, message: 'entry_fee must be a non-negative number' };
  }
  if (!Array.isArray(entry.picks) || entry.picks.length === 0) {
    return { index, message: 'picks must be a non-empty array' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.event_date)) {
    return { index, message: 'event_date must be YYYY-MM-DD' };
  }
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // Use the user's JWT so RLS policies apply (user can only insert own bets)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json() as { entries: BetInput[] };
    const { entries } = body;

    if (!Array.isArray(entries) || entries.length === 0) {
      return new Response(JSON.stringify({ error: 'entries must be a non-empty array' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const errors: ImportError[] = [];
    const valid: BetInput[] = [];

    for (let i = 0; i < entries.length; i++) {
      const err = validate(entries[i], i);
      if (err) errors.push(err);
      else valid.push(entries[i]);
    }

    let imported = 0;
    if (valid.length > 0) {
      const rows = valid.map((e) => ({
        user_id: user.id,
        ud_entry_id: e.ud_entry_id ?? null,
        entry_type: e.entry_type,
        entry_fee: e.entry_fee,
        payout: e.payout ?? null,
        net_result: e.net_result ?? null,
        status: e.status,
        picks: e.picks,
        sport: e.sport.toLowerCase(),
        event_date: e.event_date,
        settled_at: e.settled_at ?? null,
      }));

      const { error: insertError, count } = await supabase
        .from('bets')
        .insert(rows, { count: 'exact' });

      if (insertError) throw insertError;
      imported = count ?? valid.length;
    }

    return new Response(JSON.stringify({ imported, errors }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
