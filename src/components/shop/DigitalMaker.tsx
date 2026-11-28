import {useState} from 'react';
import {Link} from '@tanstack/react-router';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {Sparkles,FileDown} from 'lucide-react';
import {makeDigitalProduct,ownerDigitalFile} from '@/lib/editor.functions';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {toast} from 'sonner';
export function DigitalMaker({shopId,slug}:{shopId:string;slug:string}){
 const [prompt,setPrompt]=useState('');const [format,setFormat]=useState<'pdf'|'app'>('pdf');const [price,setPrice]=useState('0');const make=useServerFn(makeDigitalProduct);const download=useServerFn(ownerDigitalFile);const qc=useQueryClient();
 const mut=useMutation({mutationFn:make,onSuccess:()=>{qc.invalidateQueries({queryKey:['shop',slug]});qc.invalidateQueries({queryKey:['owner-shop',shopId]});toast.success('Digitaal product toegevoegd');},onError:e=>toast.error(e.message)});
 return <div className="space-y-4"><Label htmlFor="digital-prompt">Wat wil je maken?</Label><Textarea id="digital-prompt" rows={5} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Een weekplanner voor een gezin met drie kinderen, met boodschappenlijst en taakverdeling…"/><div className="flex gap-2"><Button variant={format==='pdf'?'default':'outline'} onClick={()=>setFormat('pdf')}>Printbare PDF</Button><Button variant={format==='app'?'default':'outline'} onClick={()=>setFormat('app')}>Kleine webtool</Button></div><Label htmlFor="digital-price">Productprijs (€)</Label><Input id="digital-price" type="number" min="0" step="0.01" value={price} onChange={e=>setPrice(e.target.value)}/><Button disabled={prompt.trim().length<10||mut.isPending} onClick={()=>mut.mutate({data:{shopId,prompt,format,price_cents:Math.round(Number(price)*100)}})}><Sparkles className={mut.isPending?'animate-pulse':''}/>{mut.isPending?'AI maakt je product…':'Maak digitaal product'}</Button>{mut.data&&<div className="space-y-3 border-t border-border pt-4"><p role="status" className="font-bold">{mut.data.title}</p><Button asChild variant="outline"><Link to="/s/$slug/p/$product" params={{slug,product:mut.data.slug}}>Bekijk product</Link></Button>{format==='pdf'&&<Button variant="outline" onClick={async()=>{try{const result=await download({data:{productId:mut.data?.id??''}});const a=document.createElement('a');a.href=`data:application/pdf;base64,${result.base64}`;a.download='digitaal-product.pdf';a.click();}catch(e){toast.error(e instanceof Error?e.message:'Download mislukt');}}}><FileDown/>Mijn PDF opslaan</Button>}</div>}</div>;
}
