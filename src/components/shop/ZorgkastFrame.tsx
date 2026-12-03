import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
import { frameCopy } from '@/lib/zorgkast-frame';
import { libraryCheckout, libraryPrice, type LibraryProduct } from '@/lib/library';
import { formatPrice } from '@/lib/format';

export function ZorgkastFrame({ product, detail = false }: { product: LibraryProduct; detail?: boolean }) {
  const { lang } = useLang();
  const copy = frameCopy[lang];
  const image = product.image && <img src={`/api/public/library-image/${product.id}`} alt={copy.title} width={600} height={600} className="aspect-square w-full rounded-lg bg-secondary object-contain" />;
  const title = detail ? <h1 className="mt-2 text-3xl font-bold">{copy.title}</h1> : <h3 className="mt-2 font-semibold">{copy.title}</h3>;
  return <article className={detail ? 'mt-8 grid gap-8 md:grid-cols-2' : 'min-w-0'}>
    {detail ? image : <Link to="/s/$slug/bibliotheek/$handle" params={{ slug: 'zorgkast', handle: product.handle }}>{image}</Link>}
    <div><p className="mt-3 text-sm text-muted-foreground">{copy.category}</p>{title}
      {detail && <p className="mt-5 whitespace-pre-wrap leading-relaxed">{copy.description}</p>}
      <strong className="mt-4 block text-lg">{formatPrice(libraryPrice(product.original_price))}</strong>
      <Button asChild className="mt-4"><a href={libraryCheckout(product.handle)}>{copy.buy}</a></Button>
      <p className="mt-3 text-sm text-muted-foreground">{copy.source}</p>
    </div>
  </article>;
}
