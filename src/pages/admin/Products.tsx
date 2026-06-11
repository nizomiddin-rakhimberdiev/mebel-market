import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Pencil, Trash2, Star, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { Product, Category } from '@/types/database';

function formatPrice(price: number) { return new Intl.NumberFormat('uz-UZ').format(price) + " so'm"; }
function slugify(str: string) { return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9Ѐ-ӿ-]/g, '').replace(/-+/g, '-'); }

const EMPTY_FORM = {
  name: '', slug: '', description: '', sku: '',
  price: '', old_price: '', stock_qty: '0', min_order_qty: '1',
  category_id: '', is_active: true, is_featured: false,
};

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products', search],
    queryFn: async () => {
      let query = supabase.from('products').select('*, category:categories(*), images:product_images(*)').order('created_at', { ascending: false });
      if (search) query = query.ilike('name', `%${search}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data as Product[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data } = await supabase.from('categories').select('*').order('sort_order');
      return data as Category[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const payload = {
        name: data.name,
        slug: data.slug || slugify(data.name),
        description: data.description || null,
        sku: data.sku || null,
        price: Number(data.price),
        old_price: data.old_price ? Number(data.old_price) : null,
        stock_qty: Number(data.stock_qty),
        min_order_qty: Number(data.min_order_qty),
        category_id: (data.category_id && data.category_id !== 'none') ? data.category_id : null,
        is_active: data.is_active,
        is_featured: data.is_featured,
      };
      if (editing) {
        const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Yangilandi" : "Qo'shildi");
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      setDialogOpen(false);
    },
    onError: (e: any) => toast.error(e?.message || "Xatolik"),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: boolean }) => {
      const { error } = await supabase.from('products').update({ [field]: value }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
    onError: () => toast.error("Xatolik"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("O'chirildi"); queryClient.invalidateQueries({ queryKey: ['admin-products'] }); },
    onError: () => toast.error("O'chirib bo'lmadi"),
  });

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name, slug: product.slug, description: product.description || '',
      sku: product.sku || '', price: String(product.price), old_price: product.old_price ? String(product.old_price) : '',
      stock_qty: String(product.stock_qty), min_order_qty: String(product.min_order_qty),
      category_id: product.category_id || '', is_active: product.is_active, is_featured: product.is_featured,
    });
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Mahsulotlar</h1>
          <p className="font-body text-muted-foreground mt-1">{products?.length || 0} ta mahsulot</p>
        </div>
        <Button onClick={openNew} className="font-body gap-2"><Plus className="w-4 h-4" /> Qo'shish</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Mahsulot qidiring..." className="pl-9 font-body" />
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center font-body text-muted-foreground">Yuklanmoqda...</div>
        ) : products?.length === 0 ? (
          <div className="p-12 text-center font-body text-muted-foreground">Mahsulot topilmadi</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {['Rasm', 'Nomi', 'Kategoriya', 'Narx', 'Ombor', 'Holat', 'Amallar'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-body text-xs text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {products?.map(product => {
                  const mainImg = product.images?.find(i => i.is_main)?.image_url || product.images?.[0]?.image_url;
                  return (
                    <tr key={product.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted shrink-0">
                          {mainImg ? <img src={mainImg} alt="" className="w-full h-full object-cover" /> : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-body text-sm font-medium text-foreground line-clamp-1">{product.name}</p>
                        {product.sku && <p className="font-body text-xs text-muted-foreground">SKU: {product.sku}</p>}
                        {product.is_featured && <Badge className="text-xs bg-primary/10 text-primary mt-1"><Star className="w-2.5 h-2.5 mr-0.5" />Top</Badge>}
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-muted-foreground">{product.category?.name || '—'}</td>
                      <td className="px-4 py-3">
                        <p className="font-body text-sm font-medium text-primary">{formatPrice(product.price)}</p>
                        {product.old_price && <p className="font-body text-xs text-muted-foreground line-through">{formatPrice(product.old_price)}</p>}
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-foreground">{product.stock_qty} ta</td>
                      <td className="px-4 py-3">
                        <Switch checked={product.is_active} onCheckedChange={v => toggleMutation.mutate({ id: product.id, field: 'is_active', value: v })} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(product)}><Pencil className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => { if (confirm("O'chirilsinmi?")) deleteMutation.mutate(product.id); }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-body text-sm">Nomi *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value, slug: editing ? f.slug : slugify(e.target.value) }))} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">Slug *</Label>
                <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: slugify(e.target.value) }))} className="font-body" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="font-body text-sm">Tavsif</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="font-body" rows={3} />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="font-body text-sm">Narx (so'm) *</Label>
                <Input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">Eski narx (so'm)</Label>
                <Input type="number" value={form.old_price} onChange={e => setForm(f => ({ ...f, old_price: e.target.value }))} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">SKU</Label>
                <Input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} className="font-body" />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="font-body text-sm">Ombordagi miqdor</Label>
                <Input type="number" value={form.stock_qty} onChange={e => setForm(f => ({ ...f, stock_qty: e.target.value }))} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">Min. buyurtma</Label>
                <Input type="number" value={form.min_order_qty} onChange={e => setForm(f => ({ ...f, min_order_qty: e.target.value }))} className="font-body" />
              </div>
              <div className="space-y-2">
                <Label className="font-body text-sm">Kategoriya</Label>
                <Select value={form.category_id} onValueChange={v => setForm(f => ({ ...f, category_id: v }))}>
                  <SelectTrigger className="font-body"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" className="font-body">Kategoriyasiz</SelectItem>
                    {categories?.map(c => <SelectItem key={c.id} value={c.id} className="font-body">{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
                <Label className="font-body text-sm">Faol</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.is_featured} onCheckedChange={v => setForm(f => ({ ...f, is_featured: v }))} />
                <Label className="font-body text-sm">Top mahsulot</Label>
              </div>
            </div>
            <Button onClick={() => saveMutation.mutate(form)} className="w-full font-body" disabled={saveMutation.isPending || !form.name || !form.price}>
              {saveMutation.isPending ? "Saqlanmoqda..." : "Saqlash"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
