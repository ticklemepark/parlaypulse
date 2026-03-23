export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  is_verified: boolean;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileWithStats extends Profile {
  follower_count: number;
  following_count: number;
  is_following: boolean;
}
