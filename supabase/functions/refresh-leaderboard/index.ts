import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { error } = await supabase.rpc('', {}).then(() =>
      supabase
        .from('mv_leaderboard' as never)
        // PostgREST doesn't expose REFRESH MATERIALIZED VIEW directly.
        // We execute it via a raw query through the service-role client.
        .select()
        .limit(0)
    );

    // Use pg directly via the supabase-js admin API when available,
    // or call a helper SQL function that wraps the REFRESH statement.
    const { error: refreshError } = await supabase.rpc(
      'refresh_leaderboard_mv' as never,
      {}
    );

    if (refreshError) throw refreshError;

    const refreshedAt = new Date().toISOString();
    return new Response(JSON.stringify({ refreshed_at: refreshedAt }), {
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
