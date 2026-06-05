export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      store_settings: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      categories: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      products: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      product_images: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      product_variants: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      orders: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      order_items: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
      user_roles: { Row: Record<string, Json>; Insert: Record<string, Json>; Update: Record<string, Json> };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
