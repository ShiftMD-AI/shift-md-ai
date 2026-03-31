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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_usage_logs: {
        Row: {
          count: number
          created_at: string
          function_name: string
          id: string
          month: number
          organization_id: string
          updated_at: string
          year: number
        }
        Insert: {
          count?: number
          created_at?: string
          function_name: string
          id?: string
          month: number
          organization_id: string
          updated_at?: string
          year: number
        }
        Update: {
          count?: number
          created_at?: string
          function_name?: string
          id?: string
          month?: number
          organization_id?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_sync_tokens: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clinic_config: {
        Row: {
          config: string
          config_type: string
          created_at: string
          id: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          config: string
          config_type: string
          created_at?: string
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          config?: string
          config_type?: string
          created_at?: string
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_config_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          organization_id: string
          recipient_id: string
          sender_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          organization_id: string
          recipient_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          organization_id?: string
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          created_at: string
          end_day: number
          id: string
          leave_type: Database["public"]["Enums"]["leave_type"]
          month: number
          organization_id: string
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          staff_member_id: string
          start_day: number
          status: Database["public"]["Enums"]["leave_status"]
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          end_day: number
          id?: string
          leave_type: Database["public"]["Enums"]["leave_type"]
          month: number
          organization_id: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          staff_member_id: string
          start_day: number
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          end_day?: number
          id?: string
          leave_type?: Database["public"]["Enums"]["leave_type"]
          month?: number
          organization_id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          staff_member_id?: string
          start_day?: number
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_staff_member_id_fkey"
            columns: ["staff_member_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          metadata: Json | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          metadata?: Json | null
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          metadata?: Json | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          employment_type: string | null
          hobbies: string | null
          id: string
          is_demo: boolean
          last_stripe_sync: string | null
          notification_email: boolean
          notification_in_app: boolean
          notification_sms: boolean
          phone_number: string | null
          plan_tier: Database["public"]["Enums"]["plan_tier"] | null
          position: string | null
          preferred_contact: string | null
          subscription_status: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at: string | null
          trial_started_at: string | null
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          employment_type?: string | null
          hobbies?: string | null
          id?: string
          is_demo?: boolean
          last_stripe_sync?: string | null
          notification_email?: boolean
          notification_in_app?: boolean
          notification_sms?: boolean
          phone_number?: string | null
          plan_tier?: Database["public"]["Enums"]["plan_tier"] | null
          position?: string | null
          preferred_contact?: string | null
          subscription_status?: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at?: string | null
          trial_started_at?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          employment_type?: string | null
          hobbies?: string | null
          id?: string
          is_demo?: boolean
          last_stripe_sync?: string | null
          notification_email?: boolean
          notification_in_app?: boolean
          notification_sms?: boolean
          phone_number?: string | null
          plan_tier?: Database["public"]["Enums"]["plan_tier"] | null
          position?: string | null
          preferred_contact?: string | null
          subscription_status?: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at?: string | null
          trial_started_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      provider_availability: {
        Row: {
          created_at: string
          day: number
          id: string
          location: string | null
          month: number
          notes: string | null
          shift: string | null
          type: Database["public"]["Enums"]["availability_type"]
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          day: number
          id?: string
          location?: string | null
          month: number
          notes?: string | null
          shift?: string | null
          type?: Database["public"]["Enums"]["availability_type"]
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          day?: number
          id?: string
          location?: string | null
          month?: number
          notes?: string | null
          shift?: string | null
          type?: Database["public"]["Enums"]["availability_type"]
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      provider_availability_notes: {
        Row: {
          created_at: string
          general_notes: string | null
          id: string
          month: number
          submitted_at: string | null
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          general_notes?: string | null
          id?: string
          month: number
          submitted_at?: string | null
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          general_notes?: string | null
          id?: string
          month?: number
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      provider_preferences: {
        Row: {
          added_by_admin: boolean
          applies_to_month: string | null
          created_at: string
          id: string
          is_static: boolean
          label: string
          preference_type: Database["public"]["Enums"]["preference_type"]
          priority: Database["public"]["Enums"]["preference_priority"]
          updated_at: string
          user_id: string
          value: Json
        }
        Insert: {
          added_by_admin?: boolean
          applies_to_month?: string | null
          created_at?: string
          id?: string
          is_static?: boolean
          label: string
          preference_type: Database["public"]["Enums"]["preference_type"]
          priority?: Database["public"]["Enums"]["preference_priority"]
          updated_at?: string
          user_id: string
          value?: Json
        }
        Update: {
          added_by_admin?: boolean
          applies_to_month?: string | null
          created_at?: string
          id?: string
          is_static?: boolean
          label?: string
          preference_type?: Database["public"]["Enums"]["preference_type"]
          priority?: Database["public"]["Enums"]["preference_priority"]
          updated_at?: string
          user_id?: string
          value?: Json
        }
        Relationships: []
      }
      schedule_assignments: {
        Row: {
          created_at: string
          day: number
          id: string
          is_draft: boolean
          month: number
          organization_id: string
          shift: string
          staff_member_id: string
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          day: number
          id?: string
          is_draft?: boolean
          month: number
          organization_id: string
          shift: string
          staff_member_id: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          day?: number
          id?: string
          is_draft?: boolean
          month?: number
          organization_id?: string
          shift?: string
          staff_member_id?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "schedule_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_assignments_staff_member_id_fkey"
            columns: ["staff_member_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_publications: {
        Row: {
          created_at: string
          id: string
          month: number
          organization_id: string
          published_at: string
          published_by: string | null
          scope_type: Database["public"]["Enums"]["publication_scope"]
          scope_value: string | null
          year: number
        }
        Insert: {
          created_at?: string
          id?: string
          month: number
          organization_id: string
          published_at?: string
          published_by?: string | null
          scope_type?: Database["public"]["Enums"]["publication_scope"]
          scope_value?: string | null
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          month?: number
          organization_id?: string
          published_at?: string
          published_by?: string | null
          scope_type?: Database["public"]["Enums"]["publication_scope"]
          scope_value?: string | null
          year?: number
        }
        Relationships: []
      }
      shift_swaps: {
        Row: {
          admin_note: string | null
          agreed_at: string | null
          counter_date: string | null
          counter_shift: string | null
          created_at: string
          id: string
          offering_date: string
          offering_shift: string
          organization_id: string
          proposer_id: string
          reason: string
          recipient_id: string | null
          requesting_date: string | null
          requesting_shift: string | null
          status: Database["public"]["Enums"]["swap_status"]
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          agreed_at?: string | null
          counter_date?: string | null
          counter_shift?: string | null
          created_at?: string
          id?: string
          offering_date: string
          offering_shift: string
          organization_id: string
          proposer_id: string
          reason?: string
          recipient_id?: string | null
          requesting_date?: string | null
          requesting_shift?: string | null
          status?: Database["public"]["Enums"]["swap_status"]
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          agreed_at?: string | null
          counter_date?: string | null
          counter_shift?: string | null
          created_at?: string
          id?: string
          offering_date?: string
          offering_shift?: string
          organization_id?: string
          proposer_id?: string
          reason?: string
          recipient_id?: string | null
          requesting_date?: string | null
          requesting_shift?: string | null
          status?: Database["public"]["Enums"]["swap_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_swaps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_proposer_id_fkey"
            columns: ["proposer_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swaps_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          availability_status: string
          block_friday_before: boolean
          block_monday_tuesday_after: boolean
          cme_total: number
          cme_used: number
          created_at: string
          email: string
          employment_type: string
          id: string
          initials: string
          invite_status: string
          invite_token: string | null
          is_active: boolean
          locations: string[] | null
          monthly_hours: number
          name: string
          on_call_eligible: boolean
          organization_id: string
          pto_total: number
          pto_used: number
          role: string
          rotation_frequency: number | null
          seniority: number
          sick_total: number
          sick_used: number
          submitted_date: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          availability_status?: string
          block_friday_before?: boolean
          block_monday_tuesday_after?: boolean
          cme_total?: number
          cme_used?: number
          created_at?: string
          email: string
          employment_type?: string
          id?: string
          initials?: string
          invite_status?: string
          invite_token?: string | null
          is_active?: boolean
          locations?: string[] | null
          monthly_hours?: number
          name: string
          on_call_eligible?: boolean
          organization_id: string
          pto_total?: number
          pto_used?: number
          role?: string
          rotation_frequency?: number | null
          seniority?: number
          sick_total?: number
          sick_used?: number
          submitted_date?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          availability_status?: string
          block_friday_before?: boolean
          block_monday_tuesday_after?: boolean
          cme_total?: number
          cme_used?: number
          created_at?: string
          email?: string
          employment_type?: string
          id?: string
          initials?: string
          invite_status?: string
          invite_token?: string | null
          is_active?: boolean
          locations?: string[] | null
          monthly_hours?: number
          name?: string
          on_call_eligible?: boolean
          organization_id?: string
          pto_total?: number
          pto_used?: number
          role?: string
          rotation_frequency?: number | null
          seniority?: number
          sick_total?: number
          sick_used?: number
          submitted_date?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_addons: {
        Row: {
          addon_type: string
          created_at: string
          id: string
          organization_id: string
          quantity: number
          status: string
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          addon_type: string
          created_at?: string
          id?: string
          organization_id: string
          quantity?: number
          status?: string
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          addon_type?: string
          created_at?: string
          id?: string
          organization_id?: string
          quantity?: number
          status?: string
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_addons_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      super_admins: {
        Row: {
          created_at: string
          email: string
          granted_by: string | null
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          granted_by?: string | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          granted_by?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_public_keys: {
        Row: {
          created_at: string
          id: string
          public_key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          public_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          public_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_old_direct_messages: { Args: never; Returns: undefined }
      get_user_org_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "provider"
      availability_type: "available" | "unavailable" | "preferred"
      leave_status: "pending" | "approved" | "denied"
      leave_type: "PTO" | "Sick" | "CME"
      plan_tier: "small" | "growing" | "mid" | "large" | "enterprise"
      preference_priority: "strong" | "soft"
      preference_type:
        | "shift_time"
        | "days_off"
        | "max_consecutive"
        | "min_days_off"
        | "shift_type"
        | "coworker"
        | "other"
      publication_scope:
        | "global"
        | "location"
        | "role"
        | "employment_type"
        | "individual"
      subscription_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "none"
      swap_status:
        | "proposed"
        | "countered"
        | "agreed"
        | "pending_admin"
        | "approved"
        | "denied"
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
    Enums: {
      app_role: ["admin", "provider"],
      availability_type: ["available", "unavailable", "preferred"],
      leave_status: ["pending", "approved", "denied"],
      leave_type: ["PTO", "Sick", "CME"],
      plan_tier: ["small", "growing", "mid", "large", "enterprise"],
      preference_priority: ["strong", "soft"],
      preference_type: [
        "shift_time",
        "days_off",
        "max_consecutive",
        "min_days_off",
        "shift_type",
        "coworker",
        "other",
      ],
      publication_scope: [
        "global",
        "location",
        "role",
        "employment_type",
        "individual",
      ],
      subscription_status: [
        "trialing",
        "active",
        "past_due",
        "canceled",
        "none",
      ],
      swap_status: [
        "proposed",
        "countered",
        "agreed",
        "pending_admin",
        "approved",
        "denied",
      ],
    },
  },
} as const
