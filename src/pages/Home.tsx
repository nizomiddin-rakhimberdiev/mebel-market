import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShoppingCart, Search, Menu, X, ChevronRight, Leaf, Phone, MapPin, Instagram, Send, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useCartStore } from '@/stores/cartStore';
import { getCategories, getProducts, getStoreSettings } from '@/lib/api';
import type { Product, Category } from '@/types/database';

function formatPrice(price: number) {
  return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
}

function ProductCard({ product }: { product: Product }) {
  const mainImage = product.images?.find(i => i.is_main)?.image_url || product.images?.[0]?.image_url;
  const addItem = useCartStore(s => s.addItem);
  const itemQty = useCartStore(s => s.getItemQuantity(product.id));

  return (
    <Link to={`/products/${product.slug}`} className="group block">
      <div className="bg-card rounded-2xl overflow-hidden border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-300">
        <div className="aspect-[4/3] overflow-hidden bg-muted relative">
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Leaf className="w-16 h-16 text-muted-foreground/30" />
            </div>
          )}
          {product.old_price && product.old_price > product.price && (
            <Badge className="absolute top-3 left-3 bg-accent text-accent-foreground text-xs font-body">
              -{Math.round((1 - product.price / product.old_price) * 100)}%
            </Badge>
          )}
          {product.is_featured && (
            <Badge className="absolute top-3 right-3 bg-primary text-primary-foreground text-xs font-body flex items-center gap-1">
              <Star className="w-3 h-3" /> Top
            </Badge>
          )}
        </div>
        <div className="p-4">
          {product.category && (
            <p className="text-xs text-muted-foreground font-body uppercase tracking-wider mb-1">
              {product.category.name}
            </p>
          )}
          <h3 className="font-display text-lg font-semibold leading-tight mb-2 group-hover:text-primary transition-colors line-clamp-2">
            {product.name}
          </h3>
          <div className="flex items-baseline gap-2 mb-3">
            <span className="font-body font-semibold text-foreground">{formatPrice(product.price)}</span>
            {product.old_price && product.old_price > product.price && (
              <span className="text-xs text-muted-foreground line-through font-body">{formatPrice(product.old_price)}</span>
            )}
          </div>
          <Button
            size="sm"
            className="w-full font-body"
            onClick={(e) => {
              e.preventDefault();
              addItem({
                productId: product.id,
                name: product.name,
                price: product.price,
                image: mainImage,
                stepQty: 1,
                minOrderQty: product.min_order_qty || 1,
                stockQty: product.stock_qty,
              });
            }}
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            {itemQty > 0 ? `Savatda (${itemQty})` : "Savatga"}
          </Button>
        </div>
      </div>
    </Link>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(searchParams.get('cat') || null);
  const [page, setPage] = useState(1);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  const totalItems = useCartStore(s => s.getTotalItems());

  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: getStoreSettings });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const { data: productsData, isLoading } = useQuery({
    queryKey: ['products', selectedCategory, search, page],
    queryFn: () => getProducts({ categoryId: selectedCategory || undefined, search: search || undefined, page, limit: 12 }),
  });

  useEffect(() => {
    if (productsData?.products) {
      if (page === 1) setAllProducts(productsData.products);
      else setAllProducts(prev => {
        const ids = new Set(prev.map(p => p.id));
        return [...prev, ...productsData.products.filter(p => !ids.has(p.id))];
      });
    }
  }, [productsData, page]);

  useEffect(() => { setPage(1); setAllProducts([]); }, [selectedCategory, search]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params: Record<string, string> = {};
    if (search) params.q = search;
    if (selectedCategory) params.cat = selectedCategory;
    setSearchParams(params);
  };

  const storeName = settings?.name || 'LuxFurniture';
  const hasMore = allProducts.length < (productsData?.total || 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <Leaf className="w-6 h-6 text-primary" />
              <span className="font-display text-xl font-bold text-foreground">{storeName}</span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="font-body text-sm text-muted-foreground hover:text-foreground transition-colors">Asosiy</Link>
              {categories?.slice(0, 4).map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                  className={`font-body text-sm transition-colors ${selectedCategory === cat.id ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {cat.name}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <Link to="/cart" className="relative">
                <Button variant="outline" size="sm" className="font-body gap-2">
                  <ShoppingCart className="w-4 h-4" />
                  <span className="hidden sm:inline">Savat</span>
                  {totalItems > 0 && (
                    <Badge className="bg-primary text-primary-foreground text-xs px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center">
                      {totalItems}
                    </Badge>
                  )}
                </Button>
              </Link>
              <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-2">
            {categories?.map(cat => (
              <button
                key={cat.id}
                onClick={() => { setSelectedCategory(selectedCategory === cat.id ? null : cat.id); setMenuOpen(false); }}
                className={`block w-full text-left font-body text-sm py-2 ${selectedCategory === cat.id ? 'text-primary font-medium' : 'text-muted-foreground'}`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-secondary via-background to-muted py-20 md:py-32">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none'%3E%3Cg fill='%23000' fill-opacity='1'%3E%3Cpath d='M40 0L0 40l40 40 40-40L40 0zm0 8l32 32-32 32L8 40 40 8z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
        </div>
        <div className="container mx-auto px-4 relative">
          <div className="max-w-2xl">
            <p className="font-body text-sm text-primary uppercase tracking-widest mb-4 flex items-center gap-2">
              <Leaf className="w-4 h-4" /> Tabiiy materiallar · Premium sifat
            </p>
            <h1 className="font-display text-5xl md:text-7xl font-bold text-foreground leading-tight mb-6">
              Uyingizga<br />
              <span className="text-primary italic">Tabiatni</span><br />
              olib keling
            </h1>
            <p className="font-body text-lg text-muted-foreground mb-8 max-w-lg">
              Har bir buyum tabiiy yog'ochdan qo'lda yasalgan. Sifat va estetikani birlashtirgan mebel kolleksiyasi.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button size="lg" className="font-body gap-2 h-12 px-8" asChild>
                <a href="#catalog">
                  Katalogni ko'rish <ChevronRight className="w-4 h-4" />
                </a>
              </Button>
              {settings?.phone && (
                <Button size="lg" variant="outline" className="font-body gap-2 h-12 px-8" asChild>
                  <a href={`tel:${settings.phone}`}>
                    <Phone className="w-4 h-4" /> Bog'lanish
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features strip */}
      <section className="border-y border-border bg-card">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border">
            {[
              { icon: Leaf, title: "Tabiiy material", desc: "100% natural yog'och" },
              { icon: Star, title: "Premium sifat", desc: "Kafolat berilgan" },
              { icon: Phone, title: "Maslahat bepul", desc: "Istalgan vaqt" },
              { icon: MapPin, title: "Toshkent bo'ylab", desc: "Yetkazib berish" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3 px-4 md:px-6 py-5">
                <Icon className="w-8 h-8 text-primary shrink-0" />
                <div>
                  <p className="font-display font-semibold text-foreground text-sm md:text-base">{title}</p>
                  <p className="font-body text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Catalog */}
      <section id="catalog" className="py-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display text-4xl font-bold text-foreground">Katalog</h2>
              {productsData && (
                <p className="font-body text-muted-foreground mt-1">{productsData.total} ta mahsulot</p>
              )}
            </div>
            <form onSubmit={handleSearch} className="flex gap-2 max-w-sm w-full">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Mahsulot qidiring..."
                  className="pl-9 font-body"
                />
              </div>
              <Button type="submit" variant="outline" className="font-body">Qidirish</Button>
            </form>
          </div>

          {/* Category filter */}
          {categories && categories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`font-body text-sm px-4 py-1.5 rounded-full border transition-all ${!selectedCategory ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}
              >
                Barchasi
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                  className={`font-body text-sm px-4 py-1.5 rounded-full border transition-all ${selectedCategory === cat.id ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {/* Products grid */}
          {isLoading && page === 1 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse">
                  <div className="aspect-[4/3] bg-muted" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 bg-muted rounded w-1/3" />
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-9 bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : allProducts.length === 0 ? (
            <div className="text-center py-24">
              <Leaf className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="font-display text-2xl text-muted-foreground">Mahsulot topilmadi</p>
              <Button variant="outline" className="mt-4 font-body" onClick={() => { setSearch(''); setSelectedCategory(null); }}>
                Filtrni tozalash
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {allProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {hasMore && (
                <div className="text-center mt-10">
                  <Button
                    variant="outline"
                    size="lg"
                    className="font-body"
                    onClick={() => setPage(p => p + 1)}
                    disabled={isLoading}
                  >
                    Ko'proq ko'rish
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* About / CTA */}
      <section className="py-20 bg-secondary/40">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <Leaf className="w-12 h-12 text-primary mx-auto mb-6" />
            <h2 className="font-display text-4xl font-bold text-foreground mb-4">
              Bizning maqsadimiz
            </h2>
            <p className="font-body text-muted-foreground text-lg leading-relaxed mb-8">
              Har bir inson o'z uyida tabiatga yaqin, issiq va qulay muhitni his etishi kerak.
              Biz faqat sertifikatlangan, ekologik jihatdan toza materiallardan foydalanamiz.
            </p>
            {settings?.phone && (
              <Button size="lg" className="font-body gap-2 h-12 px-8" asChild>
                <a href={`tel:${settings.phone}`}>
                  <Phone className="w-4 h-4" /> {settings.phone}
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-start justify-between gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Leaf className="w-5 h-5 text-primary" />
                <span className="font-display text-lg font-bold">{storeName}</span>
              </div>
              <p className="font-body text-sm text-muted-foreground max-w-xs">
                Tabiiy materiallardan yasalgan premium mebel. Uyingiz uchun eng yaxshisi.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {settings?.phone && (
                <a href={`tel:${settings.phone}`} className="font-body text-sm text-muted-foreground hover:text-foreground flex items-center gap-2 transition-colors">
                  <Phone className="w-4 h-4" /> {settings.phone}
                </a>
              )}
              {settings?.address && (
                <p className="font-body text-sm text-muted-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> {settings.address}
                </p>
              )}
              <div className="flex gap-3 mt-1">
                {settings?.instagram_url && (
                  <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
                {settings?.telegram_url && (
                  <a href={settings.telegram_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                    <Send className="w-5 h-5" />
                  </a>
                )}
              </div>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-6 text-center">
            <p className="font-body text-xs text-muted-foreground">
              © {new Date().getFullYear()} {storeName}. Barcha huquqlar himoyalangan.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
