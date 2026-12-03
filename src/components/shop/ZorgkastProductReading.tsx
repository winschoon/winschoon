import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { libraryQuery } from '@/lib/library-queries';
import { useLang } from '@/lib/i18n';
import { zorgkastReadingFamilies } from '@/lib/zorgkast-readings';

export function ZorgkastProductReading({name,slug}:{name:string;slug:string}) {
  const {lang}=useLang();
  const families=zorgkastReadingFamilies(name);
  const query=useQuery({...libraryQuery,enabled:families.length>0});
  const source=query.data?.find(book=>slug.startsWith(`bibliotheek-${book.id}-`));
  if(!source||!families.length)return null;
  const label={nl:'Gratis lezen en luisteren',en:'Read and listen for free',ps:'وړیا لوستل او اورېدل',fa:'خواندن و شنیدن رایگان'}[lang];
  return <Button asChild variant="outline" className="mt-5"><Link to="/s/$slug/bibliotheek/$handle/lezen" params={{slug:'zorgkast',handle:source.handle}} search={{mode:'read'}}>{label}</Link></Button>;
}
