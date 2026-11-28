import {useState} from 'react';
import {useServerFn} from '@tanstack/react-start';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {RefreshCw,BookOpen} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {syncLibrary,saveLibraryReading,findLibraryReadings} from '@/lib/library.functions';
import {getLibrary} from '@/lib/library.functions';
import {type LibraryProduct} from '@/lib/library';
import {Input} from '@/components/ui/input';
import {toast} from 'sonner';
export function LibraryAdmin(){
 const qc=useQueryClient();const sync=useServerFn(syncLibrary);const read=useServerFn(getLibrary);const save=useServerFn(saveLibraryReading);
 const [products,setProducts]=useState<LibraryProduct[]>([]);const [selected,setSelected]=useState('');const [urls,setUrls]=useState({nl:'',en:'',ps:''});
 const findReadings=useServerFn(findLibraryReadings);
 const finder=useMutation<{linked:number;unmatched:number;errors:number},Error,Record<string,never>>({mutationFn:async()=>{const result=await findReadings();return result as {linked:number;unmatched:number;errors:number};},onSuccess:r=>{toast.success(`${r.linked} lees-links gevonden`);qc.invalidateQueries({queryKey:['library']});qc.invalidateQueries({queryKey:['library-product']});},onError:e=>toast.error(e.message)});
 const mut=useMutation({mutationFn:sync,onSuccess:r=>{toast.success(`${r.imported} producten gesynchroniseerd (${r.pages} pagina’s)`);qc.invalidateQueries({queryKey:['library']});},onError:e=>toast.error(e.message)});
 const saving=useMutation({mutationFn:save,onSuccess:()=>{toast.success('Lees-links opgeslagen');qc.invalidateQueries({queryKey:['library-product']});qc.invalidateQueries({queryKey:['library']});},onError:e=>toast.error(e.message)});
 return <section className="mt-8 border-y border-border py-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-bold"><BookOpen/>WINSCHOON Bibliotheek</h2><Button onClick={()=>mut.mutate({})} disabled={mut.isPending}><RefreshCw className={mut.isPending?'animate-spin':''}/>{mut.isPending?'Synchroniseren…':'Synchroniseer bibliotheek'}</Button><Button variant="outline" disabled={finder.isPending} onClick={()=>finder.mutate({})}><BookOpen/>{finder.isPending?'Leesversies zoeken…':'Zoek gratis leesversies'}</Button><Button variant="outline" onClick={async()=>setProducts(await read())}>Lees-links beheren</Button></div>{mut.data&&<p role="status" className="mt-3 text-sm">{mut.data.imported} bibliotheekproducten geïmporteerd.</p>}{finder.data&&<p role="status" className="mt-3 text-sm">{finder.data.linked} lees-links toegevoegd · {finder.data.unmatched} pagina’s zonder unieke boekmatch · {finder.data.errors} niet bereikbaar. Bestaande links blijven behouden.</p>}{products.length>0&&<div className="mt-5 space-y-3"><select aria-label="Bibliotheekproduct" className="w-full rounded-md border border-input bg-background p-2" value={selected} onChange={e=>{setSelected(e.target.value);const x=products.find(p=>p.id===e.target.value);setUrls({nl:x?.read_url_nl??'',en:x?.read_url_en??'',ps:x?.read_url_ps??''});}}><option value="">Kies een boek</option>{products.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>{selected&&<>{(['nl','en','ps'] as const).map(l=><div key={l}><label className="text-sm font-semibold" htmlFor={`read-${l}`}>Lees-link {l.toUpperCase()}</label><Input id={`read-${l}`} value={urls[l]} placeholder={`https://schoonwin.nl/gratis-lezen-…-${l}`} onChange={e=>setUrls({...urls,[l]:e.target.value})}/></div>)}<Button disabled={saving.isPending} onClick={()=>saving.mutate({data:{id:selected,...urls}})}>Lees-links opslaan</Button></>}</div>}</section>;
}
