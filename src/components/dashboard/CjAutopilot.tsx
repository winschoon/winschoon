import {useMutation,useQueryClient,useSuspenseQuery} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {useState} from 'react';
import {Play,Save,Truck,ExternalLink} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Switch} from '@/components/ui/switch';
import {cjShopQuery} from '@/lib/cj-queries';
import {saveCjSettings,runCjNow} from '@/lib/cj.functions';
import {shopBase} from '@/lib/shop-identity';
import type {ShopRow} from '@/lib/owner-types';
export function CjAutopilot({shop}:{shop:ShopRow}){
  const {data}=useSuspenseQuery(cjShopQuery(shop.id));const qc=useQueryClient();const s=data.settings;
  const [enabled,setEnabled]=useState(s?.enabled??false);const [auto,setAuto]=useState(s?.auto_publish??true);const [eu,setEu]=useState(s?.prefer_eu??true);
  const refresh=()=>{qc.invalidateQueries({queryKey:['cj',shop.id]});qc.invalidateQueries({queryKey:['owner-shop',shop.id]});qc.invalidateQueries({queryKey:['cj-admin']});};
  const save=useMutation({mutationFn:useServerFn(saveCjSettings),onSuccess:()=>{toast.success('CJ-instellingen opgeslagen');refresh();},onError:()=>toast.error('Controleer zoekwoorden, koers en grenzen')});
  const run=useMutation({mutationFn:useServerFn(runCjNow),onSuccess:r=>{toast(r&&typeof r==='object'&&'paused'in r?'CJ is gepauzeerd':r&&typeof r==='object'&&'busy'in r?'CJ verwerkt al een opdracht':'CJ-controle afgerond');refresh();},onError:()=>{toast.error('CJ-controle mislukt');refresh();}});
  const feed=shopBase(shop)+'/feed.xml';
  const [target,setTarget]=useState(s?.daily_target??10);
  return <section className="space-y-6"><h2 className="flex items-center gap-2 text-2xl font-bold"><Truck/>CJ Autopilot</h2><div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-4"><div><p className="font-semibold">{enabled?'Dagelijkse selectie aan':'Dagelijkse selectie uit'}</p><p className="text-sm text-muted-foreground">Dagdoel: {target} nieuwe producten · alleen live na kwaliteitscontrole</p></div><Switch aria-label="CJ Autopilot aan" checked={enabled} onCheckedChange={setEnabled}/></div>
    {s?.paused_reason&&<p role="alert" className="text-destructive">Gepauzeerd: {s.paused_reason}</p>}
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const list=(n:string)=>String(f.get(n)??'').split(',').map(x=>x.trim()).filter(Boolean);save.mutate({data:{shopId:shop.id,enabled,daily_target:target,keywords:list('keywords'),category_ids:list('categories'),margin_multiplier:Number(f.get('margin')),usd_to_eur:Number(f.get('fx')),min_rating:Number(f.get('rating')),max_delivery_days:Number(f.get('days')),min_stock:Number(f.get('stock')),prefer_eu:eu,auto_publish:auto,destination_country:String(f.get('country')).toUpperCase()}});}}>
      <div className="sm:col-span-2"><Label htmlFor="cj-target">Nieuwe producten per dag (10–20)</Label><Input id="cj-target" type="number" min={10} max={20} step={1} value={target} onChange={e=>setTarget(Number(e.target.value))} required/></div>
      <div className="sm:col-span-2"><Label htmlFor="cj-keywords">Niche-zoekwoorden (komma gescheiden)</Label><Input id="cj-keywords" name="keywords" defaultValue={s?.keywords.join(', ')??shop.niche??''}/></div>
      <div className="sm:col-span-2"><Label htmlFor="cj-categories">CJ categorie-ID's (komma gescheiden)</Label><Input id="cj-categories" name="categories" defaultValue={s?.category_ids.join(', ')??''}/></div>
      <div><Label htmlFor="cj-margin">Prijsfactor (kostprijs + verzending)</Label><Input id="cj-margin" name="margin" type="number" min="1" max="20" step="0.1" defaultValue={s?.margin_multiplier??2.5} required/></div>
      <div><Label htmlFor="cj-fx">1 USD = EUR</Label><Input id="cj-fx" name="fx" type="number" min="0" max="5" step="0.0001" defaultValue={s?.usd_to_eur??0} required/></div>
      <div><Label htmlFor="cj-rating">Minimum beoordeling (0–5)</Label><Input id="cj-rating" name="rating" type="number" min="0" max="5" step="0.1" defaultValue={s?.min_rating??4}/></div>
      <div><Label htmlFor="cj-days">Maximale levertijd (werkdagen)</Label><Input id="cj-days" name="days" type="number" min="1" max="15" defaultValue={s?.max_delivery_days??14}/></div>
      <div><Label htmlFor="cj-stock">Minimum voorraad</Label><Input id="cj-stock" name="stock" type="number" min="1" max="10000" defaultValue={s?.min_stock??5}/></div>
      <div><Label htmlFor="cj-country">Bestemmingsland</Label><Input id="cj-country" name="country" maxLength={2} defaultValue={s?.destination_country??'NL'}/></div>
      <div className="flex items-center justify-between gap-3"><Label htmlFor="cj-eu">Voorkeur EU-magazijn</Label><Switch id="cj-eu" checked={eu} onCheckedChange={setEu}/></div>
      <div className="flex items-center justify-between gap-3"><Label htmlFor="cj-auto">Publiceren na kwaliteitscontrole</Label><Switch id="cj-auto" checked={auto} onCheckedChange={setAuto}/></div>
      <div className="flex flex-wrap gap-3 sm:col-span-2"><Button disabled={save.isPending||run.isPending}><Save/>Opslaan</Button><Button type="button" variant="outline" disabled={!s?.enabled||run.isPending||save.isPending} onClick={()=>run.mutate({data:{shopId:shop.id}})}><Play/>{run.isPending?'Controleren…':'Nu 1 product controleren'}</Button></div>
    </form>
    <p className="text-sm text-muted-foreground">Prijs eindigt op .95; verzending zit in de verkoopprijs. CJ levert geen verifieerbare productbeoordeling: zulke producten blijven concept. Automatische bestellingen wachten op een gekoppelde betaalprovider; handmatig “betaald” is geen betaalbevestiging.</p>
    <div className="border-y border-border py-5"><h3 className="font-bold">Google Merchant Center</h3><a className="mt-2 flex items-center gap-2 break-all text-sm text-primary underline" href={feed} target="_blank" rel="noopener"><ExternalLink className="h-4 w-4 shrink-0"/>{feed}</a><ol className="mt-3 list-inside list-decimal space-y-1 text-sm text-muted-foreground"><li>Verifieer je eigen winkeldomein in Merchant Center.</li><li>Ga naar Instellingen → Gegevensbronnen → Productbron toevoegen → Bestand.</li><li>Voeg deze URL toe en kies een dagelijkse ophaalplanning, land en EUR.</li><li>Controleer verzend- en retourbeleid en bekijk eventuele afkeuringen.</li></ol></div>
    <h3 className="font-bold">Productselectie</h3><div className="divide-y divide-border">{!data.imports.length&&<p className="py-3 text-sm text-muted-foreground">Nog geen producten geselecteerd.</p>}{data.imports.map(i=><div key={i.id} className="py-3"><p className="text-sm font-semibold">{i.status} · {i.pid}</p><p className="text-sm text-muted-foreground">{i.reason??'Kwaliteitscontrole geslaagd'}</p></div>)}</div>
    <h3 className="font-bold">Bestellingen en tracking</h3>{!data.fulfillments.length?<p className="text-sm text-muted-foreground">Nog geen door betaling bevestigde CJ-bestellingen.</p>:data.fulfillments.map(o=><p className="text-sm" key={o.order_id}>{o.order_id.slice(0,8)} · {o.status} · {o.tracking_number??o.reason??'Wacht op CJ'}</p>)}
    <h3 className="font-bold">Recente controles</h3><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Datum</th><th>Status</th><th>Import</th><th>Live</th><th>Afgewezen</th><th>Fouten</th></tr></thead><tbody>{data.runs.map(r=><tr key={r.id}><td>{new Date(r.created_at).toLocaleString('nl-NL')}</td><td>{r.status}<p className="max-w-xs text-xs text-muted-foreground">{r.reason}</p></td><td>{r.imported}</td><td>{r.published}</td><td>{r.rejected}</td><td>{r.errors}</td></tr>)}</tbody></table></div>
  </section>;
}