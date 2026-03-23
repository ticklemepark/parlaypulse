export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          bio: string | null;
          is_verified: boolean;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'> & {
          created_at?: string;
          updated_at?: string;
          is_verified?: boolean;
          is_public?: boolean;
          avatar_url?: string | null;
          bio?: string | null;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      bets: {
        Row: {
          id: string;
          user_id: string;
          ud_entry_id: string | null;
          entry_type: 'pickem' | 'best_ball' | 'rivals';
          entry_fee: number;
          payout: number | null;
          net_result: number | null;
          status: 'pending' | 'won' | 'lost' | 'push' | 'void';
          picks: Json;
          sport: string;
          event_date: string;
          settled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['bets']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['bets']['Insert']>;
      };
      follows: {
        Row: {
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['follows']['Row'], 'created_at'> & {
          created_at?: string;
        };
        Update: never;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: 'new_follower' | 'bet_settled' | 'trending' | 'system';
          title: string;
          body: string | null;
          data: Json;
          is_read: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
          is_read?: boolean;
          data?: Json;
        };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
      };
      bet_likes: {
        Row: {
          user_id: string;
          bet_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['bet_likes']['Row'], 'created_at'> & {
          created_at?: string;
        };
        Update: never;
      };
      bet_comments: {
        Row: {
          id: string;
          user_id: string;
          bet_id: string;
          body: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['bet_comments']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['bet_comments']['Insert']>;
      };
    };
    Views: {
      mv_leaderboard: {
        Row: {
          user_id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          is_verified: boolean;
          profit_24h: number;
          wins_24h: number;
          total_24h: number;
          profit_7d: number;
          wins_7d: number;
          total_7d: number;
          profit_30d: number;
          wins_30d: number;
          total_30d: number;
          profit_all: number;
          wins_all: number;
          total_all: number;
        };
      };
    };
    Functions: {
      get_pnl_timeseries: {
        Args: { p_user_id: string; p_interval?: string };
        Returns: { bucket: string; period_pnl: number; cum_pnl: number }[];
      };
    };
  };
}
