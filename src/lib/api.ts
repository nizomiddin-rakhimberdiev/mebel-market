import { supabase } from '@/integrations/supabase/client';
import type { Category, Product, Order, CreateOrderInput, StoreSettings } from '@/types/database';

// =============================================
// STORE SETTINGS
// =============================================

export async function getStoreSettings(): Promise<StoreSettings | null> {
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .single();
  if (error) return null;
  return data as StoreSettings;
}

export async function updateStoreSettings(updates: Partial<StoreSettings>): Promise<void> {
  const { error } = await supabase
    .from('store_settings')
    .update(updates)
    .eq('id', updates.id || '');
  if (error) throw error;
}

// =============================================
// CATEGORIES
// =============================================

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data || []) as Category[];
}

export async function getAllCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data || []) as Category[];
}

export async function createCategory(input: { name: string; slug: string; sort_order?: number }): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({ ...input, is_active: true })
    .select()
    .single();
  if (error) throw error;
  return data as Category;
}

export async function updateCategory(id: string, updates: Partial<Category>): Promise<void> {
  const { error } = await supabase.from('categories').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

// =============================================
// PRODUCTS
// =============================================

export async function getProducts(params: {
  categoryId?: string;
  search?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ products: Product[]; total: number }> {
  const { categoryId, search, featured, page = 1, limit = 20 } = params;

  let query = supabase
    .from('products')
    .select('*, category:categories(*), images:product_images(*)', { count: 'exact' })
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (categoryId) query = query.eq('category_id', categoryId);
  if (featured) query = query.eq('is_featured', true);
  if (search) query = query.ilike('name', `%${search}%`);

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  return { products: (data || []) as Product[], total: count || 0 };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  return data as Product | null;
}

export async function getAllProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*), images:product_images(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Product[];
}

export async function createProduct(input: Partial<Product>): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data as Product;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<void> {
  const { error } = await supabase.from('products').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

// =============================================
// PRODUCT IMAGES
// =============================================

export async function addProductImage(productId: string, imageUrl: string, isMain = false): Promise<void> {
  if (isMain) {
    await supabase.from('product_images').update({ is_main: false }).eq('product_id', productId);
  }
  const { error } = await supabase.from('product_images').insert({
    product_id: productId,
    image_url: imageUrl,
    is_main: isMain,
    sort_order: 0,
  });
  if (error) throw error;
}

export async function deleteProductImage(imageId: string): Promise<void> {
  const { error } = await supabase.from('product_images').delete().eq('id', imageId);
  if (error) throw error;
}

// =============================================
// ORDERS
// =============================================

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const { items, ...orderData } = input;

  const orderNumber = 'ORD-' + Date.now().toString(36).toUpperCase();
  const totalAmount = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      ...orderData,
      order_number: orderNumber,
      total_amount: totalAmount,
      status: 'new',
      payment_status: 'pending',
    })
    .select()
    .single();

  if (orderError) throw orderError;

  const orderItems = items.map((item) => ({
    order_id: order.id,
    product_id: item.product_id,
    variant_id: item.variant_id || null,
    quantity: item.quantity,
    unit_price: item.unit_price,
    line_total: item.unit_price * item.quantity,
    product_name_snapshot: item.product_name,
    variant_name_snapshot: item.variant_name || null,
  }));

  const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
  if (itemsError) throw itemsError;

  return order as Order;
}

export async function getOrders(params?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; total: number }> {
  const { status, page = 1, limit = 20 } = params || {};

  let query = supabase
    .from('orders')
    .select('*, items:order_items(*)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  return { orders: (data || []) as Order[], total: count || 0 };
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('order_number', orderNumber)
    .maybeSingle();
  if (error) throw error;
  return data as Order | null;
}

export async function updateOrderStatus(id: string, status: string): Promise<void> {
  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) throw error;
}

// =============================================
// CUSTOMERS (admin view)
// =============================================

export async function getCustomers(): Promise<{ id: string; name: string; phone: string; orders_count: number; total_spent: number; created_at: string }[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('customer_name, customer_phone, total_amount, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;

  const customerMap = new Map<string, { name: string; phone: string; orders_count: number; total_spent: number; created_at: string }>();

  for (const order of data || []) {
    const key = order.customer_phone;
    if (customerMap.has(key)) {
      const c = customerMap.get(key)!;
      c.orders_count += 1;
      c.total_spent += order.total_amount;
    } else {
      customerMap.set(key, {
        name: order.customer_name,
        phone: order.customer_phone,
        orders_count: 1,
        total_spent: order.total_amount,
        created_at: order.created_at,
      });
    }
  }

  return Array.from(customerMap.values()).map((c, i) => ({ id: String(i), ...c }));
}
