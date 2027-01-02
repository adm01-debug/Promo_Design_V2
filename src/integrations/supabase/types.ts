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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      ai_usage_log: {
        Row: {
          cost_estimate: number | null
          created_at: string
          feature_name: string
          id: string
          metadata: Json | null
          model_name: string
          organization_id: string | null
          tokens_in: number | null
          tokens_out: number | null
          user_id: string | null
        }
        Insert: {
          cost_estimate?: number | null
          created_at?: string
          feature_name: string
          id?: string
          metadata?: Json | null
          model_name: string
          organization_id?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          user_id?: string | null
        }
        Update: {
          cost_estimate?: number | null
          created_at?: string
          feature_name?: string
          id?: string
          metadata?: Json | null
          model_name?: string
          organization_id?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_tokens: {
        Row: {
          client_name: string | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decision_note: string | null
          expires_at: string
          id: string
          mockup_id: string
          organization_id: string | null
          status: string
          token: string
        }
        Insert: {
          client_name?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decision_note?: string | null
          expires_at: string
          id?: string
          mockup_id: string
          organization_id?: string | null
          status?: string
          token: string
        }
        Update: {
          client_name?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decision_note?: string | null
          expires_at?: string
          id?: string
          mockup_id?: string
          organization_id?: string | null
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_tokens_mockup_id_fkey"
            columns: ["mockup_id"]
            isOneToOne: false
            referencedRelation: "mockup_drafts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_tokens_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_type: Database["public"]["Enums"]["asset_type"]
          client_id: string | null
          created_at: string
          created_by: string
          description: string | null
          dominant_colors: string[] | null
          file_path: string
          file_size: number | null
          height: number | null
          id: string
          is_archived: boolean
          last_modified_by: string | null
          lock_version: number
          metadata: Json | null
          mime_type: string | null
          name: string
          ocr_status: string
          ocr_text: string | null
          organization_id: string
          parent_asset_id: string | null
          tags: string[] | null
          thumbnail_path: string | null
          updated_at: string
          version: number
          width: number | null
        }
        Insert: {
          asset_type?: Database["public"]["Enums"]["asset_type"]
          client_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          dominant_colors?: string[] | null
          file_path: string
          file_size?: number | null
          height?: number | null
          id?: string
          is_archived?: boolean
          last_modified_by?: string | null
          lock_version?: number
          metadata?: Json | null
          mime_type?: string | null
          name: string
          ocr_status?: string
          ocr_text?: string | null
          organization_id: string
          parent_asset_id?: string | null
          tags?: string[] | null
          thumbnail_path?: string | null
          updated_at?: string
          version?: number
          width?: number | null
        }
        Update: {
          asset_type?: Database["public"]["Enums"]["asset_type"]
          client_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          dominant_colors?: string[] | null
          file_path?: string
          file_size?: number | null
          height?: number | null
          id?: string
          is_archived?: boolean
          last_modified_by?: string | null
          lock_version?: number
          metadata?: Json | null
          mime_type?: string | null
          name?: string
          ocr_status?: string
          ocr_text?: string | null
          organization_id?: string
          parent_asset_id?: string | null
          tags?: string[] | null
          thumbnail_path?: string | null
          updated_at?: string
          version?: number
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_parent_asset_id_fkey"
            columns: ["parent_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_alert_rules: {
        Row: {
          actions: string[]
          advanced_conditions: Json
          created_at: string
          id: string
          is_active: boolean
          name: string
          organization_id: string
          recipient_user_ids: string[]
          recipients_mode: string
          table_names: string[]
          target_user_id: string | null
          updated_at: string
          user_id: string
          value_key: string | null
          value_query: string | null
        }
        Insert: {
          actions?: string[]
          advanced_conditions?: Json
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          recipient_user_ids?: string[]
          recipients_mode?: string
          table_names?: string[]
          target_user_id?: string | null
          updated_at?: string
          user_id: string
          value_key?: string | null
          value_query?: string | null
        }
        Update: {
          actions?: string[]
          advanced_conditions?: Json
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          recipient_user_ids?: string[]
          recipients_mode?: string
          table_names?: string[]
          target_user_id?: string | null
          updated_at?: string
          user_id?: string
          value_key?: string | null
          value_query?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_alert_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_default: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m06: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m07: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m08: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m09: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m10: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m11: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2026m12: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2027m01: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log_y2027m02: {
        Row: {
          action: string
          changed_fields: Json | null
          created_at: string
          id: string
          ip_address: string | null
          new_values: Json | null
          old_values: Json | null
          organization_id: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          new_values?: Json | null
          old_values?: Json | null
          organization_id?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_saved_views: {
        Row: {
          created_at: string
          filters: Json
          id: string
          name: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          filters?: Json
          id?: string
          name: string
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_saved_views_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_guidelines: {
        Row: {
          client_id: string
          created_at: string
          do_rules: string[] | null
          dont_rules: string[] | null
          fonts: Json
          id: string
          logo_asset_id: string | null
          notes: string | null
          organization_id: string
          primary_colors: Json
          secondary_colors: Json
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          do_rules?: string[] | null
          dont_rules?: string[] | null
          fonts?: Json
          id?: string
          logo_asset_id?: string | null
          notes?: string | null
          organization_id: string
          primary_colors?: Json
          secondary_colors?: Json
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          do_rules?: string[] | null
          dont_rules?: string[] | null
          fonts?: Json
          id?: string
          logo_asset_id?: string | null
          notes?: string | null
          organization_id?: string
          primary_colors?: Json
          secondary_colors?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_guidelines_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_guidelines_logo_asset_id_fkey"
            columns: ["logo_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_guidelines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_guidelines_history: {
        Row: {
          brand_guideline_id: string
          change_summary: string | null
          changed_by: string | null
          client_id: string
          created_at: string
          id: string
          organization_id: string
          snapshot: Json
          version: number
        }
        Insert: {
          brand_guideline_id: string
          change_summary?: string | null
          changed_by?: string | null
          client_id: string
          created_at?: string
          id?: string
          organization_id: string
          snapshot: Json
          version: number
        }
        Update: {
          brand_guideline_id?: string
          change_summary?: string | null
          changed_by?: string | null
          client_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          snapshot?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "brand_guidelines_history_brand_guideline_id_fkey"
            columns: ["brand_guideline_id"]
            isOneToOne: false
            referencedRelation: "brand_guidelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_guidelines_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_guidelines_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_guidelines_infer_history: {
        Row: {
          applied: boolean
          applied_at: string | null
          applied_selection: Json | null
          assets_used: number
          client_id: string
          confidence: number | null
          created_at: string
          diff: Json
          id: string
          inputs: Json
          model: string | null
          organization_id: string
          proposal: Json
          request_id: string | null
          sample_size: number
          snapshot_before: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          applied?: boolean
          applied_at?: string | null
          applied_selection?: Json | null
          assets_used?: number
          client_id: string
          confidence?: number | null
          created_at?: string
          diff?: Json
          id?: string
          inputs?: Json
          model?: string | null
          organization_id: string
          proposal: Json
          request_id?: string | null
          sample_size?: number
          snapshot_before?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          applied?: boolean
          applied_at?: string | null
          applied_selection?: Json | null
          assets_used?: number
          client_id?: string
          confidence?: number | null
          created_at?: string
          diff?: Json
          id?: string
          inputs?: Json
          model?: string | null
          organization_id?: string
          proposal?: Json
          request_id?: string | null
          sample_size?: number
          snapshot_before?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_guidelines_infer_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_guidelines_infer_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_share_tokens: {
        Row: {
          brand_guideline_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          organization_id: string | null
          revoked_at: string | null
          token: string
        }
        Insert: {
          brand_guideline_id: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          organization_id?: string | null
          revoked_at?: string | null
          token: string
        }
        Update: {
          brand_guideline_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          organization_id?: string | null
          revoked_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_share_tokens_brand_guideline_id_fkey"
            columns: ["brand_guideline_id"]
            isOneToOne: false
            referencedRelation: "brand_guidelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brand_share_tokens_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_products: {
        Row: {
          active: boolean
          category_id: string | null
          colors: string | null
          created_at: string
          id: string
          image_url: string | null
          material: string | null
          name: string
          organization_id: string | null
          sku: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          category_id?: string | null
          colors?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          material?: string | null
          name: string
          organization_id?: string | null
          sku?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          category_id?: string | null
          colors?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          material?: string | null
          name?: string
          organization_id?: string | null
          sku?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalog_products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_contacts: {
        Row: {
          client_id: string
          created_at: string
          email: string | null
          id: string
          is_primary: boolean
          name: string
          organization_id: string
          phone: string | null
          role: string | null
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          email?: string | null
          id?: string
          is_primary?: boolean
          name: string
          organization_id: string
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          email?: string | null
          id?: string
          is_primary?: boolean
          name?: string
          organization_id?: string
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_design_patterns: {
        Row: {
          client_id: string | null
          confidence: number
          created_at: string
          id: string
          last_computed_at: string | null
          logo_scale_p50: number | null
          logo_scale_p90: number | null
          logo_x_percent_p50: number | null
          logo_y_percent_p50: number | null
          opacity_p50: number | null
          organization_id: string
          preferred_blend_modes: Json
          preferred_surface_types: Json
          sample_size: number
          updated_at: string
        }
        Insert: {
          client_id?: string | null
          confidence?: number
          created_at?: string
          id?: string
          last_computed_at?: string | null
          logo_scale_p50?: number | null
          logo_scale_p90?: number | null
          logo_x_percent_p50?: number | null
          logo_y_percent_p50?: number | null
          opacity_p50?: number | null
          organization_id: string
          preferred_blend_modes?: Json
          preferred_surface_types?: Json
          sample_size?: number
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          confidence?: number
          created_at?: string
          id?: string
          last_computed_at?: string | null
          logo_scale_p50?: number | null
          logo_scale_p90?: number | null
          logo_x_percent_p50?: number | null
          logo_y_percent_p50?: number | null
          opacity_p50?: number | null
          organization_id?: string
          preferred_blend_modes?: Json
          preferred_surface_types?: Json
          sample_size?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_design_patterns_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_design_patterns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          city: string | null
          company: string | null
          created_at: string
          created_by: string
          document: string | null
          eh_teste: boolean
          email: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          organization_id: string
          phone: string | null
          state: string | null
          tags: string[] | null
          updated_at: string
          zip: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          company?: string | null
          created_at?: string
          created_by: string
          document?: string | null
          eh_teste?: boolean
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          organization_id: string
          phone?: string | null
          state?: string | null
          tags?: string[] | null
          updated_at?: string
          zip?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company?: string | null
          created_at?: string
          created_by?: string
          document?: string | null
          eh_teste?: boolean
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          organization_id?: string
          phone?: string | null
          state?: string | null
          tags?: string[] | null
          updated_at?: string
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      dam_collection_assets: {
        Row: {
          added_by: string | null
          asset_id: string
          collection_id: string
          created_at: string
        }
        Insert: {
          added_by?: string | null
          asset_id: string
          collection_id: string
          created_at?: string
        }
        Update: {
          added_by?: string | null
          asset_id?: string
          collection_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dam_collection_assets_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dam_collection_assets_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "dam_collections"
            referencedColumns: ["id"]
          },
        ]
      }
      character_profiles: {
        Row: {
          avatar: string
          created_at: string
          created_by: string | null
          favorite: boolean
          id: string
          name: string
          organization_id: string
          outfits: string[]
          poses: string[]
          style: string
          traits: string[]
          updated_at: string
        }
        Insert: {
          avatar?: string
          created_at?: string
          created_by?: string | null
          favorite?: boolean
          id?: string
          name: string
          organization_id: string
          outfits?: string[]
          poses?: string[]
          style?: string
          traits?: string[]
          updated_at?: string
        }
        Update: {
          avatar?: string
          created_at?: string
          created_by?: string | null
          favorite?: boolean
          id?: string
          name?: string
          organization_id?: string
          outfits?: string[]
          poses?: string[]
          style?: string
          traits?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      dam_collections: {
        Row: {
          cover_asset_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          name: string
          organization_id: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          cover_asset_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          organization_id: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          cover_asset_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          organization_id?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dam_collections_cover_asset_id_fkey"
            columns: ["cover_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dam_collections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dam_collections_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "dam_collections"
            referencedColumns: ["id"]
          },
        ]
      }
      dam_saved_searches: {
        Row: {
          created_at: string
          filters: Json
          id: string
          is_pinned: boolean
          name: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          filters?: Json
          id?: string
          is_pinned?: boolean
          name: string
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          is_pinned?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      integration_queue: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          destination: string
          entity: string
          entity_id: string
          event: string
          event_id: string
          last_error: string | null
          next_attempt_at: string
          payload: Json
          payload_em_envio: Json | null
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          destination: string
          entity: string
          entity_id: string
          event: string
          event_id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: Json
          payload_em_envio?: Json | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          destination?: string
          entity?: string
          entity_id?: string
          event?: string
          event_id?: string
          last_error?: string | null
          next_attempt_at?: string
          payload?: Json
          payload_em_envio?: Json | null
          status?: string
        }
        Relationships: []
      }
      integration_technique_map: {
        Row: {
          fg_technique_id: string
          promo_technique: string
          updated_at: string
        }
        Insert: {
          fg_technique_id: string
          promo_technique: string
          updated_at?: string
        }
        Update: {
          fg_technique_id?: string
          promo_technique?: string
          updated_at?: string
        }
        Relationships: []
      }
      magic_up_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          organization_id: string
          product_name: string | null
          product_sku: string | null
          prompt: string
          result_image_url: string | null
          started_at: string | null
          status: string
          style: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          organization_id: string
          product_name?: string | null
          product_sku?: string | null
          prompt: string
          result_image_url?: string | null
          started_at?: string | null
          status?: string
          style?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          organization_id?: string
          product_name?: string | null
          product_sku?: string | null
          prompt?: string
          result_image_url?: string | null
          started_at?: string | null
          status?: string
          style?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "magic_up_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      magic_up_prompts: {
        Row: {
          category: string
          created_at: string
          id: string
          organization_id: string
          prompt: string
          tags: string[]
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          organization_id: string
          prompt: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          organization_id?: string
          prompt?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "magic_up_prompts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      magic_up_styles: {
        Row: {
          created_at: string
          emoji: string
          id: string
          name: string
          organization_id: string
          prompt: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          name: string
          organization_id: string
          prompt: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          name?: string
          organization_id?: string
          prompt?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "magic_up_styles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      magicup_history: {
        Row: {
          created_at: string
          favorite: boolean
          id: string
          image_url: string
          lock_version: number | null
          organization_id: string | null
          product_name: string | null
          product_sku: string | null
          prompt: string
          style: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          favorite?: boolean
          id?: string
          image_url: string
          lock_version?: number | null
          organization_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          prompt: string
          style?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          favorite?: boolean
          id?: string
          image_url?: string
          lock_version?: number | null
          organization_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          prompt?: string
          style?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "magicup_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_runs: {
        Row: {
          audit_deleted: number
          created_at: string
          duration_ms: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          notifications_deleted: number
          source: string
          started_at: string
          status: string
          status_audit_deleted: number
          triggered_by: string | null
        }
        Insert: {
          audit_deleted?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          notifications_deleted?: number
          source: string
          started_at?: string
          status: string
          status_audit_deleted?: number
          triggered_by?: string | null
        }
        Update: {
          audit_deleted?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          notifications_deleted?: number
          source?: string
          started_at?: string
          status?: string
          status_audit_deleted?: number
          triggered_by?: string | null
        }
        Relationships: []
      }
      mockup_drafts: {
        Row: {
          created_at: string
          editor_state: Json | null
          id: string
          is_template: boolean
          last_modified_by: string | null
          lock_version: number | null
          name: string
          organization_id: string | null
          product_name: string | null
          product_sku: string | null
          thumbnail_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          editor_state?: Json | null
          id?: string
          is_template?: boolean
          last_modified_by?: string | null
          lock_version?: number | null
          name: string
          organization_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          editor_state?: Json | null
          id?: string
          is_template?: boolean
          last_modified_by?: string | null
          lock_version?: number | null
          name?: string
          organization_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mockup_drafts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          event_type: string
          id: string
          new_status: string
          old_status: string | null
          os_id: string | null
          os_number: string
          product_name: string
          read: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          event_type?: string
          id?: string
          new_status: string
          old_status?: string | null
          os_id?: string | null
          os_number: string
          product_name?: string
          read?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          new_status?: string
          old_status?: string | null
          os_id?: string | null
          os_number?: string
          product_name?: string
          read?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          invited_by: string | null
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
        ]
      }
      organizations: {
        Row: {
          ai_monthly_quota: number | null
          audit_retention_days: number
          created_at: string
          created_by: string
          id: string
          mfa_required_roles: Database["public"]["Enums"]["app_role"][]
          name: string
          notifications_retention_days: number
          slug: string
          status_audit_retention_days: number
          updated_at: string
        }
        Insert: {
          ai_monthly_quota?: number | null
          audit_retention_days?: number
          created_at?: string
          created_by: string
          id?: string
          mfa_required_roles?: Database["public"]["Enums"]["app_role"][]
          name: string
          notifications_retention_days?: number
          slug: string
          status_audit_retention_days?: number
          updated_at?: string
        }
        Update: {
          ai_monthly_quota?: number | null
          audit_retention_days?: number
          created_at?: string
          created_by?: string
          id?: string
          mfa_required_roles?: Database["public"]["Enums"]["app_role"][]
          name?: string
          notifications_retention_days?: number
          slug?: string
          status_audit_retention_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      os_webhook_queue: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          event: string
          event_id: string
          last_error: string | null
          next_attempt_at: string
          os_id: string
          payload: Json
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event: string
          event_id?: string
          last_error?: string | null
          next_attempt_at?: string
          os_id: string
          payload?: Json
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          event?: string
          event_id?: string
          last_error?: string | null
          next_attempt_at?: string
          os_id?: string
          payload?: Json
          status?: string
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          organization_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          organization_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          organization_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      service_orders: {
        Row: {
          aprovar_primeira_peca: boolean | null
          area_height: string | null
          area_name: string | null
          area_shape: string | null
          area_width: string | null
          art_asset_id: string | null
          art_colors: string | null
          art_dpi: string | null
          art_file: string | null
          art_file_data_url: string | null
          champions_item_id: string | null
          champions_pedido_id: string | null
          client_company: string | null
          client_email: string | null
          client_name: string
          client_phone: string | null
          created_at: string
          date: string
          deleted_at: string | null
          delivery_date: string | null
          execucao: string | null
          faz_parte_kit: boolean | null
          gravacao_detalhe: string | null
          id: string
          identificacao_caixa: string | null
          last_modified_by: string | null
          lock_version: number
          material_evento: boolean | null
          mockup_image_url: string | null
          observations: string | null
          organization_id: string | null
          os_number: string
          product_colors: string | null
          product_material: string | null
          product_name: string
          product_sku: string | null
          qtd_compra: string | null
          qtd_liberada: string | null
          quantity: number
          status: string
          technique: string
          updated_at: string
          user_id: string
        }
        Insert: {
          aprovar_primeira_peca?: boolean | null
          area_height?: string | null
          area_name?: string | null
          area_shape?: string | null
          area_width?: string | null
          art_asset_id?: string | null
          art_colors?: string | null
          art_dpi?: string | null
          art_file?: string | null
          art_file_data_url?: string | null
          champions_item_id?: string | null
          champions_pedido_id?: string | null
          client_company?: string | null
          client_email?: string | null
          client_name: string
          client_phone?: string | null
          created_at?: string
          date?: string
          deleted_at?: string | null
          delivery_date?: string | null
          execucao?: string | null
          faz_parte_kit?: boolean | null
          gravacao_detalhe?: string | null
          id?: string
          identificacao_caixa?: string | null
          last_modified_by?: string | null
          lock_version?: number
          material_evento?: boolean | null
          mockup_image_url?: string | null
          observations?: string | null
          organization_id?: string | null
          os_number: string
          product_colors?: string | null
          product_material?: string | null
          product_name: string
          product_sku?: string | null
          qtd_compra?: string | null
          qtd_liberada?: string | null
          quantity?: number
          status?: string
          technique: string
          updated_at?: string
          user_id: string
        }
        Update: {
          aprovar_primeira_peca?: boolean | null
          area_height?: string | null
          area_name?: string | null
          area_shape?: string | null
          area_width?: string | null
          art_asset_id?: string | null
          art_colors?: string | null
          art_dpi?: string | null
          art_file?: string | null
          art_file_data_url?: string | null
          champions_item_id?: string | null
          champions_pedido_id?: string | null
          client_company?: string | null
          client_email?: string | null
          client_name?: string
          client_phone?: string | null
          created_at?: string
          date?: string
          deleted_at?: string | null
          delivery_date?: string | null
          execucao?: string | null
          faz_parte_kit?: boolean | null
          gravacao_detalhe?: string | null
          id?: string
          identificacao_caixa?: string | null
          last_modified_by?: string | null
          lock_version?: number
          material_evento?: boolean | null
          mockup_image_url?: string | null
          observations?: string | null
          organization_id?: string | null
          os_number?: string
          product_colors?: string | null
          product_material?: string | null
          product_name?: string
          product_sku?: string | null
          qtd_compra?: string | null
          qtd_liberada?: string | null
          quantity?: number
          status?: string
          technique?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      status_audit_log: {
        Row: {
          changed_at: string
          id: string
          new_status: string
          old_status: string | null
          service_order_id: string
          user_id: string
        }
        Insert: {
          changed_at?: string
          id?: string
          new_status: string
          old_status?: string | null
          service_order_id: string
          user_id: string
        }
        Update: {
          changed_at?: string
          id?: string
          new_status?: string
          old_status?: string | null
          service_order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_audit_log_service_order_id_fkey"
            columns: ["service_order_id"]
            isOneToOne: false
            referencedRelation: "service_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      table_size_snapshots: {
        Row: {
          captured_at: string
          created_at: string
          id: string
          index_bytes: number
          row_estimate: number
          table_bytes: number
          table_name: string
          total_bytes: number
        }
        Insert: {
          captured_at?: string
          created_at?: string
          id?: string
          index_bytes: number
          row_estimate: number
          table_bytes: number
          table_name: string
          total_bytes: number
        }
        Update: {
          captured_at?: string
          created_at?: string
          id?: string
          index_bytes?: number
          row_estimate?: number
          table_bytes?: number
          table_name?: string
          total_bytes?: number
        }
        Relationships: []
      }
      videos: {
        Row: {
          aspect_ratio: string
          character_ref: Json
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          duration: number
          end_frame_url: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          motion_presets: string[]
          name: string
          organization_id: string
          product_name: string | null
          product_sku: string | null
          prompt: string | null
          provider: string | null
          provider_job_id: string | null
          start_frame_url: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["video_job_status"]
          style: string | null
          thumbnail_url: string | null
          updated_at: string
          video_url: string | null
        }
        Insert: {
          aspect_ratio: string
          character_ref?: Json
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          deleted_at?: string | null
          duration: number
          end_frame_url?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          motion_presets?: string[]
          name: string
          organization_id: string
          product_name?: string | null
          product_sku?: string | null
          prompt?: string | null
          provider?: string | null
          provider_job_id?: string | null
          start_frame_url?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["video_job_status"]
          style?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          aspect_ratio?: string
          character_ref?: Json
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          duration?: number
          end_frame_url?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          motion_presets?: string[]
          name?: string
          organization_id?: string
          product_name?: string | null
          product_sku?: string | null
          prompt?: string | null
          provider?: string | null
          provider_job_id?: string | null
          start_frame_url?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["video_job_status"]
          style?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "videos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_organization_id_fkey"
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
      accept_organization_invite: { Args: { _token: string }; Returns: Json }
      audit_distinct_tables: { Args: { _org: string }; Returns: string[] }
      cancel_magic_up_job: {
        Args: { _job_id: string; _user_id: string }
        Returns: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          organization_id: string
          product_name: string | null
          product_sku: string | null
          prompt: string
          result_image_url: string | null
          started_at: string | null
          status: string
          style: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "magic_up_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      capture_table_size_snapshot: { Args: never; Returns: Json }
      check_ai_quota: {
        Args: { _org_id: string; _required_cost?: number }
        Returns: boolean
      }
      check_and_consume_ai_rate_limit: {
        Args: { _feature: string; _limit_per_min?: number; _user_id: string }
        Returns: Json
      }
      check_connection_saturation_alerts: {
        Args: { _threshold_pct?: number }
        Returns: Json
      }
      check_idle_in_txn_alerts: {
        Args: { _threshold_seconds?: number }
        Returns: Json
      }
      check_lock_alerts: { Args: { _threshold_ms?: number }; Returns: Json }
      check_replication_slot_alerts: {
        Args: { _max_retained_bytes?: number }
        Returns: Json
      }
      check_rls_enabled: {
        Args: never
        Returns: {
          rowsecurity: boolean
          table_name: string
        }[]
      }
      check_slo_regressions: {
        Args: {
          _baseline_days?: number
          _recent_days?: number
          _threshold?: number
        }
        Returns: Json
      }
      cleanup_expired_data: {
        Args: {
          _audit_retention_days?: number
          _notifications_read_retention_days?: number
          _source?: string
          _status_audit_retention_days?: number
          _triggered_by?: string
        }
        Returns: Json
      }
      cleanup_expired_data_for_org: {
        Args: { _org_id: string; _source?: string; _triggered_by?: string }
        Returns: Json
      }
      count_collection_assets: {
        Args: { _collection_id: string }
        Returns: number
      }
      create_approval_token: {
        Args: {
          _client_name?: string
          _created_by: string
          _mockup_id: string
          _organization_id: string
          _valid_days?: number
        }
        Returns: string
      }
      create_audit_log_partition: {
        Args: { _month_start: string }
        Returns: string
      }
      create_brand_share_token: {
        Args: {
          _brand_guideline_id: string
          _created_by: string
          _organization_id: string
          _valid_days?: number
        }
        Returns: string
      }
      current_user_orgs: { Args: never; Returns: string[] }
      decide_approval: {
        Args: { _note?: string; _status: string; _token: string }
        Returns: {
          status: string
          design_id: string
          seller_email: string
          name: string
          product_name: string
          product_sku: string
          thumbnail_url: string
          decided_at: string
          decision_note: string
        }[]
      }
      dequeue_integration_events: {
        Args: { _destination: string; _limit?: number }
        Returns: {
          attempts: number
          destination: string
          entity: string
          entity_id: string
          event: string
          event_id: string
          payload: Json
        }[]
      }
      dequeue_os_webhooks: {
        Args: { _limit?: number }
        Returns: {
          attempts: number
          event: string
          event_id: string
          os_id: string
          payload: Json
        }[]
      }
      drop_old_audit_log_partitions: {
        Args: { _retention_months?: number }
        Returns: Json
      }
      enqueue_magic_up_jobs: {
        Args: {
          _organization_id: string
          _product_name?: string
          _product_sku?: string
          _prompt: string
          _styles?: string[]
          _user_id: string
        }
        Returns: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          organization_id: string
          product_name: string | null
          product_sku: string | null
          prompt: string
          result_image_url: string | null
          started_at: string | null
          status: string
          style: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "magic_up_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      enqueue_os_webhook: {
        Args: { _event: string; _os_id: string; _payload: Json }
        Returns: undefined
      }
      ensure_audit_log_partitions: {
        Args: { _months_ahead?: number }
        Returns: Json
      }
      explain_search_assets_ranked: {
        Args: { _org_id: string; _query?: string }
        Returns: Json
      }
      get_approval_by_token: { Args: { _token: string }; Returns: Json }
      get_brand_recommendation_stats: {
        Args: { _client_id?: string; _days?: number; _org_id: string }
        Returns: Json
      }
      get_brand_share_by_token: { Args: { _token: string }; Returns: Json }
      get_cache_hit_stats: { Args: never; Returns: Json }
      get_db_health: { Args: never; Returns: Json }
      get_endpoint_telemetry: {
        Args: { _days?: number; _org_id: string }
        Returns: Json
      }
      get_index_bloat_estimate: {
        Args: { _limit: number; _min_bytes: number }
        Returns: {
          estimated_bloat_bytes: number | null
          estimated_bloat_pct: number | null
          index_name: string
          index_scans: number
          index_size_bytes: number
          index_size_pretty: string
          is_estimated: boolean
          is_primary: boolean
          is_unique: boolean
          schema_name: string
          severity: string
          table_name: string
        }[]
      }
      get_last_hour_overview: { Args: { _minutes?: number }; Returns: Json }
      get_live_activity: { Args: never; Returns: Json }
      get_long_running_txns: { Args: { _min_seconds?: number }; Returns: Json }
      get_maintenance_stats: { Args: never; Returns: Json }
      get_recent_incidents: { Args: { _minutes?: number }; Returns: Json }
      get_remix_origin_timeseries: {
        Args: { _days?: number; _org_id: string }
        Returns: Json
      }
      get_remix_popularity: {
        Args: { _days?: number; _org_id: string }
        Returns: Json
      }
      get_replication_status: { Args: never; Returns: Json }
      get_sequence_saturation: {
        Args: { _min_pct?: number }
        Returns: {
          last_value: number
          max_value: number
          owned_column: string
          owned_table: string
          schema_name: string
          sequence_name: string
          severity: string
          used_pct: number
        }[]
      }
      get_slow_queries: { Args: { _limit?: number }; Returns: Json }
      get_table_bloat_health: { Args: never; Returns: Json }
      get_table_growth: { Args: { _days_back?: number }; Returns: Json }
      get_table_sizes: { Args: never; Returns: Json }
      get_top_writers: { Args: never; Returns: Json }
      get_unused_indexes: { Args: { _min_size_kb?: number }; Returns: Json }
      get_vacuum_health: { Args: never; Returns: Json }
      has_any_role: {
        Args: {
          _org_id: string
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role:
        | {
            Args: {
              _org_id: string
              _role: Database["public"]["Enums"]["app_role"]
              _user_id: string
            }
            Returns: boolean
          }
        | { Args: { _role: string; _user_id: string }; Returns: boolean }
      integration_config: { Args: { _name: string }; Returns: string }
      integration_design_payload: {
        Args: {
          _design_id: string
          _name: string
          _product_name: string
          _product_sku: string
          _thumbnail_url: string
          _updated_at: string
          _user_id: string
        }
        Returns: Json
      }
      integration_enqueue: {
        Args: {
          _destination: string
          _entity: string
          _entity_id: string
          _event: string
          _payload: Json
        }
        Returns: undefined
      }
      integration_fg_technique: { Args: { _text: string }; Returns: string }
      integration_map_can_manage: { Args: never; Returns: boolean }
      integration_norm_technique: { Args: { _text: string }; Returns: string }
      integration_os_payload: {
        Args: { _os: Database["public"]["Tables"]["service_orders"]["Row"] }
        Returns: Json
      }
      is_any_org_admin: { Args: { _user_id: string }; Returns: boolean }
      integration_os_supply_envio: { Args: { _os_id: string }; Returns: Json }
      is_member_of: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_mfa_authenticated: { Args: never; Returns: boolean }
      mfa_policy_satisfied: { Args: { _org_id: string }; Returns: boolean }
      kill_backend: { Args: { _mode?: string; _pid: number }; Returns: Json }
      mark_integration_delivered: {
        Args: { _event_id: string }
        Returns: undefined
      }
      mark_integration_failed: {
        Args: { _error: string; _event_id: string }
        Returns: undefined
      }
      mark_integration_skipped: {
        Args: { _event_id: string; _reason: string }
        Returns: undefined
      }
      mark_os_webhook_delivered: {
        Args: { _event_id: string }
        Returns: undefined
      }
      mark_os_webhook_failed: {
        Args: { _error: string; _event_id: string }
        Returns: undefined
      }
      os_webhook_config: { Args: { _name: string }; Returns: string }
      os_webhook_payload: {
        Args: {
          _os: Database["public"]["Tables"]["service_orders"]["Row"]
          _prev_status: string
        }
        Returns: Json
      }
      recompute_client_design_patterns: {
        Args: { p_client_id?: string; p_organization_id: string }
        Returns: {
          client_id: string | null
          confidence: number
          created_at: string
          id: string
          last_computed_at: string | null
          logo_scale_p50: number | null
          logo_scale_p90: number | null
          logo_x_percent_p50: number | null
          logo_y_percent_p50: number | null
          opacity_p50: number | null
          organization_id: string
          preferred_blend_modes: Json
          preferred_surface_types: Json
          sample_size: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "client_design_patterns"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      registrar_saida: {
        Args: {
          _detalhe?: string
          _organizacao?: string
          _registro?: string
          _tipo: string
        }
        Returns: undefined
      }
      requeue_integration_event: { Args: { _event_id: string }; Returns: Json }
      requeue_os_webhook: { Args: { _event_id: string }; Returns: Json }
      run_integration_dispatcher: { Args: never; Returns: Json }
      run_manual_analyze: { Args: { _table_name: string }; Returns: Json }
      run_manual_vacuum: {
        Args: { _mode?: string; _table_name: string }
        Returns: Json
      }
      run_os_webhook_dispatcher: { Args: never; Returns: Json }
      run_scheduled_cleanup: { Args: never; Returns: Json }
      run_scheduled_cleanup_per_org: { Args: never; Returns: Json }
      run_scheduled_connection_saturation_check: { Args: never; Returns: Json }
      run_scheduled_idle_in_txn_check: { Args: never; Returns: Json }
      run_scheduled_lock_check: { Args: never; Returns: Json }
      run_scheduled_replication_slot_check: { Args: never; Returns: Json }
      run_scheduled_slo_check: { Args: never; Returns: Json }
      search_assets_ranked: {
        Args: {
          _asset_types?: Database["public"]["Enums"]["asset_type"][]
          _client_id?: string
          _include_archived?: boolean
          _limit?: number
          _max_size?: number
          _min_size?: number
          _offset?: number
          _only_without_client?: boolean
          _org_id: string
          _query: string
          _tags?: string[]
          _tags_mode?: string
          _updated_after?: string
        }
        Returns: {
          asset_type: Database["public"]["Enums"]["asset_type"]
          client_id: string
          created_at: string
          created_by: string
          description: string
          dominant_colors: string[]
          file_path: string
          file_size: number
          height: number
          id: string
          is_archived: boolean
          metadata: Json
          mime_type: string
          name: string
          ocr_match: boolean
          ocr_status: string
          ocr_text: string
          organization_id: string
          parent_asset_id: string
          rank: number
          tags: string[]
          thumbnail_path: string
          total_count: number
          updated_at: string
          version: number
          width: number
        }[]
      }
      terminate_backend: {
        Args: { _pid: number; _reason?: string }
        Returns: Json
      }
      user_belongs_to_org: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      webhook_retry_delay: {
        Args: { _prior_attempts: number }
        Returns: string
      }
    }
    Enums: {
      app_role: "owner" | "admin" | "designer" | "approver" | "viewer"
      asset_type: "logo" | "art" | "photo" | "mockup" | "document" | "other"
      video_job_status:
        | "queued"
        | "generating"
        | "ready"
        | "failed"
        | "cancelled"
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
    Enums: {
      app_role: ["owner", "admin", "designer", "approver", "viewer"],
      asset_type: ["logo", "art", "photo", "mockup", "document", "other"],
      video_job_status: [
        "queued",
        "generating",
        "ready",
        "failed",
        "cancelled",
      ],
    },
  },
} as const
