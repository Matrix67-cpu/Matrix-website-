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
      exam_attempt_sessions: {
        Row: {
          attempt_type: string
          chapter_key: string
          created_at: string
          exam_id: string
          expires_at: string | null
          id: string
          question_indices: NonNullable<Json>
          source_attempt_id: string | null
          started_at: string
          status: string
          submitted_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_type?: string
          chapter_key?: string
          created_at?: string
          exam_id: string
          expires_at?: string | null
          id?: string
          question_indices?: NonNullable<Json>
          source_attempt_id?: string | null
          started_at?: string
          status?: string
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          attempt_type?: string
          chapter_key?: string
          created_at?: string
          exam_id?: string
          expires_at?: string | null
          id?: string
          question_indices?: NonNullable<Json>
          source_attempt_id?: string | null
          started_at?: string
          status?: string
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempt_sessions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempt_sessions_source_attempt_id_fkey"
            columns: ["source_attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          ai_feedback: Json | null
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
          ai_feedback?: Json | null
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
          ai_feedback?: Json | null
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
      matrix_daily_quest_attempts: {
        Row: {
          answers: NonNullable<Json>
          correct_count: number | null
          created_at: string
          current_question_index: number
          current_question_started_at: string
          display_mode: string
          expires_at: string
          id: string
          last_activity_at: string
          percentage: number | null
          points_awarded: number
          quest_id: string
          started_at: string
          status: string
          submitted_at: string | null
          total_questions: number
          user_id: string
          xp_awarded: number
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          correct_count?: number | null
          created_at?: string
          current_question_index?: number
          current_question_started_at?: string
          display_mode: string
          expires_at: string
          id?: string
          last_activity_at?: string
          percentage?: number | null
          points_awarded?: number
          quest_id: string
          started_at?: string
          status?: string
          submitted_at?: string | null
          total_questions: number
          user_id: string
          xp_awarded?: number
        }
        Update: {
          answers?: NonNullable<Json>
          correct_count?: number | null
          created_at?: string
          current_question_index?: number
          current_question_started_at?: string
          display_mode?: string
          expires_at?: string
          id?: string
          last_activity_at?: string
          percentage?: number | null
          points_awarded?: number
          quest_id?: string
          started_at?: string
          status?: string
          submitted_at?: string | null
          total_questions?: number
          user_id?: string
          xp_awarded?: number
        }
        Relationships: [
          {
            foreignKeyName: "matrix_daily_quest_attempts_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "matrix_daily_quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_daily_quest_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_daily_quest_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          notification_type: string
          payload: NonNullable<Json>
          quest_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          notification_type: string
          payload?: NonNullable<Json>
          quest_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          notification_type?: string
          payload?: NonNullable<Json>
          quest_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_daily_quest_notifications_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "matrix_daily_quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_daily_quest_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_daily_quest_questions: {
        Row: {
          answer_index: number
          chapter: string | null
          created_at: string
          explanation: string | null
          explanation_enabled: boolean
          id: string
          options: NonNullable<Json>
          quest_id: string
          question_order: number
          question_text: string
          source_exam_id: string
          source_exam_title: string
          source_payload: NonNullable<Json>
          source_question_index: number
          subject: string
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          answer_index: number
          chapter?: string | null
          created_at?: string
          explanation?: string | null
          explanation_enabled?: boolean
          id?: string
          options: NonNullable<Json>
          quest_id: string
          question_order: number
          question_text: string
          source_exam_id: string
          source_exam_title: string
          source_payload?: NonNullable<Json>
          source_question_index: number
          subject: string
          topic?: string | null
        }
        Update: {
          answer_index?: number
          chapter?: string | null
          created_at?: string
          explanation?: string | null
          explanation_enabled?: boolean
          id?: string
          options?: NonNullable<Json>
          quest_id?: string
          question_order?: number
          question_text?: string
          source_exam_id?: string
          source_exam_title?: string
          source_payload?: NonNullable<Json>
          source_question_index?: number
          subject?: string
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matrix_daily_quest_questions_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "matrix_daily_quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_daily_quest_questions_source_exam_id_fkey"
            columns: ["source_exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_daily_quest_settings: {
        Row: {
          enabled: boolean
          explanations_after_submit: boolean
          id: boolean
          points_perfect: NonNullable<Json>
          questions_per_exam: NonNullable<Json>
          seconds_per_question: number
          timezone: string
          updated_at: string
          xp_perfect: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          explanations_after_submit?: boolean
          id?: boolean
          points_perfect?: NonNullable<Json>
          questions_per_exam?: NonNullable<Json>
          seconds_per_question?: number
          timezone?: string
          updated_at?: string
          xp_perfect?: NonNullable<Json>
        }
        Update: {
          enabled?: boolean
          explanations_after_submit?: boolean
          id?: boolean
          points_perfect?: NonNullable<Json>
          questions_per_exam?: NonNullable<Json>
          seconds_per_question?: number
          timezone?: string
          updated_at?: string
          xp_perfect?: NonNullable<Json>
        }
        Relationships: []
      }
      matrix_daily_quests: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          duration_seconds: number
          expires_at: string
          generation_mode: string
          id: string
          level: string
          points_perfect: number
          published_at: string | null
          quest_date: string
          question_count: number
          source_summary: NonNullable<Json>
          status: string
          title: string
          xp_perfect: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          duration_seconds?: number
          expires_at: string
          generation_mode?: string
          id?: string
          level: string
          points_perfect?: number
          published_at?: string | null
          quest_date: string
          question_count?: number
          source_summary?: NonNullable<Json>
          status?: string
          title: string
          xp_perfect?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          duration_seconds?: number
          expires_at?: string
          generation_mode?: string
          id?: string
          level?: string
          points_perfect?: number
          published_at?: string | null
          quest_date?: string
          question_count?: number
          source_summary?: NonNullable<Json>
          status?: string
          title?: string
          xp_perfect?: number
        }
        Relationships: [
          {
            foreignKeyName: "matrix_daily_quests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_comment_bans: {
        Row: {
          banned_until: string
          created_at: string
          created_by: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_until: string
          created_at?: string
          created_by: string
          reason?: string
          user_id: string
        }
        Update: {
          banned_until?: string
          created_at?: string
          created_by?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      matrix_exam_comment_moderation_log: {
        Row: {
          comment_id: string
          confidence: number | null
          created_at: string
          decision: string
          id: string
          model: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          confidence?: number | null
          created_at?: string
          decision: string
          id?: string
          model?: string | null
          reason?: string | null
        }
        Update: {
          comment_id?: string
          confidence?: number | null
          created_at?: string
          decision?: string
          id?: string
          model?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_comment_moderation_log_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_post_comments"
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
      matrix_exam_post_comment_ai_replies: {
        Row: {
          body: string
          comment_id: string
          created_at: string
          id: string
          model: string | null
          recipient_user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          comment_id: string
          created_at?: string
          id?: string
          model?: string | null
          recipient_user_id: string
        }
        Update: {
          body?: string
          comment_id?: string
          created_at?: string
          id?: string
          model?: string | null
          recipient_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_post_comment_ai_replies_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: true
            referencedRelation: "matrix_exam_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_exam_post_comment_ai_replies_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_post_comment_reaction_counts: {
        Row: {
          comment_id: string
          reaction: string
          reaction_count: number
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          reaction: string
          reaction_count?: number
        }
        Update: {
          comment_id?: string
          reaction?: string
          reaction_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_post_comment_reaction_counts_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_post_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_post_comment_reactions: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          reaction: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_post_comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_post_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_post_comments: {
        Row: {
          author_is_admin: boolean
          body: string
          created_at: string
          exam_id: string
          id: string
          moderated_at: string | null
          moderation_status: string
          parent_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_is_admin?: boolean
          body: string
          created_at?: string
          exam_id: string
          id?: string
          moderated_at?: string | null
          moderation_status?: string
          parent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          author_is_admin?: boolean
          body?: string
          created_at?: string
          exam_id?: string
          id?: string
          moderated_at?: string | null
          moderation_status?: string
          parent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_post_comments_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_exam_post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_post_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_post_reactions: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          reaction?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_post_reactions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_exam_post_shares: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_exam_post_shares_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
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
      matrix_exam_seed_assets: {
        Row: {
          asset_key: string
          created_at: string
          payload_base64: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_key: string
          created_at?: string
          payload_base64: string
          updated_at?: string
        }
        Update: {
          asset_key?: string
          created_at?: string
          payload_base64?: string
          updated_at?: string
        }
        Relationships: []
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
      matrix_material_post_drafts: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          key_points: NonNullable<Json>
          post_text: string
          published_at: string | null
          published_material_id: string | null
          source_id: string
          status: string
          subject: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          key_points?: NonNullable<Json>
          post_text?: string
          published_at?: string | null
          published_material_id?: string | null
          source_id: string
          status?: string
          subject: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          key_points?: NonNullable<Json>
          post_text?: string
          published_at?: string | null
          published_material_id?: string | null
          source_id?: string
          status?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_material_post_drafts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_material_post_drafts_published_material_id_fkey"
            columns: ["published_material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_material_post_drafts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "matrix_exam_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_quest_handles: {
        Row: {
          created_at: string
          handle: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handle: string
          user_id: string
        }
        Update: {
          created_at?: string
          handle?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_quest_handles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_quest_point_ledger: {
        Row: {
          attempt_id: string
          created_at: string
          id: string
          points: number
          quest_id: string
          season_key: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          id?: string
          points: number
          quest_id: string
          season_key: string
          user_id: string
          xp: number
        }
        Update: {
          attempt_id?: string
          created_at?: string
          id?: string
          points?: number
          quest_id?: string
          season_key?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "matrix_quest_point_ledger_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: true
            referencedRelation: "matrix_daily_quest_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_quest_point_ledger_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "matrix_daily_quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matrix_quest_point_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matrix_quest_progress: {
        Row: {
          best_streak: number
          current_streak: number
          last_completed_date: string | null
          rank: string
          total_points: number
          total_xp: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          best_streak?: number
          current_streak?: number
          last_completed_date?: string | null
          rank?: string
          total_points?: number
          total_xp?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          best_streak?: number
          current_streak?: number
          last_completed_date?: string | null
          rank?: string
          total_points?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matrix_quest_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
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
      matrix_study_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          due_date: string | null
          id: string
          is_completed: boolean
          notes: string
          priority: string
          subject: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean
          notes?: string
          priority?: string
          subject?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean
          notes?: string
          priority?: string
          subject?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
          ban_expires_at: string | null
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
          ban_expires_at?: string | null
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
          ban_expires_at?: string | null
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
      matrix_exam_post_stats: {
        Row: {
          claps: number | null
          comments: number | null
          exam_id: string | null
          fires: number | null
          likes: number | null
          loves: number | null
          shares: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      matrix_admin_ban_exam_comment_author: {
        Args: { p_comment_id: string; p_hours?: number }
        Returns: string
      }
      matrix_admin_delete_support_threads: {
        Args: { p_scope?: string; p_thread_id?: string }
        Returns: number
      }
      matrix_admin_generate_daily_quests: {
        Args: { p_actor_id: string; p_date: string }
        Returns: number
      }
      matrix_admin_moderate_exam_comment: {
        Args: {
          p_action: string
          p_actor_id: string
          p_comment_id: string
          p_hours?: number
        }
        Returns: Json
      }
      matrix_admin_review_exam_comment: {
        Args: { p_approved: boolean; p_comment_id: string }
        Returns: boolean
      }
      matrix_finalize_daily_quest_attempt: {
        Args: { p_actor_id: string; p_attempt_id: string }
        Returns: Json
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
