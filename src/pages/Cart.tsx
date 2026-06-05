import { Link } from 'react-router-dom';
import { Leaf, ShoppingCart, Trash2, ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCartStore } from '@/stores/cartStore';

function formatPrice(price: number) {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
}

export default function Cart() {
  const { items, removeItem, incrementQuantity, decrementQuantity, clearCart, getTotalPrice } = useCartStore();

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

      <main className="container mx-auto px-4 py-10">
        <h1 className="font-display text-4xl font-bold text-foreground mb-8">Savat</h1>

        {items.length === 0 ? (
          <div className="text-center py-24">
            <ShoppingCart className="w-20 h-20 text-muted-foreground/20 mx-auto mb-6" />
            <p className="font-display text-2xl text-muted-foreground mb-2">Savat bo'sh</p>
            <p className="font-body text-muted-foreground mb-6">Katalogdan mahsulot tanlang</p>
            <Button asChild className="font-body gap-2">
              <Link to="/">Katalogga o'tish <ArrowRight className="w-4 h-4" /></Link>
            </Button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map(item => (
                <div key={`${item.productId}-${item.variantId}`} className="bg-card rounded-2xl border border-border p-4 flex gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted shrink-0">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Leaf className="w-8 h-8 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-semibold text-foreground line-clamp-1">{item.name}</h3>
                    {item.variantName && <p className="font-body text-sm text-muted-foreground">{item.variantName}</p>}
                    <p className="font-body text-sm font-medium text-foreground mt-1">{formatPrice(item.price)}</p>
                    <div className="flex items-center gap-3 mt-3">
                      <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                        <button onClick={() => decrementQuantity(item.productId, item.variantId)} className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-background transition-colors" disabled={item.quantity <= item.minOrderQty}>
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-body text-sm font-medium w-6 text-center">{item.quantity}</span>
                        <button onClick={() => incrementQuantity(item.productId, item.variantId)} className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-background transition-colors" disabled={item.quantity >= item.stockQty}>
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-body text-sm font-medium text-foreground">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  </div>
                  <button onClick={() => removeItem(item.productId, item.variantId)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <Button variant="ghost" size="sm" className="font-body text-muted-foreground" onClick={clearCart}>
                <Trash2 className="w-4 h-4 mr-2" /> Savatni tozalash
              </Button>
            </div>

            {/* Summary */}
            <div>
              <div className="bg-card rounded-2xl border border-border p-6 sticky top-24">
                <h2 className="font-display text-2xl font-bold text-foreground mb-6">Jami</h2>
                <div className="space-y-3 mb-6">
                  {items.map(item => (
                    <div key={`${item.productId}-${item.variantId}`} className="flex justify-between font-body text-sm">
                      <span className="text-muted-foreground line-clamp-1">{item.name} × {item.quantity}</span>
                      <span className="text-foreground shrink-0">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="border-t border-border pt-3 flex justify-between font-body font-semibold">
                    <span>Jami:</span>
                    <span className="text-primary">{formatPrice(getTotalPrice())}</span>
                  </div>
                </div>
                <Button className="w-full font-body h-12 gap-2" asChild>
                  <Link to="/checkout">
                    Buyurtma berish <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button variant="outline" className="w-full font-body mt-3" asChild>
                  <Link to="/">Xaridni davom ettirish</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
