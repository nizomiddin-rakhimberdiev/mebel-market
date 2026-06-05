import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import type { Category } from '@/types/database';

function slugify(str: string) {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', sort_order: 0, is_active: true });

  const { data: categories, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('sort_order');
      if (error) throw error;
      return data as Category[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      if (editing) {
        const { error } = await supabase.from('categories').update(data).eq('id', editing.id);
        if (error) throw error;
      } else {
        const nextOrder = (categories?.length || 0) + 1;
        const { error } = await supabase.from('categories').insert({ ...data, sort_order: data.sort_order || nextOrder });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Yangilandi" : "Qo'shildi");
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: () => toast.error("Xatolik"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("O'chirildi"); queryClient.invalidateQueries({ queryKey: ['admin-categories'] }); },
    onError: () => toast.error("O'chirib bo'lmadi"),
  });

  function openNew() {
    setEditing(null);
    setForm({ name: '', slug: '', sort_order: (categories?.length || 0) + 1, is_active: true });
    setDialogOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, sort_order: cat.sort_order, is_active: cat.is_active });
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Kategoriyalar</h1>
          <p className="font-body text-muted-foreground mt-1">{categories?.length || 0} ta kategoriya</p>
        </div>
        <Button onClick={openNew} className="font-body gap-2"><Plus className="w-4 h-4" /> Qo'shish</Button>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center font-body text-muted-foreground">Yuklanmoqda...</div>
        ) : categories?.length === 0 ? (
          <div className="p-12 text-center font-body text-muted-foreground">Kategoriya yo'q</div>
        ) : (
          <div className="divide-y divide-border">
            {categories?.map(cat => (
              <div key={cat.id} className="flex items-center gap-4 px-5 py-4">
                <GripVertical className="w-4 h-4 text-muted-foreground/40 shrink-0" />
                <div className="flex-1">
                  <p className="font-body font-medium text-foreground">{cat.name}</p>
                  <p className="font-body text-xs text-muted-foreground">/{cat.slug}</p>
                </div>
                <Switch checked={cat.is_active} onCheckedChange={v => supabase.from('categories').update({ is_active: v }).eq('id', cat.id).then(() => queryClient.invalidateQueries({ queryKey: ['admin-categories'] }))} />
                <Button variant="ghost" size="icon" onClick={() => openEdit(cat)}><Pencil className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => { if (confirm('O\'chirilsinmi?')) deleteMutation.mutate(cat.id); }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Kategoriyani tahrirlash" : "Yangi kategoriya"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label className="font-body text-sm">Nomi *</Label>
              <Input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value, slug: editing ? f.slug : slugify(e.target.value) }))}
                className="font-body"
                placeholder="Yotoqxona"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-body text-sm">Slug *</Label>
              <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: slugify(e.target.value) }))} className="font-body" placeholder="yotoqxona" />
            </div>
            <div className="space-y-2">
              <Label className="font-body text-sm">Tartib raqami</Label>
              <Input type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: Number(e.target.value) }))} className="font-body" />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
              <Label className="font-body text-sm">Faol</Label>
            </div>
            <Button onClick={() => saveMutation.mutate(form)} className="w-full font-body" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saqlanmoqda..." : "Saqlash"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
