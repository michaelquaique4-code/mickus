export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      business_rules: {
        Row: {
          battery_degradation_curve: Json;
          cash_out_rate: number;
          condition_deductions: Json;
          created_at: string;
          created_by: string | null;
          id: string;
          inventory_adjustment_pct: number;
          is_active: boolean;
          margin_by_age_tier: Json;
          storage_uplift: Json;
          store_credit_rate: number;
          target_roi_pct: number;
          version_label: string;
          warranty_reserve_pct: number;
        };
        Insert: {
          battery_degradation_curve: Json;
          cash_out_rate?: number;
          condition_deductions: Json;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          inventory_adjustment_pct?: number;
          is_active?: boolean;
          margin_by_age_tier: Json;
          storage_uplift: Json;
          store_credit_rate?: number;
          target_roi_pct?: number;
          version_label: string;
          warranty_reserve_pct?: number;
        };
        Update: {
          battery_degradation_curve?: Json;
          cash_out_rate?: number;
          condition_deductions?: Json;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          inventory_adjustment_pct?: number;
          is_active?: boolean;
          margin_by_age_tier?: Json;
          storage_uplift?: Json;
          store_credit_rate?: number;
          target_roi_pct?: number;
          version_label?: string;
          warranty_reserve_pct?: number;
        };
        Relationships: [];
      };
      condition_options: {
        Row: {
          applies_to_condition_engine: boolean;
          category: string;
          code: string;
          group_key: string;
          helper_text: string | null;
          id: string;
          internal_deduction_type: string;
          internal_deduction_value: number;
          is_active: boolean;
          label_customer_facing: string;
          repair_type: string | null;
          sort_order: number;
        };
        Insert: {
          applies_to_condition_engine?: boolean;
          category: string;
          code: string;
          group_key: string;
          helper_text?: string | null;
          id?: string;
          internal_deduction_type: string;
          internal_deduction_value?: number;
          is_active?: boolean;
          label_customer_facing: string;
          repair_type?: string | null;
          sort_order?: number;
        };
        Update: {
          applies_to_condition_engine?: boolean;
          category?: string;
          code?: string;
          group_key?: string;
          helper_text?: string | null;
          id?: string;
          internal_deduction_type?: string;
          internal_deduction_value?: number;
          is_active?: boolean;
          label_customer_facing?: string;
          repair_type?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      delivery_zones: {
        Row: {
          created_at: string;
          fee_ghs: number;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          fee_ghs?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          fee_ghs?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      device_models: {
        Row: {
          brand: string;
          colors: Json;
          created_at: string;
          family: string;
          id: string;
          is_active: boolean;
          model_name: string;
          original_msrp_usd: number;
          release_date: string;
          storage_options: Json;
        };
        Insert: {
          brand: string;
          colors?: Json;
          created_at?: string;
          family: string;
          id?: string;
          is_active?: boolean;
          model_name: string;
          original_msrp_usd?: number;
          release_date: string;
          storage_options?: Json;
        };
        Update: {
          brand?: string;
          colors?: Json;
          created_at?: string;
          family?: string;
          id?: string;
          is_active?: boolean;
          model_name?: string;
          original_msrp_usd?: number;
          release_date?: string;
          storage_options?: Json;
        };
        Relationships: [];
      };
      devices: {
        Row: {
          background_color: string | null;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          series_id: string;
          slug: string;
          sort_order: number;
          spec_sheet: Json;
          status: string;
          updated_at: string;
        };
        Insert: {
          background_color?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          series_id: string;
          slug: string;
          sort_order?: number;
          spec_sheet?: Json;
          status?: string;
          updated_at?: string;
        };
        Update: {
          background_color?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          series_id?: string;
          slug?: string;
          sort_order?: number;
          spec_sheet?: Json;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "devices_series_id_fkey";
            columns: ["series_id"];
            isOneToOne: false;
            referencedRelation: "series";
            referencedColumns: ["id"];
          },
        ];
      };
      discount_codes: {
        Row: {
          code: string;
          created_at: string;
          device_id: string | null;
          discount_type: string;
          discount_value: number;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          max_claims: number | null;
          max_use_per_customer: number | null;
          min_order_amount: number | null;
          starts_at: string | null;
          updated_at: string;
          usage_count: number;
        };
        Insert: {
          code: string;
          created_at?: string;
          device_id?: string | null;
          discount_type?: string;
          discount_value?: number;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_claims?: number | null;
          max_use_per_customer?: number | null;
          min_order_amount?: number | null;
          starts_at?: string | null;
          updated_at?: string;
          usage_count?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          device_id?: string | null;
          discount_type?: string;
          discount_value?: number;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_claims?: number | null;
          max_use_per_customer?: number | null;
          min_order_amount?: number | null;
          starts_at?: string | null;
          updated_at?: string;
          usage_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "discount_codes_device_id_fkey";
            columns: ["device_id"];
            isOneToOne: false;
            referencedRelation: "devices";
            referencedColumns: ["id"];
          },
        ];
      };
      exchange_rates: {
        Row: {
          captured_at: string;
          id: string;
          source: string | null;
          usd_to_ghs: number;
        };
        Insert: {
          captured_at?: string;
          id?: string;
          source?: string | null;
          usd_to_ghs: number;
        };
        Update: {
          captured_at?: string;
          id?: string;
          source?: string | null;
          usd_to_ghs?: number;
        };
        Relationships: [];
      };
      manager_overrides: {
        Row: {
          approved_by: string | null;
          approved_offer: number;
          created_at: string;
          id: string;
          lost_margin: number;
          original_offer: number;
          quote_id: string;
          reason: string;
          staff_id: string | null;
        };
        Insert: {
          approved_by?: string | null;
          approved_offer: number;
          created_at?: string;
          id?: string;
          lost_margin?: number;
          original_offer: number;
          quote_id: string;
          reason: string;
          staff_id?: string | null;
        };
        Update: {
          approved_by?: string | null;
          approved_offer?: number;
          created_at?: string;
          id?: string;
          lost_margin?: number;
          original_offer?: number;
          quote_id?: string;
          reason?: string;
          staff_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "manager_overrides_quote_id_fkey";
            columns: ["quote_id"];
            isOneToOne: false;
            referencedRelation: "quotes";
            referencedColumns: ["id"];
          },
        ];
      };
      market_values: {
        Row: {
          apple_benchmark_captured_at: string | null;
          apple_benchmark_usd: number | null;
          created_at: string;
          created_by: string | null;
          device_model_id: string;
          effective_date: string;
          ghana_market_source: string | null;
          ghana_market_value_ghs: number;
          id: string;
          notes: string | null;
          storage_gb: number;
        };
        Insert: {
          apple_benchmark_captured_at?: string | null;
          apple_benchmark_usd?: number | null;
          created_at?: string;
          created_by?: string | null;
          device_model_id: string;
          effective_date?: string;
          ghana_market_source?: string | null;
          ghana_market_value_ghs: number;
          id?: string;
          notes?: string | null;
          storage_gb: number;
        };
        Update: {
          apple_benchmark_captured_at?: string | null;
          apple_benchmark_usd?: number | null;
          created_at?: string;
          created_by?: string | null;
          device_model_id?: string;
          effective_date?: string;
          ghana_market_source?: string | null;
          ghana_market_value_ghs?: number;
          id?: string;
          notes?: string | null;
          storage_gb?: number;
        };
        Relationships: [
          {
            foreignKeyName: "market_values_device_model_id_fkey";
            columns: ["device_model_id"];
            isOneToOne: false;
            referencedRelation: "device_models";
            referencedColumns: ["id"];
          },
        ];
      };
      marketing_subscribers: {
        Row: {
          created_at: string;
          email: string;
          full_name: string | null;
          id: string;
          is_subscribed: boolean;
          phone: string | null;
          source: string;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          email: string;
          full_name?: string | null;
          id?: string;
          is_subscribed?: boolean;
          phone?: string | null;
          source?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string | null;
          id?: string;
          is_subscribed?: boolean;
          phone?: string | null;
          source?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          created_at: string;
          device_name: string;
          id: string;
          image_url: string | null;
          options_label: string | null;
          order_id: string;
          price_at_purchase: number;
          quantity: number;
          variant_id: string | null;
        };
        Insert: {
          created_at?: string;
          device_name: string;
          id?: string;
          image_url?: string | null;
          options_label?: string | null;
          order_id: string;
          price_at_purchase: number;
          quantity: number;
          variant_id?: string | null;
        };
        Update: {
          created_at?: string;
          device_name?: string;
          id?: string;
          image_url?: string | null;
          options_label?: string | null;
          order_id?: string;
          price_at_purchase?: number;
          quantity?: number;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "variants";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          address: string;
          city: string | null;
          created_at: string;
          customer_name: string;
          email: string;
          id: string;
          notes: string | null;
          order_number: string;
          payment_status: string;
          paystack_reference: string | null;
          phone: string;
          status: string;
          stock_applied: boolean;
          total_ghs: number;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          address: string;
          city?: string | null;
          created_at?: string;
          customer_name: string;
          email: string;
          id?: string;
          notes?: string | null;
          order_number?: string;
          payment_status?: string;
          paystack_reference?: string | null;
          phone: string;
          status?: string;
          stock_applied?: boolean;
          total_ghs?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          address?: string;
          city?: string | null;
          created_at?: string;
          customer_name?: string;
          email?: string;
          id?: string;
          notes?: string | null;
          order_number?: string;
          payment_status?: string;
          paystack_reference?: string | null;
          phone?: string;
          status?: string;
          stock_applied?: boolean;
          total_ghs?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          alt_text: string | null;
          created_at: string;
          device_id: string;
          id: string;
          image_url: string;
          sort_order: number;
          variant_id: string | null;
        };
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          device_id: string;
          id?: string;
          image_url: string;
          sort_order?: number;
          variant_id?: string | null;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          device_id?: string;
          id?: string;
          image_url?: string;
          sort_order?: number;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_device_id_fkey";
            columns: ["device_id"];
            isOneToOne: false;
            referencedRelation: "devices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_images_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "variants";
            referencedColumns: ["id"];
          },
        ];
      };
      product_options: {
        Row: {
          created_at: string;
          device_id: string;
          id: string;
          name: string;
          sort_order: number;
          updated_at: string;
          values: Json;
        };
        Insert: {
          created_at?: string;
          device_id: string;
          id?: string;
          name: string;
          sort_order?: number;
          updated_at?: string;
          values?: Json;
        };
        Update: {
          created_at?: string;
          device_id?: string;
          id?: string;
          name?: string;
          sort_order?: number;
          updated_at?: string;
          values?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "product_options_device_id_fkey";
            columns: ["device_id"];
            isOneToOne: false;
            referencedRelation: "devices";
            referencedColumns: ["id"];
          },
        ];
      };
      product_settings: {
        Row: {
          created_at: string;
          delivery_address_mode: string;
          delivery_note_mode: string;
          device_id: string;
          id: string;
          notification_emails: Json;
          redirect_url: string | null;
          split_mode: string;
          success_message: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          delivery_address_mode?: string;
          delivery_note_mode?: string;
          device_id: string;
          id?: string;
          notification_emails?: Json;
          redirect_url?: string | null;
          split_mode?: string;
          success_message?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          delivery_address_mode?: string;
          delivery_note_mode?: string;
          device_id?: string;
          id?: string;
          notification_emails?: Json;
          redirect_url?: string | null;
          split_mode?: string;
          success_message?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_settings_device_id_fkey";
            columns: ["device_id"];
            isOneToOne: true;
            referencedRelation: "devices";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
        };
        Relationships: [];
      };
      quotes: {
        Row: {
          breakdown: Json;
          business_rules_version: string | null;
          calculated_offer_ghs: number;
          calculated_offer_usd: number;
          created_at: string;
          customer_id: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          customer_whatsapp: string | null;
          devices: Json;
          exchange_rate_id: string | null;
          expires_at: string;
          id: string;
          market_value_snapshot: Json;
          payout_mode: string;
          published_customer_price_ghs: number;
          published_customer_price_usd: number;
          quote_number: string;
          status: string;
          target_new_device_id: string | null;
          target_new_device_label: string | null;
          target_new_device_price_ghs: number | null;
          usd_to_ghs: number;
        };
        Insert: {
          breakdown?: Json;
          business_rules_version?: string | null;
          calculated_offer_ghs?: number;
          calculated_offer_usd?: number;
          created_at?: string;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          customer_whatsapp?: string | null;
          devices?: Json;
          exchange_rate_id?: string | null;
          expires_at?: string;
          id?: string;
          market_value_snapshot?: Json;
          payout_mode?: string;
          published_customer_price_ghs?: number;
          published_customer_price_usd?: number;
          quote_number?: string;
          status?: string;
          target_new_device_id?: string | null;
          target_new_device_label?: string | null;
          target_new_device_price_ghs?: number | null;
          usd_to_ghs?: number;
        };
        Update: {
          breakdown?: Json;
          business_rules_version?: string | null;
          calculated_offer_ghs?: number;
          calculated_offer_usd?: number;
          created_at?: string;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          customer_whatsapp?: string | null;
          devices?: Json;
          exchange_rate_id?: string | null;
          expires_at?: string;
          id?: string;
          market_value_snapshot?: Json;
          payout_mode?: string;
          published_customer_price_ghs?: number;
          published_customer_price_usd?: number;
          quote_number?: string;
          status?: string;
          target_new_device_id?: string | null;
          target_new_device_label?: string | null;
          target_new_device_price_ghs?: number | null;
          usd_to_ghs?: number;
        };
        Relationships: [
          {
            foreignKeyName: "quotes_business_rules_version_fkey";
            columns: ["business_rules_version"];
            isOneToOne: false;
            referencedRelation: "business_rules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotes_exchange_rate_id_fkey";
            columns: ["exchange_rate_id"];
            isOneToOne: false;
            referencedRelation: "exchange_rates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quotes_target_new_device_id_fkey";
            columns: ["target_new_device_id"];
            isOneToOne: false;
            referencedRelation: "device_models";
            referencedColumns: ["id"];
          },
        ];
      };
      repair_costs: {
        Row: {
          cost_ghs: number;
          cost_usd: number | null;
          device_model_id: string;
          id: string;
          repair_type: string;
          updated_at: string;
          vendor: string | null;
        };
        Insert: {
          cost_ghs: number;
          cost_usd?: number | null;
          device_model_id: string;
          id?: string;
          repair_type: string;
          updated_at?: string;
          vendor?: string | null;
        };
        Update: {
          cost_ghs?: number;
          cost_usd?: number | null;
          device_model_id?: string;
          id?: string;
          repair_type?: string;
          updated_at?: string;
          vendor?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "repair_costs_device_model_id_fkey";
            columns: ["device_model_id"];
            isOneToOne: false;
            referencedRelation: "device_models";
            referencedColumns: ["id"];
          },
        ];
      };
      series: {
        Row: {
          created_at: string;
          hero_image_url: string | null;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          tagline: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          hero_image_url?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
          tagline?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          hero_image_url?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
          tagline?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      trade_in_devices: {
        Row: {
          authenticity_note: string | null;
          battery_authenticity_flag: string;
          battery_replaced_answer: string | null;
          breakdown: Json;
          color: string | null;
          condition_answers: Json;
          created_at: string;
          device_label: string;
          device_model_id: string | null;
          estimated_value_ghs: number;
          estimated_value_usd: number;
          id: string;
          quote_id: string;
          reported_battery_health_pct: number | null;
          storage_gb: number | null;
        };
        Insert: {
          authenticity_note?: string | null;
          battery_authenticity_flag?: string;
          battery_replaced_answer?: string | null;
          breakdown?: Json;
          color?: string | null;
          condition_answers?: Json;
          created_at?: string;
          device_label: string;
          device_model_id?: string | null;
          estimated_value_ghs?: number;
          estimated_value_usd?: number;
          id?: string;
          quote_id: string;
          reported_battery_health_pct?: number | null;
          storage_gb?: number | null;
        };
        Update: {
          authenticity_note?: string | null;
          battery_authenticity_flag?: string;
          battery_replaced_answer?: string | null;
          breakdown?: Json;
          color?: string | null;
          condition_answers?: Json;
          created_at?: string;
          device_label?: string;
          device_model_id?: string | null;
          estimated_value_ghs?: number;
          estimated_value_usd?: number;
          id?: string;
          quote_id?: string;
          reported_battery_health_pct?: number | null;
          storage_gb?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "trade_in_devices_device_model_id_fkey";
            columns: ["device_model_id"];
            isOneToOne: false;
            referencedRelation: "device_models";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "trade_in_devices_quote_id_fkey";
            columns: ["quote_id"];
            isOneToOne: false;
            referencedRelation: "quotes";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      variants: {
        Row: {
          condition: string;
          created_at: string;
          device_id: string;
          id: string;
          is_active: boolean;
          low_stock_threshold: number | null;
          max_order: number | null;
          min_order: number | null;
          model_variant: string | null;
          price_ghs: number;
          sim_type: string | null;
          sku: string | null;
          stock_quantity: number;
          storage_gb: number | null;
          storage_label: string | null;
          unlimited_stock: boolean;
          updated_at: string;
        };
        Insert: {
          condition?: string;
          created_at?: string;
          device_id: string;
          id?: string;
          is_active?: boolean;
          low_stock_threshold?: number | null;
          max_order?: number | null;
          min_order?: number | null;
          model_variant?: string | null;
          price_ghs: number;
          sim_type?: string | null;
          sku?: string | null;
          stock_quantity?: number;
          storage_gb?: number | null;
          storage_label?: string | null;
          unlimited_stock?: boolean;
          updated_at?: string;
        };
        Update: {
          condition?: string;
          created_at?: string;
          device_id?: string;
          id?: string;
          is_active?: boolean;
          low_stock_threshold?: number | null;
          max_order?: number | null;
          min_order?: number | null;
          model_variant?: string | null;
          price_ghs?: number;
          sim_type?: string | null;
          sku?: string | null;
          stock_quantity?: number;
          storage_gb?: number | null;
          storage_label?: string | null;
          unlimited_stock?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "variants_device_id_fkey";
            columns: ["device_id"];
            isOneToOne: false;
            referencedRelation: "devices";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      apply_order_stock: { Args: { _order_id: string }; Returns: undefined };
    };
    Enums: {
      app_role: "admin" | "staff";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff"],
    },
  },
} as const;
