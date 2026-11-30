import { useQuery } from '@tanstack/react-query';
import { getProductTranslations } from './translation.functions';
import { useLang } from './i18n';
import type { PublicProduct } from './public.functions';

export function useProductTranslations<T extends Pick<PublicProduct, 'id' | 'name' | 'description'>>(products: T[]) {
  const { lang } = useLang();
  const ids = products.map(p => p.id).slice(0, 8);
  const key = ids.join(',');
  const query = useQuery({
    queryKey: ['product-translations', lang, key],
    queryFn: () => getProductTranslations({ data: { productIds: ids, language: lang as 'en' | 'ps' | 'fa' } }),
    enabled: lang !== 'nl' && ids.length > 0,
    staleTime: Infinity,
  });
  return (product: T): T => {
    const translated = query.data?.translations[product.id];
    return translated ? { ...product, name: translated.name, description: translated.description || product.description } : product;
  };
}
