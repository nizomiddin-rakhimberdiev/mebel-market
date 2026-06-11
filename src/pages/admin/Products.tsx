import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Pencil, Trash2, Star, Upload, X, ImageIcon } from 'lucide-react';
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
  category_id: 'none', is_active: true, is_featured: false,
};

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  async function uploadImages(productId: string) {
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const ext = file.name.split('.').pop();
      const path = `${productId}/${Date.now()}-${i}.${ext}`;
      const { error: upErr } = await supabase.storage.from('products').upload(path, file);
      if (upErr) { toast.error(`Rasm yuklashda xato: ${upErr.message}`); continue; }
      const { data: urlData } = supabase.storage.from('products').getPublicUrl(path);
      await supabase.from('product_images').insert({
        product_id: productId,
        image_url: urlData.publicUrl,
        is_main: i === 0 && existingImages.length === 0,
        sort_order: existingImages.length + i,
      });
    }
  }

  const saveMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      setUploading(true);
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
      let productId = editing?.id;
      if (editing) {
        const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase.from('products').insert(payload).select().single();
        if (error) throw error;
        productId = inserted.id;
      }
      if (imageFiles.length > 0 && productId) await uploadImages(productId);
      setUploading(false);
    },
    onSuccess: () => {
      toast.success(editing ? "Yangilandi" : "Qo'shildi");
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      setDialogOpen(false);
    },
    onError: (e: any) => { setUploading(false); toast.error(e?.message || "Xatolik"); },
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

  async function deleteImage(imageId: string, imagePath: string) {
    const pathPart = imagePath.split('/storage/v1/object/public/products/')[1];
    if (pathPart) await supabase.storage.from('products').remove([pathPart]);
    await supabase.from('product_images').delete().eq('id', imageId);
    setExistingImages(prev => prev.filter(i => i.id !== imageId));
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setImageFiles(prev => [...prev, ...files]);
    files.forEach(f => {
      const reader = new FileReader();
      reader.onload = ev => setImagePreviews(prev => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(f);
    });
    e.target.value = '';
  }

  function removeNewImage(idx: number) {
    setImageFiles(prev => prev.filter((_, i) => i !== idx));
    setImagePreviews(prev => prev.filter((_, i) => i !== idx));
  }

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setImageFiles([]);
    setImagePreviews([]);
    setExistingImages([]);
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name, slug: product.slug, description: product.description || '',
      sku: product.sku || '', price: String(product.price), old_price: product.old_price ? String(product.old_price) : '',
      stock_qty: String(product.stock_qty), min_order_qty: String(product.min_order_qty),
      category_id: product.category_id || 'none', is_active: product.is_active, is_featured: product.is_featured,
    });
    setImageFiles([]);
    setImagePreviews([]);
    setExistingImages((product as any).images || []);
    setDialogOpen(true);
  }

  const isSaving = saveMutation.isPending || uploading;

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
        ) : !products?.length ? (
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
                {products.map(product => {
                  const mainImg = (product as any).images?.find((i: any) => i.is_main)?.image_url || (product as any).images?.[0]?.image_url;
                  return (
                    <tr key={product.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                          {mainImg ? <img src={mainImg} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-muted-foreground/40" />}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-body text-sm font-medium text-foreground line-clamp-1">{product.name}</p>
                        {product.sku && <p className="font-body text-xs text-muted-foreground">SKU: {product.sku}</p>}
                        {product.is_featured && <Badge className="text-xs bg-primary/10 text-primary mt-1"><Star className="w-2.5 h-2.5 mr-0.5" />Top</Badge>}
                      </td>
                      <td className="px-4 py-3 font-body text-sm text-muted-foreground">{(product as any).category?.name || '—'}</td>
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

      <Dialog open={dialogOpen} onOpenChange={v => { if (!isSaving) setDialogOpen(v); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">

            {/* Rasmlar */}
            <div className="space-y-2">
              <Label className="font-body text-sm">Rasmlar</Label>
              <div className="flex flex-wrap gap-2">
                {/* Mavjud rasmlar */}
                {existingImages.map((img: any) => (
                  <div key={img.id} className="relative w-20 h-20 rounded-lg overflow-hidden border border-border group">
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                    {img.is_main && <span className="absolute bottom-0 left-0 right-0 text-center text-white text-[10px] bg-black/50 py-0.5">Asosiy</span>}
                    <button
                      type="button"
                      onClick={() => deleteImage(img.id, img.image_url)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {/* Yangi rasmlar preview */}
                {imagePreviews.map((src, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-primary/40 group">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewImage(idx)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {/* Upload tugmasi */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                >
                  <Upload className="w-5 h-5" />
                  <span className="text-[10px]">Rasm</span>
                </button>
                <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
              </div>
            </div>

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
            <Button
              onClick={() => saveMutation.mutate(form)}
              className="w-full font-body"
              disabled={isSaving || !form.name || !form.price}
            >
              {isSaving ? (imageFiles.length > 0 ? "Rasmlar yuklanmoqda..." : "Saqlanmoqda...") : "Saqlash"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
