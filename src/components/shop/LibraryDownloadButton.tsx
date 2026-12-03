import { digitalCopy } from '@/lib/zorgkast-products';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowDownToLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shopQuery } from '@/lib/queries';
import { libraryCheckout, libraryPdfProduct, type LibraryProduct, type ReadLang } from '@/lib/library';
import { useLang } from '@/lib/i18n';
import { zorgkastText } from '@/lib/zorgkast';

export function LibraryDownloadButton({ product, slug, small = false }: { product: LibraryProduct; slug: string; small?: boolean }) {
  const { t, lang } = useLang();
  const zorgkast = slug === 'zorgkast';
  const text = (value: string) => zorgkast ? zorgkastText(value, lang) : value;
  const { data } = useQuery(shopQuery(slug));
  const [language, setLanguage] = useState<ReadLang>(lang === 'fa' ? 'nl' : lang);
  const [choice, setChoice] = useState<{ lang: string; code: ReadLang } | null>(null);
  const products = data?.products ?? [];
  const languages: [ReadLang, string][] = [['nl', 'Nederlands'], ['en', 'English'], ['ps', 'پښتو']];
  const hasLocal = languages.some(([code]) => libraryPdfProduct(products, product.id, code));
  const preferred = languages.find(([code]) => code === lang && libraryPdfProduct(products, product.id, code))?.[0]
    ?? languages.find(([code]) => libraryPdfProduct(products, product.id, code))?.[0] ?? 'nl';
  const selected = zorgkast ? choice?.lang === lang ? choice.code : preferred : language;
  const local = libraryPdfProduct(products, product.id, selected);
  if (!hasLocal && zorgkast) return <p role="status" className="text-sm text-muted-foreground">{digitalCopy[lang].missing}</p>;
  if (!hasLocal) return <Button asChild size={small ? 'sm' : 'default'}><a href={libraryCheckout(product.handle)} target="_blank" rel="noopener"><ArrowDownToLine/>{t.viewAndDownload}</a></Button>;
  return <div className="space-y-2"><label className="block text-sm">{text('PDF-taal')}<select aria-label={`${text('PDF-taal')}: ${product.title}`} className="mt-1 w-full rounded-md border border-input bg-background p-2" value={selected} onChange={e => {setLanguage(e.target.value as ReadLang);setChoice({lang,code:e.target.value as ReadLang});}}>{languages.map(([code, label]) => <option key={code} value={code} disabled={!libraryPdfProduct(products, product.id, code)}>{label}{!libraryPdfProduct(products, product.id, code) ? ` — ${text('nog niet beschikbaar')}` : ''}</option>)}</select></label>{local ? <Button asChild size={small ? 'sm' : 'default'}><Link to="/s/$slug/p/$product" params={{ slug, product: local.slug }}><ArrowDownToLine/>{t.viewAndDownload}</Link></Button> : <p className="text-sm text-muted-foreground">{text('Deze PDF-taal is nog niet beschikbaar. Kies een beschikbare taal.')}</p>}</div>;
}
