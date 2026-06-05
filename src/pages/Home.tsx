import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search, ShoppingCart, Heart, ChevronLeft, ChevronRight,
  Star, Leaf, Phone, MapPin, Menu, X, ArrowRight,
  Sofa, Bed, UtensilsCrossed, Baby, Monitor, Package,
  Truck, ShieldCheck, Headphones, Tag,
} from 'lucide-react';
import { useCartStore } from '@/stores/cartStore';
import { getCategories, getProducts, getStoreSettings } from '@/lib/api';
import type { Product, Category } from '@/types/database';

/* ─────────────────────────────────────────────────────────
   Helpers
───────────────────────────────────────────────────────── */
const fmt = (n: number) => new Intl.NumberFormat('uz-UZ').format(n) + " so'm";

const CAT_ICONS: Record<string, React.ElementType> = {
  yotoqxona: Bed,
  mehmonxona: Sofa,
  oshxona: UtensilsCrossed,
  'bolalar-xonasi': Baby,
  ofis: Monitor,
};
const getCatIcon = (slug: string) => CAT_ICONS[slug] ?? Package;

/* ─────────────────────────────────────────────────────────
   Banner data
───────────────────────────────────────────────────────── */
const BANNERS = [
  {
    id: 1,
    tag: 'Yangi kolleksiya',
    title: 'Skandinav uslubidagi\nyotoq mebellar',
    badge: '−20% chegirma',
    cta: "Ko'rish",
    from: '#3d6b4f',
    to: '#1f3d2a',
    circle: '#6aab82',
  },
  {
    id: 2,
    tag: 'Premium seriya',
    title: 'Massiv yog\'ochdan\ntayyorlangan stollar',
    badge: 'Bepul o\'rnatish',
    cta: 'Buyurtma berish',
    from: '#6b4c2f',
    to: '#3d2a18',
    circle: '#b88a5c',
  },
  {
    id: 3,
    tag: 'Aksiya',
    title: "1 000 000 so'mdan\nbepul yetkazib berish",
    badge: 'Toshkent bo\'ylab',
    cta: 'Xarid qilish',
    from: '#2f4f6b',
    to: '#1a2d3d',
    circle: '#5c8ab8',
  },
];

/* ─────────────────────────────────────────────────────────
   Banner Slider
───────────────────────────────────────────────────────── */
function BannerSlider() {
  const [cur, setCur] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval>>();

  const restart = () => {
    clearInterval(timer.current);
    timer.current = setInterval(() => setCur(i => (i + 1) % BANNERS.length), 4500);
  };

  useEffect(() => {
    restart();
    return () => clearInterval(timer.current);
  }, []);

  const go = (dir: 1 | -1) => { restart(); setCur(i => (i + dir + BANNERS.length) % BANNERS.length); };

  const b = BANNERS[cur];

  return (
    <div className="relative overflow-hidden rounded-2xl" style={{ minHeight: 'clamp(200px, 28vw, 340px)' }}>
      {/* slides */}
      {BANNERS.map((sl, i) => (
        <div
          key={sl.id}
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: i === cur ? 1 : 0,
            pointerEvents: i === cur ? 'auto' : 'none',
            background: `linear-gradient(135deg, ${sl.from} 0%, ${sl.to} 100%)`,
          }}
        >
          {/* decorative circles */}
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full opacity-15"
            style={{ background: sl.circle }} />
          <div className="absolute right-8 bottom-0 w-32 h-32 rounded-full opacity-10"
            style={{ background: sl.circle }} />
          <div className="absolute -left-6 bottom-4 w-20 h-20 rounded-full opacity-10"
            style={{ background: sl.circle }} />
        </div>
      ))}

      {/* content */}
      <div className="relative z-10 flex flex-col justify-center h-full px-16 sm:px-20 py-8 sm:py-10" style={{ minHeight: 'clamp(200px, 28vw, 340px)' }}>
        <div className="max-w-lg">
          <span className="inline-block text-xs font-semibold uppercase tracking-widest mb-3 px-3 py-1 rounded-full"
            style={{ background: 'rgba(255,255,255,0.18)', color: 'rgba(255,255,255,0.9)' }}>
            {b.tag}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight mb-3 whitespace-pre-line">
            {b.title}
          </h2>
          <span className="inline-block text-xs font-semibold text-white bg-white/20 px-3 py-1 rounded-full mb-5">
            {b.badge}
          </span>
          <div>
            <button className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-white text-gray-900 hover:bg-white/90 transition-all active:scale-95">
              {b.cta} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* prev / next */}
      {['prev','next'].map((d, idx) => (
        <button
          key={d}
          onClick={() => go(idx === 0 ? -1 : 1)}
          className="absolute top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/25 hover:bg-black/40 flex items-center justify-center text-white transition-colors"
          style={{ [idx === 0 ? 'left' : 'right']: '8px' }}
        >
          {idx === 0 ? <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>
      ))}

      {/* dots */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
        {BANNERS.map((_, i) => (
          <button
            key={i}
            onClick={() => { restart(); setCur(i); }}
            className="rounded-full transition-all duration-300"
            style={{ width: i === cur ? 20 : 6, height: 6, background: i === cur ? '#fff' : 'rgba(255,255,255,0.45)' }}
          />
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   Product Card
───────────────────────────────────────────────────────── */
function ProductCard({ product }: { product: Product }) {
  const mainImg = product.images?.find(i => i.is_main)?.image_url ?? product.images?.[0]?.image_url;
  const addItem = useCartStore(s => s.addItem);
  const qty     = useCartStore(s => s.getItemQuantity(product.id));
  const disc    = product.old_price && product.old_price > product.price
    ? Math.round((1 - product.price / product.old_price) * 100) : 0;

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex flex-col bg-white rounded-2xl border border-gray-100 overflow-hidden
                 hover:border-primary/30 hover:shadow-lg transition-all duration-200"
    >
      {/* image */}
      <div className="relative bg-gray-50 overflow-hidden" style={{ aspectRatio: '1/1' }}>
        {mainImg
          ? <img src={mainImg} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2">
              <Leaf className="w-10 h-10 text-gray-200" />
            </div>
          )
        }
        {disc > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            −{disc}%
          </span>
        )}
        {product.is_featured && (
          <span className="absolute top-2 right-2 bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
            <Star className="w-2.5 h-2.5" /> Top
          </span>
        )}
        <button
          onClick={e => e.preventDefault()}
          className="absolute bottom-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white shadow-sm
                     flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Heart className="w-3.5 h-3.5 text-gray-400" />
        </button>
      </div>

      {/* info */}
      <div className="flex flex-col flex-1 p-3 gap-1">
        {product.category && (
          <span className="text-[10px] text-gray-400 uppercase tracking-wider font-body line-clamp-1">
            {product.category.name}
          </span>
        )}
        <p className="text-[13px] sm:text-sm text-gray-800 leading-snug line-clamp-2 flex-1 font-body">
          {product.name}
        </p>
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="text-sm sm:text-base font-bold text-gray-900 font-body">{fmt(product.price)}</span>
          {disc > 0 && (
            <span className="text-[11px] text-gray-400 line-through font-body">{fmt(product.old_price!)}</span>
          )}
        </div>
        <button
          onClick={e => {
            e.preventDefault();
            addItem({ productId: product.id, name: product.name, price: product.price, image: mainImg, stepQty: 1, minOrderQty: 1, stockQty: product.stock_qty });
          }}
          className={`mt-1.5 w-full py-2 rounded-xl text-[13px] font-semibold font-body transition-all active:scale-95 ${
            qty > 0
              ? 'bg-primary/10 text-primary border border-primary/25'
              : 'bg-primary text-white hover:bg-primary/90'
          }`}
        >
          {qty > 0 ? `Savatda: ${qty} ta` : '+ Savatga'}
        </button>
      </div>
    </Link>
  );
}

/* ─────────────────────────────────────────────────────────
   Main page
───────────────────────────────────────────────────────── */
export default function Home() {
  const navigate       = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch]               = useState(searchParams.get('q') ?? '');
  const [mobileSearch, setMobileSearch]   = useState(false);
  const [mobileMenu, setMobileMenu]       = useState(false);
  const [selCat, setSelCat]               = useState<string | null>(null);
  const [page, setPage]                   = useState(1);
  const [allProducts, setAllProducts]     = useState<Product[]>([]);

  const totalItems = useCartStore(s => s.getTotalItems());

  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: getStoreSettings });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const { data: pdata, isLoading, isFetching } = useQuery({
    queryKey: ['products', selCat, search, page],
    queryFn:  () => getProducts({ categoryId: selCat ?? undefined, search: search || undefined, page, limit: 20 }),
  });

  useEffect(() => {
    if (!pdata) return;
    if (page === 1) setAllProducts(pdata.products);
    else setAllProducts(prev => {
      const ids = new Set(prev.map(p => p.id));
      return [...prev, ...pdata.products.filter(p => !ids.has(p.id))];
    });
  }, [pdata, page]);

  useEffect(() => { setPage(1); setAllProducts([]); }, [selCat, search]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileSearch(false);
    setPage(1);
  };

  const storeName = settings?.name ?? 'LuxFurniture';
  const hasMore   = allProducts.length < (pdata?.total ?? 0);

  /* ── render ────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-[#f4f4f5]">

      {/* ══════════════════════════════════════════════════
          HEADER
      ══════════════════════════════════════════════════ */}
      <header className="bg-white sticky top-0 z-50 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6">

          {/* row 1 */}
          <div className="flex items-center gap-3 h-14 sm:h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 shrink-0 mr-1">
              <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center shrink-0">
                <Leaf className="w-4.5 h-4.5 text-white" />
              </div>
              <span className="font-display text-[17px] font-bold text-gray-900 hidden sm:block whitespace-nowrap">
                {storeName}
              </span>
            </Link>

            {/* Search — desktop */}
            <form onSubmit={handleSearch} className="hidden sm:flex flex-1 items-center bg-gray-100 rounded-xl h-10 px-3 gap-2 focus-within:ring-2 focus-within:ring-primary/30 transition-all">
              <Search className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Mahsulot, kategoriya qidiring..."
                className="flex-1 bg-transparent text-sm text-gray-800 placeholder:text-gray-400 outline-none min-w-0"
              />
              <button type="submit" className="shrink-0 bg-primary text-white text-sm font-semibold px-4 h-7 rounded-lg hover:bg-primary/90 transition-colors">
                Qidirish
              </button>
            </form>

            {/* right actions */}
            <div className="flex items-center gap-2 ml-auto sm:ml-0">
              {/* search icon — mobile */}
              <button
                onClick={() => setMobileSearch(v => !v)}
                className="sm:hidden w-9 h-9 rounded-xl flex items-center justify-center hover:bg-gray-100 transition-colors"
              >
                <Search className="w-5 h-5 text-gray-600" />
              </button>

              {/* cart */}
              <Link to="/cart" className="relative flex items-center gap-1.5 bg-primary text-white px-3 sm:px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors whitespace-nowrap">
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Savat</span>
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
                    {totalItems}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* mobile search bar */}
          {mobileSearch && (
            <div className="sm:hidden pb-3">
              <form onSubmit={handleSearch} className="flex items-center bg-gray-100 rounded-xl h-10 px-3 gap-2">
                <Search className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  autoFocus
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Mahsulot qidiring..."
                  className="flex-1 bg-transparent text-sm text-gray-800 placeholder:text-gray-400 outline-none"
                />
                {search && (
                  <button type="button" onClick={() => { setSearch(''); }} className="text-gray-400">
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button type="submit" className="shrink-0 bg-primary text-white text-xs font-semibold px-3 h-7 rounded-lg">
                  OK
                </button>
              </form>
            </div>
          )}
        </div>

        {/* ── Category nav strip ─────────────────────────── */}
        <div className="border-t border-gray-100">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
            <div className="flex items-center gap-1.5 overflow-x-auto py-2 scrollbar-none">
              <button
                onClick={() => setSelCat(null)}
                className={`shrink-0 flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${!selCat ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                <Package className="w-3.5 h-3.5" />
                Barchasi
              </button>
              {categories?.map(cat => {
                const Icon = getCatIcon(cat.slug);
                const active = selCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { setSelCat(active ? null : cat.id); }}
                    className={`shrink-0 flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${active ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════
          BODY
      ══════════════════════════════════════════════════ */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6 sm:space-y-8">

        {/* ── Banner ──────────────────────────────────── */}
        <BannerSlider />

        {/* ── Promo strip ─────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: Leaf,        label: "Tabiiy yog'och",   sub: '100% ekologik',    color: '#dcfce7', ico: '#16a34a' },
            { icon: ShieldCheck, label: 'Sifat kafolati',   sub: '2 yil kafolat',    color: '#fef9c3', ico: '#ca8a04' },
            { icon: Headphones,  label: 'Bepul maslahat',   sub: '09:00 – 20:00',    color: '#dbeafe', ico: '#2563eb' },
            { icon: Truck,       label: 'Yetkazib berish',  sub: "Toshkent bo'ylab", color: '#f3e8ff', ico: '#7c3aed' },
          ].map(({ icon: Icon, label, sub, color, ico }) => (
            <div key={label} className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5 border border-gray-100">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: color }}>
                <Icon className="w-5 h-5" style={{ color: ico }} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800 leading-tight">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Categories grid ─────────────────────────── */}
        {categories && categories.length > 0 && (
          <section>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-gray-900 mb-4">Kategoriyalar</h2>
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-7 gap-2 sm:gap-3">
              {categories.map(cat => {
                const Icon = getCatIcon(cat.slug);
                const active = selCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelCat(active ? null : cat.id);
                      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`group flex flex-col items-center gap-2 p-3 sm:p-4 rounded-2xl border transition-all ${
                      active
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-gray-100 bg-white hover:border-primary/30 hover:shadow-sm'
                    }`}
                  >
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-colors ${
                      active ? 'bg-primary' : 'bg-gray-100 group-hover:bg-primary/10'
                    }`}>
                      <Icon className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors ${
                        active ? 'text-white' : 'text-gray-500 group-hover:text-primary'
                      }`} />
                    </div>
                    <span className={`text-[11px] sm:text-xs font-semibold text-center leading-tight line-clamp-2 ${active ? 'text-primary' : 'text-gray-600'}`}>
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Products ────────────────────────────────── */}
        <section id="products" className="scroll-mt-32">
          {/* header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-gray-900">
                {selCat ? categories?.find(c => c.id === selCat)?.name ?? 'Mahsulotlar' : 'Barcha mahsulotlar'}
              </h2>
              {pdata && (
                <span className="text-sm text-gray-400">{pdata.total} ta</span>
              )}
            </div>
            {selCat && (
              <button
                onClick={() => setSelCat(null)}
                className="flex items-center gap-1 text-sm text-primary font-semibold hover:underline shrink-0"
              >
                Barchasi <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* grid */}
          {isLoading && page === 1 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
                  <div className="aspect-square bg-gray-100" />
                  <div className="p-3 space-y-2">
                    <div className="h-2.5 bg-gray-100 rounded w-1/3" />
                    <div className="h-3.5 bg-gray-100 rounded" />
                    <div className="h-3.5 bg-gray-100 rounded w-2/3" />
                    <div className="h-8 bg-gray-100 rounded-xl mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : allProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 py-16 sm:py-24 text-center">
              <Leaf className="w-14 h-14 text-gray-200 mx-auto mb-4" />
              <p className="font-display text-lg sm:text-xl text-gray-400 mb-1">Mahsulot topilmadi</p>
              {(selCat || search) && (
                <button
                  onClick={() => { setSelCat(null); setSearch(''); }}
                  className="mt-3 text-sm text-primary font-semibold hover:underline"
                >
                  Barcha mahsulotlarga qaytish
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                {allProducts.map(p => <ProductCard key={p.id} product={p} />)}
              </div>
              {hasMore && (
                <div className="text-center mt-6 sm:mt-8">
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={isFetching}
                    className="px-8 sm:px-12 py-2.5 sm:py-3 bg-white border border-gray-200 rounded-full text-sm font-semibold text-gray-700 hover:border-primary hover:text-primary transition-all disabled:opacity-50"
                  >
                    {isFetching ? 'Yuklanmoqda...' : "Ko'proq ko'rish"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* ══════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════ */}
      <footer className="bg-white border-t border-gray-100 mt-10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center"><Leaf className="w-4.5 h-4.5 text-white" /></div>
                <span className="font-display text-lg font-bold text-gray-900">{storeName}</span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">
                Tabiiy materiallardan yasalgan premium mebel. Sifat va estetika bir joyda.
              </p>
              <div className="flex gap-3 mt-4">
                {settings?.instagram_url && (
                  <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-primary hover:text-white transition-colors">
                    <Tag className="w-4 h-4" />
                  </a>
                )}
                {settings?.phone && (
                  <a href={`tel:${settings.phone}`}
                    className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-primary hover:text-white transition-colors">
                    <Phone className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-gray-800 mb-3 uppercase tracking-wider">Kategoriyalar</h4>
              <div className="space-y-2">
                {categories?.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelCat(cat.id)}
                    className="block text-sm text-gray-500 hover:text-primary transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-gray-800 mb-3 uppercase tracking-wider">Aloqa</h4>
              <div className="space-y-3">
                {settings?.phone && (
                  <a href={`tel:${settings.phone}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-primary transition-colors">
                    <Phone className="w-4 h-4 text-primary shrink-0" /> {settings.phone}
                  </a>
                )}
                {settings?.address && (
                  <p className="flex items-start gap-2 text-sm text-gray-500">
                    <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" /> {settings.address}
                  </p>
                )}
                {settings?.working_hours && (
                  <p className="text-sm text-gray-400">{settings.working_hours}</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 mt-8 pt-5 text-center">
            <p className="text-xs text-gray-400">© {new Date().getFullYear()} {storeName}. Barcha huquqlar himoyalangan.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
