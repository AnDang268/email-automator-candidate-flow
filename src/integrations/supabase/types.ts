export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      application_status_options: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: number
          is_active: boolean | null
          label: string
          sort_order: number | null
          template_code: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label: string
          sort_order?: number | null
          template_code?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
          sort_order?: number | null
          template_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_status_templatecode"
            columns: ["template_code"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["template_code"]
          },
        ]
      }
      applications: {
        Row: {
          applied_date: string | null
          auto_processed: boolean | null
          candidate_id: string | null
          created_at: string | null
          decision_date: string | null
          decision_reason: string | null
          department: string | null
          email_sent: boolean | null
          email_status_sent: Json | null
          email_template: string | null
          hr_handler: string | null
          id: string
          interview_date: string | null
          interview_location: string | null
          interview_type: string | null
          interviewer: string | null
          last_action_date: string | null
          notes: string | null
          position: string
          priority: string | null
          salary_offer: number | null
          start_date: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          applied_date?: string | null
          auto_processed?: boolean | null
          candidate_id?: string | null
          created_at?: string | null
          decision_date?: string | null
          decision_reason?: string | null
          department?: string | null
          email_sent?: boolean | null
          email_status_sent?: Json | null
          email_template?: string | null
          hr_handler?: string | null
          id?: string
          interview_date?: string | null
          interview_location?: string | null
          interview_type?: string | null
          interviewer?: string | null
          last_action_date?: string | null
          notes?: string | null
          position: string
          priority?: string | null
          salary_offer?: number | null
          start_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          applied_date?: string | null
          auto_processed?: boolean | null
          candidate_id?: string | null
          created_at?: string | null
          decision_date?: string | null
          decision_reason?: string | null
          department?: string | null
          email_sent?: boolean | null
          email_status_sent?: Json | null
          email_template?: string | null
          hr_handler?: string | null
          id?: string
          interview_date?: string | null
          interview_location?: string | null
          interview_type?: string | null
          interviewer?: string | null
          last_action_date?: string | null
          notes?: string | null
          position?: string
          priority?: string | null
          salary_offer?: number | null
          start_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_applications_status"
            columns: ["status"]
            isOneToOne: false
            referencedRelation: "application_status_options"
            referencedColumns: ["code"]
          },
        ]
      }
      candidate_profiles: {
        Row: {
          birthday: string | null
          candidate_id: string
          career_level: string | null
          career_objectives: string | null
          certs: Json | null
          created_at: string | null
          education: Json | null
          experience_years: number | null
          job_type: string | null
          language_skills: Json | null
          marital_status: string | null
          nationality: string | null
          preferred_industries: string | null
          preferred_location: string | null
          salary_expectation_high: number | null
          salary_expectation_low: number | null
          updated_at: string | null
        }
        Insert: {
          birthday?: string | null
          candidate_id: string
          career_level?: string | null
          career_objectives?: string | null
          certs?: Json | null
          created_at?: string | null
          education?: Json | null
          experience_years?: number | null
          job_type?: string | null
          language_skills?: Json | null
          marital_status?: string | null
          nationality?: string | null
          preferred_industries?: string | null
          preferred_location?: string | null
          salary_expectation_high?: number | null
          salary_expectation_low?: number | null
          updated_at?: string | null
        }
        Update: {
          birthday?: string | null
          candidate_id?: string
          career_level?: string | null
          career_objectives?: string | null
          certs?: Json | null
          created_at?: string | null
          education?: Json | null
          experience_years?: number | null
          job_type?: string | null
          language_skills?: Json | null
          marital_status?: string | null
          nationality?: string | null
          preferred_industries?: string | null
          preferred_location?: string | null
          salary_expectation_high?: number | null
          salary_expectation_low?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidate_profiles_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: true
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_sources: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: number
          is_active: boolean | null
          label: string
          sort_order: number | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label: string
          sort_order?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      candidates: {
        Row: {
          address: string | null
          created_at: string | null
          cv_url: string | null
          email: string
          full_name: string
          gender: string | null
          id: string
          linkedin_url: string | null
          phone: string | null
          source: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          cv_url?: string | null
          email: string
          full_name: string
          gender?: string | null
          id?: string
          linkedin_url?: string | null
          phone?: string | null
          source?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          cv_url?: string | null
          email?: string
          full_name?: string
          gender?: string | null
          id?: string
          linkedin_url?: string | null
          phone?: string | null
          source?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_candidates_gender"
            columns: ["gender"]
            isOneToOne: false
            referencedRelation: "gender_options"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "fk_candidates_source"
            columns: ["source"]
            isOneToOne: false
            referencedRelation: "candidate_sources"
            referencedColumns: ["code"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: number
          is_active: boolean | null
          name: string
          sort_order: number | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          name: string
          sort_order?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          content: string | null
          embedding: string | null
          file_id: string | null
          id: number
          imported_at: string | null
          metadata: Json | null
        }
        Insert: {
          content?: string | null
          embedding?: string | null
          file_id?: string | null
          id?: number
          imported_at?: string | null
          metadata?: Json | null
        }
        Update: {
          content?: string | null
          embedding?: string | null
          file_id?: string | null
          id?: number
          imported_at?: string | null
          metadata?: Json | null
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          application_id: string | null
          candidate_email: string | null
          clicked_at: string | null
          email_body: string | null
          email_quality_score: number | null
          error_message: string | null
          id: string
          n8n_execution_id: string | null
          opened_at: string | null
          replied_at: string | null
          sent_at: string | null
          status: string | null
          subject: string | null
          template_used: string | null
          template_variables_complete: boolean | null
        }
        Insert: {
          application_id?: string | null
          candidate_email?: string | null
          clicked_at?: string | null
          email_body?: string | null
          email_quality_score?: number | null
          error_message?: string | null
          id?: string
          n8n_execution_id?: string | null
          opened_at?: string | null
          replied_at?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          template_used?: string | null
          template_variables_complete?: boolean | null
        }
        Update: {
          application_id?: string | null
          candidate_email?: string | null
          clicked_at?: string | null
          email_body?: string | null
          email_quality_score?: number | null
          error_message?: string | null
          id?: string
          n8n_execution_id?: string | null
          opened_at?: string | null
          replied_at?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          template_used?: string | null
          template_variables_complete?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_email_logs_template"
            columns: ["template_used"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["template_code"]
          },
        ]
      }
      email_templates: {
        Row: {
          body_template: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          subject_template: string
          template_code: string
          template_name: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          body_template: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          subject_template: string
          template_code: string
          template_name: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          body_template?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          subject_template?: string
          template_code?: string
          template_name?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: []
      }
      gender_options: {
        Row: {
          code: string
          created_at: string | null
          id: number
          is_active: boolean | null
          label: string
        }
        Insert: {
          code: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          label: string
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
        }
        Relationships: []
      }
      hr_action_types: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: number
          is_active: boolean | null
          label: string
          sort_order: number | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label: string
          sort_order?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      hr_actions: {
        Row: {
          action_type: string
          application_id: string | null
          id: string
          metadata: Json | null
          new_value: string | null
          old_value: string | null
          performed_at: string | null
          performed_by: string
          source: string | null
        }
        Insert: {
          action_type: string
          application_id?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          performed_at?: string | null
          performed_by: string
          source?: string | null
        }
        Update: {
          action_type?: string
          application_id?: string | null
          id?: string
          metadata?: Json | null
          new_value?: string | null
          old_value?: string | null
          performed_at?: string | null
          performed_by?: string
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_hr_actions_action_type"
            columns: ["action_type"]
            isOneToOne: false
            referencedRelation: "hr_action_types"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "hr_actions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      interviewers: {
        Row: {
          code: string
          created_at: string | null
          department_id: number | null
          email: string | null
          id: number
          is_active: boolean | null
          name: string
          sort_order: number | null
          title: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          department_id?: number | null
          email?: string | null
          id?: number
          is_active?: boolean | null
          name: string
          sort_order?: number | null
          title?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          department_id?: number | null
          email?: string | null
          id?: number
          is_active?: boolean | null
          name?: string
          sort_order?: number | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interviewers_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_active: boolean
          role: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          is_active?: boolean
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_active?: boolean
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      webhook_queue: {
        Row: {
          attempts: number | null
          created_at: string | null
          error_message: string | null
          id: string
          max_attempts: number | null
          operation: string
          payload: Json
          processed: boolean | null
          processed_at: string | null
          table_name: string
        }
        Insert: {
          attempts?: number | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          max_attempts?: number | null
          operation: string
          payload: Json
          processed?: boolean | null
          processed_at?: string | null
          table_name: string
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          max_attempts?: number | null
          operation?: string
          payload?: Json
          processed?: boolean | null
          processed_at?: string | null
          table_name?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_email_automation_health: {
        Row: {
          avg_quality_score: number | null
          email_click_rate: number | null
          email_open_rate: number | null
          failed_emails_24h: number | null
          interview_emails: number | null
          job_offer_emails: number | null
          rejection_emails: number | null
          success_rate_pct: number | null
          successful_emails_24h: number | null
          template_completion_rate: number | null
          total_emails_24h: number | null
          total_emails_7d: number | null
          variable_completion_pct: number | null
        }
        Relationships: []
      }
      v_email_queue_status: {
        Row: {
          application_id: string | null
          attempts: number | null
          candidate_email: string | null
          candidate_name: string | null
          created_at: string | null
          email_status: string | null
          error_message: string | null
          max_attempts: number | null
          position: string | null
          processed: boolean | null
          processed_at: string | null
          status_from: string | null
          status_to: string | null
          target_status: string | null
          template_code: string | null
          webhook_id: string
        }
        Relationships: []
      }
      v_email_stats: {
        Row: {
          avg_quality_score: number | null
          complete_templates: number | null
          failed: number | null
          first_sent: string | null
          incomplete_templates: number | null
          last_sent: string | null
          sent_date: string | null
          success_rate_pct: number | null
          successful: number | null
          template_used: string | null
          total_sent: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_email_logs_template"
            columns: ["template_used"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["template_code"]
          },
        ]
      }
    }
    Functions: {
      binary_quantize: {
        Args: { "": string } | { "": unknown }
        Returns: unknown
      }
      can_access_application: {
        Args: { app_id: string }
        Returns: boolean
      }
      can_user_access_application: {
        Args: { app_id: string }
        Returns: boolean
      }
      check_email_automation_health: {
        Args: Record<PropertyKey, never>
        Returns: {
          health_status: string
          total_emails_24h: number
          successful_emails_24h: number
          failed_emails_24h: number
          success_rate: number
          last_check: string
        }[]
      }
      check_vector_extension_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          extension_name: string
          current_schema: string
          recommended_action: string
          migration_command: string
        }[]
      }
      cleanup_old_email_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      emergency_log_email: {
        Args: {
          p_application_id: string
          p_candidate_email: string
          p_template_used: string
          p_subject: string
          p_email_body: string
          p_status?: string
        }
        Returns: string
      }
      get_auth_security_instructions: {
        Args: Record<PropertyKey, never>
        Returns: {
          setting_name: string
          current_status: string
          recommended_value: string
          configuration_location: string
        }[]
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_role: {
        Args: { user_id: string }
        Returns: string
      }
      get_user_role_secure: {
        Args: { check_user_id: string }
        Returns: string
      }
      halfvec_avg: {
        Args: { "": number[] }
        Returns: unknown
      }
      halfvec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      halfvec_send: {
        Args: { "": unknown }
        Returns: string
      }
      halfvec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      hnsw_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_sparsevec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnswhandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      is_admin: {
        Args: { user_id: string }
        Returns: boolean
      }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_profile_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_system_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_user_admin: {
        Args: { check_user_id: string }
        Returns: boolean
      }
      ivfflat_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflat_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflathandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      l2_norm: {
        Args: { "": unknown } | { "": unknown }
        Returns: number
      }
      l2_normalize: {
        Args: { "": string } | { "": unknown } | { "": unknown }
        Returns: unknown
      }
      log_security_event: {
        Args: { event_type: string; acting_user_id: string; details?: Json }
        Returns: undefined
      }
      match_documents: {
        Args: {
          query_embedding: string
          similarity_threshold?: number
          match_count?: number
        }
        Returns: {
          id: number
          content: string
          metadata: Json
          similarity: number
        }[]
      }
      process_webhook_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          processed_count: number
          failed_count: number
          details: Json
        }[]
      }
      schedule_email_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      secure_email_log_insert: {
        Args: {
          p_application_id: string
          p_candidate_email: string
          p_template_used: string
          p_subject: string
          p_email_body: string
          p_status?: string
          p_api_key?: string
        }
        Returns: string
      }
      sparsevec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      sparsevec_send: {
        Args: { "": unknown }
        Returns: string
      }
      sparsevec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      trigger_forgot_password_email: {
        Args: { user_email: string; reset_token: string; redirect_url?: string }
        Returns: boolean
      }
      trigger_password_reset_email: {
        Args: { user_email: string; reset_token: string; redirect_url?: string }
        Returns: boolean
      }
      validate_email_template_input: {
        Args: {
          template_name: string
          subject_template: string
          body_template: string
        }
        Returns: boolean
      }
      validate_role_change: {
        Args: {
          target_user_id: string
          new_role: string
          requesting_user_id: string
        }
        Returns: boolean
      }
      vector_avg: {
        Args: { "": number[] }
        Returns: string
      }
      vector_dims: {
        Args: { "": string } | { "": unknown }
        Returns: number
      }
      vector_norm: {
        Args: { "": string }
        Returns: number
      }
      vector_out: {
        Args: { "": string }
        Returns: unknown
      }
      vector_send: {
        Args: { "": string }
        Returns: string
      }
      vector_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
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
