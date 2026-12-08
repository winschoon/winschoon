import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Star, Copy, Mail, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getReviewRequests } from '@/lib/review-requests.functions';

type Row = Awaited<ReturnType<typeof getReviewRequests>>[number];
const KEY = 'winschoon-review-asked';

function loadAsked(): string[] { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } }
function saveAsked(ids: string[]) { try { localStorage.setItem(KEY, JSON.stringify(ids.slice(-500))); } catch { /* alleen gemak */ } }

export function reviewText(r: Pick<Row, 'name' | 'shop' | 'items'>) {
  const first = r.name.trim().split(/\s+/)[0] || 'klant';
  const links = r.items.map(i => `• ${i.name}: ${i.url}`).join('\n');
  return `Beste ${first},\n\nBedankt voor je bestelling bij ${r.shop}! We hopen dat je er blij mee bent.\n\nWil je in één minuut een korte review achterlaten? Daarmee help je andere klanten en onze kleine winkel enorm.\n\n${links}\n\nOnderaan de productpagina kun je sterren geven en een paar woorden schrijven.\n\nHartelijke groet,\n${r.shop}`;
}

/** Platform tool: prepares review requests for recent paid orders. The owner sends them himself; nothing is sent automatically. */
export function AdminReviewRequests() {
  const q = useQuery({ queryKey: ['admin-review-requests'], queryFn: () => getReviewRequests() });
  const [minDays, setMinDays] = useState(5);
  const [asked, setAsked] = useState<string[]>(() => (typeof window === 'undefined' ? [] : loadAsked()));
  const mark = (id: string) => { const next = asked.includes(id) ? asked.filter(x => x !== id) : [...asked, id]; setAsked(next); saveAsked(next); };
  const now = Date.now();
  const rows = (q.data ?? []).filter(r => (now - Date.parse(r.createdAt)) / 86400000 >= minDays);
  const open = rows.filter(r => !asked.includes(r.id));
  const shopsOff = [...new Set((q.data ?? []).filter(r => !r.reviewsOn).map(r => r.shop))];
  const copy = async (r: Row) => { try { await navigator.clipboard.writeText(reviewText(r)); toast.success('Tekst gekopieerd'); } catch { toast.error('Kopiëren lukte niet'); } };

  return (
    <section id="reviewverzoek" className="my-8 border-b border-border pb-8">
      <h2 className="flex items-center gap-2 text-2xl font-semibold"><Star className="h-5 w-5" />Reviewverzoek na bestelling</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Echte reviews geven nieuwe klanten vertrouwen. Hier staan betaalde bestellingen van de laatste 90 dagen met een kant-en-klare, vriendelijke vraag. Jij verstuurt zelf; er gaat niets automatisch weg.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <label htmlFor="review-days">Bestelling minstens</label>
        <select id="review-days" className="select-control" value={minDays} onChange={e => setMinDays(Number(e.target.value))}>
          {[0, 3, 5, 7, 14].map(d => <option key={d} value={d}>{d} dagen oud</option>)}
        </select>
        <span className="text-muted-foreground">{open.length} open · {rows.length - open.length} al gevraagd</span>
      </div>
      {shopsOff.length > 0 && <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Let op: in {shopsOff.join(', ')} staat de app “Reviews” uit. Zet die eerst aan in Winkelbeheer → App Store, anders ziet de klant geen reviewformulier.</p>}
      {q.isLoading && <p className="mt-4 text-sm">Laden…</p>}
      {q.error && <p className="mt-4 text-sm text-destructive">{q.error.message}</p>}
      {q.data && rows.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Nog geen betaalde bestellingen die oud genoeg zijn. Zodra er verkocht wordt, verschijnen ze hier.</p>}
      <div className="mt-4 space-y-3">
        {rows.map(r => {
          const done = asked.includes(r.id);
          const mail = `mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent(`Hoe bevalt je bestelling bij ${r.shop}?`)}&body=${encodeURIComponent(reviewText(r))}`;
          return (
            <article key={r.id} className={`app-item ${done ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.name} <span className="font-normal text-muted-foreground">· {r.shop} · {new Date(r.createdAt).toLocaleDateString('nl-NL')} · {r.status}</span></p>
                  <ul className="mt-1 text-sm text-muted-foreground">{r.items.map(i => <li key={i.url}>{i.name}{i.reviews > 0 && ` (${i.reviews} review${i.reviews > 1 ? 's' : ''})`}</li>)}</ul>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => copy(r)}><Copy />Kopieer tekst</Button>
                  <Button size="sm" variant="outline" asChild><a href={mail}><Mail />E-mail openen</a></Button>
                  <Button size="sm" variant={done ? 'secondary' : 'outline'} onClick={() => mark(r.id)}><Check />{done ? 'Gevraagd' : 'Markeer gevraagd'}</Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
