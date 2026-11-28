import { useState } from 'react';
import { useMutation, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Layers, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { autopilotAdminQuery } from '@/lib/autopilot-queries';
import { setAutopilotCurrency } from '@/lib/autopilot.functions';
export function AutopilotAdmin() {
  const { data } = useSuspenseQuery(autopilotAdminQuery), qc = useQueryClient(); const [fx, setFx] = useState<string>(data.runtime.usd_to_eur ? String(data.runtime.usd_to_eur) : '');
  const save = useMutation({ mutationFn: useServerFn(setAutopilotCurrency), onSuccess: () => { qc.invalidateQueries({ queryKey: ['autopilot-admin'] }); toast.success('Platformkoers opgeslagen'); }, onError: e => toast.error(e.message) });
  return <section className="my-10 border-y border-border py-8"><h2 className="flex items-center gap-3 text-2xl font-semibold"><Layers />One-email autopilot</h2>{data.runtime.paused_reason && <p role="status" className="mt-4 text-sm text-destructive">{data.runtime.paused_reason}</p>}<div className="my-5 flex flex-wrap gap-5 text-sm text-muted-foreground"><span>Max. 10 opdrachten per uur · gedeelde AI-wachtrij</span><span>Uitbetalingen: Connect-platform nog niet ingesteld</span><span>Subdomeinen: wildcardkoppeling nog niet ingesteld</span></div><form className="mb-7 flex max-w-sm items-end gap-3" onSubmit={e => { e.preventDefault(); save.mutate({ data: { usd_to_eur: Number(fx) } }); }}><div className="flex-1"><Label htmlFor="platform-fx">USD → EUR</Label><Input id="platform-fx" type="number" step="0.0001" min="0.0001" max="5" value={fx} required onChange={e => setFx(e.target.value)} /></div><Button type="submit" disabled={save.isPending}><Save />Opslaan</Button></form><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Taak</th><th>Richtingen</th><th>Status</th><th>Melding</th></tr></thead><tbody>{data.jobs.map(j => <tr key={j.id}><td>{j.kind}</td><td>{j.niches.join(' · ')}</td><td>{j.status}</td><td className="max-w-md whitespace-normal">{j.reason ?? '—'}</td></tr>)}</tbody></table>{!data.jobs.length && <p className="py-6 text-sm text-muted-foreground">Nog geen aanvragen.</p>}</div></section>;
}