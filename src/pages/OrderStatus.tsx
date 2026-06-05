import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Leaf, Package, CheckCircle, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getOrderByNumber } from '@/lib/api';

const STATUS_MAP = {
  new: { label: 'Yangi', color: 'bg-blue-100 text-blue-700', icon: Package },
  processing: { label: 'Tayyorlanmoqda', color: 'bg-yellow-100 text-yellow-700', icon: Loader2 },
  ready: { label: 'Tayyor', color: 'bg-primary/10 text-primary', icon: CheckCircle },
  delivered: { label: 'Yetkazildi', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  canceled: { label: 'Bekor qilindi', color: 'bg-red-100 text-red-700', icon: XCircle },
};

function formatPrice(price: number) {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
}

export default function OrderStatus() {
  const { orderNumber } = useParams<{ orderNumber: string }>();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderNumber],
    queryFn: () => getOrderByNumber(orderNumber!),
    enabled: !!orderNumber,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center">
          <p className="font-display text-2xl text-muted-foreground mb-4">Buyurtma topilmadi</p>
          <Button asChild className="font-body"><Link to="/">Bosh sahifaga</Link></Button>
        </div>
      </div>
    );
  }

  const status = STATUS_MAP[order.status] || STATUS_MAP.new;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Bosh sahifa
          </Link>
          <Link to="/" className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-primary" />
            <span className="font-display font-bold text-foreground">LuxFurniture</span>
          </Link>
          <div className="w-24" />
        </div>
      </header>

      <main className="container mx-auto px-4 py-10 max-w-xl">
        <h1 className="font-display text-3xl font-bold text-foreground mb-6">Buyurtma holati</h1>

        <div className="bg-card rounded-2xl border border-border p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <p className="font-body font-medium text-foreground">{order.order_number}</p>
            <span className={`font-body text-xs font-medium px-3 py-1 rounded-full ${status.color}`}>{status.label}</span>
          </div>
          <p className="font-body text-sm text-muted-foreground">{new Date(order.created_at).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
        </div>

        <div className="bg-card rounded-2xl border border-border p-6 mb-4">
          <h2 className="font-display text-xl font-semibold text-foreground mb-4">Mahsulotlar</h2>
          <div className="space-y-3">
            {order.items?.map(item => (
              <div key={item.id} className="flex justify-between font-body text-sm">
                <span className="text-muted-foreground">{item.product_name_snapshot} × {item.quantity}</span>
                <span className="text-foreground">{formatPrice(item.line_total)}</span>
              </div>
            ))}
            <div className="border-t border-border pt-3 flex justify-between font-body font-semibold">
              <span>Jami:</span>
              <span className="text-primary">{formatPrice(order.total_amount)}</span>
            </div>
          </div>
        </div>

        <Button className="w-full font-body" asChild>
          <Link to="/">Katalogga qaytish</Link>
        </Button>
      </main>
    </div>
  );
}
