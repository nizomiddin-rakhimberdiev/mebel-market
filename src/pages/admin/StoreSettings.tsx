import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Leaf, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { getStoreSettings, updateStoreSettings } from '@/lib/api';
import type { StoreSettings } from '@/types/database';

export default function StoreSettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useQuery({ queryKey: ['settings'], queryFn: getStoreSettings });

  const { register, handleSubmit, reset } = useForm<Partial<StoreSettings>>();

  useEffect(() => {
    if (settings) reset(settings);
  }, [settings, reset]);

  const mutation = useMutation({
    mutationFn: (data: Partial<StoreSettings>) => updateStoreSettings({ ...data, id: settings?.id }),
    onSuccess: () => {
      toast.success("Sozlamalar saqlandi");
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: () => toast.error("Xatolik yuz berdi"),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Leaf className="w-6 h-6 text-primary" />
        <h1 className="font-display text-3xl font-bold text-foreground">Do'kon sozlamalari</h1>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-6">
        {/* Basic info */}
        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground">Asosiy ma'lumotlar</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-body text-sm">Do'kon nomi</Label>
              <Input {...register('name')} className="font-body" placeholder="LuxFurniture" />
            </div>
            <div className="space-y-2">
              <Label className="font-body text-sm">Telefon</Label>
              <Input {...register('phone')} className="font-body" placeholder="+998 90 000 00 00" />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-body text-sm">Tavsif</Label>
            <Textarea {...register('description')} className="font-body" rows={3} placeholder="Do'kon haqida qisqacha..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-body text-sm">Email</Label>
              <Input {...register('email')} className="font-body" type="email" placeholder="info@luxfurniture.uz" />
            </div>
            <div className="space-y-2">
              <Label className="font-body text-sm">Shahar</Label>
              <Input {...register('city')} className="font-body" placeholder="Toshkent" />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-body text-sm">Manzil</Label>
            <Input {...register('address')} className="font-body" placeholder="Ko'cha, uy raqami..." />
          </div>
          <div className="space-y-2">
            <Label className="font-body text-sm">Ish vaqti</Label>
            <Input {...register('working_hours')} className="font-body" placeholder="Du-Sha: 09:00 – 18:00" />
          </div>
        </div>

        {/* Social */}
        <div className="bg-card rounded-xl border border-border p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground">Ijtimoiy tarmoqlar</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-body text-sm">Instagram</Label>
              <Input {...register('instagram_url')} className="font-body" placeholder="https://instagram.com/..." />
            </div>
            <div className="space-y-2">
              <Label className="font-body text-sm">Telegram</Label>
              <Input {...register('telegram_url')} className="font-body" placeholder="https://t.me/..." />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-body text-sm">Telegram Bot Token (bildirishnomalar uchun)</Label>
            <Input {...register('telegram_bot_token')} className="font-body" type="password" placeholder="123456:ABC..." />
          </div>
          <div className="space-y-2">
            <Label className="font-body text-sm">Telegram Chat ID</Label>
            <Input {...register('telegram_chat_id')} className="font-body" placeholder="-100..." />
          </div>
        </div>

        <Button type="submit" className="font-body gap-2" disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Saqlash
        </Button>
      </form>
    </div>
  );
}
