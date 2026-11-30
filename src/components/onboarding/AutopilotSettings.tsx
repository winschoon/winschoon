import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { myAutopilotQuery } from '@/lib/autopilot-queries';
import { saveAutopilotSettings } from '@/lib/autopilot.functions';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import { NichePicker } from './NichePicker';
import { OwnerChecklist } from './OwnerChecklist';
import type { Database } from '@/integrations/supabase/types';
type Settings = Database['public']['Tables']['shop_autopilot_settings']['Row'];
export function AutopilotSettings({ shopId }: { shopId: string }) { const { data } = useQuery(myAutopilotQuery); const settings = data?.settings.find(s => s.shop_id === shopId); return settings ? <SettingsForm key={`${shopId}:${settings.revision}`} settings={settings} confirmed={data?.emailConfirmed === true} /> : null; }
function SettingsForm({ settings, confirmed }: { settings: Settings; confirmed: boolean }) {
  const { lang } = useLang(), qc = useQueryClient(); const t = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const [niches, setNiches] = useState(settings.niches), [weekly, setWeekly] = useState(settings.digital_per_week), [price, setPrice] = useState(settings.digital_price_cents / 100);
  const [enabled, setEnabled] = useState(settings.enabled), [doctor, setDoctor] = useState(settings.doctor_enabled), [social, setSocial] = useState(settings.social_enabled);
  const save = useMutation({ mutationFn: useServerFn(saveAutopilotSettings), onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-autopilot'] }); qc.invalidateQueries({ queryKey: ['owner-shop', settings.shop_id] }); toast.success(t('Opgeslagen', 'Saved', 'خوندي شو')); }, onError: e => toast.error(e.message) });
  const switches = [{ label: t('Automatisering', 'Autopilot', 'اتومات'), value: enabled, set: setEnabled }, { label: t('Zelfherstellende controle', 'Self-healing checks', 'ځان سمونکې کتنه'), value: doctor, set: setDoctor }, { label: t('Organische postplanning', 'Organic post planning', 'طبیعي پوسټ پلان'), value: social, set: setSocial }];
  return <section className="mb-10 border-b border-border pb-8"><h2 className="mb-6 text-2xl font-semibold">{t('Automatische winkel', 'Shop autopilot', 'اتومات پلورنځی')}</h2><form className="space-y-6" onSubmit={e => { e.preventDefault(); save.mutate({ data: { shopId: settings.shop_id, niches, digital_per_week: weekly, digital_price_cents: Math.round(price * 100), enabled, doctor_enabled: doctor, social_enabled: social } }); }}><NichePicker value={niches} onChange={setNiches} /><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="digital-weekly">{t('Digitale producten per week', 'Digital products per week', 'په اوونۍ کې ډیجیټل توکي')}</Label><Input id="digital-weekly" type="number" min={0} max={20} value={weekly} onChange={e => setWeekly(Number(e.target.value))} /></div><div><Label htmlFor="digital-price">{t('Prijs digitaal product (€)', 'Digital product price (€)', 'د ډیجیټل توکي بیه (€)')}</Label><Input id="digital-price" type="number" min={0.01} max={10000} step={0.01} value={price} onChange={e => setPrice(Number(e.target.value))} /></div></div><div className="divide-y divide-border">{switches.map(s => <div className="flex items-center justify-between gap-4 py-3" key={s.label}><span className="text-sm font-medium">{s.label}</span><Switch aria-label={s.label} checked={s.value} onCheckedChange={s.set} /></div>)}</div><Button type="submit" disabled={save.isPending || niches.length === 0}><Save />{t('Opslaan', 'Save', 'خوندي کول')}</Button></form><div className="mt-7"><OwnerChecklist confirmed={confirmed} /></div></section>;
}