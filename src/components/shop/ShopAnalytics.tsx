import { useEffect } from 'react';
import { usePublicApps } from './ShopGrowth';
import { isGaId } from '@/lib/growth';
/** Loads Google Analytics only when the owner enabled it with a valid GA4 ID. */
export function ShopAnalytics({ shopId }: { shopId: string }) {
  const ga = usePublicApps(shopId)['analytics']?.ga_id;
  useEffect(() => {
    if (!ga || !isGaId(ga) || document.getElementById(`ga-${ga}`)) return;
    const s = document.createElement('script'); s.id = `ga-${ga}`; s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ga}`; document.head.appendChild(s);
    const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
    w.dataLayer = w.dataLayer || []; w.gtag = function gtag() { w.dataLayer.push(arguments); }; w.gtag('js', new Date()); w.gtag('config', ga);
  }, [ga]);
  return null;
}
