/* Supabase database types — mirrors the schema in supabase/schema.sql */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string | null;
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
        };
        Insert: { id: string; username?: string; avatar_url?: string; bio?: string };
        Update: { id?: string; username?: string; avatar_url?: string; bio?: string };
      };
      favorites: {
        Row: {
          id: string;
          user_id: string;
          seed: any;
          created_at: string;
        };
        Insert: { id?: string; user_id: string; seed: any };
        Update: { id?: string; user_id?: string; seed?: any };
      };
      posts: {
        Row: {
          id: string;
          author_id: string;
          content: string;
          image_url: string | null;
          seed: string | null;
          edition: string | null;
          version: string | null;
          coordinates: string | null;
          tags: string[];
          likes_count: number;
          comments_count: number;
          pinned_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          content: string;
          image_url?: string | null;
          seed?: string | null;
          edition?: string | null;
          version?: string | null;
          coordinates?: string | null;
          tags?: string[];
        };
        Update: {
          id?: string;
          author_id?: string;
          content?: string;
          image_url?: string | null;
          seed?: string | null;
          edition?: string | null;
          version?: string | null;
          coordinates?: string | null;
          tags?: string[];
          pinned_at?: string | null;
        };
      };
      post_likes: {
        Row: { id: string; post_id: string; user_id: string; created_at: string };
        Insert: { id?: string; post_id: string; user_id: string };
        Update: { id?: string; post_id?: string; user_id?: string };
      };
      post_comments: {
        Row: {
          id: string;
          post_id: string;
          author_id: string;
          content: string;
          parent_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          author_id: string;
          content: string;
          parent_id?: string | null;
        };
        Update: { id?: string; post_id?: string; author_id?: string; content?: string };
      };
      seed_library: {
        Row: {
          id: string;
          submitted_by: string;
          title: string;
          seed: string;
          edition: string;
          version: string;
          tags: string[];
          source_url: string | null;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          submitted_by: string;
          title: string;
          seed: string;
          edition: string;
          version: string;
          tags?: string[];
          source_url?: string | null;
          description?: string | null;
        };
        Update: { id?: string; submitted_by?: string; title?: string; seed?: string; edition?: string; version?: string; tags?: string[]; source_url?: string | null; description?: string | null };
      };
      search_histories: {
        Row: { id: string; user_id: string; query: string; created_at: string };
        Insert: { id?: string; user_id: string; query: string };
        Update: { id?: string; user_id?: string; query?: string };
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
