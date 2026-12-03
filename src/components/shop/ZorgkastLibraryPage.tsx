import { Link } from '@tanstack/react-router';
import { useLang } from '@/lib/i18n';
import { digitalCopy, zorgkastPdf } from '@/lib/zorgkast-products';
import { libraryPrice, type LibraryProduct } from '@/lib/library';
import { formatPrice } from '@/lib/format';
import { LibraryAccess } from './LibraryAccess';
import { LibraryDownloadButton } from './LibraryDownloadButton';

export function ZorgkastLibraryPage({ product }: { product: LibraryProduct }) {
  const { lang } = useLang();
  const copy = digitalCopy[lang];
  const file = zorgkastPdf(product.title);
  const translated = file && file.language !== lang;
  return <main className="mx-auto max-w-6xl px-4 py-10">
    <Link to="/s/$slug" params={{ slug: 'zorgkast' }}>{copy.back}</Link>
    <article className="mt-8 grid gap-8 md:grid-cols-2">
      {product.image && <img src={`/api/public/library-image/${product.id}`} alt={product.title} width={600} height={600} className="aspect-square w-full rounded-lg bg-secondary object-contain" />}
      <div><h1 className="text-3xl font-bold" dir="auto">{product.title}</h1>
        {translated && <h2 className="mt-5 font-semibold">{copy.short}</h2>}
        <p className="mt-3 whitespace-pre-wrap leading-relaxed" dir={translated ? undefined : 'auto'}>{translated ? copy.summary(file.pages, file.language) : product.description}</p>
        {translated && <details className="mt-5 rounded-lg border p-4"><summary className="cursor-pointer font-semibold">{copy.original}</summary><p className="mt-3 whitespace-pre-wrap" dir="ltr" lang={file.language}>{product.description}</p></details>}
        <strong className="mt-5 block text-2xl">{formatPrice(libraryPrice(product.original_price))}</strong>
        <p className="mt-3 text-sm text-muted-foreground">{copy.notice}</p>
        <div className="mt-5 flex flex-wrap gap-3"><LibraryAccess product={product} slug="zorgkast"/><LibraryDownloadButton product={product} slug="zorgkast"/></div>
      </div>
    </article>
  </main>;
}
