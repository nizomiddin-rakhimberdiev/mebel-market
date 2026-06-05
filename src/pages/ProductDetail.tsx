import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShoppingCart, Leaf, Minus, Plus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCartStore } from '@/stores/cartStore';
import { getProductBySlug } from '@/lib/api';
import type { ProductVariant } from '@/types/database';

function formatPrice(price: number) {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
}

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);

  const addItem = useCartStore(s => s.addItem);
  const totalItems = useCartStore(s => s.getTotalItems());

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProductBySlug(slug!),
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 animate-pulse">
          <div className="h-6 bg-muted rounded w-32 mb-8" />
          <div className="grid md:grid-cols-2 gap-12">
            <div className="aspect-square bg-muted rounded-2xl" />
            <div className="space-y-4">
              <div className="h-8 bg-muted rounded w-3/4" />
              <div className="h-6 bg-muted rounded w-1/3" />
              <div className="h-20 bg-muted rounded" />
              <div className="h-12 bg-muted rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Leaf className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h1 className="font-display text-2xl text-foreground mb-2">Mahsulot topilmadi</h1>
          <Button asChild variant="outline" className="font-body mt-4">
            <Link to="/">Bosh sahifaga</Link>
          </Button>
        </div>
      </div>
    );
  }

  const images = product.images || [];
  const sortedImages = [...images].sort((a, b) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0));
  const currentImage = sortedImages[activeImage]?.image_url;

  const effectivePrice = selectedVariant?.price_override ?? product.price;
  const minQty = product.min_order_qty || 1;

  function handleAddToCart() {
    addItem({
      productId: product!.id,
      variantId: selectedVariant?.id,
      name: product!.name,
      variantName: selectedVariant?.name,
      price: effectivePrice,
      image: sortedImages[0]?.image_url,
      stepQty: 1,
      minOrderQty: minQty,
      stockQty: selectedVariant?.stock_qty ?? product!.stock_qty,
      quantity: qty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Orqaga
          </button>
          <Link to="/" className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-primary" />
            <span className="font-display font-bold text-foreground">LuxFurniture</span>
          </Link>
          <Link to="/cart">
            <Button variant="outline" size="sm" className="font-body gap-2">
              <ShoppingCart className="w-4 h-4" />
              {totalItems > 0 && <Badge className="bg-primary text-primary-foreground text-xs px-1.5 min-w-[20px]">{totalItems}</Badge>}
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10">
        <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
          {/* Images */}
          <div className="space-y-4">
            <div className="aspect-square rounded-2xl overflow-hidden bg-muted border border-border">
              {currentImage ? (
                <img src={currentImage} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Leaf className="w-24 h-24 text-muted-foreground/20" />
                </div>
              )}
            </div>
            {sortedImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {sortedImages.map((img, idx) => (
                  <button
                    key={img.id}
                    onClick={() => setActiveImage(idx)}
                    className={`shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${idx === activeImage ? 'border-primary' : 'border-transparent hover:border-border'}`}
                  >
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            {product.category && (
              <p className="font-body text-sm text-primary uppercase tracking-widest mb-2">{product.category.name}</p>
            )}
            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">{product.name}</h1>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="font-body text-3xl font-semibold text-foreground">{formatPrice(effectivePrice)}</span>
              {product.old_price && product.old_price > product.price && (
                <span className="font-body text-lg text-muted-foreground line-through">{formatPrice(product.old_price)}</span>
              )}
            </div>

            {product.description && (
              <p className="font-body text-muted-foreground leading-relaxed mb-8">{product.description}</p>
            )}

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-6">
                <p className="font-body text-sm font-medium text-foreground mb-3">Variant tanlang:</p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.filter(v => v.is_active).map(variant => (
                    <button
                      key={variant.id}
                      onClick={() => setSelectedVariant(selectedVariant?.id === variant.id ? null : variant)}
                      className={`font-body text-sm px-4 py-2 rounded-lg border transition-all ${selectedVariant?.id === variant.id ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/50'}`}
                    >
                      {variant.name}
                      {variant.price_override && variant.price_override !== product.price && (
                        <span className="ml-1 text-muted-foreground">({formatPrice(variant.price_override)})</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-4 mb-8">
              <p className="font-body text-sm font-medium text-foreground">Miqdor:</p>
              <div className="flex items-center gap-3 bg-muted rounded-lg p-1">
                <button
                  onClick={() => setQty(q => Math.max(minQty, q - 1))}
                  className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-background transition-colors"
                  disabled={qty <= minQty}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-body font-medium w-8 text-center">{qty}</span>
                <button
                  onClick={() => setQty(q => Math.min(product!.stock_qty, q + 1))}
                  className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-background transition-colors"
                  disabled={qty >= product.stock_qty}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="font-body text-sm text-muted-foreground">({product.stock_qty} ta mavjud)</span>
            </div>

            <div className="flex gap-3">
              <Button
                size="lg"
                className="flex-1 font-body h-12 gap-2"
                onClick={handleAddToCart}
                disabled={product.stock_qty === 0}
              >
                {added ? <Check className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
                {added ? "Savatga qo'shildi!" : product.stock_qty === 0 ? "Tugagan" : "Savatga qo'shish"}
              </Button>
              {added && (
                <Button size="lg" variant="outline" className="font-body h-12" asChild>
                  <Link to="/cart">Savatni ko'rish</Link>
                </Button>
              )}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-border">
              <Badge variant="secondary" className="font-body"><Leaf className="w-3 h-3 mr-1" />Ekologik</Badge>
              <Badge variant="secondary" className="font-body">Kafolat bor</Badge>
              {product.is_featured && <Badge variant="secondary" className="font-body">Top mahsulot</Badge>}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
