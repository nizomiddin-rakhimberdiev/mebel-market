import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Eye, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { updateOrderStatus } from '@/lib/api';
import type { Order, OrderStatus } from '@/types/database';

const statusColors: Record<OrderStatus, string> = {
  new: 'bg-blue-100 text-blue-800',
  processing: 'bg-yellow-100 text-yellow-800',
  ready: 'bg-green-100 text-green-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  canceled: 'bg-red-100 text-red-800',
};
const statusLabels: Record<OrderStatus, string> = {
  new: 'Yangi', processing: 'Tayyorlanmoqda', ready: 'Tayyor', delivered: 'Yetkazildi', canceled: 'Bekor qilindi',
};

function formatPrice(price: number) { return new Intl.NumberFormat('uz-UZ').format(price) + " so'm"; }

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');

  const { data: orders, isLoading, refetch } = useQuery({
    queryKey: ['admin-orders', statusFilter],
    queryFn: async () => {
      let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (statusFilter !== 'all') query = query.eq('status', statusFilter);
      const { data, error } = await query;
      if (error) throw error;
      return data as Order[];
    },
  });

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateOrderStatus(id, status),
    onSuccess: () => { toast.success("Status yangilandi"); queryClient.invalidateQueries({ queryKey: ['admin-orders'] }); },
    onError: () => toast.error("Xatolik"),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Buyurtmalar</h1>
          <p className="font-body text-muted-foreground mt-1">{orders?.length || 0} ta buyurtma</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <SelectTrigger className="w-44 font-body"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="font-body">Barchasi</SelectItem>
              {Object.entries(statusLabels).map(([v, l]) => <SelectItem key={v} value={v} className="font-body">{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()}><RefreshCw className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center font-body text-muted-foreground">Yuklanmoqda...</div>
        ) : orders?.length === 0 ? (
          <div className="p-12 text-center font-body text-muted-foreground">Buyurtma yo'q</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {['Raqam', 'Mijoz', 'Telefon', 'Jami', 'Status', "Amallar"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-body text-xs text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders?.map(order => (
                  <tr key={order.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-body text-sm font-medium">{order.order_number}</td>
                    <td className="px-4 py-3 font-body text-sm">{order.customer_name}</td>
                    <td className="px-4 py-3 font-body text-sm text-muted-foreground">{order.customer_phone}</td>
                    <td className="px-4 py-3 font-body text-sm font-medium text-primary">{formatPrice(order.total_amount)}</td>
                    <td className="px-4 py-3">
                      <Select
                        value={order.status}
                        onValueChange={(v) => mutation.mutate({ id: order.id, status: v })}
                      >
                        <SelectTrigger className="w-36 h-8 text-xs font-body">
                          <Badge className={`text-xs ${statusColors[order.status as OrderStatus]}`}>
                            {statusLabels[order.status as OrderStatus]}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(statusLabels).map(([v, l]) => <SelectItem key={v} value={v} className="font-body text-xs">{l}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/admin/orders/${order.id}`}><Eye className="w-4 h-4" /></Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
