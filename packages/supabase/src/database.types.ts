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
    PostgrestVersion: "17.1"
  }
  core: {
    Tables: {
      athlete_positions: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          position_id: string
          sport_id: string
          team_athlete_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          position_id: string
          sport_id: string
          team_athlete_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          position_id?: string
          sport_id?: string
          team_athlete_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_positions_position_id_sport_id_fkey"
            columns: ["position_id", "sport_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id", "sport_id"]
          },
          {
            foreignKeyName: "athlete_positions_team_athlete_id_sport_id_fkey"
            columns: ["team_athlete_id", "sport_id"]
            isOneToOne: false
            referencedRelation: "team_athletes"
            referencedColumns: ["id", "sport_id"]
          },
        ]
      }
      athletes: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          first_name: string
          id: string
          is_active: boolean
          last_name: string
          organization_id: string
          preferred_name: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          is_active?: boolean
          last_name: string
          organization_id: string
          preferred_name?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          is_active?: boolean
          last_name?: string
          organization_id?: string
          preferred_name?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "athletes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "athletes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          organization_id: string
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id: string
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          organization_type: string
          slug: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          organization_type: string
          slug: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          organization_type?: string
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      positions: {
        Row: {
          abbreviation: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          sort_order: number
          sport_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abbreviation: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          sport_id: string
          updated_at?: string
        }
        Update: {
          abbreviation?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          sport_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "positions_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["id"]
          },
        ]
      }
      product_access: {
        Row: {
          access_status: string
          created_at: string
          expires_at: string | null
          id: string
          product_id: string
          sport_id: string
          starts_at: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_status?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          product_id: string
          sport_id: string
          starts_at?: string
          team_id: string
          updated_at?: string
        }
        Update: {
          access_status?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          product_id?: string
          sport_id?: string
          starts_at?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_access_product_id_sport_id_fkey"
            columns: ["product_id", "sport_id"]
            isOneToOne: false
            referencedRelation: "product_sports"
            referencedColumns: ["product_id", "sport_id"]
          },
          {
            foreignKeyName: "product_access_team_id_sport_id_fkey"
            columns: ["team_id", "sport_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "sport_id"]
          },
        ]
      }
      product_sports: {
        Row: {
          created_at: string
          is_active: boolean
          product_id: string
          sport_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          product_id: string
          sport_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          product_id?: string
          sport_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_sports_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_sports_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          first_name: string | null
          id: string
          last_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string | null
          id: string
          last_name?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string
          revoked_at: string | null
          revoked_by: string | null
          status: string
          team_id: string
          team_role: string
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id: string
          revoked_at?: string | null
          revoked_by?: string | null
          status?: string
          team_id: string
          team_role: string
          token_hash: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          revoked_at?: string | null
          revoked_by?: string | null
          status?: string
          team_id?: string
          team_role?: string
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_invitations_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invitations_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invitations_team_organization_fk"
            columns: ["team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      team_athletes: {
        Row: {
          athlete_id: string
          created_at: string
          id: string
          jersey_number: string | null
          joined_on: string
          left_on: string | null
          organization_id: string
          roster_status: string
          sport_id: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          id?: string
          jersey_number?: string | null
          joined_on?: string
          left_on?: string | null
          organization_id: string
          roster_status?: string
          sport_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          id?: string
          jersey_number?: string | null
          joined_on?: string
          left_on?: string | null
          organization_id?: string
          roster_status?: string
          sport_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_athletes_athlete_id_organization_id_fkey"
            columns: ["athlete_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "team_athletes_team_id_organization_id_fkey"
            columns: ["team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "team_athletes_team_id_sport_id_fkey"
            columns: ["team_id", "sport_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "sport_id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          organization_id: string
          role: string
          team_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id: string
          role?: string
          team_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          role?: string
          team_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_organization_id_user_id_fkey"
            columns: ["organization_id", "user_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "user_id"]
          },
          {
            foreignKeyName: "team_members_team_id_organization_id_fkey"
            columns: ["team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      teams: {
        Row: {
          competition_level: string
          created_at: string
          gender: string
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          organization_id: string
          primary_color: string | null
          secondary_color: string | null
          slug: string
          sport_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          competition_level?: string
          created_at?: string
          gender?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          organization_id: string
          primary_color?: string | null
          secondary_color?: string | null
          slug: string
          sport_id: string
          updated_at?: string
        }
        Update: {
          competition_level?: string
          created_at?: string
          gender?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          organization_id?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string
          sport_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_staff_invitation: { Args: { p_token: string }; Returns: string }
      assign_existing_athlete: {
        Args: {
          p_athlete_id: string
          p_jersey_number?: string
          p_team_id: string
        }
        Returns: string
      }
      can_access_athlete: { Args: { p_athlete_id: string }; Returns: boolean }
      can_access_product: {
        Args: { p_product_slug: string; p_team_id: string }
        Returns: boolean
      }
      can_access_team: { Args: { p_team_id: string }; Returns: boolean }
      can_access_team_athlete: {
        Args: { p_team_athlete_id: string }
        Returns: boolean
      }
      can_coach_product: {
        Args: { p_product_slug: string; p_team_id: string }
        Returns: boolean
      }
      can_coach_team: { Args: { p_team_id: string }; Returns: boolean }
      can_edit_athlete_identity: {
        Args: { p_athlete_id: string }
        Returns: boolean
      }
      can_invite_team_role: {
        Args: { p_team_id: string; p_team_role: string }
        Returns: boolean
      }
      can_manage_product: {
        Args: { p_product_slug: string; p_team_id: string }
        Returns: boolean
      }
      can_manage_team: { Args: { p_team_id: string }; Returns: boolean }
      can_manage_team_athlete: {
        Args: { p_team_athlete_id: string }
        Returns: boolean
      }
      can_manage_team_staff: { Args: { p_team_id: string }; Returns: boolean }
      create_athlete: {
        Args: {
          p_email?: string
          p_first_name: string
          p_jersey_number?: string
          p_last_name: string
          p_preferred_name?: string
          p_team_id: string
        }
        Returns: string
      }
      create_organization: {
        Args: {
          p_name: string
          p_organization_type: string
          p_slug: string
          p_timezone?: string
        }
        Returns: string
      }
      create_staff_invitation: {
        Args: { p_email: string; p_team_id: string; p_team_role: string }
        Returns: {
          invitation_expires_at: string
          invitation_id: string
          invitation_token: string
        }[]
      }
      create_team: {
        Args: {
          p_competition_level?: string
          p_gender?: string
          p_name: string
          p_organization_id: string
          p_slug: string
          p_sport_id: string
        }
        Returns: string
      }
      get_team_staff: {
        Args: { p_team_id: string }
        Returns: {
          email: string
          first_name: string
          is_active: boolean
          joined_at: string
          last_name: string
          membership_id: string
          organization_role: string
          team_role: string
          user_id: string
        }[]
      }
      is_organization_admin: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      is_organization_member: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      is_organization_owner: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      is_product_supported: {
        Args: { p_product_slug: string; p_sport_id: string }
        Returns: boolean
      }
      remove_team_staff: { Args: { p_membership_id: string }; Returns: boolean }
      revoke_staff_invitation: {
        Args: { p_invitation_id: string }
        Returns: boolean
      }
      set_athlete_positions: {
        Args: {
          p_position_ids: string[]
          p_primary_position_id?: string
          p_team_athlete_id: string
        }
        Returns: boolean
      }
      update_roster_athlete: {
        Args: {
          p_email: string
          p_first_name: string
          p_jersey_number: string
          p_last_name: string
          p_preferred_name: string
          p_team_athlete_id: string
        }
        Returns: boolean
      }
      update_roster_status: {
        Args: { p_roster_status: string; p_team_athlete_id: string }
        Returns: boolean
      }
      update_team_staff_role: {
        Args: { p_membership_id: string; p_new_role: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  synq: {
    Tables: {
      academic_terms: {
        Row: {
          created_at: string
          description: string | null
          end_date: string
          id: string
          is_archived: boolean
          name: string
          organization_id: string
          start_date: string
          term_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          is_archived?: boolean
          name: string
          organization_id: string
          start_date: string
          term_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          is_archived?: boolean
          name?: string
          organization_id?: string
          start_date?: string
          term_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      athlete_availability: {
        Row: {
          availability_type: string
          created_at: string
          day_of_week: number | null
          description: string | null
          effective_end_date: string
          effective_start_date: string
          end_time: string | null
          id: string
          is_active: boolean
          is_all_day: boolean
          organization_id: string
          priority: number
          recurrence_type: string
          start_time: string | null
          team_athlete_id: string
          team_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability_type?: string
          created_at?: string
          day_of_week?: number | null
          description?: string | null
          effective_end_date: string
          effective_start_date: string
          end_time?: string | null
          id?: string
          is_active?: boolean
          is_all_day?: boolean
          organization_id: string
          priority?: number
          recurrence_type?: string
          start_time?: string | null
          team_athlete_id: string
          team_id: string
          title: string
          updated_at?: string
        }
        Update: {
          availability_type?: string
          created_at?: string
          day_of_week?: number | null
          description?: string | null
          effective_end_date?: string
          effective_start_date?: string
          end_time?: string | null
          id?: string
          is_active?: boolean
          is_all_day?: boolean
          organization_id?: string
          priority?: number
          recurrence_type?: string
          start_time?: string | null
          team_athlete_id?: string
          team_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      athlete_classes: {
        Row: {
          academic_term_id: string
          course_code: string | null
          course_name: string
          created_at: string
          delivery_mode: string
          id: string
          notes: string | null
          organization_id: string
          team_athlete_id: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_term_id: string
          course_code?: string | null
          course_name: string
          created_at?: string
          delivery_mode?: string
          id?: string
          notes?: string | null
          organization_id: string
          team_athlete_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          academic_term_id?: string
          course_code?: string | null
          course_name?: string
          created_at?: string
          delivery_mode?: string
          id?: string
          notes?: string | null
          organization_id?: string
          team_athlete_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_classes_term_fk"
            columns: ["academic_term_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "academic_terms"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      class_meetings: {
        Row: {
          athlete_class_id: string
          created_at: string
          day_of_week: number
          effective_end_date: string
          effective_start_date: string
          end_time: string
          id: string
          location: string | null
          meeting_type: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_class_id: string
          created_at?: string
          day_of_week: number
          effective_end_date: string
          effective_start_date: string
          end_time: string
          id?: string
          location?: string | null
          meeting_type?: string
          start_time: string
          updated_at?: string
        }
        Update: {
          athlete_class_id?: string
          created_at?: string
          day_of_week?: number
          effective_end_date?: string
          effective_start_date?: string
          end_time?: string
          id?: string
          location?: string | null
          meeting_type?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_meetings_class_fk"
            columns: ["athlete_class_id"]
            isOneToOne: false
            referencedRelation: "athlete_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_group_members: {
        Row: {
          created_at: string
          organization_id: string
          practice_group_id: string
          team_athlete_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organization_id: string
          practice_group_id: string
          team_athlete_id: string
          team_id: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          practice_group_id?: string
          team_athlete_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_group_members_group_fk"
            columns: ["practice_group_id", "team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "practice_groups"
            referencedColumns: ["id", "team_id", "organization_id"]
          },
        ]
      }
      practice_group_positions: {
        Row: {
          created_at: string
          position_id: string
          practice_group_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          position_id: string
          practice_group_id: string
        }
        Update: {
          created_at?: string
          position_id?: string
          practice_group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practice_group_positions_group_fk"
            columns: ["practice_group_id"]
            isOneToOne: false
            referencedRelation: "practice_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_groups: {
        Row: {
          color: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          membership_type: string
          name: string
          organization_id: string
          sort_order: number
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          membership_type?: string
          name: string
          organization_id: string
          sort_order?: number
          team_id: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          membership_type?: string
          name?: string
          organization_id?: string
          sort_order?: number
          team_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      scheduled_event_groups: {
        Row: {
          created_at: string
          organization_id: string
          practice_group_id: string
          scheduled_event_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organization_id: string
          practice_group_id: string
          scheduled_event_id: string
          team_id: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          practice_group_id?: string
          scheduled_event_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_event_groups_event_fk"
            columns: ["scheduled_event_id", "team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "scheduled_events"
            referencedColumns: ["id", "team_id", "organization_id"]
          },
          {
            foreignKeyName: "scheduled_event_groups_group_fk"
            columns: ["practice_group_id", "team_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "practice_groups"
            referencedColumns: ["id", "team_id", "organization_id"]
          },
        ]
      }
      scheduled_events: {
        Row: {
          created_at: string
          end_time: string
          event_date: string
          event_type: string
          id: string
          location: string | null
          notes: string | null
          organization_id: string
          start_time: string
          team_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time: string
          event_date: string
          event_type?: string
          id?: string
          location?: string | null
          notes?: string | null
          organization_id: string
          start_time: string
          team_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_time?: string
          event_date?: string
          event_type?: string
          id?: string
          location?: string | null
          notes?: string | null
          organization_id?: string
          start_time?: string
          team_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      team_term_settings: {
        Row: {
          academic_term_id: string | null
          created_at: string
          organization_id: string
          selected_by: string | null
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_term_id?: string | null
          created_at?: string
          organization_id: string
          selected_by?: string | null
          team_id: string
          updated_at?: string
        }
        Update: {
          academic_term_id?: string | null
          created_at?: string
          organization_id?: string
          selected_by?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_term_settings_academic_term_fk"
            columns: ["academic_term_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "academic_terms"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_organization: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      can_access_scheduled_events: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      can_manage_academic_terms: {
        Args: { p_organization_id: string }
        Returns: boolean
      }
      can_manage_athlete_availability: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      can_manage_class_schedules: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      can_manage_practice_groups: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      can_manage_scheduled_events: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      can_manage_team_term_settings: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      create_academic_term: {
        Args: {
          p_description?: string
          p_end_date: string
          p_name: string
          p_organization_id: string
          p_start_date: string
          p_term_type: string
        }
        Returns: string
      }
      create_athlete_availability: {
        Args: {
          p_availability_type: string
          p_days_of_week: number[]
          p_description: string
          p_effective_end_date: string
          p_effective_start_date: string
          p_end_time: string
          p_is_all_day: boolean
          p_priority: number
          p_recurrence_type: string
          p_start_time: string
          p_team_athlete_id: string
          p_title: string
        }
        Returns: string[]
      }
      create_athlete_class: {
        Args: {
          p_academic_term_id: string
          p_course_code: string
          p_course_name: string
          p_delivery_mode: string
          p_meetings: Json
          p_notes: string
          p_team_athlete_id: string
        }
        Returns: string
      }
      create_practice_group: {
        Args: {
          p_color: string
          p_description: string
          p_membership_type: string
          p_name: string
          p_position_ids: string[]
          p_sort_order: number
          p_team_athlete_ids: string[]
          p_team_id: string
        }
        Returns: string
      }
      create_scheduled_event: {
        Args: {
          p_end_time: string
          p_event_date: string
          p_event_type: string
          p_location?: string
          p_notes?: string
          p_organization_id: string
          p_practice_group_ids: string[]
          p_start_time: string
          p_team_id: string
          p_title: string
        }
        Returns: string
      }
      delete_athlete_availability: {
        Args: { p_availability_id: string }
        Returns: boolean
      }
      delete_athlete_class: {
        Args: { p_academic_term_id: string; p_class_id: string }
        Returns: boolean
      }
      delete_practice_group: {
        Args: { p_practice_group_id: string }
        Returns: boolean
      }
      delete_scheduled_event: {
        Args: { p_scheduled_event_id: string; p_team_id: string }
        Returns: string
      }
      insert_class_meetings: {
        Args: { p_athlete_class_id: string; p_meetings: Json }
        Returns: undefined
      }
      replace_practice_group_assignments: {
        Args: {
          p_position_ids: string[]
          p_practice_group_id: string
          p_team_athlete_ids: string[]
        }
        Returns: undefined
      }
      set_academic_term_archived: {
        Args: { p_is_archived: boolean; p_term_id: string }
        Returns: boolean
      }
      set_athlete_availability_active: {
        Args: { p_availability_id: string; p_is_active: boolean }
        Returns: boolean
      }
      set_practice_group_active: {
        Args: { p_is_active: boolean; p_practice_group_id: string }
        Returns: boolean
      }
      set_team_academic_term: {
        Args: { p_academic_term_id?: string; p_team_id: string }
        Returns: boolean
      }
      update_academic_term: {
        Args: {
          p_description?: string
          p_end_date: string
          p_name: string
          p_start_date: string
          p_term_id: string
          p_term_type: string
        }
        Returns: boolean
      }
      update_athlete_availability: {
        Args: {
          p_availability_id: string
          p_availability_type: string
          p_day_of_week: number
          p_description: string
          p_effective_end_date: string
          p_effective_start_date: string
          p_end_time: string
          p_is_all_day: boolean
          p_priority: number
          p_recurrence_type: string
          p_start_time: string
          p_title: string
        }
        Returns: boolean
      }
      update_athlete_class: {
        Args: {
          p_academic_term_id: string
          p_class_id: string
          p_course_code: string
          p_course_name: string
          p_delivery_mode: string
          p_meetings: Json
          p_notes: string
        }
        Returns: boolean
      }
      update_practice_group: {
        Args: {
          p_color: string
          p_description: string
          p_membership_type: string
          p_name: string
          p_position_ids: string[]
          p_practice_group_id: string
          p_sort_order: number
          p_team_athlete_ids: string[]
        }
        Returns: boolean
      }
      update_scheduled_event: {
        Args: {
          p_end_time: string
          p_event_date: string
          p_event_type: string
          p_location?: string
          p_notes?: string
          p_practice_group_ids: string[]
          p_scheduled_event_id: string
          p_start_time: string
          p_team_id: string
          p_title: string
        }
        Returns: string
      }
      validate_athlete_availability_rule: {
        Args: {
          p_availability_type: string
          p_day_of_week: number
          p_description: string
          p_effective_end_date: string
          p_effective_start_date: string
          p_end_time: string
          p_is_all_day: boolean
          p_priority: number
          p_recurrence_type: string
          p_start_time: string
          p_title: string
        }
        Returns: undefined
      }
      validate_class_meetings: {
        Args: {
          p_delivery_mode: string
          p_meetings: Json
          p_term_end_date: string
          p_term_start_date: string
        }
        Returns: undefined
      }
      validate_practice_group_input: {
        Args: {
          p_color: string
          p_description: string
          p_membership_type: string
          p_name: string
          p_organization_id: string
          p_position_ids: string[]
          p_sort_order: number
          p_team_athlete_ids: string[]
          p_team_id: string
        }
        Returns: undefined
      }
      validate_scheduled_event_groups: {
        Args: {
          p_organization_id: string
          p_practice_group_ids: string[]
          p_team_id: string
        }
        Returns: undefined
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  core: {
    Enums: {},
  },
  synq: {
    Enums: {},
  },
} as const
