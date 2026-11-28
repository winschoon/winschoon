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
      library_products: {
        Row: {
          description: string
          handle: string
          id: string
          image: string | null
          images: Json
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
        Insert: {
          description?: string
          handle: string
          id?: string
          image?: string | null
          images?: Json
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
          description?: string
          handle?: string
          id?: string
          image?: string | null
          images?: Json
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
      orders: {
        Row: {
          address: string | null
          created_at: string
          customer_email: string
          customer_name: string
          id: string
          items: Json
          shop_id: string
          status: string
          total_cents: number
        }
        Insert: {
          address?: string | null
          created_at?: string
          customer_email: string
          customer_name: string
          id?: string
          items?: Json
          shop_id: string
          status?: string
          total_cents?: number
        }
        Update: {
          address?: string | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          id?: string
          items?: Json
          shop_id?: string
          status?: string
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
      pages: {
        Row: {
          body: string
          created_at: string
          id: string
          shop_id: string
          slug: string
          title: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          shop_id: string
          slug: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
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
      product_files: {
        Row: {
          created_at: string
          product_id: string
          shop_id: string
          url: string
        }
        Insert: {
          created_at?: string
          product_id: string
          shop_id: string
          url: string
        }
        Update: {
          created_at?: string
          product_id?: string
          shop_id?: string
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
      products: {
        Row: {
          active: boolean
          affiliate_url: string | null
          category: string | null
          created_at: string
          description: string | null
          digital_format: string
          download_url: string | null
          id: string
          image_url: string | null
          is_affiliate: boolean
          is_digital: boolean
          name: string
          price_cents: number
          reading_content: string
          shop_id: string
          slug: string
          supplier: string | null
        }
        Insert: {
          active?: boolean
          affiliate_url?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          digital_format?: string
          download_url?: string | null
          id?: string
          image_url?: string | null
          is_affiliate?: boolean
          is_digital?: boolean
          name: string
          price_cents?: number
          reading_content?: string
          shop_id: string
          slug: string
          supplier?: string | null
        }
        Update: {
          active?: boolean
          affiliate_url?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          digital_format?: string
          download_url?: string | null
          id?: string
          image_url?: string | null
          is_affiliate?: boolean
          is_digital?: boolean
          name?: string
          price_cents?: number
          reading_content?: string
          shop_id?: string
          slug?: string
          supplier?: string | null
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
      shop_activity: {
        Row: {
          created_at: string
          id: number
          kind: string
          path: string
          shop_id: string
          visitor_id: string
        }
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
      shops: {
        Row: {
          about: string | null
          accent_color: string
          banner_url: string | null
          contact_email: string | null
          created_at: string
          features: Json
          google_verification: string | null
          id: string
          is_demo: boolean
          language: string
          logo_svg: string | null
          logo_url: string | null
          menu: Json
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
        Insert: {
          about?: string | null
          accent_color?: string
          banner_url?: string | null
          contact_email?: string | null
          created_at?: string
          features?: Json
          google_verification?: string | null
          id?: string
          is_demo?: boolean
          language?: string
          logo_svg?: string | null
          logo_url?: string | null
          menu?: Json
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
          features?: Json
          google_verification?: string | null
          id?: string
          is_demo?: boolean
          language?: string
          logo_svg?: string | null
          logo_url?: string | null
          menu?: Json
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
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_shop_owner: { Args: { _shop: string }; Returns: boolean }
      is_shop_public: { Args: { _shop: string }; Returns: boolean }
      live_shop_metrics: {
        Args: never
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
      record_shop_activity: {
        Args: { _kind: string; _path: string; _shop: string; _visitor: string }
        Returns: undefined
      }
      resolve_short_link: {
        Args: { _code: string }
        Returns: {
          product_slug: string
          shop_slug: string
        }[]
      }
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
