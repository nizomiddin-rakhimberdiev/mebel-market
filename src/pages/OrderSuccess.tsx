import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Leaf, Package, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get('order');
  const payment = searchParams.get('payment');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-primary" />
        </div>
        <h1 className="font-display text-4xl font-bold text-foreground mb-3">Buyurtma qabul qilindi!</h1>
        {orderNumber && (
          <p className="font-body text-muted-foreground mb-2">
            Buyurtma raqami: <span className="font-medium text-foreground">{orderNumber}</span>
          </p>
        )}
        {payment && (
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-6 mt-4">
            <p className="font-body text-sm text-primary">
              {payment === 'click' ? 'Click' : 'Payme'} orqali to'lov uchun telefon raqamingizga havola yuboriladi.
            </p>
          </div>
        )}
        {!payment && (
          <p className="font-body text-muted-foreground mb-6 mt-2">
            Tez orada operatorimiz siz bilan bog'lanadi va buyurtma tafsilotlarini tasdiqlaydi.
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
          {orderNumber && (
            <Button variant="outline" className="font-body gap-2" asChild>
              <Link to={`/order/${orderNumber}`}>
                <Package className="w-4 h-4" /> Buyurtmani kuzatish
              </Link>
            </Button>
          )}
          <Button className="font-body gap-2" asChild>
            <Link to="/">
              <Leaf className="w-4 h-4" /> Bosh sahifaga <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
