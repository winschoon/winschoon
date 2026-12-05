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
      apps: {
        Row: {
          category: string
          description: string
          key: string
          name: string
          needs_setup: boolean
          sort: number
        }
        ComputedFields: never
        Insert: {
          category: string
          description: string
          key: string
          name: string
          needs_setup?: boolean
          sort?: number
        }
        Update: {
          category?: string
          description?: string
          key?: string
          name?: string
          needs_setup?: boolean
          sort?: number
        }
        Relationships: []
      }
      cj_exchange_rates: {
        Row: {
          checked_at: string
          last_error: string | null
          pair: string
          rate: number
          source_date: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          last_error?: string | null
          pair: string
          rate: number
          source_date: string
        }
        Update: {
          checked_at?: string
          last_error?: string | null
          pair?: string
          rate?: number
          source_date?: string
        }
        Relationships: []
      }
      cj_fulfillments: {
        Row: {
          attempted_at: string | null
          cj_order_id: string | null
          order_id: string
          reason: string | null
          shop_id: string
          status: string
          tracking_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string | null
          cj_order_id?: string | null
          order_id: string
          reason?: string | null
          shop_id: string
          status?: string
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          attempted_at?: string | null
          cj_order_id?: string | null
          order_id?: string
          reason?: string | null
          shop_id?: string
          status?: string
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cj_fulfillments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cj_fulfillments_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      cj_imports: {
        Row: {
          created_at: string
          id: string
          import_day: string
          pid: string
          product_id: string | null
          reason: string | null
          shop_id: string
          status: string
          vid: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          import_day?: string
          pid: string
          product_id?: string | null
          reason?: string | null
          shop_id: string
          status?: string
          vid?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          import_day?: string
          pid?: string
          product_id?: string | null
          reason?: string | null
          shop_id?: string
          status?: string
          vid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cj_imports_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cj_imports_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      cj_request_jobs: {
        Row: {
          attempts: number
          id: string
          response: Json | null
          retry_at: string | null
          run_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          id: string
          response?: Json | null
          retry_at?: string | null
          run_id: string
          status?: string
        }
        Update: {
          attempts?: number
          id?: string
          response?: Json | null
          retry_at?: string | null
          run_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cj_request_jobs_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "cj_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      cj_request_state: {
        Row: {
          failures: number
          key: string
          next_request_at: string
          retry_at: string | null
        }
        ComputedFields: never
        Insert: {
          failures?: number
          key: string
          next_request_at?: string
          retry_at?: string | null
        }
        Update: {
          failures?: number
          key?: string
          next_request_at?: string
          retry_at?: string | null
        }
        Relationships: []
      }
      cj_runs: {
        Row: {
          created_at: string
          errors: number
          finished_at: string | null
          id: string
          imported: number
          kind: string
          next_attempt_at: string | null
          published: number
          reason: string | null
          rejected: number
          reservation_id: string | null
          shop_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          errors?: number
          finished_at?: string | null
          id?: string
          imported?: number
          kind?: string
          next_attempt_at?: string | null
          published?: number
          reason?: string | null
          rejected?: number
          reservation_id?: string | null
          shop_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          errors?: number
          finished_at?: string | null
          id?: string
          imported?: number
          kind?: string
          next_attempt_at?: string | null
          published?: number
          reason?: string | null
          rejected?: number
          reservation_id?: string | null
          shop_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cj_runs_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "cj_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cj_runs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      cj_runtime: {
        Row: {
          encrypted_value: string | null
          expires_at: string | null
          key: string
          lease_owner: string | null
          lease_until: string | null
          paused_reason: string | null
          paused_until: string | null
          refresh_expires_at: string | null
        }
        ComputedFields: never
        Insert: {
          encrypted_value?: string | null
          expires_at?: string | null
          key: string
          lease_owner?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          paused_until?: string | null
          refresh_expires_at?: string | null
        }
        Update: {
          encrypted_value?: string | null
          expires_at?: string | null
          key?: string
          lease_owner?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          paused_until?: string | null
          refresh_expires_at?: string | null
        }
        Relationships: []
      }
      cj_settings: {
        Row: {
          auto_publish: boolean
          category_ids: string[]
          daily_target: number
          destination_country: string
          enabled: boolean
          keywords: string[]
          margin_multiplier: number
          max_delivery_days: number
          min_rating: number
          min_stock: number
          paused_reason: string | null
          prefer_eu: boolean
          shop_id: string
          updated_at: string
          usd_to_eur: number
        }
        ComputedFields: never
        Insert: {
          auto_publish?: boolean
          category_ids?: string[]
          daily_target?: number
          destination_country?: string
          enabled?: boolean
          keywords?: string[]
          margin_multiplier?: number
          max_delivery_days?: number
          min_rating?: number
          min_stock?: number
          paused_reason?: string | null
          prefer_eu?: boolean
          shop_id: string
          updated_at?: string
          usd_to_eur?: number
        }
        Update: {
          auto_publish?: boolean
          category_ids?: string[]
          daily_target?: number
          destination_country?: string
          enabled?: boolean
          keywords?: string[]
          margin_multiplier?: number
          max_delivery_days?: number
          min_rating?: number
          min_stock?: number
          paused_reason?: string | null
          prefer_eu?: boolean
          shop_id?: string
          updated_at?: string
          usd_to_eur?: number
        }
        Relationships: [
          {
            foreignKeyName: "cj_settings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      cj_social_jobs: {
        Row: {
          created_at: string
          id: string
          import_day: string
          post_id: string | null
          reason: string | null
          shop_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          import_day: string
          post_id?: string | null
          reason?: string | null
          shop_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          import_day?: string
          post_id?: string | null
          reason?: string | null
          shop_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cj_social_jobs_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cj_social_jobs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          percent: number
          shop_id: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          percent: number
          shop_id: string
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          percent?: number
          shop_id?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      import_product_daily: {
        Row: {
          import_day: string
          imports: number
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          import_day: string
          imports?: number
          shop_id: string
        }
        Update: {
          import_day?: string
          imports?: number
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_product_daily_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      import_tokens: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string
          token_hash: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string
          token_hash?: string
        }
        Relationships: []
      }
      library_products: {
        Row: {
          audio_url_en: string | null
          audio_url_nl: string | null
          audio_url_ps: string | null
          description: string
          handle: string
          id: string
          image: string | null
          images: NonNullable<Json>
          language: string
          original_price: number
          product_type: string
          read_url_en: string | null
          read_url_nl: string | null
          read_url_ps: string | null
          reading_content: string
          source_id: string
          synced_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audio_url_en?: string | null
          audio_url_nl?: string | null
          audio_url_ps?: string | null
          description?: string
          handle: string
          id?: string
          image?: string | null
          images?: NonNullable<Json>
          language?: string
          original_price?: number
          product_type: string
          read_url_en?: string | null
          read_url_nl?: string | null
          read_url_ps?: string | null
          reading_content?: string
          source_id: string
          synced_at?: string
          title: string
        }
        Update: {
          audio_url_en?: string | null
          audio_url_nl?: string | null
          audio_url_ps?: string | null
          description?: string
          handle?: string
          id?: string
          image?: string | null
          images?: NonNullable<Json>
          language?: string
          original_price?: number
          product_type?: string
          read_url_en?: string | null
          read_url_nl?: string | null
          read_url_ps?: string | null
          reading_content?: string
          source_id?: string
          synced_at?: string
          title?: string
        }
        Relationships: []
      }
      library_recordings: {
        Row: {
          audio_url: string | null
          checked_at: string
          id: string
          language: string
          page_url: string
          product_id: string
          segments: NonNullable<Json>
          timeline: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          checked_at?: string
          id?: string
          language: string
          page_url: string
          product_id: string
          segments?: NonNullable<Json>
          timeline?: NonNullable<Json>
        }
        Update: {
          audio_url?: string | null
          checked_at?: string
          id?: string
          language?: string
          page_url?: string
          product_id?: string
          segments?: NonNullable<Json>
          timeline?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "library_recordings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "library_products"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          shop_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_subscribers_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      order_pdf_downloads: {
        Row: {
          download_count: number
          expires_at: string
          file_id: string
          id: string
          order_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          download_count?: number
          expires_at?: string
          file_id: string
          id?: string
          order_id: string
          token_hash: string
        }
        Update: {
          download_count?: number
          expires_at?: string
          file_id?: string
          id?: string
          order_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_pdf_downloads_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "shop_pdf_files"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_pdf_downloads_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string | null
          confirmation_sent_at: string | null
          created_at: string
          customer_email: string
          customer_name: string
          delivery_details: Json | null
          discount_cents: number
          discount_code: string | null
          id: string
          items: NonNullable<Json>
          payment_verified_at: string | null
          post_code: string | null
          ref_code: string | null
          shop_id: string
          status: string
          stripe_session_id: string | null
          total_cents: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          customer_email: string
          customer_name: string
          delivery_details?: Json | null
          discount_cents?: number
          discount_code?: string | null
          id?: string
          items?: NonNullable<Json>
          payment_verified_at?: string | null
          post_code?: string | null
          ref_code?: string | null
          shop_id: string
          status?: string
          stripe_session_id?: string | null
          total_cents?: number
        }
        Update: {
          address?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          delivery_details?: Json | null
          discount_cents?: number
          discount_code?: string | null
          id?: string
          items?: NonNullable<Json>
          payment_verified_at?: string | null
          post_code?: string | null
          ref_code?: string | null
          shop_id?: string
          status?: string
          stripe_session_id?: string | null
          total_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      page_views: {
        Row: {
          created_at: string
          id: number
          pathname: string
          shop_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          pathname: string
          shop_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: never
          pathname?: string
          shop_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_views_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          body: string
          created_at: string
          faq: NonNullable<Json>
          id: string
          related_product_ids: string[]
          seo_description: string | null
          shop_id: string
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          faq?: NonNullable<Json>
          id?: string
          related_product_ids?: string[]
          seo_description?: string | null
          shop_id: string
          slug: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          faq?: NonNullable<Json>
          id?: string
          related_product_ids?: string[]
          seo_description?: string | null
          shop_id?: string
          slug?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "pages_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      pagespeed_lease: {
        Row: {
          shop_id: string | null
          singleton: boolean
          until_at: string
        }
        ComputedFields: never
        Insert: {
          shop_id?: string | null
          singleton?: boolean
          until_at?: string
        }
        Update: {
          shop_id?: string | null
          singleton?: boolean
          until_at?: string
        }
        Relationships: []
      }
      product_files: {
        Row: {
          created_at: string
          language: string | null
          original_filename: string | null
          product_id: string
          shop_id: string
          storage_path: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          language?: string | null
          original_filename?: string | null
          product_id: string
          shop_id: string
          storage_path?: string | null
          url: string
        }
        Update: {
          created_at?: string
          language?: string | null
          original_filename?: string | null
          product_id?: string
          shop_id?: string
          storage_path?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_files_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_files_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      product_translations: {
        Row: {
          created_at: string
          description: string
          language: string
          name: string
          product_id: string
          source_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          language: string
          name: string
          product_id: string
          source_hash: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          language?: string
          name?: string
          product_id?: string
          source_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_translations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          affiliate_url: string | null
          brand: string | null
          category: string | null
          category_auto: boolean
          cj_cost_cents: number | null
          cj_destination: string | null
          cj_logistic: string | null
          cj_match_attempts: number
          cj_origin: string | null
          cj_pid: string | null
          cj_product_id: string | null
          cj_shipping_cents: number | null
          cj_stock: number | null
          cj_stock_checked_at: string | null
          cj_variant_id: string | null
          cj_verified_at: string | null
          cj_vid: string | null
          created_at: string
          delivery_days: number | null
          description: string | null
          digital_format: string
          doctor_checked_at: string | null
          download_url: string | null
          extra_image_urls: string[]
          google_product_category: string | null
          gtin: string | null
          id: string
          image_alt: string | null
          image_url: string | null
          is_affiliate: boolean
          is_digital: boolean
          name: string
          price_cents: number
          quality_checked_at: string | null
          quality_reason: string | null
          reading_content: string
          seo_description: string | null
          seo_title: string | null
          shop_id: string
          slug: string
          supplier: string | null
          text_pending: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_url?: string | null
          brand?: string | null
          category?: string | null
          category_auto?: boolean
          cj_cost_cents?: number | null
          cj_destination?: string | null
          cj_logistic?: string | null
          cj_match_attempts?: number
          cj_origin?: string | null
          cj_pid?: string | null
          cj_product_id?: string | null
          cj_shipping_cents?: number | null
          cj_stock?: number | null
          cj_stock_checked_at?: string | null
          cj_variant_id?: string | null
          cj_verified_at?: string | null
          cj_vid?: string | null
          created_at?: string
          delivery_days?: number | null
          description?: string | null
          digital_format?: string
          doctor_checked_at?: string | null
          download_url?: string | null
          extra_image_urls?: string[]
          google_product_category?: string | null
          gtin?: string | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          is_affiliate?: boolean
          is_digital?: boolean
          name: string
          price_cents?: number
          quality_checked_at?: string | null
          quality_reason?: string | null
          reading_content?: string
          seo_description?: string | null
          seo_title?: string | null
          shop_id: string
          slug: string
          supplier?: string | null
          text_pending?: boolean
        }
        Update: {
          active?: boolean
          affiliate_url?: string | null
          brand?: string | null
          category?: string | null
          category_auto?: boolean
          cj_cost_cents?: number | null
          cj_destination?: string | null
          cj_logistic?: string | null
          cj_match_attempts?: number
          cj_origin?: string | null
          cj_pid?: string | null
          cj_product_id?: string | null
          cj_shipping_cents?: number | null
          cj_stock?: number | null
          cj_stock_checked_at?: string | null
          cj_variant_id?: string | null
          cj_verified_at?: string | null
          cj_vid?: string | null
          created_at?: string
          delivery_days?: number | null
          description?: string | null
          digital_format?: string
          doctor_checked_at?: string | null
          download_url?: string | null
          extra_image_urls?: string[]
          google_product_category?: string | null
          gtin?: string | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          is_affiliate?: boolean
          is_digital?: boolean
          name?: string
          price_cents?: number
          quality_checked_at?: string | null
          quality_reason?: string | null
          reading_content?: string
          seo_description?: string | null
          seo_title?: string | null
          shop_id?: string
          slug?: string
          supplier?: string | null
          text_pending?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "products_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          locale: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          locale?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          locale?: string
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          order_id: string
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          order_id: string
          shop_id: string
        }
        Update: {
          code?: string
          created_at?: string
          order_id?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_codes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_codes_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          approved: boolean
          body: string
          created_at: string
          id: string
          name: string
          product_id: string
          rating: number
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          body?: string
          created_at?: string
          id?: string
          name: string
          product_id: string
          rating: number
          shop_id: string
        }
        Update: {
          approved?: boolean
          body?: string
          created_at?: string
          id?: string
          name?: string
          product_id?: string
          rating?: number
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_activity: {
        Row: {
          created_at: string
          id: number
          kind: string
          path: string
          shop_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          kind: string
          path: string
          shop_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: never
          kind?: string
          path?: string
          shop_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_activity_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_apps: {
        Row: {
          app_key: string
          enabled: boolean
          settings: NonNullable<Json>
          shop_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app_key: string
          enabled?: boolean
          settings?: NonNullable<Json>
          shop_id: string
          updated_at?: string
        }
        Update: {
          app_key?: string
          enabled?: boolean
          settings?: NonNullable<Json>
          shop_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_apps_app_key_fkey"
            columns: ["app_key"]
            isOneToOne: false
            referencedRelation: "apps"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "shop_apps_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_autopilot_jobs: {
        Row: {
          attempts: number
          contact_email: string
          content: Json | null
          created_at: string
          finished_at: string | null
          id: string
          kind: string
          language: string
          next_attempt_at: string
          niches: string[]
          period: string
          planned_id: string
          reason: string | null
          revision: number
          shop_id: string | null
          slot: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          contact_email: string
          content?: Json | null
          created_at?: string
          finished_at?: string | null
          id?: string
          kind: string
          language?: string
          next_attempt_at?: string
          niches: string[]
          period?: string
          planned_id?: string
          reason?: string | null
          revision?: number
          shop_id?: string | null
          slot?: number
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          contact_email?: string
          content?: Json | null
          created_at?: string
          finished_at?: string | null
          id?: string
          kind?: string
          language?: string
          next_attempt_at?: string
          niches?: string[]
          period?: string
          planned_id?: string
          reason?: string | null
          revision?: number
          shop_id?: string | null
          slot?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_autopilot_jobs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_autopilot_runtime: {
        Row: {
          key: string
          lease_owner: string | null
          lease_until: string | null
          paused_reason: string | null
          resume_after: string | null
          scan_cursor: number
          usd_to_eur: number
        }
        ComputedFields: never
        Insert: {
          key: string
          lease_owner?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          resume_after?: string | null
          scan_cursor?: number
          usd_to_eur?: number
        }
        Update: {
          key?: string
          lease_owner?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          resume_after?: string | null
          scan_cursor?: number
          usd_to_eur?: number
        }
        Relationships: []
      }
      shop_autopilot_settings: {
        Row: {
          created_at: string
          digital_per_week: number
          digital_price_cents: number
          doctor_enabled: boolean
          enabled: boolean
          last_doctor_at: string | null
          niches: string[]
          revision: number
          shop_id: string
          social_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          digital_per_week?: number
          digital_price_cents?: number
          doctor_enabled?: boolean
          enabled?: boolean
          last_doctor_at?: string | null
          niches: string[]
          revision?: number
          shop_id: string
          social_enabled?: boolean
        }
        Update: {
          created_at?: string
          digital_per_week?: number
          digital_price_cents?: number
          doctor_enabled?: boolean
          enabled?: boolean
          last_doctor_at?: string | null
          niches?: string[]
          revision?: number
          shop_id?: string
          social_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "shop_autopilot_settings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_batch_items: {
        Row: {
          batch_id: string
          content: Json | null
          due_at: string
          id: string
          planned_shop_id: string
          reason: string | null
          shop_id: string | null
          slot: number
          source_shop_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          content?: Json | null
          due_at: string
          id?: string
          planned_shop_id?: string
          reason?: string | null
          shop_id?: string | null
          slot: number
          source_shop_id: string
          status?: string
        }
        Update: {
          batch_id?: string
          content?: Json | null
          due_at?: string
          id?: string
          planned_shop_id?: string
          reason?: string | null
          shop_id?: string | null
          slot?: number
          source_shop_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "shop_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_batch_items_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_batch_items_source_shop_id_fkey"
            columns: ["source_shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_batches: {
        Row: {
          finished_at: string | null
          id: string
          lease_owner: string | null
          lease_until: string | null
          number: number
          paused_reason: string | null
          requested_at: string
          requested_by: string
          status: string
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          id?: string
          lease_owner?: string | null
          lease_until?: string | null
          number: number
          paused_reason?: string | null
          requested_at?: string
          requested_by: string
          status?: string
        }
        Update: {
          finished_at?: string | null
          id?: string
          lease_owner?: string | null
          lease_until?: string | null
          number?: number
          paused_reason?: string | null
          requested_at?: string
          requested_by?: string
          status?: string
        }
        Relationships: []
      }
      shop_enquiries: {
        Row: {
          buyer_email: string
          buyer_id: string
          created_at: string
          id: string
          listing_id: string
          message: string
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          buyer_email: string
          buyer_id: string
          created_at?: string
          id?: string
          listing_id: string
          message: string
          seller_id: string
          status?: string
        }
        Update: {
          buyer_email?: string
          buyer_id?: string
          created_at?: string
          id?: string
          listing_id?: string
          message?: string
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_enquiries_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "shop_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_job_runs: {
        Row: {
          checked: number
          finished_at: string | null
          fixed: number
          flags: NonNullable<Json>
          id: string
          kind: string
          period: string
          shop_id: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          checked?: number
          finished_at?: string | null
          fixed?: number
          flags?: NonNullable<Json>
          id?: string
          kind: string
          period: string
          shop_id: string
          started_at?: string
          status?: string
        }
        Update: {
          checked?: number
          finished_at?: string | null
          fixed?: number
          flags?: NonNullable<Json>
          id?: string
          kind?: string
          period?: string
          shop_id?: string
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_job_runs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_job_state: {
        Row: {
          kind: string
          lease_owner: string | null
          lease_until: string | null
          paused_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          lease_owner?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          updated_at?: string
        }
        Update: {
          kind?: string
          lease_owner?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shop_listings: {
        Row: {
          asking_price_cents: number
          created_at: string
          id: string
          seller_id: string
          shop_id: string
          status: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asking_price_cents: number
          created_at?: string
          id?: string
          seller_id: string
          shop_id: string
          status?: string
          summary?: string
          updated_at?: string
        }
        Update: {
          asking_price_cents?: number
          created_at?: string
          id?: string
          seller_id?: string
          shop_id?: string
          status?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_listings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_pagespeed: {
        Row: {
          accessibility: number | null
          attempted_at: string | null
          last_error: string | null
          performance: number | null
          scored_at: string | null
          seo: number | null
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          accessibility?: number | null
          attempted_at?: string | null
          last_error?: string | null
          performance?: number | null
          scored_at?: string | null
          seo?: number | null
          shop_id: string
        }
        Update: {
          accessibility?: number | null
          attempted_at?: string | null
          last_error?: string | null
          performance?: number | null
          scored_at?: string | null
          seo?: number | null
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_pagespeed_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_pdf_files: {
        Row: {
          created_at: string
          id: string
          language: string
          library_product_id: string | null
          original_filename: string
          product_id: string | null
          shop_id: string
          source_id: string | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          language?: string
          library_product_id?: string | null
          original_filename: string
          product_id?: string | null
          shop_id: string
          source_id?: string | null
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          language?: string
          library_product_id?: string | null
          original_filename?: string
          product_id?: string | null
          shop_id?: string
          source_id?: string | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_pdf_files_library_product_id_fkey"
            columns: ["library_product_id"]
            isOneToOne: false
            referencedRelation: "library_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_pdf_files_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_pdf_files_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_push_runs: {
        Row: {
          last_sent_at: string
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          last_sent_at?: string
          shop_id: string
        }
        Update: {
          last_sent_at?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_push_runs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          shop_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          shop_id: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          shop_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_push_subscriptions_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_quality_checks: {
        Row: {
          accessibility: number | null
          check_day: string
          checked_pages: number
          failed_pages: NonNullable<Json>
          finished_at: string | null
          health_status: string
          id: string
          pagespeed_error: string | null
          performance: number | null
          seo: number | null
          shop_id: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          accessibility?: number | null
          check_day: string
          checked_pages?: number
          failed_pages?: NonNullable<Json>
          finished_at?: string | null
          health_status?: string
          id?: string
          pagespeed_error?: string | null
          performance?: number | null
          seo?: number | null
          shop_id: string
          started_at?: string
        }
        Update: {
          accessibility?: number | null
          check_day?: string
          checked_pages?: number
          failed_pages?: NonNullable<Json>
          finished_at?: string | null
          health_status?: string
          id?: string
          pagespeed_error?: string | null
          performance?: number | null
          seo?: number | null
          shop_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_quality_checks_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_team: {
        Row: {
          accepted_at: string | null
          email: string
          expires_at: string
          id: string
          invited_at: string
          invited_by: string
          role: string
          shop_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          email: string
          expires_at?: string
          id?: string
          invited_at?: string
          invited_by: string
          role: string
          shop_id: string
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          invited_at?: string
          invited_by?: string
          role?: string
          shop_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_team_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_transfers: {
        Row: {
          approved_by: string | null
          buyer_email: string
          buyer_id: string | null
          completed_at: string | null
          created_at: string
          id: string
          listing_id: string
          seller_id: string
          shop_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          buyer_email: string
          buyer_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          listing_id: string
          seller_id: string
          shop_id: string
          status?: string
        }
        Update: {
          approved_by?: string | null
          buyer_email?: string
          buyer_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          seller_id?: string
          shop_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_transfers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "shop_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_transfers_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          about: string | null
          accent_color: string
          banner_url: string | null
          contact_email: string | null
          created_at: string
          features: NonNullable<Json>
          google_verification: string | null
          id: string
          is_demo: boolean
          language: string
          logo_svg: string | null
          logo_url: string | null
          logo_variants: Json | null
          managed_by: string | null
          menu: NonNullable<Json>
          menu_base: Json | null
          name: string
          niche: string | null
          owner_id: string | null
          primary_color: string
          published: boolean
          requested_domain: string | null
          slogan: string | null
          slug: string
          theme: string
          title_template: string
          verified_domain: string | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          accent_color?: string
          banner_url?: string | null
          contact_email?: string | null
          created_at?: string
          features?: NonNullable<Json>
          google_verification?: string | null
          id?: string
          is_demo?: boolean
          language?: string
          logo_svg?: string | null
          logo_url?: string | null
          logo_variants?: Json | null
          managed_by?: string | null
          menu?: NonNullable<Json>
          menu_base?: Json | null
          name: string
          niche?: string | null
          owner_id?: string | null
          primary_color?: string
          published?: boolean
          requested_domain?: string | null
          slogan?: string | null
          slug: string
          theme?: string
          title_template?: string
          verified_domain?: string | null
        }
        Update: {
          about?: string | null
          accent_color?: string
          banner_url?: string | null
          contact_email?: string | null
          created_at?: string
          features?: NonNullable<Json>
          google_verification?: string | null
          id?: string
          is_demo?: boolean
          language?: string
          logo_svg?: string | null
          logo_url?: string | null
          logo_variants?: Json | null
          managed_by?: string | null
          menu?: NonNullable<Json>
          menu_base?: Json | null
          name?: string
          niche?: string | null
          owner_id?: string | null
          primary_color?: string
          published?: boolean
          requested_domain?: string | null
          slogan?: string | null
          slug?: string
          theme?: string
          title_template?: string
          verified_domain?: string | null
        }
        Relationships: []
      }
      short_links: {
        Row: {
          clicks: number
          code: string
          created_at: string
          product_id: string
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          code: string
          created_at?: string
          product_id: string
          shop_id: string
        }
        Update: {
          clicks?: number
          code?: string
          created_at?: string
          product_id?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "short_links_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "short_links_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      social_posts: {
        Row: {
          caption: string
          created_at: string
          hashtags: string
          id: string
          media_kinds: NonNullable<Json>
          photo_path: string | null
          post_date: string
          product_id: string | null
          scheduled_at: string | null
          shop_id: string
          source_import_day: string | null
          status: string
          track_code: string
          video_path: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          hashtags?: string
          id?: string
          media_kinds?: NonNullable<Json>
          photo_path?: string | null
          post_date?: string
          product_id?: string | null
          scheduled_at?: string | null
          shop_id: string
          source_import_day?: string | null
          status?: string
          track_code?: string
          video_path?: string | null
        }
        Update: {
          caption?: string
          created_at?: string
          hashtags?: string
          id?: string
          media_kinds?: NonNullable<Json>
          photo_path?: string | null
          post_date?: string
          product_id?: string | null
          scheduled_at?: string | null
          shop_id?: string
          source_import_day?: string | null
          status?: string
          track_code?: string
          video_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_posts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_posts_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      social_publish_receipts: {
        Row: {
          channel: string
          id: string
          post_id: string
          provider_post_id: string
          published_at: string
          shop_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          id?: string
          post_id: string
          provider_post_id: string
          published_at: string
          shop_id: string
          verified_at?: string
        }
        Update: {
          channel?: string
          id?: string
          post_id?: string
          provider_post_id?: string
          published_at?: string
          shop_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_publish_receipts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_publish_receipts_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          shop_id: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          shop_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          shop_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      translation_quota: {
        Row: {
          day: string
          used: number
        }
        ComputedFields: never
        Insert: {
          day: string
          used?: number
        }
        Update: {
          day?: string
          used?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_shop_team: { Args: { _invite: string }; Returns: string }
      accept_shop_transfer: { Args: { _transfer: string }; Returns: undefined }
      acquire_shop_job: {
        Args: { _kind: string; _owner: string }
        Returns: boolean
      }
      apply_prepared_shop_batch: {
        Args: { _batch: string }
        Returns: undefined
      }
      approve_shop_transfer: {
        Args: { _approver: string; _transfer: string }
        Returns: string
      }
      batch_health_evidence: { Args: { _batch: string }; Returns: Json }
      can_edit_shop: { Args: { _shop: string }; Returns: boolean }
      can_view_shop: { Args: { _shop: string }; Returns: boolean }
      cancel_shop_transfer: { Args: { _transfer: string }; Returns: undefined }
      change_shop_team: {
        Args: { _member: string; _role?: string }
        Returns: undefined
      }
      check_discount: {
        Args: { _code: string; _shop: string }
        Returns: number
      }
      cj_acquire_lease: {
        Args: { p_key: string; p_owner: string; p_seconds: number }
        Returns: boolean
      }
      cj_finalize_batches: { Args: Record<PropertyKey, never>; Returns: number }
      cj_next_import_shop: {
        Args: Record<PropertyKey, never>
        Returns: {
          auto_publish: boolean
          category_ids: string[]
          daily_target: number
          destination_country: string
          enabled: boolean
          keywords: string[]
          margin_multiplier: number
          max_delivery_days: number
          min_rating: number
          min_stock: number
          paused_reason: string | null
          prefer_eu: boolean
          shop_id: string
          updated_at: string
          usd_to_eur: number
        }[]
        SetofOptions: {
          from: "*"
          to: "cj_settings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cj_request_backoff: { Args: { _seconds: number }; Returns: string }
      cj_request_slot: { Args: Record<PropertyKey, never>; Returns: string }
      claim_autopilot_job: {
        Args: { _job?: string; _lease: string; _scheduled?: boolean }
        Returns: string
      }
      claim_batch_preparation: {
        Args: { _batch: string; _owner: string }
        Returns: string
      }
      claim_homepage_pagespeed: { Args: { _shop: string }; Returns: boolean }
      claim_pdf_download: {
        Args: { _hash: string }
        Returns: {
          original_filename: string
          storage_path: string
        }[]
      }
      claim_shop_push: { Args: { _shop: string }; Returns: boolean }
      claim_translation_quota: { Args: { _count: number }; Returns: boolean }
      complete_autopilot_digital: {
        Args: {
          _cover: string
          _download?: string
          _job: string
          _product: Json
        }
        Returns: boolean
      }
      complete_autopilot_shop: { Args: { _job: string }; Returns: string }
      contact_shop_seller: {
        Args: { _listing: string; _message: string }
        Returns: string
      }
      enqueue_owner_autopilot: {
        Args: {
          _email: string
          _id: string
          _language: string
          _niches: string[]
          _user: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_ready_product: {
        Args: { _daily_limit?: number; _product: Json; _token_hash: string }
        Returns: Json
      }
      invite_shop_team: {
        Args: { _email: string; _role: string; _shop: string }
        Returns: string
      }
      is_shop_owner: { Args: { _shop: string }; Returns: boolean }
      is_shop_public: { Args: { _shop: string }; Returns: boolean }
      legacy_daily_social_shops: {
        Args: Record<PropertyKey, never>
        Returns: {
          settings: Json
          shop_id: string
        }[]
      }
      live_shop_metrics: {
        Args: Record<PropertyKey, never>
        Returns: {
          broken_pages: Json
          carts_today: number
          current_pages: Json
          name: string
          orders_today: number
          revenue_today: number
          shop_id: string
          slug: string
          views_today: number
          visitors_now: number
          visitors_today: number
        }[]
      }
      market_shop_metrics: { Args: { _listing?: string }; Returns: Json }
      menu_match: {
        Args: { _cat: string; _digital: boolean; _items: Json }
        Returns: string
      }
      product_auto_category: {
        Args: {
          _category: string
          _description: string
          _name: string
          _shop: string
          _skip: string
        }
        Returns: string
      }
      product_match_words: { Args: { _t: string }; Returns: string[] }
      product_word_stem: { Args: { _w: string }; Returns: string }
      product_words: { Args: { _t: string }; Returns: string[] }
      record_shop_activity: {
        Args: { _kind: string; _path: string; _shop: string; _visitor: string }
        Returns: undefined
      }
      request_shop_transfer: {
        Args: { _email: string; _listing: string }
        Returns: string
      }
      request_ten_shop_batch: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      resolve_short_link: {
        Args: { _code: string }
        Returns: {
          product_slug: string
          shop_slug: string
        }[]
      }
      save_shop_listing: {
        Args: {
          _listed: boolean
          _price: number
          _shop: string
          _summary: string
        }
        Returns: string
      }
      scaling_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      schedule_prepared_shop_batch: {
        Args: { _batch: string }
        Returns: undefined
      }
      shop_access_role: { Args: { _shop: string }; Returns: string }
      shop_menu_sync: { Args: { _shop: string }; Returns: undefined }
      shop_quality_metrics: { Args: { _shop?: string }; Returns: Json }
      shop_results: { Args: { _days?: number; _shop: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
