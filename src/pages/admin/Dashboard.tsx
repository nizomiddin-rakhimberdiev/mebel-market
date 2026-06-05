import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, DollarSign, Users, Clock, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { OrderStatus } from '@/types/database';

const statusColors: Record<OrderStatus, string> = {
  new: 'bg-blue-100 text-blue-800',
  processing: 'bg-yellow-100 text-yellow-800',
  ready: 'bg-green-100 text-green-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  canceled: 'bg-red-100 text-red-800',
};

const statusLabels: Record<OrderStatus, string> = {
  new: 'Yangi',
  processing: 'Tayyorlanmoqda',
  ready: 'Tayyor',
  delivered: 'Yetkazildi',
  canceled: 'Bekor qilindi',
};

function formatPrice(price: number) {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [
        { count: totalOrders },
        { count: newOrders },
        { count: totalProducts },
        { data: revenueOrders },
        { data: customerRows },
      ] = await Promise.all([
        supabase.from('orders').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('orders').select('total_amount').in('status', ['delivered', 'ready', 'processing']),
        supabase.from('orders').select('customer_phone'),
      ]);

      const totalRevenue = revenueOrders?.reduce((s, o) => s + o.total_amount, 0) || 0;
      const uniqueCustomers = new Set(customerRows?.map(r => r.customer_phone)).size;
      return { totalOrders: totalOrders || 0, newOrders: newOrders || 0, totalProducts: totalProducts || 0, totalRevenue, uniqueCustomers };
    },
  });

  const { data: recentOrders } = useQuery({
    queryKey: ['admin-recent-orders'],
    queryFn: async () => {
      const { data } = await supabase
        .from('orders')
        .select('id, order_number, customer_name, total_amount, status, created_at')
        .order('created_at', { ascending: false })
        .limit(8);
      return data || [];
    },
  });

  const { data: chartData } = useQuery({
    queryKey: ['admin-chart'],
    queryFn: async () => {
      const { data } = await supabase
        .from('orders')
        .select('total_amount, created_at')
        .in('status', ['delivered', 'ready', 'processing'])
        .order('created_at', { ascending: true })
        .limit(30);

      const byDay = new Map<string, number>();
      for (const o of data || []) {
        const day = o.created_at.slice(0, 10);
        byDay.set(day, (byDay.get(day) || 0) + o.total_amount);
      }
      return Array.from(byDay.entries()).map(([date, revenue]) => ({ date, revenue }));
    },
  });

  const statCards = [
    { label: 'Jami buyurtmalar', value: stats?.totalOrders, icon: ShoppingCart, color: 'text-blue-600', link: '/admin/orders' },
    { label: 'Yangi buyurtmalar', value: stats?.newOrders, icon: Clock, color: 'text-yellow-600', link: '/admin/orders' },
    { label: 'Faol mahsulotlar', value: stats?.totalProducts, icon: Package, color: 'text-primary', link: '/admin/products' },
    { label: "Noyob mijozlar", value: stats?.uniqueCustomers, icon: Users, color: 'text-purple-600', link: '/admin/customers' },
    { label: 'Jami daromad', value: formatPrice(stats?.totalRevenue || 0), icon: DollarSign, color: 'text-green-600', link: '/admin/financial' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="font-body text-muted-foreground mt-1">Do'kon umumiy ko'rinishi</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, link }) => (
          <Link key={label} to={link} className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between mb-3">
              <Icon className={`w-5 h-5 ${color}`} />
              <TrendingUp className="w-4 h-4 text-muted-foreground/40" />
            </div>
            {isLoading ? (
              <div className="h-7 bg-muted rounded animate-pulse mb-1" />
            ) : (
              <p className="font-display text-2xl font-bold text-foreground">{value}</p>
            )}
            <p className="font-body text-xs text-muted-foreground">{label}</p>
          </Link>
        ))}
      </div>

      {/* Chart */}
      {chartData && chartData.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="font-display text-xl font-semibold text-foreground mb-5">Daromad dinamikasi</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(96 20% 40%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(96 20% 40%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fontSize: 11, fontFamily: 'Inter' }} />
              <YAxis tick={{ fontSize: 11, fontFamily: 'Inter' }} />
              <Tooltip formatter={(v: number) => formatPrice(v)} />
              <Area type="monotone" dataKey="revenue" stroke="hsl(96 20% 40%)" fill="url(#colorRevenue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent orders */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-semibold text-foreground">So'nggi buyurtmalar</h2>
          <Button variant="outline" size="sm" className="font-body" asChild>
            <Link to="/admin/orders">Barchasi</Link>
          </Button>
        </div>
        <div className="space-y-3">
          {recentOrders?.map(order => (
            <Link key={order.id} to={`/admin/orders/${order.id}`} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="font-body text-sm font-medium text-foreground">{order.order_number}</p>
                <p className="font-body text-xs text-muted-foreground">{order.customer_name}</p>
              </div>
              <span className="font-body text-sm text-foreground shrink-0">{formatPrice(order.total_amount)}</span>
              <Badge className={`text-xs font-body shrink-0 ${statusColors[order.status as OrderStatus]}`}>
                {statusLabels[order.status as OrderStatus]}
              </Badge>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
