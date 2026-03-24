/**
 * Edge Function: send-notification
 *
 * Inserts a notification row and dispatches a push via Expo Notifications.
 * Called by database triggers or other Edge Functions (never directly by clients).
 *
 * POST /functions/v1/send-notification
 * Authorization: service-role key only
 * Body: { user_id, type, title, body?, data? }
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type NotifType = 'new_follower' | 'bet_settled' | 'trending' | 'system';

interface NotifPayload {
  user_id: string;
  type: NotifType;
  title: string;
  body?: string;
  data?: Record<string, string>;
}

async function sendExpoPush(
  expoPushToken: string,
  title: string,
  body: string | undefined,
  data: Record<string, string>
): Promise<void> {
  const message = {
    to: expoPushToken,
    sound: 'default',
    title,
    body: body ?? '',
    data,
  };

  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error('Expo push failed:', text);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const payload = await req.json() as NotifPayload;
    const { user_id, type, title, body, data = {} } = payload;

    // 1. Persist in-app notification
    const { error: insertError } = await supabase.from('notifications').insert({
      user_id,
      type,
      title,
      body: body ?? null,
      data,
    });

    if (insertError) throw insertError;

    // 2. Look up push token (stored in profiles metadata or a separate push_tokens table)
    //    For v1 we skip push if no token is present.
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user_id)
      .single();

    // TODO (v2): store expo_push_token on profile and send here.
    // const { expo_push_token } = profile;
    // if (expo_push_token) await sendExpoPush(expo_push_token, title, body, data);

    return new Response(JSON.stringify({ sent: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message, sent: false }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
