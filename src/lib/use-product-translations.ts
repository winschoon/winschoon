import { useQueries } from '@tanstack/react-query';
import { getProductTranslations } from './translation.functions';
import { useLang } from './i18n';
import type { PublicProduct } from './public.functions';
import { localizeZorgkastProduct, ZORGKAST_ID } from './zorgkast-products';

export function useProductTranslations<T extends Pick<PublicProduct, 'id' | 'name' | 'description'>>(products: T[], options: { all?: boolean } = {}) {
  const { lang } = useLang();
  const ids = products.filter(p => (p as T & { shop_id?: string }).shop_id !== ZORGKAST_ID).map(p => p.id).slice(0, options.all ? 200 : 8);
  const batches = Array.from({length: Math.ceil(ids.length / 8)}, (_, i) => ids.slice(i * 8, i * 8 + 8));
  const queries = useQueries({ queries: batches.map(ids => ({
    queryKey: ['product-translations', lang, ids.join(',')],
    queryFn: () => getProductTranslations({ data: { productIds: ids, language: lang as 'en' | 'ps' | 'fa' } }),
    enabled: lang !== 'nl' && ids.length > 0,
    staleTime: Infinity,
    retry: false,
  })) });
  return (product: T): T => {
    const local = localizeZorgkastProduct(product, lang);
    if (local) return local;
    const translated = queries.map(q => q.data?.translations[product.id]).find(Boolean);
    return translated ? { ...product, name: translated.name, description: translated.description || product.description } : product;
  };
}
