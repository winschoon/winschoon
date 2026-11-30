import { IdentitySettings } from '@/components/shop/IdentitySettings';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { updateShop } from '@/lib/owner.functions';
import { LANGS, useLang, type Lang } from '@/lib/i18n';
import type { ShopRow } from '@/lib/owner-types';
import { AutopilotSettings } from '@/components/onboarding/AutopilotSettings';

type Theme = 'modern' | 'warm' | 'minimal' | 'bold';
export function ShopSettings({ shop, refresh }: { shop: ShopRow; refresh: () => void }) {
  const { t } = useLang();
  const save = useServerFn(updateShop);
  const [published, setPublished] = useState(shop.published);
  const mut = useMutation({ mutationFn: save, onSuccess: () => { toast.success('✓'); refresh(); }, onError: () => toast.error('Error') });
  const menu = Array.isArray(shop.menu) ? shop.menu.filter((x): x is string => typeof x === 'string').join(', ') : '';
  return <section><AutopilotSettings shopId={shop.id} /><h2 className="text-2xl font-bold">{t.settings}</h2><form className="mt-6 grid gap-4 rounded-[var(--radius)] border border-border bg-card p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); mut.mutate({ data: { shopId: shop.id, name: String(f.get('name')), slogan: String(f.get('slogan')), about: String(f.get('about')), language: String(f.get('language')) as Lang, theme: String(f.get('theme')) as Theme, primary_color: String(f.get('primary')), accent_color: String(f.get('accent')), contact_email: String(f.get('email')), managed_by: String(f.get('managed_by') ?? '').trim() || null, published, menu: String(f.get('menu')).split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12) } }); }}>
    <div><Label htmlFor="s-name">{t.name}</Label><Input id="s-name" name="name" defaultValue={shop.name} required /></div><div><Label htmlFor="s-email">{t.email}</Label><Input id="s-email" type="email" name="email" defaultValue={shop.contact_email ?? ''} /></div><div><Label htmlFor="s-managed">Beheerd door</Label><Input id="s-managed" name="managed_by" maxLength={80} defaultValue={shop.managed_by ?? ''} placeholder="bijv. Familie Rahman" /></div>
    <div className="sm:col-span-2"><Label htmlFor="s-slogan">Slogan</Label><Input id="s-slogan" name="slogan" defaultValue={shop.slogan ?? ''} /></div>
    <div className="sm:col-span-2"><Label htmlFor="s-about">About</Label><Textarea id="s-about" name="about" defaultValue={shop.about ?? ''} rows={4} /></div>
    <div><Label htmlFor="s-theme">Theme</Label><select id="s-theme" name="theme" defaultValue={shop.theme} className="select-control w-full">{['modern','warm','minimal','bold'].map((x) => <option key={x}>{x}</option>)}</select></div><div><Label htmlFor="s-lang">{t.language}</Label><select id="s-lang" name="language" defaultValue={shop.language} className="select-control w-full">{LANGS.map((x) => <option value={x.code} key={x.code}>{x.label}</option>)}</select></div>
    <div><Label htmlFor="s-primary">Primary</Label><Input id="s-primary" type="color" name="primary" defaultValue={shop.primary_color} /></div><div><Label htmlFor="s-accent">Accent</Label><Input id="s-accent" type="color" name="accent" defaultValue={shop.accent_color} /></div>
    <div className="sm:col-span-2"><Label htmlFor="s-menu">Menu</Label><Input id="s-menu" name="menu" defaultValue={menu} /></div><div className="setting-row sm:col-span-2"><Label htmlFor="s-published">Published</Label><Switch id="s-published" checked={published} onCheckedChange={setPublished} /></div><Button className="sm:col-span-2" disabled={mut.isPending}>{t.save}</Button></form><IdentitySettings shop={shop} refresh={refresh}/></section>;
}
