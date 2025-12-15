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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      access_rate_limits: {
        Row: {
          access_count: number | null
          blocked_until: string | null
          created_at: string | null
          endpoint: string
          id: string
          ip_address: unknown | null
          last_access: string | null
          user_id: string | null
        }
        Insert: {
          access_count?: number | null
          blocked_until?: string | null
          created_at?: string | null
          endpoint: string
          id?: string
          ip_address?: unknown | null
          last_access?: string | null
          user_id?: string | null
        }
        Update: {
          access_count?: number | null
          blocked_until?: string | null
          created_at?: string | null
          endpoint?: string
          id?: string
          ip_address?: unknown | null
          last_access?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "access_rate_limits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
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
          access_log: Json | null
          achievements: string | null
          availability_date: string | null
          birthday: string | null
          candidate_id: string
          career_level: string | null
          career_objectives: string | null
          certs: Json | null
          created_at: string | null
          current_company: string | null
          current_position: string | null
          cv_summary: string | null
          data_classification: string | null
          education: Json | null
          experience_years: number | null
          job_type: string | null
          language_skills: Json | null
          marital_status: string | null
          nationality: string | null
          preferred_industries: string | null
          preferred_location: string | null
          professional_references: Json | null
          salary_expectation_high: number | null
          salary_expectation_low: number | null
          skills: string | null
          soft_skills: Json | null
          technical_skills: Json | null
          updated_at: string | null
          work_history: Json | null
        }
        Insert: {
          access_log?: Json | null
          achievements?: string | null
          availability_date?: string | null
          birthday?: string | null
          candidate_id: string
          career_level?: string | null
          career_objectives?: string | null
          certs?: Json | null
          created_at?: string | null
          current_company?: string | null
          current_position?: string | null
          cv_summary?: string | null
          data_classification?: string | null
          education?: Json | null
          experience_years?: number | null
          job_type?: string | null
          language_skills?: Json | null
          marital_status?: string | null
          nationality?: string | null
          preferred_industries?: string | null
          preferred_location?: string | null
          professional_references?: Json | null
          salary_expectation_high?: number | null
          salary_expectation_low?: number | null
          skills?: string | null
          soft_skills?: Json | null
          technical_skills?: Json | null
          updated_at?: string | null
          work_history?: Json | null
        }
        Update: {
          access_log?: Json | null
          achievements?: string | null
          availability_date?: string | null
          birthday?: string | null
          candidate_id?: string
          career_level?: string | null
          career_objectives?: string | null
          certs?: Json | null
          created_at?: string | null
          current_company?: string | null
          current_position?: string | null
          cv_summary?: string | null
          data_classification?: string | null
          education?: Json | null
          experience_years?: number | null
          job_type?: string | null
          language_skills?: Json | null
          marital_status?: string | null
          nationality?: string | null
          preferred_industries?: string | null
          preferred_location?: string | null
          professional_references?: Json | null
          salary_expectation_high?: number | null
          salary_expectation_low?: number | null
          skills?: string | null
          soft_skills?: Json | null
          technical_skills?: Json | null
          updated_at?: string | null
          work_history?: Json | null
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
      candidate_evaluations: {
        Row: {
          id: string
          candidate_id: string
          application_id: string | null
          evaluation_stage: string
          evaluation_type: string
          overall_rating: number | null
          technical_rating: number | null
          cultural_fit_rating: number | null
          communication_rating: number | null
          strengths: string[] | null
          weaknesses: string[] | null
          notes: string | null
          decision_reason: string | null
          salary_offered: number | null
          offer_details: Json | null
          evaluator_id: string | null
          evaluator_name: string | null
          evaluator_role: string | null
          evaluator_department: string | null
          evaluated_at: string
          next_interview_date: string | null
          next_interview_round: string | null
          next_interviewer_id: string | null
          next_interviewer_name: string | null
          interview_schedule_id: string | null
          can_reconsider: boolean
          is_final: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          candidate_id: string
          application_id?: string | null
          evaluation_stage: string
          evaluation_type: string
          overall_rating?: number | null
          technical_rating?: number | null
          cultural_fit_rating?: number | null
          communication_rating?: number | null
          strengths?: string[] | null
          weaknesses?: string[] | null
          notes?: string | null
          decision_reason?: string | null
          salary_offered?: number | null
          offer_details?: Json | null
          evaluator_id?: string | null
          evaluator_name?: string | null
          evaluator_role?: string | null
          evaluator_department?: string | null
          evaluated_at?: string
          next_interview_date?: string | null
          next_interview_round?: string | null
          next_interviewer_id?: string | null
          next_interviewer_name?: string | null
          interview_schedule_id?: string | null
          can_reconsider?: boolean
          is_final?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          candidate_id?: string
          application_id?: string | null
          evaluation_stage?: string
          evaluation_type?: string
          overall_rating?: number | null
          technical_rating?: number | null
          cultural_fit_rating?: number | null
          communication_rating?: number | null
          strengths?: string[] | null
          weaknesses?: string[] | null
          notes?: string | null
          decision_reason?: string | null
          salary_offered?: number | null
          offer_details?: Json | null
          evaluator_id?: string | null
          evaluator_name?: string | null
          evaluator_role?: string | null
          evaluator_department?: string | null
          evaluated_at?: string
          next_interview_date?: string | null
          next_interview_round?: string | null
          next_interviewer_id?: string | null
          next_interviewer_name?: string | null
          interview_schedule_id?: string | null
          can_reconsider?: boolean
          is_final?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidate_evaluations_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_evaluations_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_evaluations_interview_schedule_id_fkey"
            columns: ["interview_schedule_id"]
            isOneToOne: false
            referencedRelation: "interview_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_evaluations_next_interviewer_id_fkey"
            columns: ["next_interviewer_id"]
            isOneToOne: false
            referencedRelation: "company_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          id: string
          title: string
          description: string | null
          event_type: string
          start_date: string
          start_time: string | null
          end_date: string
          end_time: string | null
          all_day: boolean | null
          timezone: string | null
          location: string | null
          location_type: string | null
          meeting_link: string | null
          meeting_room_id: string | null
          organizer_id: string | null
          organizer_name: string | null
          organizer_email: string | null
          attendees: Json | null
          related_entity_type: string | null
          related_entity_id: string | null
          interview_schedule_id: string | null
          candidate_id: string | null
          application_id: string | null
          is_recurring: boolean | null
          recurrence_rule: string | null
          recurrence_end_date: string | null
          reminders: Json | null
          google_calendar_id: string | null
          google_event_id: string | null
          sync_status: string | null
          last_synced_at: string | null
          sync_error: string | null
          status: string | null
          visibility: string | null
          notes: string | null
          tags: string[] | null
          custom_fields: Json | null
          created_by: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          event_type: string
          start_date: string
          start_time?: string | null
          end_date: string
          end_time?: string | null
          all_day?: boolean | null
          timezone?: string | null
          location?: string | null
          location_type?: string | null
          meeting_link?: string | null
          meeting_room_id?: string | null
          organizer_id?: string | null
          organizer_name?: string | null
          organizer_email?: string | null
          attendees?: Json | null
          related_entity_type?: string | null
          related_entity_id?: string | null
          interview_schedule_id?: string | null
          candidate_id?: string | null
          application_id?: string | null
          is_recurring?: boolean | null
          recurrence_rule?: string | null
          recurrence_end_date?: string | null
          reminders?: Json | null
          google_calendar_id?: string | null
          google_event_id?: string | null
          sync_status?: string | null
          last_synced_at?: string | null
          sync_error?: string | null
          status?: string | null
          visibility?: string | null
          notes?: string | null
          tags?: string[] | null
          custom_fields?: Json | null
          created_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          event_type?: string
          start_date?: string
          start_time?: string | null
          end_date?: string
          end_time?: string | null
          all_day?: boolean | null
          timezone?: string | null
          location?: string | null
          location_type?: string | null
          meeting_link?: string | null
          meeting_room_id?: string | null
          organizer_id?: string | null
          organizer_name?: string | null
          organizer_email?: string | null
          attendees?: Json | null
          related_entity_type?: string | null
          related_entity_id?: string | null
          interview_schedule_id?: string | null
          candidate_id?: string | null
          application_id?: string | null
          is_recurring?: boolean | null
          recurrence_rule?: string | null
          recurrence_end_date?: string | null
          reminders?: Json | null
          google_calendar_id?: string | null
          google_event_id?: string | null
          sync_status?: string | null
          last_synced_at?: string | null
          sync_error?: string | null
          status?: string | null
          visibility?: string | null
          notes?: string | null
          tags?: string[] | null
          custom_fields?: Json | null
          created_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_interview_schedule_id_fkey"
            columns: ["interview_schedule_id"]
            isOneToOne: false
            referencedRelation: "interview_schedules"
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
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      candidates: {
        Row: {
          address: string | null
          ai_confidence_score: number | null
          career_level: string | null
          created_at: string | null
          cv_url: string | null
          department: string | null
          email: string
          full_name: string
          gender: string | null
          id: string
          linkedin_url: string | null
          phone: string | null
          processing_metadata: Json | null
          source: string | null
          suggested_position: string | null
          updated_at: string | null
          status: string | null
          status_updated_at: string | null
          status_change_reason: string | null
          current_stage: string | null
          current_stage_updated_at: string | null
          routing_template_id: string | null
        }
        Insert: {
          address?: string | null
          ai_confidence_score?: number | null
          career_level?: string | null
          created_at?: string | null
          cv_url?: string | null
          department?: string | null
          email: string
          full_name: string
          gender?: string | null
          id?: string
          linkedin_url?: string | null
          phone?: string | null
          processing_metadata?: Json | null
          source?: string | null
          suggested_position?: string | null
          updated_at?: string | null
          status?: string | null
          status_updated_at?: string | null
          status_change_reason?: string | null
          current_stage?: string | null
          current_stage_updated_at?: string | null
          routing_template_id?: string | null
        }
        Update: {
          address?: string | null
          ai_confidence_score?: number | null
          career_level?: string | null
          created_at?: string | null
          cv_url?: string | null
          department?: string | null
          email?: string
          full_name?: string
          gender?: string | null
          id?: string
          linkedin_url?: string | null
          phone?: string | null
          processing_metadata?: Json | null
          source?: string | null
          suggested_position?: string | null
          updated_at?: string | null
          status?: string | null
          status_updated_at?: string | null
          status_change_reason?: string | null
          current_stage?: string | null
          current_stage_updated_at?: string | null
          routing_template_id?: string | null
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
          {
            foreignKeyName: "candidates_routing_template_id_fkey"
            columns: ["routing_template_id"]
            isOneToOne: false
            referencedRelation: "routing_templates"
            referencedColumns: ["id"]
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
          batch_id: string | null
          candidate_id: string | null
          content: string | null
          embedding: string | null
          file_id: string | null
          file_name: string | null
          id: number
          imported_at: string | null
          metadata: Json | null
          processed_at: string | null
          processing_status: string | null
          processing_type: string | null
          uploaded_by: string | null
        }
        Insert: {
          batch_id?: string | null
          candidate_id?: string | null
          content?: string | null
          embedding?: string | null
          file_id?: string | null
          file_name?: string | null
          id?: number
          imported_at?: string | null
          metadata?: Json | null
          processed_at?: string | null
          processing_status?: string | null
          processing_type?: string | null
          uploaded_by?: string | null
        }
        Update: {
          batch_id?: string | null
          candidate_id?: string | null
          content?: string | null
          embedding?: string | null
          file_id?: string | null
          file_name?: string | null
          id?: number
          imported_at?: string | null
          metadata?: Json | null
          processed_at?: string | null
          processing_status?: string | null
          processing_type?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_configs: {
        Row: {
          config_name: string
          created_at: string | null
          created_by: string | null
          description: string | null
          email_method: string
          id: string
          is_active: boolean | null
          max_emails_per_day: number | null
          max_emails_per_hour: number | null
          smtp_from_email: string | null
          smtp_from_name: string | null
          smtp_host: string | null
          smtp_password: string | null
          smtp_port: number | null
          smtp_use_ssl: boolean | null
          smtp_use_tls: boolean | null
          smtp_username: string | null
          support_html: boolean | null
          support_plaintext: boolean | null
          updated_at: string | null
        }
        Insert: {
          config_name: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          email_method: string
          id?: string
          is_active?: boolean | null
          max_emails_per_day?: number | null
          max_emails_per_hour?: number | null
          smtp_from_email?: string | null
          smtp_from_name?: string | null
          smtp_host?: string | null
          smtp_password?: string | null
          smtp_port?: number | null
          smtp_use_ssl?: boolean | null
          smtp_use_tls?: boolean | null
          smtp_username?: string | null
          support_html?: boolean | null
          support_plaintext?: boolean | null
          updated_at?: string | null
        }
        Update: {
          config_name?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          email_method?: string
          id?: string
          is_active?: boolean | null
          max_emails_per_day?: number | null
          max_emails_per_hour?: number | null
          smtp_from_email?: string | null
          smtp_from_name?: string | null
          smtp_host?: string | null
          smtp_password?: string | null
          smtp_port?: number | null
          smtp_use_ssl?: boolean | null
          smtp_use_tls?: boolean | null
          smtp_username?: string | null
          support_html?: boolean | null
          support_plaintext?: boolean | null
          updated_at?: string | null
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
          approved_by: string | null
          body_template: string
          content_hash: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          is_validated: boolean | null
          security_level: string | null
          subject_template: string
          template_code: string
          template_name: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          approved_by?: string | null
          body_template: string
          content_hash?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          is_validated?: boolean | null
          security_level?: string | null
          subject_template: string
          template_code: string
          template_name: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          approved_by?: string | null
          body_template?: string
          content_hash?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          is_validated?: boolean | null
          security_level?: string | null
          subject_template?: string
          template_code?: string
          template_name?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gender_options: {
        Row: {
          code: string
          created_at: string | null
          id: number
          is_active: boolean | null
          label: string
          sort_order: number | null
        }
        Insert: {
          code: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          label: string
          sort_order?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
          sort_order?: number | null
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
      interview_schedules: {
        Row: {
          id: string
          candidate_id: string
          application_id: string | null
          evaluation_id: string | null
          interview_round: string
          scheduled_date: string
          scheduled_time: string
          duration_minutes: number | null
          location_type: string
          location: string
          meeting_link: string | null
          interviewer_id: string | null
          interviewer_name: string
          interviewer_email: string
          interviewer_phone: string | null
          interviewer_role: string | null
          status: string
          invitation_sent_at: string | null
          reminder_sent_at: string | null
          confirmed_at: string | null
          completed_at: string | null
          cancelled_at: string | null
          notes: string | null
          cancellation_reason: string | null
          reschedule_count: number | null
          created_at: string | null
          updated_at: string | null
          created_by: string | null
        }
        Insert: {
          id?: string
          candidate_id: string
          application_id?: string | null
          evaluation_id?: string | null
          interview_round: string
          scheduled_date: string
          scheduled_time: string
          duration_minutes?: number | null
          location_type?: string
          location: string
          meeting_link?: string | null
          interviewer_id?: string | null
          interviewer_name: string
          interviewer_email: string
          interviewer_phone?: string | null
          interviewer_role?: string | null
          status?: string
          invitation_sent_at?: string | null
          reminder_sent_at?: string | null
          confirmed_at?: string | null
          completed_at?: string | null
          cancelled_at?: string | null
          notes?: string | null
          cancellation_reason?: string | null
          reschedule_count?: number | null
          created_at?: string | null
          updated_at?: string | null
          created_by?: string | null
        }
        Update: {
          id?: string
          candidate_id?: string
          application_id?: string | null
          evaluation_id?: string | null
          interview_round?: string
          scheduled_date?: string
          scheduled_time?: string
          duration_minutes?: number | null
          location_type?: string
          location?: string
          meeting_link?: string | null
          interviewer_id?: string | null
          interviewer_name?: string
          interviewer_email?: string
          interviewer_phone?: string | null
          interviewer_role?: string | null
          status?: string
          invitation_sent_at?: string | null
          reminder_sent_at?: string | null
          confirmed_at?: string | null
          completed_at?: string | null
          cancelled_at?: string | null
          notes?: string | null
          cancellation_reason?: string | null
          reschedule_count?: number | null
          created_at?: string | null
          updated_at?: string | null
          created_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interview_schedules_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_schedules_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_schedules_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "candidate_evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      location_options: {
        Row: {
          code: string
          created_at: string | null
          id: number
          is_active: boolean | null
          label: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          label: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          label?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      permissions: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          module: string
          name: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          module: string
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          module?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          department: string | null
          email: string
          employee_code: string | null
          employment_status: string | null
          full_name: string | null
          hire_date: string | null
          id: string
          is_active: boolean
          job_title: string | null
          manager_id: string | null
          office_location: string | null
          phone: string | null
          position: string | null
          role: string
          role_code: string | null
          team: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          email: string
          employee_code?: string | null
          employment_status?: string | null
          full_name?: string | null
          hire_date?: string | null
          id: string
          is_active?: boolean
          job_title?: string | null
          manager_id?: string | null
          office_location?: string | null
          phone?: string | null
          position?: string | null
          role?: string
          role_code?: string | null
          team?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string | null
          email?: string
          employee_code?: string | null
          employment_status?: string | null
          full_name?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean
          job_title?: string | null
          manager_id?: string | null
          office_location?: string | null
          phone?: string | null
          position?: string | null
          role?: string
          role_code?: string | null
          team?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      role_groups: {
        Row: {
          color: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          icon: string | null
          id: string
          is_system: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_system?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_system?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          created_at: string | null
          id: string
          permission_id: string | null
          role_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          permission_id?: string | null
          role_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          permission_id?: string | null
          role_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_public: boolean | null
          name: string
          role_group_id: string | null
          template_data: Json
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name: string
          role_group_id?: string | null
          template_data: Json
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
          role_group_id?: string | null
          template_data?: Json
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "role_templates_role_group_id_fkey"
            columns: ["role_group_id"]
            isOneToOne: false
            referencedRelation: "role_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          color: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          permissions: Json | null
          role_code: string | null
          role_group_id: string | null
          role_name: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          code: string
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          permissions?: Json | null
          role_code?: string | null
          role_group_id?: string | null
          role_name?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          code?: string
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          permissions?: Json | null
          role_code?: string | null
          role_group_id?: string | null
          role_name?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roles_role_group_id_fkey"
            columns: ["role_group_id"]
            isOneToOne: false
            referencedRelation: "role_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_logs: {
        Row: {
          created_at: string | null
          event_details: Json | null
          event_type: string
          id: string
          ip_address: unknown | null
          table_name: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_details?: Json | null
          event_type: string
          id?: string
          ip_address?: unknown | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_details?: Json | null
          event_type?: string
          id?: string
          ip_address?: unknown | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      security_logs: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          ip_address: unknown | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          ip_address?: unknown | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          ip_address?: unknown | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          expires_at: string | null
          granted_at: string | null
          granted_by: string | null
          id: string
          is_active: boolean | null
          is_primary: boolean | null
          notes: string | null
          role_code: string
          role_group_id: string | null
          user_id: string
        }
        Insert: {
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          is_active?: boolean | null
          is_primary?: boolean | null
          notes?: string | null
          role_code: string
          role_group_id?: string | null
          user_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          is_active?: boolean | null
          is_primary?: boolean | null
          notes?: string | null
          role_code?: string
          role_group_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_roles_group"
            columns: ["role_group_id"]
            isOneToOne: false
            referencedRelation: "role_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_user_roles_role"
            columns: ["role_code"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["code"]
          },
        ]
      }
      vote_acts: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          name: string
          performance_order: number | null
          performer: string | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          performance_order?: number | null
          performer?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          performance_order?: number | null
          performer?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vote_detailed_scores: {
        Row: {
          act_id: string | null
          created_at: string | null
          created_by: string | null
          criteria_id: string | null
          id: string
          judge_id: string | null
          notes: string | null
          score: number
          updated_at: string | null
        }
        Insert: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          criteria_id?: string | null
          id?: string
          judge_id?: string | null
          notes?: string | null
          score: number
          updated_at?: string | null
        }
        Update: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          criteria_id?: string | null
          id?: string
          judge_id?: string | null
          notes?: string | null
          score?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vote_detailed_scores_act_id_fkey"
            columns: ["act_id"]
            isOneToOne: false
            referencedRelation: "vote_acts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vote_detailed_scores_criteria_id_fkey"
            columns: ["criteria_id"]
            isOneToOne: false
            referencedRelation: "vote_scoring_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vote_detailed_scores_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "vote_judges"
            referencedColumns: ["id"]
          },
        ]
      }
      vote_judge_tokens: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          judge_id: string | null
          token: string | null
          used_at: string | null
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          judge_id?: string | null
          token?: string | null
          used_at?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          judge_id?: string | null
          token?: string | null
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vote_judge_tokens_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "vote_judges"
            referencedColumns: ["id"]
          },
        ]
      }
      vote_judges: {
        Row: {
          created_at: string | null
          created_by: string | null
          email: string | null
          genlink: string | null
          id: string
          name: string
          notes: string | null
          organization: string | null
          phone: string | null
          profile_id: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          genlink?: string | null
          id?: string
          name: string
          notes?: string | null
          organization?: string | null
          phone?: string | null
          profile_id?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          genlink?: string | null
          id?: string
          name?: string
          notes?: string | null
          organization?: string | null
          phone?: string | null
          profile_id?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vote_judges_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vote_scores: {
        Row: {
          act_id: string | null
          created_at: string | null
          created_by: string | null
          id: string
          judge_id: string | null
          score: number
          updated_at: string | null
        }
        Insert: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          judge_id?: string | null
          score: number
          updated_at?: string | null
        }
        Update: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          judge_id?: string | null
          score?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vote_scores_act_id_fkey"
            columns: ["act_id"]
            isOneToOne: false
            referencedRelation: "vote_acts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vote_scores_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "vote_judges"
            referencedColumns: ["id"]
          },
        ]
      }
      vote_scoring_criteria: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          max_score: number | null
          min_score: number | null
          name: string
          updated_at: string | null
          weight: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          max_score?: number | null
          min_score?: number | null
          name: string
          updated_at?: string | null
          weight?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          max_score?: number | null
          min_score?: number | null
          name?: string
          updated_at?: string | null
          weight?: number | null
        }
        Relationships: []
      }
      vote_settings: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          key: string
          updated_at: string | null
          value: Json | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          key: string
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          key?: string
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      vote_survey_responses: {
        Row: {
          act_id: string | null
          created_at: string | null
          created_by: string | null
          id: string
          payload: Json
        }
        Insert: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          payload: Json
        }
        Update: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "vote_survey_responses_act_id_fkey"
            columns: ["act_id"]
            isOneToOne: false
            referencedRelation: "vote_acts"
            referencedColumns: ["id"]
          },
        ]
      }
      vote_system_settings: {
        Row: {
          allow_judge_comments: boolean
          auto_send_reminders: boolean
          contest_description: string | null
          contest_end_date: string | null
          contest_name: string
          contest_start_date: string | null
          created_at: string
          email_notifications_enabled: boolean
          id: string
          judge_can_edit_scores: boolean
          max_acts_per_judge: number | null
          max_score_per_criteria: number
          public_results_enabled: boolean
          reminder_frequency_hours: number
          require_all_criteria: boolean
          scoring_criteria: Json | null
          scoring_deadline: string | null
          show_partial_results: boolean
          updated_at: string
        }
        Insert: {
          allow_judge_comments?: boolean
          auto_send_reminders?: boolean
          contest_description?: string | null
          contest_end_date?: string | null
          contest_name?: string
          contest_start_date?: string | null
          created_at?: string
          email_notifications_enabled?: boolean
          id?: string
          judge_can_edit_scores?: boolean
          max_acts_per_judge?: number | null
          max_score_per_criteria?: number
          public_results_enabled?: boolean
          reminder_frequency_hours?: number
          require_all_criteria?: boolean
          scoring_criteria?: Json | null
          scoring_deadline?: string | null
          show_partial_results?: boolean
          updated_at?: string
        }
        Update: {
          allow_judge_comments?: boolean
          auto_send_reminders?: boolean
          contest_description?: string | null
          contest_end_date?: string | null
          contest_name?: string
          contest_start_date?: string | null
          created_at?: string
          email_notifications_enabled?: boolean
          id?: string
          judge_can_edit_scores?: boolean
          max_acts_per_judge?: number | null
          max_score_per_criteria?: number
          public_results_enabled?: boolean
          reminder_frequency_hours?: number
          require_all_criteria?: boolean
          scoring_criteria?: Json | null
          scoring_deadline?: string | null
          show_partial_results?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      vote_votes: {
        Row: {
          act_id: string | null
          created_at: string | null
          created_by: string | null
          id: string
          metadata: Json | null
          value: number | null
        }
        Insert: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          metadata?: Json | null
          value?: number | null
        }
        Update: {
          act_id?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          metadata?: Json | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vote_votes_act_id_fkey"
            columns: ["act_id"]
            isOneToOne: false
            referencedRelation: "vote_acts"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_config: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          secret_key: string | null
          updated_at: string | null
          url: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          secret_key?: string | null
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          secret_key?: string | null
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
      webhook_queue: {
        Row: {
          attempts: number | null
          created_at: string | null
          data: Json | null
          error_message: string | null
          id: string
          max_attempts: number | null
          operation: string
          payload: Json | null
          processed: boolean | null
          processed_at: string | null
          table_name: string | null
        }
        Insert: {
          attempts?: number | null
          created_at?: string | null
          data?: Json | null
          error_message?: string | null
          id?: string
          max_attempts?: number | null
          operation: string
          payload?: Json | null
          processed?: boolean | null
          processed_at?: string | null
          table_name?: string | null
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          data?: Json | null
          error_message?: string | null
          id?: string
          max_attempts?: number | null
          operation?: string
          payload?: Json | null
          processed?: boolean | null
          processed_at?: string | null
          table_name?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      batch_processing_summary: {
        Row: {
          batch_end: string | null
          batch_id: string | null
          batch_start: string | null
          candidates_created: number | null
          files_count: number | null
          processing_date: string | null
          processing_type: string | null
        }
        Relationships: []
      }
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
      audit_function_security: {
        Args: Record<PropertyKey, never>
        Returns: {
          function_name: string
          has_secure_search_path: boolean
          is_security_definer: boolean
          recommendation: string
        }[]
      }
      audit_table_security: {
        Args: Record<PropertyKey, never>
        Returns: {
          has_rls: boolean
          policy_count: number
          security_status: string
          table_name: string
        }[]
      }
      calculate_weighted_score: {
        Args: { act_uuid: string; judge_uuid: string }
        Returns: number
      }
      can_access_application: {
        Args: { app_id: string }
        Returns: boolean
      }
      can_user_access_application: {
        Args: { app_id: string }
        Returns: boolean
      }
      check_data_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      check_email_automation_health: {
        Args: Record<PropertyKey, never>
        Returns: {
          failed_emails_24h: number
          health_status: string
          last_check: string
          success_rate: number
          successful_emails_24h: number
          total_emails_24h: number
        }[]
      }
      check_extension_security: {
        Args: Record<PropertyKey, never>
        Returns: {
          extension_name: string
          schema_name: string
          security_risk: string
        }[]
      }
      check_user_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      check_vector_extension_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          current_schema: string
          extension_name: string
          migration_command: string
          recommended_action: string
        }[]
      }
      cleanup_old_email_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      cleanup_old_webhooks: {
        Args: { days_to_keep?: number }
        Returns: number
      }
      copy_role_template: {
        Args: {
          target_group_id?: string
          target_user_id: string
          template_id: string
        }
        Returns: Json
      }
      create_secure_email_template: {
        Args: {
          content: string
          security_level?: string
          subject: string
          template_code: string
        }
        Returns: Json
      }
      create_webhook_entry: {
        Args: {
          p_max_attempts?: number
          p_operation: string
          p_payload: Json
          p_table_name: string
        }
        Returns: string
      }
      debug_candidates_access: {
        Args: Record<PropertyKey, never>
        Returns: {
          current_user_id: string
          current_user_role: string
          rls_enabled: boolean
          sample_candidate_name: string
          total_candidates: number
        }[]
      }
      debug_remaining_errors: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      debug_rls_access: {
        Args: { table_name: string }
        Returns: Json
      }
      debug_user_access_for_admin: {
        Args: { admin_email: string }
        Returns: Json
      }
      emergency_admin_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      emergency_log_email: {
        Args: {
          p_application_id: string
          p_candidate_email: string
          p_email_body: string
          p_status?: string
          p_subject: string
          p_template_used: string
        }
        Returns: string
      }
      fix_admin_access: {
        Args: { admin_email: string }
        Returns: Json
      }
      get_active_email_config: {
        Args: Record<PropertyKey, never>
        Returns: {
          config_name: string
          email_method: string
          id: string
          smtp_from_email: string
          smtp_from_name: string
          smtp_host: string
          smtp_password: string
          smtp_port: number
          smtp_use_ssl: boolean
          smtp_use_tls: boolean
          smtp_username: string
        }[]
      }
      get_all_user_roles: {
        Args: Record<PropertyKey, never>
        Returns: {
          is_active: boolean
          is_primary: boolean
          role_code: string
          role_group_name: string
          role_name: string
          user_email: string
          user_id: string
          user_name: string
        }[]
      }
      get_auth_security_instructions: {
        Args: Record<PropertyKey, never>
        Returns: {
          configuration_location: string
          current_status: string
          recommended_value: string
          setting_name: string
        }[]
      }
      get_batch_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          batch_processed: number
          pending_files: number
          single_processed: number
          today_processed: number
          total_documents: number
        }[]
      }
      get_candidate_profile_secure: {
        Args: { candidate_id_param: string }
        Returns: {
          access_log: Json | null
          achievements: string | null
          availability_date: string | null
          birthday: string | null
          candidate_id: string
          career_level: string | null
          career_objectives: string | null
          certs: Json | null
          created_at: string | null
          current_company: string | null
          current_position: string | null
          cv_summary: string | null
          data_classification: string | null
          education: Json | null
          experience_years: number | null
          job_type: string | null
          language_skills: Json | null
          marital_status: string | null
          nationality: string | null
          preferred_industries: string | null
          preferred_location: string | null
          professional_references: Json | null
          salary_expectation_high: number | null
          salary_expectation_low: number | null
          skills: string | null
          soft_skills: Json | null
          technical_skills: Json | null
          updated_at: string | null
          work_history: Json | null
        }
      }
      get_candidates_simple: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_candidates_with_applications_safe: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_candidates_with_protection: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_current_user_role_safe: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_dashboard_stats_safe: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_unprocessed_files: {
        Args: { folder_file_ids: string[] }
        Returns: string[]
      }
      get_user_effective_permissions: {
        Args: { target_user_id: string }
        Returns: Json
      }
      get_user_permissions_secure: {
        Args: { target_user_id?: string }
        Returns: {
          email: string
          has_permission: boolean
          module: string
          permission_code: string
          permission_name: string
          permission_source: string
          role_code: string
          user_id: string
        }[]
      }
      get_user_role: {
        Args: { user_id: string }
        Returns: string
      }
      get_user_role_optimized: {
        Args: { user_id?: string }
        Returns: string
      }
      get_user_role_secure: {
        Args: { check_user_id?: string }
        Returns: string
      }
      get_webhook_batch: {
        Args: { batch_size?: number }
        Returns: {
          attempts: number
          created_at: string
          id: string
          max_attempts: number
          operation: string
          payload: Json
          table_name: string
        }[]
      }
      get_webhook_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_processing_time: unknown
          oldest_pending: string
          total_failed_today: number
          total_pending: number
          total_processed_today: number
        }[]
      }
      is_admin: {
        Args: { user_id: string }
        Returns: boolean
      }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_current_user_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_hr_user: {
        Args: { user_id?: string }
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
      log_security_event: {
        Args: { acting_user_id: string; details?: Json; event_type: string }
        Returns: undefined
      }
      mark_email_sent: {
        Args: { application_id: string }
        Returns: boolean
      }
      mark_webhook_processed: {
        Args: { error_msg?: string; success?: boolean; webhook_id: string }
        Returns: boolean
      }
      match_documents: {
        Args: {
          match_count?: number
          query_embedding: string
          similarity_threshold?: number
        }
        Returns: {
          content: string
          id: number
          metadata: Json
          similarity: number
        }[]
      }
      process_email_queue: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      process_stuck_webhooks: {
        Args: Record<PropertyKey, never>
        Returns: {
          error_count: number
          processed_count: number
        }[]
      }
      process_webhook_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          details: Json
          failed_count: number
          processed_count: number
        }[]
      }
      reset_email_status_for_testing: {
        Args: { application_id: string }
        Returns: boolean
      }
      schedule_email_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      secure_email_log_insert: {
        Args: {
          p_api_key?: string
          p_application_id: string
          p_candidate_email: string
          p_email_body: string
          p_status?: string
          p_subject: string
          p_template_used: string
        }
        Returns: string
      }
      secure_password_reset: {
        Args: { user_email: string }
        Returns: Json
      }
      switch_email_config: {
        Args: { config_id: string }
        Returns: boolean
      }
      test_admin_access: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin_role: string
          applications_count: number
          candidates_count: number
          profiles_count: number
        }[]
      }
      test_complete_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      test_data_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      test_no_recursion: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      test_no_recursion_final: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      test_smtp_connection: {
        Args: {
          p_host: string
          p_password: string
          p_port: number
          p_use_tls?: boolean
          p_username: string
        }
        Returns: Json
      }
      test_user_permissions: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      toggle_user_status_safe: {
        Args: { new_status: boolean; user_id: string }
        Returns: Json
      }
      trigger_forgot_password_email: {
        Args: { redirect_url?: string; reset_token: string; user_email: string }
        Returns: boolean
      }
      trigger_password_reset_email: {
        Args: { redirect_url?: string; reset_token: string; user_email: string }
        Returns: boolean
      }
      update_user_role_safe: {
        Args: { new_role: string; new_role_code: string; user_id: string }
        Returns: Json
      }
      validate_email_payload: {
        Args: { payload: Json }
        Returns: {
          error_message: string
          is_valid: boolean
        }[]
      }
      validate_email_template: {
        Args: { content: string; subject: string; template_code: string }
        Returns: Json
      }
      validate_email_template_input: {
        Args: {
          body_template: string
          subject_template: string
          template_name: string
        }
        Returns: boolean
      }
      validate_password_strength: {
        Args: { password: string }
        Returns: Json
      }
      validate_role_change: {
        Args: {
          new_role: string
          requesting_user_id: string
          target_user_id: string
        }
        Returns: boolean
      }
      webhook_monitoring_summary: {
        Args: Record<PropertyKey, never>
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
