export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      coder_accounts: {
        Row: {
          codeforces_handle: string | null
          created_at: string
          github_handle: string | null
          last_sync_status: Json | null
          last_synced_at: string | null
          leetcode_handle: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          codeforces_handle?: string | null
          created_at?: string
          github_handle?: string | null
          last_sync_status?: Json | null
          last_synced_at?: string | null
          leetcode_handle?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          codeforces_handle?: string | null
          created_at?: string
          github_handle?: string | null
          last_sync_status?: Json | null
          last_synced_at?: string | null
          leetcode_handle?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contests: {
        Row: {
          external_id: string
          id: string
          name: string
          new_rating: number | null
          old_rating: number | null
          participated_at: string
          platform: string
          rank: number | null
          rating_change: number | null
          user_id: string
        }
        Insert: {
          external_id: string
          id?: string
          name: string
          new_rating?: number | null
          old_rating?: number | null
          participated_at: string
          platform: string
          rank?: number | null
          rating_change?: number | null
          user_id: string
        }
        Update: {
          external_id?: string
          id?: string
          name?: string
          new_rating?: number | null
          old_rating?: number | null
          participated_at?: string
          platform?: string
          rank?: number | null
          rating_change?: number | null
          user_id?: string
        }
        Relationships: []
      }
      daily_activity: {
        Row: {
          codeforces_count: number
          day: string
          github_count: number
          leetcode_count: number
          total_count: number | null
          user_id: string
        }
        Insert: {
          codeforces_count?: number
          day: string
          github_count?: number
          leetcode_count?: number
          total_count?: number | null
          user_id: string
        }
        Update: {
          codeforces_count?: number
          day?: string
          github_count?: number
          leetcode_count?: number
          total_count?: number | null
          user_id?: string
        }
        Relationships: []
      }
      platform_stats: {
        Row: {
          contests_count: number
          current_streak: number
          easy_solved: number
          extra: Json
          handle: string
          hard_solved: number
          id: string
          longest_streak: number
          max_rating: number | null
          medium_solved: number
          platform: string
          rank: string | null
          rating: number | null
          synced_at: string
          total_solved: number
          user_id: string
        }
        Insert: {
          contests_count?: number
          current_streak?: number
          easy_solved?: number
          extra?: Json
          handle: string
          hard_solved?: number
          id?: string
          longest_streak?: number
          max_rating?: number | null
          medium_solved?: number
          platform: string
          rank?: string | null
          rating?: number | null
          synced_at?: string
          total_solved?: number
          user_id: string
        }
        Update: {
          contests_count?: number
          current_streak?: number
          easy_solved?: number
          extra?: Json
          handle?: string
          hard_solved?: number
          id?: string
          longest_streak?: number
          max_rating?: number | null
          medium_solved?: number
          platform?: string
          rank?: string | null
          rating?: number | null
          synced_at?: string
          total_solved?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      submissions: {
        Row: {
          created_at: string
          difficulty: string | null
          external_id: string
          id: string
          language: string | null
          platform: string
          solved_at: string
          tags: string[]
          title: string
          url: string | null
          user_id: string
          verdict: string | null
        }
        Insert: {
          created_at?: string
          difficulty?: string | null
          external_id: string
          id?: string
          language?: string | null
          platform: string
          solved_at: string
          tags?: string[]
          title: string
          url?: string | null
          user_id: string
          verdict?: string | null
        }
        Update: {
          created_at?: string
          difficulty?: string | null
          external_id?: string
          id?: string
          language?: string | null
          platform?: string
          solved_at?: string
          tags?: string[]
          title?: string
          url?: string | null
          user_id?: string
          verdict?: string | null
        }
        Relationships: []
      }
      sync_runs: {
        Row: {
          created_at: string
          duration_ms: number
          error: string | null
          handle: string
          id: string
          ok: boolean
          platform: string
          started_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_ms: number
          error?: string | null
          handle: string
          id?: string
          ok: boolean
          platform: string
          started_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_ms?: number
          error?: string | null
          handle?: string
          id?: string
          ok?: boolean
          platform?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
