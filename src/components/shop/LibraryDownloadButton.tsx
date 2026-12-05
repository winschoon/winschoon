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
  const [choice, setChoice] = useState<{ lang: string; code: ReadLang } | null>(null);
  const products = data?.products ?? [];
  const languages: [ReadLang, string][] = [['nl', 'Nederlands'], ['en', 'English'], ['ps', 'پښتو']];
  const available = languages.filter(([code]) => libraryPdfProduct(products, product.id, code));
  const preferred = available.find(([code]) => code === lang)?.[0] ?? available[0]?.[0];
  const selected = choice?.lang === lang && available.some(([code]) => code === choice.code)
    ? choice.code : preferred;
  const local = selected ? libraryPdfProduct(products, product.id, selected) : undefined;
  if (!local && zorgkast) return <p role="status" className="text-sm text-muted-foreground">{digitalCopy[lang].missing}</p>;
  if (!local) return <Button asChild size={small ? 'sm' : 'default'}><a href={libraryCheckout(product.handle)} target="_blank" rel="noopener"><ArrowDownToLine/>{t.viewAndDownload}</a></Button>;
  return <div className="space-y-2"><label className="block text-sm">{text('PDF-taal')}<select aria-label={`${text('PDF-taal')}: ${product.title}`} className="mt-1 w-full rounded-md border border-input bg-background p-2" value={selected} onChange={e => setChoice({ lang, code: e.target.value as ReadLang })}>{languages.map(([code, label]) => <option key={code} value={code} disabled={!libraryPdfProduct(products, product.id, code)}>{label}{!libraryPdfProduct(products, product.id, code) ? ` — ${text('nog niet beschikbaar')}` : ''}</option>)}</select></label><Button asChild size={small ? 'sm' : 'default'}><Link to="/s/$slug/p/$product" params={{ slug, product: local.slug }}><ArrowDownToLine/>{t.viewAndDownload}</Link></Button></div>;
}
