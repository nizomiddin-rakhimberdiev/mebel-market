import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Phone, ShoppingBag, TrendingUp, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';

function formatPrice(price: number) { return new Intl.NumberFormat('uz-UZ').format(price) + " so'm"; }

export default function AdminCustomers() {
  const [search, setSearch] = useState('');

  const { data: customers, isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => {
      const { data: orders, error } = await supabase
        .from('orders')
        .select('customer_name, customer_phone, total_amount, created_at')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const map = new Map<string, { name: string; phone: string; order_count: number; total_spent: number; last_order_at: string }>();
      for (const o of orders || []) {
        const phone = o.customer_phone;
        if (map.has(phone)) {
          map.get(phone)!.order_count += 1;
          map.get(phone)!.total_spent += o.total_amount;
        } else {
          map.set(phone, { name: o.customer_name, phone, order_count: 1, total_spent: o.total_amount, last_order_at: o.created_at });
        }
      }
      return Array.from(map.values()).sort((a, b) => b.total_spent - a.total_spent);
    },
  });

  const filtered = customers?.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  ) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Mijozlar</h1>
        <p className="font-body text-muted-foreground mt-1">Buyurtma bergan barcha mijozlar</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { icon: Users, label: 'Jami mijozlar', value: customers?.length || 0, color: 'text-primary' },
          { icon: ShoppingBag, label: "Jami buyurtmalar", value: customers?.reduce((s, c) => s + c.order_count, 0) || 0, color: 'text-blue-600' },
          { icon: TrendingUp, label: "Jami savdo", value: formatPrice(customers?.reduce((s, c) => s + c.total_spent, 0) || 0), color: 'text-green-600' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-card rounded-xl border border-border p-4 flex items-center gap-3">
            <Icon className={`w-8 h-8 ${color} shrink-0`} />
            <div>
              <p className="font-body text-xs text-muted-foreground">{label}</p>
              <p className="font-display text-xl font-bold text-foreground">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Ism yoki telefon bo'yicha..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 font-body" />
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center font-body text-muted-foreground">Yuklanmoqda...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center font-body text-muted-foreground">Mijoz topilmadi</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {['Mijoz', 'Telefon', 'Buyurtmalar', 'Jami xarid'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-body text-xs text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.phone} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-body text-sm font-medium text-foreground">{c.name}</td>
                    <td className="px-4 py-3">
                      <a href={`tel:${c.phone}`} className="font-body text-sm text-primary flex items-center gap-1 hover:underline">
                        <Phone className="w-3 h-3" />{c.phone}
                      </a>
                    </td>
                    <td className="px-4 py-3 font-body text-sm text-muted-foreground">{c.order_count} ta</td>
                    <td className="px-4 py-3 font-body text-sm font-semibold text-primary">{formatPrice(c.total_spent)}</td>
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
