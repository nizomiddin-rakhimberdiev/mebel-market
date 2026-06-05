export type DeliveryType = 'pickup' | 'delivery';
export type PaymentType = 'cash' | 'card' | 'click' | 'payme';
export type OrderStatus = 'new' | 'processing' | 'ready' | 'delivered' | 'canceled';

export interface StoreSettings {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  telegram_bot_token: string | null;
  telegram_chat_id: string | null;
  working_hours: string | null;
  instagram_url: string | null;
  telegram_url: string | null;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  sku: string | null;
  price: number;
  old_price: number | null;
  stock_qty: number;
  min_order_qty: number;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  category?: Category;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  value: string;
  price_override: number | null;
  stock_qty: number;
  is_active: boolean;
  created_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  is_main: boolean;
  sort_order: number;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_type: DeliveryType;
  delivery_lat: number | null;
  delivery_lng: number | null;
  delivery_address_text: string | null;
  payment_type: PaymentType;
  payment_status: 'pending' | 'paid' | 'failed';
  status: OrderStatus;
  total_amount: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  product_name_snapshot: string;
  variant_name_snapshot: string | null;
  created_at: string;
}

export interface CreateOrderInput {
  customer_name: string;
  customer_phone: string;
  delivery_type: DeliveryType;
  delivery_lat?: number;
  delivery_lng?: number;
  delivery_address_text?: string;
  payment_type: PaymentType;
  comment?: string;
  items: {
    product_id: string;
    variant_id?: string;
    quantity: number;
    unit_price: number;
    product_name: string;
    variant_name?: string;
  }[];
}
