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
  public: {
    Tables: {
      exam_attempts: {
        Row: {
          answers: NonNullable<Json>
          attempt_type: string
          correct_count: number
          duration_seconds: number
          exam_id: string
          id: string
          percentage: number
          question_indices: NonNullable<Json>
          submitted_at: string
          total_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          attempt_type?: string
          correct_count: number
          duration_seconds?: number
          exam_id: string
          id?: string
          percentage: number
          question_indices?: NonNullable<Json>
          submitted_at?: string
          total_questions: number
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          attempt_type?: string
          correct_count?: number
          duration_seconds?: number
          exam_id?: string
          id?: string
          percentage?: number
          question_indices?: NonNullable<Json>
          submitted_at?: string
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          allow_wrong_retry: boolean
          created_at: string
          created_by: string | null
          duration_minutes: number | null
          exam_mode: string
          exam_type: string
          html_assets: NonNullable<Json>
          html_path: string | null
          html_url: string | null
          id: string
          max_attempts: number | null
          published: boolean
          question_count: number
          questions: NonNullable<Json>
          show_answers: boolean
          show_explanations: boolean
          show_results_immediately: boolean
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          allow_wrong_retry?: boolean
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          exam_mode?: string
          exam_type?: string
          html_assets?: NonNullable<Json>
          html_path?: string | null
          html_url?: string | null
          id?: string
          max_attempts?: number | null
          published?: boolean
          question_count?: number
          questions?: NonNullable<Json>
          show_answers?: boolean
          show_explanations?: boolean
          show_results_immediately?: boolean
          subject: string
          title: string
        }
        Update: {
          allow_wrong_retry?: boolean
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          exam_mode?: string
          exam_type?: string
          html_assets?: NonNullable<Json>
          html_path?: string | null
          html_url?: string | null
          id?: string
          max_attempts?: number | null
          published?: boolean
          question_count?: number
          questions?: NonNullable<Json>
          show_answers?: boolean
          show_explanations?: boolean
          show_results_immediately?: boolean
          subject?: string
          title?: string
        }
        Relationships: []
      }
      materials: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          external_url: string | null
          file_name: string | null
          file_url: string | null
          id: string
          storage_path: string | null
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          external_url?: string | null
          file_name?: string | null
          file_url?: string | null
          id?: string
          storage_path?: string | null
          subject: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          external_url?: string | null
          file_name?: string | null
          file_url?: string | null
          id?: string
          storage_path?: string | null
          subject?: string
          title?: string
        }
        Relationships: []
      }
      matrix_chat_restrictions: {
        Row: {
          banned_until: string | null
          reason: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_until?: string | null
          reason?: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          banned_until?: string | null
          reason?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_chat_restrictions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_chat_restrictions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_chat_violations: {
        Row: {
          category: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_chat_violations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_draft_questions: {
        Row: {
          answer_index: number | null
          chapter_key: string
          chapter_title: string
          cognitive_level: string
          created_at: string
          draft_id: string
          explanation: string
          id: string
          learning_objective: string
          options: NonNullable<Json>
          origin: string
          quality_flags: NonNullable<Json>
          question: string
          question_type: string
          review_status: string
          sort_order: number
          source_excerpt: string
          source_id: string
          source_location: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer_index?: number | null
          chapter_key: string
          chapter_title: string
          cognitive_level?: string
          created_at?: string
          draft_id: string
          explanation?: string
          id?: string
          learning_objective?: string
          options: NonNullable<Json>
          origin: string
          quality_flags?: NonNullable<Json>
          question: string
          question_type?: string
          review_status?: string
          sort_order?: number
          source_excerpt?: string
          source_id: string
          source_location?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          answer_index?: number | null
          chapter_key?: string
          chapter_title?: string
          cognitive_level?: string
          created_at?: string
          draft_id?: string
          explanation?: string
          id?: string
          learning_objective?: string
          options?: NonNullable<Json>
          origin?: string
          quality_flags?: NonNullable<Json>
          question?: string
          question_type?: string
          review_status?: string
          sort_order?: number
          source_excerpt?: string
          source_id?: string
          source_location?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_draft_questions_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_exam_draft_questions_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_drafts: {
        Row: {
          chapters: NonNullable<Json>
          content_kind: string
          created_at: string
          created_by: string | null
          detected_language: string | null
          id: string
          published_exam_ids: NonNullable<Json>
          report: NonNullable<Json>
          source_id: string
          status: string
          subject: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chapters?: NonNullable<Json>
          content_kind?: string
          created_at?: string
          created_by?: string | null
          detected_language?: string | null
          id?: string
          published_exam_ids?: NonNullable<Json>
          report?: NonNullable<Json>
          source_id: string
          status?: string
          subject: string
          title: string
          updated_at?: string
        }
        Update: {
          chapters?: NonNullable<Json>
          content_kind?: string
          created_at?: string
          created_by?: string | null
          detected_language?: string | null
          id?: string
          published_exam_ids?: NonNullable<Json>
          report?: NonNullable<Json>
          source_id?: string
          status?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_drafts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: true
            referencedRelation: "matrix_exam_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_jobs: {
        Row: {
          attempt_count: number
          completed_at: string | null
          created_at: string
          current_step: string
          draft_id: string | null
          id: string
          job_type: string
          last_error: string | null
          progress: number
          source_id: string
          started_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          completed_at?: string | null
          created_at?: string
          current_step?: string
          draft_id?: string | null
          id?: string
          job_type: string
          last_error?: string | null
          progress?: number
          source_id: string
          started_at?: string | null
          status?: string
        }
        Update: {
          attempt_count?: number
          completed_at?: string | null
          created_at?: string
          current_step?: string
          draft_id?: string | null
          id?: string
          job_type?: string
          last_error?: string | null
          progress?: number
          source_id?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_jobs_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_exam_jobs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_progress: {
        Row: {
          answers: NonNullable<Json>
          attempt_type: string
          created_at: string
          current_index: number
          exam_id: string
          id: string
          question_indices: NonNullable<Json>
          started_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          attempt_type?: string
          created_at?: string
          current_index?: number
          exam_id: string
          id?: string
          question_indices?: NonNullable<Json>
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          attempt_type?: string
          created_at?: string
          current_index?: number
          exam_id?: string
          id?: string
          question_indices?: NonNullable<Json>
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_progress_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_source_chunks: {
        Row: {
          analysis: NonNullable<Json>
          chunk_index: number
          content: string
          content_sha256: string
          created_at: string
          id: string
          last_error: string | null
          processed_at: string | null
          source_id: string
          source_location: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          analysis?: NonNullable<Json>
          chunk_index: number
          content: string
          content_sha256: string
          created_at?: string
          id?: string
          last_error?: string | null
          processed_at?: string | null
          source_id: string
          source_location?: NonNullable<Json>
          status?: string
        }
        Update: {
          analysis?: NonNullable<Json>
          chunk_index?: number
          content?: string
          content_sha256?: string
          created_at?: string
          id?: string
          last_error?: string | null
          processed_at?: string | null
          source_id?: string
          source_location?: NonNullable<Json>
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_source_chunks_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_sources: {
        Row: {
          byte_size: number | null
          chunk_count: number
          content_kind: string
          created_at: string
          created_by: string | null
          detected_language: string | null
          id: string
          mime_type: string | null
          original_file_name: string | null
          processed_chunk_count: number
          processing_status: string
          report: NonNullable<Json>
          source_sha256: string | null
          source_type: string
          source_url: string | null
          storage_path: string | null
          subject: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          byte_size?: number | null
          chunk_count?: number
          content_kind?: string
          created_at?: string
          created_by?: string | null
          detected_language?: string | null
          id?: string
          mime_type?: string | null
          original_file_name?: string | null
          processed_chunk_count?: number
          processing_status?: string
          report?: NonNullable<Json>
          source_sha256?: string | null
          source_type: string
          source_url?: string | null
          storage_path?: string | null
          subject: string
          title: string
          updated_at?: string
        }
        Update: {
          byte_size?: number | null
          chunk_count?: number
          content_kind?: string
          created_at?: string
          created_by?: string | null
          detected_language?: string | null
          id?: string
          mime_type?: string | null
          original_file_name?: string | null
          processed_chunk_count?: number
          processing_status?: string
          report?: NonNullable<Json>
          source_sha256?: string | null
          source_type?: string
          source_url?: string | null
          storage_path?: string | null
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      matrix_material_metric_events: {
        Row: {
          event_day: string
          material_id: string
          metric: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          event_day?: string
          material_id: string
          metric: string
          visitor_id: string
        }
        Update: {
          event_day?: string
          material_id?: string
          metric?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_material_metric_events_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_material_metrics: {
        Row: {
          download_count: number
          material_id: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          download_count?: number
          material_id: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          download_count?: number
          material_id?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "matrix_material_metrics_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_site_visitors: {
        Row: {
          first_seen_at: string
          last_seen_at: string
          visit_count: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          first_seen_at?: string
          last_seen_at?: string
          visit_count?: number
          visitor_id: string
        }
        Update: {
          first_seen_at?: string
          last_seen_at?: string
          visit_count?: number
          visitor_id?: string
        }
        Relationships: []
      }
      matrix_student_favorites: {
        Row: {
          created_at: string
          material_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          material_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          material_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_student_favorites_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          sender_role: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          sender_role: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          sender_role?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_support_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "matrix_support_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_support_threads: {
        Row: {
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          status: string
          student_hidden_at: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          status?: string
          student_hidden_at?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          status?: string
          student_hidden_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_support_threads_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_support_threads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ban_reason: string | null
          banned_at: string | null
          banned_by: string | null
          created_at: string
          force_logout_at: string | null
          id: string
          is_banned: boolean
          last_seen_at: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          ban_reason?: string | null
          banned_at?: string | null
          banned_by?: string | null
          created_at?: string
          force_logout_at?: string | null
          id: string
          is_banned?: boolean
          last_seen_at?: string | null
          role?: string
        }
        Update: {
          ban_reason?: string | null
          banned_at?: string | null
          banned_by?: string | null
          created_at?: string
          force_logout_at?: string | null
          id?: string
          is_banned?: boolean
          last_seen_at?: string | null
          role?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: boolean
          settings: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          settings?: NonNullable<Json>
        }
        Update: {
          id?: boolean
          settings?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      matrix_admin_delete_support_threads: {
        Args: { p_scope?: string; p_thread_id?: string }
        Returns: number
      }
      matrix_member_presence: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      matrix_student_clear_history: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      matrix_track_site_visit: {
        Args: { p_visitor_id: string }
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
  public: {
    Enums: {},
  },
} as const
