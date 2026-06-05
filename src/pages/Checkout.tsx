import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Leaf, MapPin, Package, CreditCard, Phone, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCartStore } from '@/stores/cartStore';
import { createOrder } from '@/lib/api';
import { toast } from 'sonner';
import type { PaymentType, DeliveryType } from '@/types/database';

const schema = z.object({
  customer_name: z.string().min(2, "Ism kamida 2 ta harf"),
  customer_phone: z.string().min(9, "Telefon raqam kiriting"),
  delivery_type: z.enum(['pickup', 'delivery']),
  delivery_address_text: z.string().optional(),
  payment_type: z.enum(['cash', 'card', 'click', 'payme']),
  comment: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

function formatPrice(price: number) {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
}

const PAYMENT_OPTIONS: { value: PaymentType; label: string; desc: string }[] = [
  { value: 'cash', label: 'Naqd pul', desc: 'Yetkazib berishda to\'lash' },
  { value: 'card', label: 'Plastik karta', desc: 'Yetkazib berishda terminal orqali' },
  { value: 'click', label: 'Click', desc: 'Online to\'lov' },
  { value: 'payme', label: 'Payme', desc: 'Online to\'lov' },
];

export default function Checkout() {
  const navigate = useNavigate();
  const { items, getTotalPrice, clearCart } = useCartStore();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      delivery_type: 'delivery',
      payment_type: 'cash',
    },
  });

  const deliveryType = watch('delivery_type');
  const paymentType = watch('payment_type');

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="font-display text-2xl text-muted-foreground mb-4">Savat bo'sh</p>
          <Button asChild className="font-body"><Link to="/">Katalogga</Link></Button>
        </div>
      </div>
    );
  }

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const order = await createOrder({
        customer_name: data.customer_name,
        customer_phone: data.customer_phone,
        delivery_type: data.delivery_type as DeliveryType,
        delivery_address_text: data.delivery_address_text,
        payment_type: data.payment_type as PaymentType,
        comment: data.comment,
        items: items.map(item => ({
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
          unit_price: item.price,
          product_name: item.name,
          variant_name: item.variantName,
        })),
      });

      clearCart();

      // Redirect to Click/Payme if online payment
      if (data.payment_type === 'click' || data.payment_type === 'payme') {
        navigate(`/order-success?order=${order.order_number}&payment=${data.payment_type}`);
      } else {
        navigate(`/order-success?order=${order.order_number}`);
      }
    } catch (err) {
      toast.error("Xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/cart" className="flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Savat
          </Link>
          <Link to="/" className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-primary" />
            <span className="font-display font-bold text-foreground">LuxFurniture</span>
          </Link>
          <div className="w-24" />
        </div>
      </header>

      <main className="container mx-auto px-4 py-10">
        <h1 className="font-display text-4xl font-bold text-foreground mb-8">Buyurtma berish</h1>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Contact */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h2 className="font-display text-2xl font-semibold text-foreground mb-5 flex items-center gap-2">
                  <Phone className="w-5 h-5 text-primary" /> Aloqa ma'lumotlari
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-body text-sm">Ism-familiya *</Label>
                    <Input {...register('customer_name')} placeholder="Alisher Valiyev" className="font-body" />
                    {errors.customer_name && <p className="font-body text-xs text-destructive">{errors.customer_name.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-body text-sm">Telefon *</Label>
                    <Input {...register('customer_phone')} placeholder="+998 90 123 45 67" className="font-body" />
                    {errors.customer_phone && <p className="font-body text-xs text-destructive">{errors.customer_phone.message}</p>}
                  </div>
                </div>
              </div>

              {/* Delivery */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h2 className="font-display text-2xl font-semibold text-foreground mb-5 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" /> Yetkazib berish
                </h2>
                <div className="grid sm:grid-cols-2 gap-3 mb-4">
                  {([
                    { value: 'delivery', label: 'Yetkazib berish', desc: 'Manzilingizga' },
                    { value: 'pickup', label: "O'zi olib ketish", desc: "Do'kondan" },
                  ] as const).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue('delivery_type', opt.value)}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${deliveryType === opt.value ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}
                    >
                      <p className="font-body font-medium text-sm text-foreground">{opt.label}</p>
                      <p className="font-body text-xs text-muted-foreground">{opt.desc}</p>
                    </button>
                  ))}
                </div>
                {deliveryType === 'delivery' && (
                  <div className="space-y-2">
                    <Label className="font-body text-sm">Manzil *</Label>
                    <Textarea {...register('delivery_address_text')} placeholder="Shahar, ko'cha, uy raqami..." className="font-body" rows={2} />
                  </div>
                )}
              </div>

              {/* Payment */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h2 className="font-display text-2xl font-semibold text-foreground mb-5 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" /> To'lov usuli
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {PAYMENT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue('payment_type', opt.value)}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${paymentType === opt.value ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}
                    >
                      <p className="font-body font-medium text-sm text-foreground">{opt.label}</p>
                      <p className="font-body text-xs text-muted-foreground">{opt.desc}</p>
                    </button>
                  ))}
                </div>
                {(paymentType === 'click' || paymentType === 'payme') && (
                  <div className="mt-4 p-4 bg-primary/5 rounded-xl border border-primary/20">
                    <p className="font-body text-sm text-primary">
                      Buyurtmani tasdiqlasangiz, {paymentType === 'click' ? 'Click' : 'Payme'} orqali to'lov havolasi yuboriladi.
                    </p>
                  </div>
                )}
              </div>

              {/* Comment */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h2 className="font-display text-xl font-semibold text-foreground mb-4">Izoh (ixtiyoriy)</h2>
                <Textarea {...register('comment')} placeholder="Qo'shimcha ma'lumot yoki maxsus talablar..." className="font-body" rows={3} />
              </div>
            </div>

            {/* Order summary */}
            <div>
              <div className="bg-card rounded-2xl border border-border p-6 sticky top-24">
                <h2 className="font-display text-2xl font-bold text-foreground mb-5 flex items-center gap-2">
                  <Package className="w-5 h-5 text-primary" /> Buyurtma
                </h2>
                <div className="space-y-3 mb-5">
                  {items.map(item => (
                    <div key={`${item.productId}-${item.variantId}`} className="flex justify-between font-body text-sm">
                      <span className="text-muted-foreground line-clamp-1">{item.name} × {item.quantity}</span>
                      <span className="text-foreground shrink-0">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="border-t border-border pt-3 flex justify-between font-body font-bold text-lg">
                    <span>Jami:</span>
                    <span className="text-primary">{formatPrice(getTotalPrice())}</span>
                  </div>
                </div>
                <Button type="submit" className="w-full font-body h-12" disabled={loading}>
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Buyurtmani tasdiqlash"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
