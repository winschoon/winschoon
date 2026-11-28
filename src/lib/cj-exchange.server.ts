import { amsterdamDay } from './cj';
import { ecbRateSchema, exchangeRateFallback } from './cj-recovery';

export async function refreshCjExchangeRate() {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: cached, error } = await sb.from('cj_exchange_rates').select('*').eq('pair', 'USD/EUR').maybeSingle();
  if (error) throw new Error('ECB-cache niet beschikbaar');
  let rate = cached?.rate ?? null;
  if (!cached || amsterdamDay(new Date(cached.checked_at)) !== amsterdamDay()) {
    try {
      const response = await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR');
      if (!response.ok) throw new Error('ECB ophalen mislukt');
      const value = ecbRateSchema.parse(await response.json());
      if (value.date > amsterdamDay() || (cached && value.date < cached.source_date)) throw new Error('ECB-datum ongeldig');
      const saved = await sb.from('cj_exchange_rates').upsert({ pair: 'USD/EUR', rate: value.rates.EUR, source_date: value.date, checked_at: new Date().toISOString(), last_error: null });
      if (saved.error) throw new Error('ECB opslaan mislukt');
      rate = value.rates.EUR;
    } catch {
      if (cached) await sb.from('cj_exchange_rates').update({ checked_at: new Date().toISOString(), last_error: 'ECB tijdelijk niet beschikbaar; laatst bekende koers behouden' }).eq('pair', 'USD/EUR');
    }
  }
  const verified = exchangeRateFallback(rate);
  const saved = await sb.from('cj_settings').update({ usd_to_eur: verified }).neq('usd_to_eur', verified);
  if (saved.error) throw new Error('ECB-koers toepassen mislukt');
  await sb.from('shop_autopilot_runtime').update({ usd_to_eur: verified }).eq('key', 'queue');
  return verified;
}