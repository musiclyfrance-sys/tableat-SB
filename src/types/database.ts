// ============================================================
// TABLEAT — Types TypeScript de la base de données
// Correspond exactement au schéma Supabase
// ============================================================

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type Database = {
  public: {
    Tables: {
      restaurants: {
        Row: {
          id: string
          name: string
          slug: string
          description_fr: string | null
          description_ar: string | null
          description_en: string | null
          logo_url: string | null
          pack: 1 | 2 | 3
          status: 'trial' | 'active' | 'inactive'
          google_my_business_url: string | null
          primary_color: string | null
          secondary_color: string | null
          social_instagram: string | null
          social_facebook: string | null
          social_linkedin: string | null
          bg_type: string | null
          bg_value: string | null
          tva_rate: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['restaurants']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['restaurants']['Insert']>
      }
      users: {
        Row: {
          id: string
          restaurant_id: string
          role: 'manager' | 'serveur' | 'cuisine'
          name: string
          email: string
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['users']['Insert']>
      }
      tables: {
        Row: {
          id: string
          restaurant_id: string
          internal_name: string
          qr_token: string
          status: 'libre' | 'commande_en_cours' | 'servi_attente_paiement' | 'cash_a_encaisser'
          position_x: number
          position_y: number
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['tables']['Row'], 'id' | 'qr_token' | 'created_at'>
        Update: Partial<Database['public']['Tables']['tables']['Insert']>
      }
      categories: {
        Row: {
          id: string
          restaurant_id: string
          name_fr: string
          name_ar: string | null
          name_en: string | null
          display_order: number
          is_active: boolean
          image_url: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['categories']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['categories']['Insert']>
      }
      dishes: {
        Row: {
          id: string
          restaurant_id: string
          category_id: string
          name_fr: string
          name_ar: string | null
          name_en: string | null
          description_fr: string | null
          description_ar: string | null
          description_en: string | null
          price: number
          image_url: string | null
          is_available: boolean
          is_vegetarian: boolean
          is_spicy: boolean
          is_new: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['dishes']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['dishes']['Insert']>
      }
      sessions: {
        Row: {
          id: string
          restaurant_id: string
          table_id: string
          guest_name: string
          guest_email: string
          language: 'fr' | 'ar' | 'en'
          status: 'active' | 'paying' | 'closed'
          opened_at: string
          closed_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['sessions']['Row'], 'id' | 'opened_at'>
        Update: Partial<Database['public']['Tables']['sessions']['Insert']>
      }
      orders: {
        Row: {
          id: string
          restaurant_id: string
          session_id: string
          table_id: string
          status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
          payment_method: 'cash' | 'card' | null
          payment_status: 'pending' | 'paid'
          subtotal: number
          tip_amount: number
          tip_percent: number
          total_amount: number
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['orders']['Insert']>
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          dish_id: string
          dish_name: string
          dish_price: number
          quantity: number
          note: string | null
          paid_by_email: string | null
          /**
           * Statut cuisine par plat (migration 010).
           * Permet au chef de cocher chaque plat individuellement — par exemple
           * l'entrée passe en 'ready' pendant que le plat reste 'preparing'.
           * Un trigger DB recalcule orders.status = min(items.status) pour garder
           * la compatibilité ascendante avec le reste de l'app.
           */
          status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered'
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['order_items']['Row'], 'id' | 'created_at' | 'status'> & { status?: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' }
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>
      }
      server_calls: {
        Row: {
          id: string
          restaurant_id: string
          session_id: string
          table_id: string
          reason: 'call' | 'payment_cash'
          status: 'pending' | 'handled'
          created_at: string
          handled_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['server_calls']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['server_calls']['Insert']>
      }
      daily_reports: {
        Row: {
          id: string
          restaurant_id: string
          report_date: string
          total_orders: number
          total_revenue: number
          card_revenue: number
          cash_revenue: number
          total_tips: number
          covers_count: number
          average_basket: number
          anomaly_amount: number
          status: 'ok' | 'anomaly'
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['daily_reports']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['daily_reports']['Insert']>
      }
      // Migration 011 — add-ons / personnalisation plat
      dish_modifier_groups: {
        Row: {
          id: string
          dish_id: string
          name_fr: string
          name_ar: string | null
          name_en: string | null
          subtitle_fr: string | null
          subtitle_ar: string | null
          subtitle_en: string | null
          selection_mode: 'single' | 'multi'
          is_required: boolean
          min_select: number
          max_select: number | null
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['dish_modifier_groups']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['dish_modifier_groups']['Insert']>
      }
      dish_modifier_options: {
        Row: {
          id: string
          group_id: string
          name_fr: string
          name_ar: string | null
          name_en: string | null
          price_delta: number
          display_order: number
          is_available: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['dish_modifier_options']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['dish_modifier_options']['Insert']>
      }
      order_item_modifiers: {
        Row: {
          id: string
          order_item_id: string
          group_id: string | null
          option_id: string | null
          group_name: string
          option_name: string
          price_delta: number
          display_order: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['order_item_modifiers']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['order_item_modifiers']['Insert']>
      }
      demo_requests: {
        Row: {
          id: string
          name: string
          restaurant_name: string
          city: string
          phone: string
          email: string
          pack_interest: string | null
          status: 'pending' | 'contacted' | 'converted' | 'rejected'
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          restaurant_name: string
          city: string
          phone: string
          email: string
          pack_interest?: string | null
          status?: 'pending' | 'contacted' | 'converted' | 'rejected'
          notes?: string | null
          created_at?: string
        }
        Update: {
          name?: string
          restaurant_name?: string
          city?: string
          phone?: string
          email?: string
          pack_interest?: string | null
          status?: 'pending' | 'contacted' | 'converted' | 'rejected'
          notes?: string | null
        }
      }
    }
  }
}

// Types raccourcis pour usage dans le code
export type Restaurant = Database['public']['Tables']['restaurants']['Row']
export type User = Database['public']['Tables']['users']['Row']
export type Table = Database['public']['Tables']['tables']['Row']
export type Category = Database['public']['Tables']['categories']['Row']
export type Dish = Database['public']['Tables']['dishes']['Row']
export type Session = Database['public']['Tables']['sessions']['Row']
export type Order = Database['public']['Tables']['orders']['Row']
export type OrderItem = Database['public']['Tables']['order_items']['Row']
export type ServerCall = Database['public']['Tables']['server_calls']['Row']
export type DailyReport = Database['public']['Tables']['daily_reports']['Row']
export type DishModifierGroup  = Database['public']['Tables']['dish_modifier_groups']['Row']
export type DishModifierOption = Database['public']['Tables']['dish_modifier_options']['Row']
export type OrderItemModifier  = Database['public']['Tables']['order_item_modifiers']['Row']

// Types utilitaires
export type OrderWithItems = Order & { order_items: OrderItem[] }
export type SessionWithOrders = Session & { orders: OrderWithItems[] }
export type CategoryWithDishes = Category & { dishes: Dish[] }
export type UserRole = 'manager' | 'serveur' | 'cuisine'
export type Pack = 1 | 2 | 3
