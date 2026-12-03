import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowDownToLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shopQuery } from '@/lib/queries';
import { libraryCheckout, libraryPdfProduct, type LibraryProduct, type ReadLang } from '@/lib/library';
import { useLang } from '@/lib/i18n';

export function LibraryDownloadButton({ product, slug, small = false }: { product: LibraryProduct; slug: string; small?: boolean }) {
  const { t, lang } = useLang();
  const { data } = useQuery(shopQuery(slug));
  const [language, setLanguage] = useState<ReadLang>(lang === 'fa' ? 'nl' : lang);
  const products = data?.products ?? [];
  const languages: [ReadLang, string][] = [['nl', 'Nederlands'], ['en', 'English'], ['ps', 'پښتو']];
  const hasLocal = languages.some(([code]) => libraryPdfProduct(products, product.id, code));
  const local = libraryPdfProduct(products, product.id, language);
  if (!hasLocal) return <Button asChild size={small ? 'sm' : 'default'}><a href={libraryCheckout(product.handle)} target="_blank" rel="noopener"><ArrowDownToLine/>{t.viewAndDownload}</a></Button>;
  return <div className="space-y-2"><label className="block text-sm">PDF-taal<select aria-label={`PDF-taal: ${product.title}`} className="mt-1 w-full rounded-md border border-input bg-background p-2" value={language} onChange={e => setLanguage(e.target.value as ReadLang)}>{languages.map(([code, label]) => <option key={code} value={code} disabled={!libraryPdfProduct(products, product.id, code)}>{label}{!libraryPdfProduct(products, product.id, code) ? ' — nog niet beschikbaar' : ''}</option>)}</select></label>{local ? <Button asChild size={small ? 'sm' : 'default'}><Link to="/s/$slug/p/$product" params={{ slug, product: local.slug }}><ArrowDownToLine/>{t.viewAndDownload}</Link></Button> : <p className="text-sm text-muted-foreground">Deze PDF-taal is nog niet beschikbaar. Kies een beschikbare taal.</p>}</div>;
}
