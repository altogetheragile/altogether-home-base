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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activity_domains: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          full_description: string | null
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          full_description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          full_description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      activity_focus: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          ip_address: string | null
          metadata: Json | null
          target_id: string | null
          target_table: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          target_id?: string | null
          target_table?: string
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          action: string
          created_at: string
          created_by: string | null
          details: Json | null
          id: string
        }
        Insert: {
          action: string
          created_at?: string
          created_by?: string | null
          details?: Json | null
          id?: string
        }
        Update: {
          action?: string
          created_at?: string
          created_by?: string | null
          details?: Json | null
          id?: string
        }
        Relationships: []
      }
      ai_generation_audit: {
        Row: {
          created_at: string
          error_message: string | null
          execution_time_ms: number | null
          id: string
          input_data: Json
          ip_address: string | null
          is_anonymous: boolean | null
          output_data: Json | null
          story_level: string
          success: boolean
          token_count: number | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          input_data: Json
          ip_address?: string | null
          is_anonymous?: boolean | null
          output_data?: Json | null
          story_level: string
          success: boolean
          token_count?: number | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          input_data?: Json
          ip_address?: string | null
          is_anonymous?: boolean | null
          output_data?: Json | null
          story_level?: string
          success?: boolean
          token_count?: number | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ai_rate_limits: {
        Row: {
          endpoint: string
          id: string
          request_count: number
          user_id: string
          window_start: string
        }
        Insert: {
          endpoint: string
          id?: string
          request_count?: number
          user_id: string
          window_start?: string
        }
        Update: {
          endpoint?: string
          id?: string
          request_count?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      anonymous_usage: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          ip_address: string
          request_count: number | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          ip_address: string
          request_count?: number | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          ip_address?: string
          request_count?: number | null
          user_agent?: string | null
        }
        Relationships: []
      }
      auth_logs: {
        Row: {
          created_at: string | null
          event_message: string | null
          id: string
          metadata: Json | null
          timestamp: string
        }
        Insert: {
          created_at?: string | null
          event_message?: string | null
          id?: string
          metadata?: Json | null
          timestamp?: string
        }
        Update: {
          created_at?: string | null
          event_message?: string | null
          id?: string
          metadata?: Json | null
          timestamp?: string
        }
        Relationships: []
      }
      authors: {
        Row: {
          bio: string | null
          created_at: string
          created_by: string | null
          email: string | null
          expertise_areas: string[] | null
          id: string
          name: string
          profile_image_url: string | null
          updated_at: string
          updated_by: string | null
          website_url: string | null
        }
        Insert: {
          bio?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          expertise_areas?: string[] | null
          id?: string
          name: string
          profile_image_url?: string | null
          updated_at?: string
          updated_by?: string | null
          website_url?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          expertise_areas?: string[] | null
          id?: string
          name?: string
          profile_image_url?: string | null
          updated_at?: string
          updated_by?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      backlog_item_dependencies: {
        Row: {
          created_at: string
          created_by: string | null
          depends_on_id: string
          item_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          depends_on_id: string
          item_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          depends_on_id?: string
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "backlog_item_dependencies_depends_on_id_fkey"
            columns: ["depends_on_id"]
            isOneToOne: false
            referencedRelation: "backlog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "backlog_item_dependencies_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "backlog_items"
            referencedColumns: ["id"]
          },
        ]
      }
      backlog_items: {
        Row: {
          acceptance_criteria: string[] | null
          backlog_artifact_id: string | null
          backlog_position: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          epic: string | null
          estimated_effort: number | null
          estimated_value: number | null
          external_ids: Json
          id: string
          item_type: string | null
          parent_item_id: string | null
          priority: string | null
          priority_data: Json
          product_id: string | null
          project_id: string | null
          source: string | null
          status: string | null
          tags: string[] | null
          target_release: string | null
          title: string
          updated_at: string | null
          user_persona: string | null
          user_story_id: string | null
        }
        Insert: {
          acceptance_criteria?: string[] | null
          backlog_artifact_id?: string | null
          backlog_position?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          epic?: string | null
          estimated_effort?: number | null
          estimated_value?: number | null
          external_ids?: Json
          id?: string
          item_type?: string | null
          parent_item_id?: string | null
          priority?: string | null
          priority_data?: Json
          product_id?: string | null
          project_id?: string | null
          source?: string | null
          status?: string | null
          tags?: string[] | null
          target_release?: string | null
          title: string
          updated_at?: string | null
          user_persona?: string | null
          user_story_id?: string | null
        }
        Update: {
          acceptance_criteria?: string[] | null
          backlog_artifact_id?: string | null
          backlog_position?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          epic?: string | null
          estimated_effort?: number | null
          estimated_value?: number | null
          external_ids?: Json
          id?: string
          item_type?: string | null
          parent_item_id?: string | null
          priority?: string | null
          priority_data?: Json
          product_id?: string | null
          project_id?: string | null
          source?: string | null
          status?: string | null
          tags?: string[] | null
          target_release?: string | null
          title?: string
          updated_at?: string | null
          user_persona?: string | null
          user_story_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "backlog_items_backlog_artifact_id_fkey"
            columns: ["backlog_artifact_id"]
            isOneToOne: false
            referencedRelation: "project_artifacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "backlog_items_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "backlog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "backlog_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "backlog_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_backlog_items_user_story"
            columns: ["user_story_id"]
            isOneToOne: false
            referencedRelation: "user_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_availability: {
        Row: {
          booking_type_id: string
          end_local: string
          id: string
          start_local: string
          weekday: number
        }
        Insert: {
          booking_type_id: string
          end_local: string
          id?: string
          start_local: string
          weekday: number
        }
        Update: {
          booking_type_id?: string
          end_local?: string
          id?: string
          start_local?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_availability_booking_type_id_fkey"
            columns: ["booking_type_id"]
            isOneToOne: false
            referencedRelation: "booking_types"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_overrides: {
        Row: {
          booking_type_id: string
          closed: boolean
          end_local: string | null
          id: string
          note: string | null
          on_date: string
          start_local: string | null
        }
        Insert: {
          booking_type_id: string
          closed?: boolean
          end_local?: string | null
          id?: string
          note?: string | null
          on_date: string
          start_local?: string | null
        }
        Update: {
          booking_type_id?: string
          closed?: boolean
          end_local?: string | null
          id?: string
          note?: string | null
          on_date?: string
          start_local?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_overrides_booking_type_id_fkey"
            columns: ["booking_type_id"]
            isOneToOne: false
            referencedRelation: "booking_types"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_types: {
        Row: {
          active: boolean
          buffer_after: number
          buffer_before: number
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          max_days_ahead: number
          min_notice_minutes: number
          name: string
          price_pence: number
          slug: string
          timezone: string
          video_provider: string
        }
        Insert: {
          active?: boolean
          buffer_after?: number
          buffer_before?: number
          created_at?: string
          description?: string | null
          duration_minutes: number
          id?: string
          max_days_ahead?: number
          min_notice_minutes?: number
          name: string
          price_pence?: number
          slug: string
          timezone?: string
          video_provider?: string
        }
        Update: {
          active?: boolean
          buffer_after?: number
          buffer_before?: number
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          max_days_ahead?: number
          min_notice_minutes?: number
          name?: string
          price_pence?: number
          slug?: string
          timezone?: string
          video_provider?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          blocks_from: string
          blocks_until: string
          booking_type_id: string
          calendar_event_id: string | null
          failure_reason: string | null
          cancelled_at: string | null
          created_at: string
          ends_at: string
          guest_email: string
          guest_name: string
          guest_timezone: string
          id: string
          manage_token: string
          meeting_id: string | null
          meeting_passcode: string | null
          meeting_url: string | null
          notes: string | null
          payment_ref: string | null
          starts_at: string
          status: Database["public"]["Enums"]["booking_status"]
          user_id: string | null
        }
        Insert: {
          blocks_from: string
          blocks_until: string
          booking_type_id: string
          calendar_event_id?: string | null
          failure_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          ends_at: string
          guest_email: string
          guest_name: string
          guest_timezone: string
          id?: string
          manage_token?: string
          meeting_id?: string | null
          meeting_passcode?: string | null
          meeting_url?: string | null
          notes?: string | null
          payment_ref?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["booking_status"]
          user_id?: string | null
        }
        Update: {
          blocks_from?: string
          blocks_until?: string
          booking_type_id?: string
          calendar_event_id?: string | null
          failure_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          ends_at?: string
          guest_email?: string
          guest_name?: string
          guest_timezone?: string
          id?: string
          manage_token?: string
          meeting_id?: string | null
          meeting_passcode?: string | null
          meeting_url?: string | null
          notes?: string | null
          payment_ref?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["booking_status"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_booking_type_id_fkey"
            columns: ["booking_type_id"]
            isOneToOne: false
            referencedRelation: "booking_types"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_categories: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          slug: string
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      blog_post_tags: {
        Row: {
          post_id: string
          tag_id: string
        }
        Insert: {
          post_id: string
          tag_id: string
        }
        Update: {
          post_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_post_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "blog_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author_id: string | null
          category: string | null
          category_id: string | null
          content: string | null
          created_at: string | null
          created_by: string | null
          display_order: number | null
          estimated_reading_time: number | null
          excerpt: string | null
          featured_image_url: string | null
          id: string
          is_featured: boolean | null
          is_published: boolean | null
          like_count: number | null
          published_at: string | null
          seo_description: string | null
          seo_keywords: string[] | null
          seo_title: string | null
          slug: string
          title: string
          updated_at: string | null
          updated_by: string | null
          view_count: number | null
        }
        Insert: {
          author_id?: string | null
          category?: string | null
          category_id?: string | null
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          display_order?: number | null
          estimated_reading_time?: number | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean | null
          like_count?: number | null
          published_at?: string | null
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug: string
          title: string
          updated_at?: string | null
          updated_by?: string | null
          view_count?: number | null
        }
        Update: {
          author_id?: string | null
          category?: string | null
          category_id?: string | null
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          display_order?: number | null
          estimated_reading_time?: number | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean | null
          like_count?: number | null
          published_at?: string | null
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug?: string
          title?: string
          updated_at?: string | null
          updated_by?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "blog_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_tags: {
        Row: {
          created_at: string | null
          id: string
          name: string
          slug: string
          usage_count: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          slug: string
          usage_count?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          slug?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      canvases: {
        Row: {
          canvas_type: string | null
          created_at: string
          created_by: string | null
          data: Json
          id: string
          project_id: string | null
          updated_at: string
          updated_by: string | null
          user_id: string | null
        }
        Insert: {
          canvas_type?: string | null
          created_at?: string
          created_by?: string | null
          data?: Json
          id?: string
          project_id?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Update: {
          canvas_type?: string | null
          created_at?: string
          created_by?: string | null
          data?: Json
          id?: string
          project_id?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "canvases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      certification_bodies: {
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
      classification_config: {
        Row: {
          classification_type: string
          created_at: string
          custom_label: string | null
          display_order: number
          id: string
          is_visible: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          classification_type: string
          created_at?: string
          custom_label?: string | null
          display_order?: number
          id?: string
          is_visible?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          classification_type?: string
          created_at?: string
          custom_label?: string | null
          display_order?: number
          id?: string
          is_visible?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "knowledge_item_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_votes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
          vote_type: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
          vote_type: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
          vote_type?: string
        }
        Relationships: []
      }
      contacts: {
        Row: {
          attachment_filename: string | null
          attachment_size: number | null
          attachment_type: string | null
          attachment_url: string | null
          created_at: string | null
          email: string
          enquiry_type: string
          full_name: string | null
          id: string
          ip_address: string | null
          message: string | null
          phone: string | null
          preferred_contact_method: string | null
          status: string | null
          subject: string | null
          submitted_at: string | null
          user_agent: string | null
        }
        Insert: {
          attachment_filename?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          created_at?: string | null
          email: string
          enquiry_type?: string
          full_name?: string | null
          id?: string
          ip_address?: string | null
          message?: string | null
          phone?: string | null
          preferred_contact_method?: string | null
          status?: string | null
          subject?: string | null
          submitted_at?: string | null
          user_agent?: string | null
        }
        Update: {
          attachment_filename?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          created_at?: string | null
          email?: string
          enquiry_type?: string
          full_name?: string | null
          id?: string
          ip_address?: string | null
          message?: string | null
          phone?: string | null
          preferred_contact_method?: string | null
          status?: string | null
          subject?: string | null
          submitted_at?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      content_blocks: {
        Row: {
          content: Json
          created_at: string
          id: string
          is_visible: boolean | null
          page_id: string
          position: number
          type: string
          updated_at: string
        }
        Insert: {
          content?: Json
          created_at?: string
          id?: string
          is_visible?: boolean | null
          page_id: string
          position?: number
          type: string
          updated_at?: string
        }
        Update: {
          content?: Json
          created_at?: string
          id?: string
          is_visible?: boolean | null
          page_id?: string
          position?: number
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_blocks_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      course_feedback: {
        Row: {
          comment: string
          company: string | null
          course_name: string
          created_at: string
          created_by: string | null
          event_id: string | null
          first_name: string
          id: string
          is_approved: boolean
          is_featured: boolean
          job_title: string | null
          last_name: string
          rating: number | null
          source: string
          source_url: string | null
          submitted_at: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          comment: string
          company?: string | null
          course_name: string
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          first_name: string
          id?: string
          is_approved?: boolean
          is_featured?: boolean
          job_title?: string | null
          last_name: string
          rating?: number | null
          source?: string
          source_url?: string | null
          submitted_at?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          comment?: string
          company?: string | null
          course_name?: string
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          first_name?: string
          id?: string
          is_approved?: boolean
          is_featured?: boolean
          job_title?: string | null
          last_name?: string
          rating?: number | null
          source?: string
          source_url?: string | null
          submitted_at?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_feedback_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          slug: string
          title: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          slug: string
          title: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          slug?: string
          title?: string
        }
        Relationships: []
      }
      data_imports: {
        Row: {
          created_at: string
          created_by: string | null
          failed_rows: number | null
          file_size: number | null
          file_type: string
          filename: string
          id: string
          mapping_config: Json | null
          original_filename: string | null
          processed_at: string | null
          processing_log: Json | null
          status: string
          successful_rows: number | null
          target_entity: string
          total_rows: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          failed_rows?: number | null
          file_size?: number | null
          file_type: string
          filename: string
          id?: string
          mapping_config?: Json | null
          original_filename?: string | null
          processed_at?: string | null
          processing_log?: Json | null
          status?: string
          successful_rows?: number | null
          target_entity: string
          total_rows?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          failed_rows?: number | null
          file_size?: number | null
          file_type?: string
          filename?: string
          id?: string
          mapping_config?: Json | null
          original_filename?: string | null
          processed_at?: string | null
          processing_log?: Json | null
          status?: string
          successful_rows?: number | null
          target_entity?: string
          total_rows?: number | null
        }
        Relationships: []
      }
      decision_levels: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number | null
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      epics: {
        Row: {
          business_objective: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          jira_issue_key: string | null
          position: number | null
          project_id: string | null
          stakeholders: string[] | null
          start_date: string | null
          status: string | null
          success_metrics: string[] | null
          target_date: string | null
          theme: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          business_objective?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          jira_issue_key?: string | null
          position?: number | null
          project_id?: string | null
          stakeholders?: string[] | null
          start_date?: string | null
          status?: string | null
          success_metrics?: string[] | null
          target_date?: string | null
          theme?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_objective?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          jira_issue_key?: string | null
          position?: number | null
          project_id?: string | null
          stakeholders?: string[] | null
          start_date?: string | null
          status?: string | null
          success_metrics?: string[] | null
          target_date?: string | null
          theme?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "epics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      event_categories: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          event_id: string | null
          id: string
          payment_status: string | null
          registered_at: string | null
          stripe_session_id: string | null
          user_id: string | null
        }
        Insert: {
          event_id?: string | null
          id?: string
          payment_status?: string | null
          registered_at?: string | null
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Update: {
          event_id?: string | null
          id?: string
          payment_status?: string | null
          registered_at?: string | null
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_templates: {
        Row: {
          banner_template: string | null
          brand_color: string | null
          category_id: string | null
          certification_body_id: string | null
          created_at: string | null
          created_by: string | null
          default_instructor_id: string | null
          default_location_id: string | null
          description: string | null
          difficulty_rating: string | null
          display_order: number
          duration_days: number | null
          event_type_id: string | null
          format_id: string | null
          hero_image_url: string | null
          icon_name: string | null
          id: string
          is_published: boolean
          key_benefits: string[] | null
          learning_outcomes: string[] | null
          level_id: string | null
          popularity_score: number | null
          prerequisites: string[] | null
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          short_description: string | null
          target_audience: string | null
          template_tags: string[] | null
          title: string
          updated_by: string | null
        }
        Insert: {
          banner_template?: string | null
          brand_color?: string | null
          category_id?: string | null
          certification_body_id?: string | null
          created_at?: string | null
          created_by?: string | null
          default_instructor_id?: string | null
          default_location_id?: string | null
          description?: string | null
          difficulty_rating?: string | null
          display_order?: number
          duration_days?: number | null
          event_type_id?: string | null
          format_id?: string | null
          hero_image_url?: string | null
          icon_name?: string | null
          id?: string
          is_published?: boolean
          key_benefits?: string[] | null
          learning_outcomes?: string[] | null
          level_id?: string | null
          popularity_score?: number | null
          prerequisites?: string[] | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          short_description?: string | null
          target_audience?: string | null
          template_tags?: string[] | null
          title: string
          updated_by?: string | null
        }
        Update: {
          banner_template?: string | null
          brand_color?: string | null
          category_id?: string | null
          certification_body_id?: string | null
          created_at?: string | null
          created_by?: string | null
          default_instructor_id?: string | null
          default_location_id?: string | null
          description?: string | null
          difficulty_rating?: string | null
          display_order?: number
          duration_days?: number | null
          event_type_id?: string | null
          format_id?: string | null
          hero_image_url?: string | null
          icon_name?: string | null
          id?: string
          is_published?: boolean
          key_benefits?: string[] | null
          learning_outcomes?: string[] | null
          level_id?: string | null
          popularity_score?: number | null
          prerequisites?: string[] | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          short_description?: string | null
          target_audience?: string | null
          template_tags?: string[] | null
          title?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_templates_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "event_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_templates_certification_body_id_fkey"
            columns: ["certification_body_id"]
            isOneToOne: false
            referencedRelation: "certification_bodies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_templates_default_instructor_id_fkey"
            columns: ["default_instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_templates_default_location_id_fkey"
            columns: ["default_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_templates_event_type_id_fkey"
            columns: ["event_type_id"]
            isOneToOne: false
            referencedRelation: "event_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_templates_format_id_fkey"
            columns: ["format_id"]
            isOneToOne: false
            referencedRelation: "formats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_templates_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["id"]
          },
        ]
      }
      event_types: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          banner_image_url: string | null
          capacity: number | null
          category_id: string | null
          course_code: string | null
          created_at: string | null
          created_by: string | null
          currency: string | null
          daily_schedule: string | null
          description: string | null
          end_date: string | null
          event_type_id: string | null
          expected_revenue_cents: number | null
          format_id: string | null
          id: string
          instructor_id: string | null
          internal_notes: string | null
          is_published: boolean | null
          lead_source: string | null
          level_id: string | null
          location_id: string | null
          meeting_link: string | null
          price_cents: number | null
          registration_deadline: string | null
          seo_slug: string | null
          start_date: string
          status: string | null
          tags: string[] | null
          template_id: string | null
          time_zone: string | null
          title: string
          updated_by: string | null
          venue_details: string | null
        }
        Insert: {
          banner_image_url?: string | null
          capacity?: number | null
          category_id?: string | null
          course_code?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          daily_schedule?: string | null
          description?: string | null
          end_date?: string | null
          event_type_id?: string | null
          expected_revenue_cents?: number | null
          format_id?: string | null
          id?: string
          instructor_id?: string | null
          internal_notes?: string | null
          is_published?: boolean | null
          lead_source?: string | null
          level_id?: string | null
          location_id?: string | null
          meeting_link?: string | null
          price_cents?: number | null
          registration_deadline?: string | null
          seo_slug?: string | null
          start_date: string
          status?: string | null
          tags?: string[] | null
          template_id?: string | null
          time_zone?: string | null
          title: string
          updated_by?: string | null
          venue_details?: string | null
        }
        Update: {
          banner_image_url?: string | null
          capacity?: number | null
          category_id?: string | null
          course_code?: string | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          daily_schedule?: string | null
          description?: string | null
          end_date?: string | null
          event_type_id?: string | null
          expected_revenue_cents?: number | null
          format_id?: string | null
          id?: string
          instructor_id?: string | null
          internal_notes?: string | null
          is_published?: boolean | null
          lead_source?: string | null
          level_id?: string | null
          location_id?: string | null
          meeting_link?: string | null
          price_cents?: number | null
          registration_deadline?: string | null
          seo_slug?: string | null
          start_date?: string
          status?: string | null
          tags?: string[] | null
          template_id?: string | null
          time_zone?: string | null
          title?: string
          updated_by?: string | null
          venue_details?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "event_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_events_category_id"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "event_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_events_event_type_id"
            columns: ["event_type_id"]
            isOneToOne: false
            referencedRelation: "event_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_events_format_id"
            columns: ["format_id"]
            isOneToOne: false
            referencedRelation: "formats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_events_level_id"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          answers: Json | null
          completed_at: string | null
          created_at: string | null
          exam_id: string
          id: string
          passed: boolean | null
          score: number | null
          user_id: string
        }
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string | null
          exam_id: string
          id?: string
          passed?: boolean | null
          score?: number | null
          user_id: string
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string | null
          exam_id?: string
          id?: string
          passed?: boolean | null
          score?: number | null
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
          created_at: string | null
          description: string | null
          duration_minutes: number
          guide: string | null
          id: string
          pass_mark: number
          scenario: string | null
          seo_description: string | null
          seo_title: string | null
          shuffle: boolean
          slug: string
          status: string
          title: string
          total_questions: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          duration_minutes?: number
          guide?: string | null
          id?: string
          pass_mark?: number
          scenario?: string | null
          seo_description?: string | null
          seo_title?: string | null
          shuffle?: boolean
          slug: string
          status?: string
          title: string
          total_questions?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duration_minutes?: number
          guide?: string | null
          id?: string
          pass_mark?: number
          scenario?: string | null
          seo_description?: string | null
          seo_title?: string | null
          shuffle?: boolean
          slug?: string
          status?: string
          title?: string
          total_questions?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      features: {
        Row: {
          acceptance_criteria: string[] | null
          created_at: string
          created_by: string | null
          description: string | null
          epic_id: string | null
          id: string
          jira_issue_key: string | null
          position: number | null
          project_id: string | null
          status: string | null
          title: string
          updated_at: string
          updated_by: string | null
          user_value: string | null
        }
        Insert: {
          acceptance_criteria?: string[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          epic_id?: string | null
          id?: string
          jira_issue_key?: string | null
          position?: number | null
          project_id?: string | null
          status?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          user_value?: string | null
        }
        Update: {
          acceptance_criteria?: string[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          epic_id?: string | null
          id?: string
          jira_issue_key?: string | null
          position?: number | null
          project_id?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          user_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "features_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_features_epic"
            columns: ["epic_id"]
            isOneToOne: false
            referencedRelation: "epics"
            referencedColumns: ["id"]
          },
        ]
      }
      flow_game_saves: {
        Row: {
          created_at: string
          day: number | null
          id: string
          name: string
          phase: string | null
          round_number: number | null
          state: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          day?: number | null
          id?: string
          name: string
          phase?: string | null
          round_number?: number | null
          state: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          day?: number | null
          id?: string
          name?: string
          phase?: string | null
          round_number?: number | null
          state?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      formats: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      instructors: {
        Row: {
          bio: string | null
          created_by: string | null
          id: string
          name: string
          profile_image_url: string | null
          updated_by: string | null
        }
        Insert: {
          bio?: string | null
          created_by?: string | null
          id?: string
          name: string
          profile_image_url?: string | null
          updated_by?: string | null
        }
        Update: {
          bio?: string | null
          created_by?: string | null
          id?: string
          name?: string
          profile_image_url?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      isa_dimensions: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number | null
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      kb_feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          ip_address: string | null
          knowledge_item_id: string | null
          rating: number | null
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          knowledge_item_id?: string | null
          rating?: number | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          knowledge_item_id?: string | null
          rating?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_feedback_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_categories: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number | null
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      knowledge_edges: {
        Row: {
          created_at: string
          edge_type: string
          from_level: string | null
          id: string
          source_id: string
          target_id: string
          to_level: string | null
        }
        Insert: {
          created_at?: string
          edge_type: string
          from_level?: string | null
          id?: string
          source_id: string
          target_id: string
          to_level?: string | null
        }
        Update: {
          created_at?: string
          edge_type?: string
          from_level?: string | null
          id?: string
          source_id?: string
          target_id?: string
          to_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_edges_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_edges_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_categories: {
        Row: {
          category_id: string
          created_at: string
          is_primary: boolean | null
          knowledge_item_id: string
          rationale: string | null
        }
        Insert: {
          category_id: string
          created_at?: string
          is_primary?: boolean | null
          knowledge_item_id: string
          rationale?: string | null
        }
        Update: {
          category_id?: string
          created_at?: string
          is_primary?: boolean | null
          knowledge_item_id?: string
          rationale?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "knowledge_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_categories_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          knowledge_item_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          knowledge_item_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          knowledge_item_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_comments_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_decision_levels: {
        Row: {
          created_at: string
          decision_level_id: string
          is_primary: boolean | null
          knowledge_item_id: string
          rationale: string | null
        }
        Insert: {
          created_at?: string
          decision_level_id: string
          is_primary?: boolean | null
          knowledge_item_id: string
          rationale?: string | null
        }
        Update: {
          created_at?: string
          decision_level_id?: string
          is_primary?: boolean | null
          knowledge_item_id?: string
          rationale?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_decision_levels_decision_level_id_fkey"
            columns: ["decision_level_id"]
            isOneToOne: false
            referencedRelation: "decision_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_decision_levels_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_domains: {
        Row: {
          created_at: string
          domain_id: string
          is_primary: boolean | null
          knowledge_item_id: string
          rationale: string | null
        }
        Insert: {
          created_at?: string
          domain_id: string
          is_primary?: boolean | null
          knowledge_item_id: string
          rationale?: string | null
        }
        Update: {
          created_at?: string
          domain_id?: string
          is_primary?: boolean | null
          knowledge_item_id?: string
          rationale?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_domains_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "activity_domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_domains_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_isa_dimensions: {
        Row: {
          created_at: string
          is_primary: boolean | null
          isa_dimension_id: string
          knowledge_item_id: string
          rationale: string | null
        }
        Insert: {
          created_at?: string
          is_primary?: boolean | null
          isa_dimension_id: string
          knowledge_item_id: string
          rationale?: string | null
        }
        Update: {
          created_at?: string
          is_primary?: boolean | null
          isa_dimension_id?: string
          knowledge_item_id?: string
          rationale?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_isa_dimensions_isa_dimension_id_fkey"
            columns: ["isa_dimension_id"]
            isOneToOne: false
            referencedRelation: "isa_dimensions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_isa_dimensions_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_likes: {
        Row: {
          created_at: string
          id: string
          knowledge_item_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          knowledge_item_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          knowledge_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_likes_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_references: {
        Row: {
          created_at: string
          excerpt: string | null
          id: string
          knowledge_item_id: string
          notes: string | null
          page_reference: string | null
          position: number | null
          publication_id: string
          reference_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          excerpt?: string | null
          id?: string
          knowledge_item_id: string
          notes?: string | null
          page_reference?: string | null
          position?: number | null
          publication_id: string
          reference_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          excerpt?: string | null
          id?: string
          knowledge_item_id?: string
          notes?: string | null
          page_reference?: string | null
          position?: number | null
          publication_id?: string
          reference_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_references_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_references_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_relations: {
        Row: {
          created_at: string
          id: string
          knowledge_item_id: string
          related_knowledge_item_id: string
          relation_type: string | null
          strength: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          knowledge_item_id: string
          related_knowledge_item_id: string
          relation_type?: string | null
          strength?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          knowledge_item_id?: string
          related_knowledge_item_id?: string
          relation_type?: string | null
          strength?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_relations_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_relations_related_knowledge_item_id_fkey"
            columns: ["related_knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_relationships: {
        Row: {
          created_at: string
          id: string
          knowledge_item_id: string
          position: number | null
          related_item_id: string
          relationship_type: string
        }
        Insert: {
          created_at?: string
          id?: string
          knowledge_item_id: string
          position?: number | null
          related_item_id: string
          relationship_type?: string
        }
        Update: {
          created_at?: string
          id?: string
          knowledge_item_id?: string
          position?: number | null
          related_item_id?: string
          relationship_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_relationships_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_relationships_related_item_id_fkey"
            columns: ["related_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_steps: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          knowledge_item_id: string
          position: number
          step_number: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          knowledge_item_id: string
          position?: number
          step_number: number
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          knowledge_item_id?: string
          position?: number
          step_number?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_steps_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_tags: {
        Row: {
          knowledge_item_id: string
          tag_id: string
        }
        Insert: {
          knowledge_item_id: string
          tag_id: string
        }
        Update: {
          knowledge_item_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_item_tags_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "knowledge_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_item_templates: {
        Row: {
          created_at: string
          custom_config: Json | null
          display_order: number | null
          id: string
          knowledge_item_id: string
          media_asset_id: string | null
          template_id: string
        }
        Insert: {
          created_at?: string
          custom_config?: Json | null
          display_order?: number | null
          id?: string
          knowledge_item_id: string
          media_asset_id?: string | null
          template_id: string
        }
        Update: {
          created_at?: string
          custom_config?: Json | null
          display_order?: number | null
          id?: string
          knowledge_item_id?: string
          media_asset_id?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_knowledge_item_templates_media_asset"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_templates_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_item_templates_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "knowledge_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_items: {
        Row: {
          author: string | null
          avoid_when: string[] | null
          background: string | null
          category_id: string | null
          cell_key: string | null
          coaches_slug: string | null
          common_pitfalls: string[] | null
          components: Json
          counterparts: string[]
          created_at: string
          created_by: string | null
          decision_boundaries: string | null
          decisions_supported: string[] | null
          description: string | null
          domain_id: string | null
          emoji: string | null
          evidence_sources: string[] | null
          facet: string | null
          family: string | null
          governance_value: string | null
          has_ai_support: boolean | null
          horizon: string | null
          icon: string | null
          id: string
          inheritable: boolean
          inspect_adapt_signals: string[] | null
          is_featured: boolean | null
          is_published: boolean | null
          isa: string | null
          item_type: string | null
          key_terminology: Json | null
          kind: string | null
          ladder_order: number | null
          layer: string | null
          learning_value_summary: string | null
          level: string | null
          maturity_indicators: string[] | null
          name: string
          planning_focus_id: string | null
          primary_publication_id: string | null
          produces: string[]
          publication_year: number | null
          reference_url: string | null
          related_techniques: string[] | null
          rung: string | null
          shape: string | null
          slug: string
          source: string | null
          techniques: string[]
          typical_output: string | null
          updated_at: string
          updated_by: string | null
          use_this_when: string[] | null
          view_count: number | null
          what_good_looks_like: string[] | null
          why_it_exists: string | null
        }
        Insert: {
          author?: string | null
          avoid_when?: string[] | null
          background?: string | null
          category_id?: string | null
          cell_key?: string | null
          coaches_slug?: string | null
          common_pitfalls?: string[] | null
          components?: Json
          counterparts?: string[]
          created_at?: string
          created_by?: string | null
          decision_boundaries?: string | null
          decisions_supported?: string[] | null
          description?: string | null
          domain_id?: string | null
          emoji?: string | null
          evidence_sources?: string[] | null
          facet?: string | null
          family?: string | null
          governance_value?: string | null
          has_ai_support?: boolean | null
          horizon?: string | null
          icon?: string | null
          id?: string
          inheritable?: boolean
          inspect_adapt_signals?: string[] | null
          is_featured?: boolean | null
          is_published?: boolean | null
          isa?: string | null
          item_type?: string | null
          key_terminology?: Json | null
          kind?: string | null
          ladder_order?: number | null
          layer?: string | null
          learning_value_summary?: string | null
          level?: string | null
          maturity_indicators?: string[] | null
          name: string
          planning_focus_id?: string | null
          primary_publication_id?: string | null
          produces?: string[]
          publication_year?: number | null
          reference_url?: string | null
          related_techniques?: string[] | null
          rung?: string | null
          shape?: string | null
          slug: string
          source?: string | null
          techniques?: string[]
          typical_output?: string | null
          updated_at?: string
          updated_by?: string | null
          use_this_when?: string[] | null
          view_count?: number | null
          what_good_looks_like?: string[] | null
          why_it_exists?: string | null
        }
        Update: {
          author?: string | null
          avoid_when?: string[] | null
          background?: string | null
          category_id?: string | null
          cell_key?: string | null
          coaches_slug?: string | null
          common_pitfalls?: string[] | null
          components?: Json
          counterparts?: string[]
          created_at?: string
          created_by?: string | null
          decision_boundaries?: string | null
          decisions_supported?: string[] | null
          description?: string | null
          domain_id?: string | null
          emoji?: string | null
          evidence_sources?: string[] | null
          facet?: string | null
          family?: string | null
          governance_value?: string | null
          has_ai_support?: boolean | null
          horizon?: string | null
          icon?: string | null
          id?: string
          inheritable?: boolean
          inspect_adapt_signals?: string[] | null
          is_featured?: boolean | null
          is_published?: boolean | null
          isa?: string | null
          item_type?: string | null
          key_terminology?: Json | null
          kind?: string | null
          ladder_order?: number | null
          layer?: string | null
          learning_value_summary?: string | null
          level?: string | null
          maturity_indicators?: string[] | null
          name?: string
          planning_focus_id?: string | null
          primary_publication_id?: string | null
          produces?: string[]
          publication_year?: number | null
          reference_url?: string | null
          related_techniques?: string[] | null
          rung?: string | null
          shape?: string | null
          slug?: string
          source?: string | null
          techniques?: string[]
          typical_output?: string | null
          updated_at?: string
          updated_by?: string | null
          use_this_when?: string[] | null
          view_count?: number | null
          what_good_looks_like?: string[] | null
          why_it_exists?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "knowledge_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "activity_domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_planning_focus_id_fkey"
            columns: ["planning_focus_id"]
            isOneToOne: false
            referencedRelation: "planning_focuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_primary_publication_id_fkey"
            columns: ["primary_publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_items_media: {
        Row: {
          created_at: string
          knowledge_item_id: string
          media_asset_id: string
          position: number
        }
        Insert: {
          created_at?: string
          knowledge_item_id: string
          media_asset_id: string
          position?: number
        }
        Update: {
          created_at?: string
          knowledge_item_id?: string
          media_asset_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_media_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_media_media_asset_id_fkey"
            columns: ["media_asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_media: {
        Row: {
          created_at: string
          description: string | null
          id: string
          knowledge_item_id: string
          position: number
          thumbnail_url: string | null
          title: string | null
          type: string
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          knowledge_item_id: string
          position?: number
          thumbnail_url?: string | null
          title?: string | null
          type: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          knowledge_item_id?: string
          position?: number
          thumbnail_url?: string | null
          title?: string | null
          type?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_media_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          usage_count: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          usage_count?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      knowledge_templates: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_public: boolean | null
          pdf_file_size: number | null
          pdf_filename: string | null
          pdf_page_count: number | null
          pdf_url: string | null
          tags: string[] | null
          template_type: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          updated_by: string | null
          usage_count: number | null
          version: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          pdf_file_size?: number | null
          pdf_filename?: string | null
          pdf_page_count?: number | null
          pdf_url?: string | null
          tags?: string[] | null
          template_type?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          usage_count?: number | null
          version?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          pdf_file_size?: number | null
          pdf_filename?: string | null
          pdf_page_count?: number | null
          pdf_url?: string | null
          tags?: string[] | null
          template_type?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          usage_count?: number | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_templates_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_use_cases: {
        Row: {
          case_type: string
          created_at: string
          created_by: string | null
          how: string | null
          how_much: string | null
          id: string
          knowledge_item_id: string
          summary: string | null
          title: string | null
          updated_at: string
          updated_by: string | null
          what: string | null
          when_used: string | null
          where_used: string | null
          who: string | null
          why: string | null
        }
        Insert: {
          case_type: string
          created_at?: string
          created_by?: string | null
          how?: string | null
          how_much?: string | null
          id?: string
          knowledge_item_id: string
          summary?: string | null
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          what?: string | null
          when_used?: string | null
          where_used?: string | null
          who?: string | null
          why?: string | null
        }
        Update: {
          case_type?: string
          created_at?: string
          created_by?: string | null
          how?: string | null
          how_much?: string | null
          id?: string
          knowledge_item_id?: string
          summary?: string | null
          title?: string | null
          updated_at?: string
          updated_by?: string | null
          what?: string | null
          when_used?: string | null
          where_used?: string | null
          who?: string | null
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_use_cases_knowledge_item_id_fkey"
            columns: ["knowledge_item_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          chapter_ref: string | null
          duration: string
          id: string
          module_id: string | null
          notes_html: string | null
          position: number
          title: string
          type: string
          video_url: string | null
        }
        Insert: {
          chapter_ref?: string | null
          duration: string
          id?: string
          module_id?: string | null
          notes_html?: string | null
          position: number
          title: string
          type: string
          video_url?: string | null
        }
        Update: {
          chapter_ref?: string | null
          duration?: string
          id?: string
          module_id?: string | null
          notes_html?: string | null
          position?: number
          title?: string
          type?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      levels: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          address: string | null
          created_by: string | null
          id: string
          name: string
          updated_by: string | null
          virtual_url: string | null
        }
        Insert: {
          address?: string | null
          created_by?: string | null
          id?: string
          name: string
          updated_by?: string | null
          virtual_url?: string | null
        }
        Update: {
          address?: string | null
          created_by?: string | null
          id?: string
          name?: string
          updated_by?: string | null
          virtual_url?: string | null
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          file_size: number | null
          file_type: string | null
          id: string
          is_public: boolean | null
          is_template: boolean | null
          original_filename: string | null
          template_category: string | null
          template_version: string | null
          thumbnail_url: string | null
          title: string | null
          type: string
          updated_at: string
          updated_by: string | null
          url: string
          usage_count: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_public?: boolean | null
          is_template?: boolean | null
          original_filename?: string | null
          template_category?: string | null
          template_version?: string | null
          thumbnail_url?: string | null
          title?: string | null
          type: string
          updated_at?: string
          updated_by?: string | null
          url: string
          usage_count?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_public?: boolean | null
          is_template?: boolean | null
          original_filename?: string | null
          template_category?: string | null
          template_version?: string | null
          thumbnail_url?: string | null
          title?: string | null
          type?: string
          updated_at?: string
          updated_by?: string | null
          url?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      modules: {
        Row: {
          course_id: string | null
          id: string
          position: number
          title: string
        }
        Insert: {
          course_id?: string | null
          id?: string
          position: number
          title: string
        }
        Update: {
          course_id?: string | null
          id?: string
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      page_style_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_builtin: boolean | null
          name: string
          styles: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_builtin?: boolean | null
          name: string
          styles?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_builtin?: boolean | null
          name?: string
          styles?: Json
          updated_at?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_published: boolean | null
          show_in_main_menu: boolean | null
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          show_in_main_menu?: boolean | null
          slug: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          show_in_main_menu?: boolean | null
          slug?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      pattern_builder_feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: string
          run_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: string
          run_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: string
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pattern_builder_feedback_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "pattern_builder_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      pattern_builder_runs: {
        Row: {
          assessment: Json
          created_at: string
          id: string
          primary_horizon: string | null
          result: Json
          scenario: string
          user_id: string | null
          was_revised: boolean
        }
        Insert: {
          assessment?: Json
          created_at?: string
          id?: string
          primary_horizon?: string | null
          result?: Json
          scenario: string
          user_id?: string | null
          was_revised?: boolean
        }
        Update: {
          assessment?: Json
          created_at?: string
          id?: string
          primary_horizon?: string | null
          result?: Json
          scenario?: string
          user_id?: string | null
          was_revised?: boolean
        }
        Relationships: []
      }
      planning_focuses: {
        Row: {
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number | null
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      postgres_logs: {
        Row: {
          created_at: string | null
          error_severity: string | null
          event_message: string | null
          id: string
          identifier: string | null
          metadata: Json | null
          timestamp: string
        }
        Insert: {
          created_at?: string | null
          error_severity?: string | null
          event_message?: string | null
          id?: string
          identifier?: string | null
          metadata?: Json | null
          timestamp?: string
        }
        Update: {
          created_at?: string | null
          error_severity?: string | null
          event_message?: string | null
          id?: string
          identifier?: string | null
          metadata?: Json | null
          timestamp?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          name: string
          slug: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          role: string
          username: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          role?: string
          username?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string
          username?: string | null
        }
        Relationships: []
      }
      project_artifact_links: {
        Row: {
          created_at: string
          created_by: string | null
          from_id: string
          from_type: string
          id: string
          link_kind: string
          project_id: string
          to_id: string
          to_type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          from_id: string
          from_type: string
          id?: string
          link_kind: string
          project_id: string
          to_id: string
          to_type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          from_id?: string
          from_type?: string
          id?: string
          link_kind?: string
          project_id?: string
          to_id?: string
          to_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_artifact_links_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_artifacts: {
        Row: {
          artifact_type: string
          created_at: string
          created_by: string | null
          data: Json
          description: string | null
          display_order: number | null
          id: string
          name: string
          project_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          artifact_type: string
          created_at?: string
          created_by?: string | null
          data?: Json
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          project_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          artifact_type?: string
          created_at?: string
          created_by?: string | null
          data?: Json
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          project_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_artifacts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          color_theme: string | null
          created_at: string
          created_by: string
          description: string | null
          id: string
          intent_statement: string | null
          is_archived: boolean | null
          kind: string
          name: string
          prioritisation_scheme: string | null
          updated_at: string
        }
        Insert: {
          color_theme?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          intent_statement?: string | null
          is_archived?: boolean | null
          kind?: string
          name: string
          prioritisation_scheme?: string | null
          updated_at?: string
        }
        Update: {
          color_theme?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          intent_statement?: string | null
          is_archived?: boolean | null
          kind?: string
          name?: string
          prioritisation_scheme?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      publication_authors: {
        Row: {
          author_id: string
          author_order: number | null
          publication_id: string
          role: string | null
        }
        Insert: {
          author_id: string
          author_order?: number | null
          publication_id: string
          role?: string | null
        }
        Update: {
          author_id?: string
          author_order?: number | null
          publication_id?: string
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publication_authors_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_authors_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
        ]
      }
      publications: {
        Row: {
          abstract: string | null
          created_at: string
          created_by: string | null
          doi: string | null
          id: string
          isbn: string | null
          issue: string | null
          journal: string | null
          keywords: string[] | null
          pages: string | null
          publication_type: string
          publication_year: number | null
          publisher: string | null
          title: string
          updated_at: string
          updated_by: string | null
          url: string | null
          volume: string | null
        }
        Insert: {
          abstract?: string | null
          created_at?: string
          created_by?: string | null
          doi?: string | null
          id?: string
          isbn?: string | null
          issue?: string | null
          journal?: string | null
          keywords?: string[] | null
          pages?: string | null
          publication_type: string
          publication_year?: number | null
          publisher?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          url?: string | null
          volume?: string | null
        }
        Update: {
          abstract?: string | null
          created_at?: string
          created_by?: string | null
          doi?: string | null
          id?: string
          isbn?: string | null
          issue?: string | null
          journal?: string | null
          keywords?: string[] | null
          pages?: string | null
          publication_type?: string
          publication_year?: number | null
          publisher?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          url?: string | null
          volume?: string | null
        }
        Relationships: []
      }
      questions: {
        Row: {
          area: string
          correct_answer: string
          created_at: string | null
          exam_id: string
          id: string
          item_type: string | null
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          option_e: string
          option_f: string
          option_g: string
          option_h: string
          part: string | null
          part_instruction: string | null
          question_number: number | null
          question_text: string
          reference: string | null
          sort_order: number | null
          status: string
          updated_at: string | null
        }
        Insert: {
          area: string
          correct_answer: string
          created_at?: string | null
          exam_id: string
          id?: string
          item_type?: string | null
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          option_e?: string
          option_f?: string
          option_g?: string
          option_h?: string
          part?: string | null
          part_instruction?: string | null
          question_number?: number | null
          question_text: string
          reference?: string | null
          sort_order?: number | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          area?: string
          correct_answer?: string
          created_at?: string | null
          exam_id?: string
          id?: string
          item_type?: string | null
          option_a?: string
          option_b?: string
          option_c?: string
          option_d?: string
          option_e?: string
          option_f?: string
          option_g?: string
          option_h?: string
          part?: string | null
          part_instruction?: string | null
          question_number?: number | null
          question_text?: string
          reference?: string | null
          sort_order?: number | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_book_notes: {
        Row: {
          book_id: string
          owned_format: string | null
          source_note: string | null
          updated_at: string
        }
        Insert: {
          book_id: string
          owned_format?: string | null
          source_note?: string | null
          updated_at?: string
        }
        Update: {
          book_id?: string
          owned_format?: string | null
          source_note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_book_notes_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: true
            referencedRelation: "reading_books"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_books: {
        Row: {
          amazon_url: string | null
          asin: string | null
          author: string
          blurb: string | null
          category_id: string
          cover_source: string | null
          cover_url: string | null
          created_at: string
          id: string
          is_featured: boolean
          is_visible: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          amazon_url?: string | null
          asin?: string | null
          author?: string
          blurb?: string | null
          category_id: string
          cover_source?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean
          is_visible?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          amazon_url?: string | null
          asin?: string | null
          author?: string
          blurb?: string | null
          category_id?: string
          cover_source?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean
          is_visible?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_books_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "reading_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_visible: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_visible?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_visible?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      search_analytics: {
        Row: {
          clicked_technique_id: string | null
          created_at: string
          id: string
          ip_address: string | null
          query: string
          results_count: number
          search_filters: Json | null
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          clicked_technique_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          query: string
          results_count?: number
          search_filters?: Json | null
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          clicked_technique_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          query?: string
          results_count?: number
          search_filters?: Json | null
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          amazon_associate_tag: string | null
          company_description: string | null
          company_name: string | null
          contact_email: string | null
          contact_location: string | null
          contact_phone: string | null
          copyright_text: string | null
          created_at: string | null
          id: string
          quick_links: Json | null
          show_about: boolean | null
          show_admin_routes: boolean | null
          show_ai_tools: boolean | null
          show_blog: boolean | null
          show_coaching: boolean | null
          show_contact: boolean | null
          show_dashboard: boolean | null
          show_dynamic_pages: boolean | null
          show_events: boolean | null
          show_bookings: boolean | null
          show_exams: boolean | null
          show_flow_game: boolean | null
          show_knowledge: boolean | null
          show_protected_projects: boolean | null
          show_recommendations: boolean | null
          show_resources: boolean | null
          show_reading_list: boolean | null
          show_mind_maps: boolean | null
          show_coaching_studio: boolean | null
          show_scrum_game: boolean | null
          show_testimonial_company: boolean | null
          show_testimonial_first_name_only: boolean | null
          show_testimonial_name: boolean | null
          show_testimonial_rating_header: boolean | null
          show_testimonials: boolean | null
          show_zoo_game: boolean | null
          social_facebook: string | null
          social_github: string | null
          social_linkedin: string | null
          social_twitter: string | null
          social_youtube: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          amazon_associate_tag?: string | null
          company_description?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_location?: string | null
          contact_phone?: string | null
          copyright_text?: string | null
          created_at?: string | null
          id?: string
          quick_links?: Json | null
          show_about?: boolean | null
          show_admin_routes?: boolean | null
          show_ai_tools?: boolean | null
          show_blog?: boolean | null
          show_coaching?: boolean | null
          show_contact?: boolean | null
          show_dashboard?: boolean | null
          show_dynamic_pages?: boolean | null
          show_events?: boolean | null
          show_bookings?: boolean | null
          show_exams?: boolean | null
          show_flow_game?: boolean | null
          show_knowledge?: boolean | null
          show_protected_projects?: boolean | null
          show_recommendations?: boolean | null
          show_resources?: boolean | null
          show_reading_list?: boolean | null
          show_mind_maps?: boolean | null
          show_coaching_studio?: boolean | null
          show_scrum_game?: boolean | null
          show_testimonial_company?: boolean | null
          show_testimonial_first_name_only?: boolean | null
          show_testimonial_name?: boolean | null
          show_testimonial_rating_header?: boolean | null
          show_testimonials?: boolean | null
          show_zoo_game?: boolean | null
          social_facebook?: string | null
          social_github?: string | null
          social_linkedin?: string | null
          social_twitter?: string | null
          social_youtube?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          amazon_associate_tag?: string | null
          company_description?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_location?: string | null
          contact_phone?: string | null
          copyright_text?: string | null
          created_at?: string | null
          id?: string
          quick_links?: Json | null
          show_about?: boolean | null
          show_admin_routes?: boolean | null
          show_ai_tools?: boolean | null
          show_blog?: boolean | null
          show_coaching?: boolean | null
          show_contact?: boolean | null
          show_dashboard?: boolean | null
          show_dynamic_pages?: boolean | null
          show_events?: boolean | null
          show_bookings?: boolean | null
          show_exams?: boolean | null
          show_flow_game?: boolean | null
          show_knowledge?: boolean | null
          show_protected_projects?: boolean | null
          show_recommendations?: boolean | null
          show_resources?: boolean | null
          show_reading_list?: boolean | null
          show_mind_maps?: boolean | null
          show_coaching_studio?: boolean | null
          show_scrum_game?: boolean | null
          show_testimonial_company?: boolean | null
          show_testimonial_first_name_only?: boolean | null
          show_testimonial_name?: boolean | null
          show_testimonial_rating_header?: boolean | null
          show_testimonials?: boolean | null
          show_zoo_game?: boolean | null
          social_facebook?: string | null
          social_github?: string | null
          social_linkedin?: string | null
          social_twitter?: string | null
          social_youtube?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      staging_data: {
        Row: {
          created_at: string
          id: string
          import_id: string
          mapped_data: Json | null
          processed_at: string | null
          processing_errors: Json | null
          processing_status: string
          raw_data: Json
          row_number: number
          target_record_id: string | null
          validation_errors: Json | null
          validation_status: string
        }
        Insert: {
          created_at?: string
          id?: string
          import_id: string
          mapped_data?: Json | null
          processed_at?: string | null
          processing_errors?: Json | null
          processing_status?: string
          raw_data?: Json
          row_number: number
          target_record_id?: string | null
          validation_errors?: Json | null
          validation_status?: string
        }
        Update: {
          created_at?: string
          id?: string
          import_id?: string
          mapped_data?: Json | null
          processed_at?: string | null
          processing_errors?: Json | null
          processing_status?: string
          raw_data?: Json
          row_number?: number
          target_record_id?: string | null
          validation_errors?: Json | null
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "staging_data_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "data_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      story_relationships: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          relationship_type: string
          source_story_id: string
          target_story_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          relationship_type: string
          source_story_id: string
          target_story_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          relationship_type?: string
          source_story_id?: string
          target_story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_story_relationships_source"
            columns: ["source_story_id"]
            isOneToOne: false
            referencedRelation: "user_stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_story_relationships_target"
            columns: ["target_story_id"]
            isOneToOne: false
            referencedRelation: "user_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      technique_comments: {
        Row: {
          content: string
          created_at: string
          downvotes: number | null
          id: string
          is_approved: boolean | null
          parent_comment_id: string | null
          technique_id: string
          updated_at: string
          upvotes: number | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          downvotes?: number | null
          id?: string
          is_approved?: boolean | null
          parent_comment_id?: string | null
          technique_id: string
          updated_at?: string
          upvotes?: number | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          downvotes?: number | null
          id?: string
          is_approved?: boolean | null
          parent_comment_id?: string | null
          technique_id?: string
          updated_at?: string
          upvotes?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "technique_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "technique_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technique_comments_technique_id_fkey"
            columns: ["technique_id"]
            isOneToOne: false
            referencedRelation: "knowledge_items"
            referencedColumns: ["id"]
          },
        ]
      }
      template_assets: {
        Row: {
          created_at: string | null
          created_by: string | null
          file_size: number | null
          id: string
          metadata: Json | null
          original_filename: string | null
          storage_path: string
          template_id: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          file_size?: number | null
          id?: string
          metadata?: Json | null
          original_filename?: string | null
          storage_path: string
          template_id?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          file_size?: number | null
          id?: string
          metadata?: Json | null
          original_filename?: string | null
          storage_path?: string
          template_id?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "template_assets_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "knowledge_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      template_usage: {
        Row: {
          created_at: string
          exported_format: string | null
          id: string
          session_data: Json | null
          template_id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          exported_format?: string | null
          id?: string
          session_data?: Json | null
          template_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          exported_format?: string | null
          id?: string
          session_data?: Json | null
          template_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "template_usage_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "knowledge_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      template_versions: {
        Row: {
          canvas_config: Json | null
          change_summary: string | null
          config: Json
          created_at: string | null
          created_by: string | null
          id: string
          template_id: string | null
          version_number: number
        }
        Insert: {
          canvas_config?: Json | null
          change_summary?: string | null
          config: Json
          created_at?: string | null
          created_by?: string | null
          id?: string
          template_id?: string | null
          version_number: number
        }
        Update: {
          canvas_config?: Json | null
          change_summary?: string | null
          config?: Json
          created_at?: string | null
          created_by?: string | null
          id?: string
          template_id?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "template_versions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "knowledge_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_bookmarks: {
        Row: {
          created_at: string
          id: string
          technique_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          technique_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          technique_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_contributed_examples: {
        Row: {
          company_size: string | null
          context: string | null
          created_at: string
          description: string
          id: string
          industry: string | null
          outcome: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          submitted_by: string
          technique_id: string
          title: string
          updated_at: string
        }
        Insert: {
          company_size?: string | null
          context?: string | null
          created_at?: string
          description: string
          id?: string
          industry?: string | null
          outcome?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_by: string
          technique_id: string
          title: string
          updated_at?: string
        }
        Update: {
          company_size?: string | null
          context?: string | null
          created_at?: string
          description?: string
          id?: string
          industry?: string | null
          outcome?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_by?: string
          technique_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_learning_path_progress: {
        Row: {
          completed_at: string | null
          completion_percentage: number | null
          created_at: string
          current_step_id: string | null
          id: string
          path_id: string
          started_at: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          completion_percentage?: number | null
          created_at?: string
          current_step_id?: string | null
          id?: string
          path_id: string
          started_at?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completion_percentage?: number | null
          created_at?: string
          current_step_id?: string | null
          id?: string
          path_id?: string
          started_at?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string
          display_preferences: Json | null
          id: string
          notification_settings: Json | null
          preferred_categories: string[] | null
          preferred_difficulty_levels: string[] | null
          preferred_tags: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_preferences?: Json | null
          id?: string
          notification_settings?: Json | null
          preferred_categories?: string[] | null
          preferred_difficulty_levels?: string[] | null
          preferred_tags?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_preferences?: Json | null
          id?: string
          notification_settings?: Json | null
          preferred_categories?: string[] | null
          preferred_difficulty_levels?: string[] | null
          preferred_tags?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_progress: {
        Row: {
          completed_at: string | null
          id: string
          lesson_id: string | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          id?: string
          lesson_id?: string | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          id?: string
          lesson_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reading_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          started_at: string | null
          status: string
          technique_id: string
          time_spent_seconds: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          started_at?: string | null
          status?: string
          technique_id: string
          time_spent_seconds?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          started_at?: string | null
          status?: string
          technique_id?: string
          time_spent_seconds?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_reputation: {
        Row: {
          admin_warnings: number
          created_at: string
          id: string
          last_comment_at: string | null
          reports_dismissed: number
          reports_received: number
          total_comments: number
          trust_level: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_warnings?: number
          created_at?: string
          id?: string
          last_comment_at?: string | null
          reports_dismissed?: number
          reports_received?: number
          total_comments?: number
          trust_level?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_warnings?: number
          created_at?: string
          id?: string
          last_comment_at?: string | null
          reports_dismissed?: number
          reports_received?: number
          total_comments?: number
          trust_level?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stories: {
        Row: {
          acceptance_criteria: string[] | null
          assumptions_risks: string | null
          business_value: string | null
          confidence_level: number | null
          created_at: string
          created_by: string | null
          customer_journey_stage: string | null
          definition_of_done: Json | null
          definition_of_ready: Json | null
          dependencies: string[] | null
          description: string | null
          design_notes: string | null
          epic_id: string | null
          evidence_links: string[] | null
          feature_id: string | null
          id: string
          impact_effort_matrix: Json | null
          issue_type: string | null
          jira_issue_key: string | null
          non_functional_requirements: string[] | null
          parent_story_id: string | null
          position: number | null
          priority: string | null
          problem_statement: string | null
          project_id: string | null
          sprint: string | null
          status: string | null
          story_points: number | null
          story_type: string | null
          tags: string[] | null
          technical_notes: string | null
          title: string
          ui_mockup_url: string | null
          updated_at: string
          updated_by: string | null
          user_persona: string | null
        }
        Insert: {
          acceptance_criteria?: string[] | null
          assumptions_risks?: string | null
          business_value?: string | null
          confidence_level?: number | null
          created_at?: string
          created_by?: string | null
          customer_journey_stage?: string | null
          definition_of_done?: Json | null
          definition_of_ready?: Json | null
          dependencies?: string[] | null
          description?: string | null
          design_notes?: string | null
          epic_id?: string | null
          evidence_links?: string[] | null
          feature_id?: string | null
          id?: string
          impact_effort_matrix?: Json | null
          issue_type?: string | null
          jira_issue_key?: string | null
          non_functional_requirements?: string[] | null
          parent_story_id?: string | null
          position?: number | null
          priority?: string | null
          problem_statement?: string | null
          project_id?: string | null
          sprint?: string | null
          status?: string | null
          story_points?: number | null
          story_type?: string | null
          tags?: string[] | null
          technical_notes?: string | null
          title: string
          ui_mockup_url?: string | null
          updated_at?: string
          updated_by?: string | null
          user_persona?: string | null
        }
        Update: {
          acceptance_criteria?: string[] | null
          assumptions_risks?: string | null
          business_value?: string | null
          confidence_level?: number | null
          created_at?: string
          created_by?: string | null
          customer_journey_stage?: string | null
          definition_of_done?: Json | null
          definition_of_ready?: Json | null
          dependencies?: string[] | null
          description?: string | null
          design_notes?: string | null
          epic_id?: string | null
          evidence_links?: string[] | null
          feature_id?: string | null
          id?: string
          impact_effort_matrix?: Json | null
          issue_type?: string | null
          jira_issue_key?: string | null
          non_functional_requirements?: string[] | null
          parent_story_id?: string | null
          position?: number | null
          priority?: string | null
          problem_statement?: string | null
          project_id?: string | null
          sprint?: string | null
          status?: string | null
          story_points?: number | null
          story_type?: string | null
          tags?: string[] | null
          technical_notes?: string | null
          title?: string
          ui_mockup_url?: string | null
          updated_at?: string
          updated_by?: string | null
          user_persona?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_stories_epic"
            columns: ["epic_id"]
            isOneToOne: false
            referencedRelation: "epics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_user_stories_feature"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_stories_parent_story_id_fkey"
            columns: ["parent_story_id"]
            isOneToOne: false
            referencedRelation: "user_stories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_stories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_copy: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      zoo_game_saves: {
        Row: {
          created_at: string
          id: string
          name: string
          phase: string | null
          sprint_number: number | null
          state: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          phase?: string | null
          sprint_number?: number | null
          state: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phase?: string | null
          sprint_number?: number | null
          state?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      zoo_game_seats: {
        Row: {
          claimed_at: string | null
          game_id: string
          id: string
          is_ai: boolean
          participant_id: string | null
          seat: string
          seat_no: number
        }
        Insert: {
          claimed_at?: string | null
          game_id: string
          id?: string
          is_ai?: boolean
          participant_id?: string | null
          seat: string
          seat_no?: number
        }
        Update: {
          claimed_at?: string | null
          game_id?: string
          id?: string
          is_ai?: boolean
          participant_id?: string | null
          seat?: string
          seat_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_game_seats_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "zoo_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zoo_game_seats_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "zoo_session_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_games: {
        Row: {
          ended_at: string | null
          id: string
          seed: number
          seq: number
          session_id: string
          started_at: string
          state: Json
          status: string
          theme: string
          version: number
        }
        Insert: {
          ended_at?: string | null
          id?: string
          seed: number
          seq: number
          session_id: string
          started_at?: string
          state: Json
          status?: string
          theme?: string
          version?: number
        }
        Update: {
          ended_at?: string | null
          id?: string
          seed?: number
          seq?: number
          session_id?: string
          started_at?: string
          state?: Json
          status?: string
          theme?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "zoo_games_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "zoo_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_session_participants: {
        Row: {
          can_facilitate: boolean
          display_name: string
          id: string
          joined_at: string
          last_seen_at: string
          role: string
          session_id: string
          user_id: string
        }
        Insert: {
          can_facilitate?: boolean
          display_name: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          role?: string
          session_id: string
          user_id: string
        }
        Update: {
          can_facilitate?: boolean
          display_name?: string
          id?: string
          joined_at?: string
          last_seen_at?: string
          role?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoo_session_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "zoo_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      zoo_sessions: {
        Row: {
          created_at: string
          event_id: string | null
          host_user_id: string
          id: string
          join_code: string
          name: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          event_id?: string | null
          host_user_id: string
          id?: string
          join_code: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          host_user_id?: string
          id?: string
          join_code?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "zoo_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_play_zoo_session: { Args: { _session_id: string }; Returns: boolean }
      check_ai_rate_limit: {
        Args: {
          p_endpoint: string
          p_max_requests?: number
          p_user_id: string
          p_window_minutes?: number
        }
        Returns: boolean
      }
      check_anonymous_ai_rate_limit: {
        Args: {
          p_endpoint: string
          p_ip_address: string
          p_max_requests?: number
          p_window_hours?: number
        }
        Returns: boolean
      }
      cleanup_old_anonymous_usage: { Args: never; Returns: undefined }
      create_knowledge_slug: { Args: { input_text: string }; Returns: string }
      get_next_template_version: {
        Args: { template_title: string }
        Returns: string
      }
      get_popular_searches: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          query: string
          search_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_blog_view_count: {
        Args: { post_id: string }
        Returns: undefined
      }
      increment_knowledge_item_view_count: {
        Args: { item_id: string }
        Returns: undefined
      }
      increment_template_usage_count: {
        Args: { asset_uuid: string }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      is_zoo_session_member: { Args: { _session_id: string }; Returns: boolean }
      join_zoo_session: {
        Args: { _display_name: string; _join_code: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      booking_status: "pending" | "confirmed" | "cancelled"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      booking_status: ["pending", "confirmed", "cancelled"],
    },
  },
} as const
