export type EntryType = 'pickem' | 'best_ball' | 'rivals';
export type BetStatus = 'pending' | 'won' | 'lost' | 'push' | 'void';
export type PickResult = 'hit' | 'miss' | null;
export type PickType = 'higher' | 'lower';

export interface Pick {
  player_name: string;
  stat_type: string;
  line: number;
  pick_type: PickType;
  result: PickResult;
}

export interface Bet {
  id: string;
  user_id: string;
  ud_entry_id: string | null;
  entry_type: EntryType;
  entry_fee: number;
  payout: number | null;
  net_result: number | null;
  status: BetStatus;
  picks: Pick[];
  sport: string;
  event_date: string;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BetWithProfile extends Bet {
  profiles: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    is_verified: boolean;
  };
  like_count: number;
  comment_count: number;
  is_liked_by_me: boolean;
}
