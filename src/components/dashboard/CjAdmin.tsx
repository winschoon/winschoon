import {useMutation,useQueryClient,useSuspenseQuery} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {KeyRound,Play} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {cjAdminQuery} from '@/lib/cj-queries';
import {connectCj,resumeCj} from '@/lib/cj.functions';
export function CjAdmin(){
  const {data}=useSuspenseQuery(cjAdminQuery);const qc=useQueryClient();const refresh=()=>qc.invalidateQueries({queryKey:['cj-admin']});
  const connect=useMutation({mutationFn:useServerFn(connectCj),onSuccess:r=>{toast(r&&typeof r==='object'&&'ok'in r&&r.ok?'CJ verbinding gecontroleerd':'CJ verbinding niet gelukt; controleer de sleutel of probeer later');refresh();},onError:()=>toast.error('Verbinding controleren mislukt')});
  const resume=useMutation({mutationFn:useServerFn(resumeCj),onSuccess:refresh});
  return <section className="mt-10 border-y border-border py-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">CJ Autopilot · alle winkels</h2><div className="flex gap-2"><Button variant="outline" disabled={!data.keySet||connect.isPending} onClick={()=>connect.mutate({})}><KeyRound/>{connect.isPending?'Controleren…':'Verbinding controleren'}</Button>{data.paused&&<Button variant="outline" disabled={resume.isPending} onClick={()=>resume.mutate({})}><Play/>Hervatten na herstel</Button>}</div></div><p className="mt-3 text-sm text-muted-foreground">{data.connected?'CJ verbonden':'CJ nog niet gecontroleerd'} · {data.keySet?'Sleutel veilig opgeslagen':'CJ-sleutel ontbreekt'}</p>{data.paused&&<p className="mt-3 text-destructive">{data.paused}</p>}<div className="mt-5 overflow-x-auto"><table className="data-table"><thead><tr><th>Winkel</th><th>Datum</th><th>Soort</th><th>Import</th><th>Live</th><th>Afgewezen</th><th>Fouten / reden</th></tr></thead><tbody>{data.runs.map(r=><tr key={r.id}><td>{r.shop?.name??'—'}</td><td>{new Date(r.created_at).toLocaleString('nl-NL')}</td><td>{r.kind} · {r.status}</td><td>{r.imported}</td><td>{r.published}</td><td>{r.rejected}</td><td className="max-w-xs">{r.errors} · {r.reason??'—'}</td></tr>)}</tbody></table>{!data.runs.length&&<p className="py-4 text-sm text-muted-foreground">Nog geen CJ-controles.</p>}</div></section>;
}