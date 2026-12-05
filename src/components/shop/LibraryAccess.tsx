import { zorgkastReadingFamilies } from '@/lib/zorgkast-readings';
import { Link } from '@tanstack/react-router';
import { BookOpen, Headphones } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { libraryReadingSource, readUrlFor, type LibraryProduct, type ReadLang } from '@/lib/library';
import { useLang } from '@/lib/i18n';
export function LibraryAccess({product,slug,small=false}:{product:LibraryProduct;slug:string;small?:boolean}) {
  const {lang}=useLang(); const readLang:ReadLang=lang==='fa'?'nl':lang; const available = slug === 'zorgkast'
    ? !!readUrlFor(product, readLang) || zorgkastReadingFamilies(product.title).length > 0
    : !!libraryReadingSource(product, readLang);
  const words={nl:{read:'Gratis lezen',listen:'Gratis luisteren',missing:'Stem komt binnenkort'},en:{read:'Read for free',listen:'Listen for free',missing:'Voice coming soon'},ps:{read:'وړیا لوستل',listen:'وړیا اورېدل',missing:'غږ به ژر راشي'},fa:{read:'خواندن رایگان',listen:'شنیدن رایگان',missing:'صدا به‌زودی می‌آید'}}[lang];
  if(slug==='zorgkast'&&!available)return null;
  return <><Button asChild variant="outline" size={small?'sm':'default'}><Link to="/s/$slug/bibliotheek/$handle/lezen" params={{slug,handle:product.handle}} search={{mode:'read'}}><BookOpen/>{words.read}</Link></Button>{available?<Button asChild variant="outline" size={small?'sm':'default'}><Link to="/s/$slug/bibliotheek/$handle/lezen" params={{slug,handle:product.handle}} search={{mode:'listen'}}><Headphones/>{words.listen}</Link></Button>:<Button variant="outline" size={small?'sm':'default'} disabled title={words.missing}><Headphones/>{words.missing}</Button>}</>;
}
