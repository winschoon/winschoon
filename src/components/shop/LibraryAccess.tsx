import { Link } from '@tanstack/react-router';
import { BookOpen, Headphones } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { readUrlFor, type LibraryProduct } from '@/lib/library';
import { useLang } from '@/lib/i18n';
export function LibraryAccess({product,slug,small=false}:{product:LibraryProduct;slug:string;small?:boolean}) {
  const {lang}=useLang(); const available=!!readUrlFor(product,lang);
  const words={nl:{read:'Gratis lezen',listen:'Gratis luisteren',missing:'Luisterversie nog niet beschikbaar'},en:{read:'Read for free',listen:'Listen for free',missing:'Audio not available yet'},ps:{read:'وړیا لوستل',listen:'وړیا اورېدل',missing:'غږیزه نسخه لا نشته'}}[lang];
  return <><Button asChild variant="outline" size={small?'sm':'default'}><Link to="/s/$slug/bibliotheek/$handle/lezen" params={{slug,handle:product.handle}} search={{mode:'read'}}><BookOpen/>{words.read}</Link></Button>{available?<Button asChild variant="outline" size={small?'sm':'default'}><Link to="/s/$slug/bibliotheek/$handle/lezen" params={{slug,handle:product.handle}} search={{mode:'listen'}}><Headphones/>{words.listen}</Link></Button>:<Button variant="outline" size={small?'sm':'default'} disabled title={words.missing}><Headphones/>{words.listen}</Button>}</>;
}
