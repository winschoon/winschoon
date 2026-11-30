import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NICHE_CHOICES } from '@/lib/autopilot';
import { useLang } from '@/lib/i18n';
export function NichePicker({ value, onChange, disabled = false }: { value: string[]; onChange: (next: string[]) => void; disabled?: boolean }) {
  const { lang } = useLang(); const [custom, setCustom] = useState('');
  const t = (nl: string, en: string, ps: string, fa: string) => lang === 'nl' ? nl : lang === 'ps' ? ps : lang === 'fa' ? fa : en;
  const known = new Set(NICHE_CHOICES.map(n => n[0] as string));
  return <fieldset disabled={disabled} className="space-y-4"><legend className="mb-4 font-semibold">{t('Richtingen', 'Directions', 'لارې', 'جهت‌ها')} <span className="font-normal text-muted-foreground">{value.length}/3</span></legend>
    <div className="grid gap-2 sm:grid-cols-2">{NICHE_CHOICES.map(([nl, en, ps, fa]) => <label key={nl} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-3 py-3 text-sm ${value.includes(nl) ? 'border-primary bg-primary/5' : 'border-border bg-background'}`}><Checkbox checked={value.includes(nl)} disabled={disabled || (!value.includes(nl) && value.length >= 3)} onCheckedChange={checked => onChange(checked ? [...value, nl] : value.filter(v => v !== nl))} />{t(nl, en, ps, fa)}</label>)}</div>
    {value.filter(v => !known.has(v)).map(v => <div key={v} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><span>{v}</span><Button variant="ghost" size="icon" type="button" aria-label={t('Verwijder richting', 'Remove direction', 'لار لرې کړئ', 'حذف جهت')} onClick={() => onChange(value.filter(x => x !== v))}><X /></Button></div>)}
    <div><Label htmlFor="custom-niche">{t('Eigen richting', 'Your own direction', 'ستاسو خپله لار', 'جهت شخصی شما')}</Label><div className="mt-2 flex gap-2"><Input id="custom-niche" value={custom} maxLength={80} disabled={disabled || value.length >= 3} onChange={e => setCustom(e.target.value)} /><Button type="button" variant="outline" size="icon" aria-label={t('Voeg richting toe', 'Add direction', 'لار اضافه کړئ', 'افزودن جهت')} disabled={disabled || value.length >= 3 || custom.trim().length < 2 || value.some(v => v.toLowerCase() === custom.trim().toLowerCase())} onClick={() => { onChange([...value, custom.trim()]); setCustom(''); }}><Plus /></Button></div></div>
  </fieldset>;
}