import { useEffect, useState } from 'react';
import { usePublicApps } from './ShopGrowth';
import { isGaId } from '@/lib/growth';

const KEY = 'ws-analytics-consent';
type Gtag = (...a: unknown[]) => void;
type W = { dataLayer: unknown[]; gtag: Gtag };

function readChoice(): 'yes' | 'no' | null {
  try { const v = localStorage.getItem(KEY); return v === 'yes' || v === 'no' ? v : null; } catch { return null; }
}
function saveChoice(v: 'yes' | 'no') { try { localStorage.setItem(KEY, v); } catch { /* ignore */ } }

/**
 * Loads Google Analytics only when the owner enabled it with a valid GA4 ID.
 * Consent Mode v2: everything is denied by default (no analytics cookies),
 * and only switched on after the visitor clicks "Akkoord".
 */
export function ShopAnalytics({ shopId }: { shopId: string }) {
  const ga = usePublicApps(shopId)['analytics']?.ga_id;
  const [choice, setChoice] = useState<'yes' | 'no' | null>('no');

  useEffect(() => { setChoice(readChoice()); }, []);

  useEffect(() => {
    if (!ga || !isGaId(ga) || document.getElementById(`ga-${ga}`)) return;
    const w = window as unknown as W;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag() { w.dataLayer.push(arguments); };
    const granted = readChoice() === 'yes';
    w.gtag('consent', 'default', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    });
    const s = document.createElement('script'); s.id = `ga-${ga}`; s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ga}`; document.head.appendChild(s);
    w.gtag('js', new Date());
    w.gtag('config', ga);
  }, [ga]);

  if (!ga || !isGaId(ga) || choice !== null) return null;

  const decide = (v: 'yes' | 'no') => {
    saveChoice(v); setChoice(v);
    const w = window as unknown as Partial<W>;
    if (v === 'yes' && w.gtag) w.gtag('consent', 'update', { analytics_storage: 'granted' });
  };

  return (
    <div role="dialog" aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl border border-border bg-background p-4 text-sm shadow-lg">
      <p>Mogen we anoniem meten hoe deze winkel wordt gebruikt (Google Analytics)? Zo maken we de winkel beter. Geen advertentie-cookies.</p>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => decide('no')} className="rounded-md border border-border px-3 py-1.5 hover:bg-muted">Liever niet</button>
        <button type="button" onClick={() => decide('yes')} className="rounded-md bg-primary px-3 py-1.5 text-primary-foreground hover:opacity-90">Akkoord</button>
      </div>
    </div>
  );
}
