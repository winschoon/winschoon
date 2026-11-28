import {createContext,useContext,useState,type ReactNode} from 'react';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {Pencil,Sparkles,Loader2,X,FilePlus2} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Dialog,DialogContent,DialogTitle} from '@/components/ui/dialog';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {canEditShop,editInlineProduct} from '@/lib/editor.functions';
import {aiImage,uploadShopImage,updateShop} from '@/lib/owner.functions';
import {useSessionUser} from '@/hooks/use-session';
import type {PublicProduct,PublicShop} from '@/lib/public.functions';
import {DigitalMaker} from './DigitalMaker';
import {LogoStudio} from './LogoStudio';
type Target={kind:'logo'|'banner'|'menu'|'text'|'product'|'maker';product?:PublicProduct};
const Ctx=createContext<{editing:boolean;open:(t:Target)=>void}>({editing:false,open:()=>{}});
export const useShopEditor=()=>useContext(Ctx);
export function Editable({target,children,label,className=''}:{target:Target;children:ReactNode;label:string;className?:string}){const {editing,open}=useShopEditor();if(!editing) return <>{children}</>;return <div className={`relative rounded-md outline-2 outline-dashed outline-primary/60 ${className}`}>{children}<Button size="sm" className="absolute end-1 top-1 z-10 h-8 shadow-md" onClick={e=>{e.preventDefault();e.stopPropagation();open(target);}} aria-label={label}><Pencil/>Aanpassen</Button></div>;}
export function ShopEditorProvider({shop,children}:{shop:PublicShop;children:ReactNode}){
 const user=useSessionUser();const check=useServerFn(canEditShop);const allowed=useQuery({queryKey:['can-edit',shop.id,user?.id],queryFn:()=>check({data:{shopId:shop.id}}),enabled:!!user});
 const [editing,setEditing]=useState(false);const [target,setTarget]=useState<Target|null>(null);
 return <Ctx.Provider value={{editing:editing&&!!allowed.data,open:setTarget}}>{children}{allowed.data&&<div className="fixed bottom-20 start-4 z-50 flex flex-col gap-2">{editing&&<Button variant="secondary" className="shadow-lg" onClick={()=>setTarget({kind:'maker'})}><FilePlus2/>Maak digitaal product</Button>}<Button className="shadow-lg" variant={editing?'secondary':'default'} onClick={()=>setEditing(v=>!v)}>{editing?<><X/>Klaar met bewerken</>:<><Pencil/>Bewerk winkel</>}</Button></div>}{target&&<EditDialog shop={shop} target={target} close={()=>setTarget(null)}/>}</Ctx.Provider>;
}
function EditDialog({shop,target,close}:{shop:PublicShop;target:Target;close:()=>void}){
 const qc=useQueryClient();const refresh=()=>{qc.invalidateQueries({queryKey:['shop',shop.slug]});qc.invalidateQueries({queryKey:['network']});};
 const update=useServerFn(updateShop);const image=useServerFn(aiImage);const upload=useServerFn(uploadShopImage);const product=useServerFn(editInlineProduct);
 const done=()=>{toast.success('Opgeslagen');refresh();close();};const fail=(e:unknown)=>toast.error(e instanceof Error?e.message:'Opslaan mislukt');
 const save=useMutation({mutationFn:update,onSuccess:done,onError:fail});const ai=useMutation({mutationFn:image,onSuccess:r=>r.ok?done():toast.error(r.error),onError:fail});const up=useMutation({mutationFn:upload,onSuccess:done,onError:fail});const prod=useMutation({mutationFn:product,onSuccess:done,onError:fail});
 const [instruction,setInstruction]=useState('');const [menu,setMenu]=useState(shop.menu.join('\n'));const [text,setText]=useState({name:shop.name,slogan:shop.slogan??'',about:shop.about??''});const p=target.product;const [item,setItem]=useState({name:p?.name??'',description:p?.description??'',price:((p?.price_cents??0)/100).toFixed(2),category:p?.category??''});
 const imageTarget=target.kind==='product'?'product':target.kind==='banner'?'banner':'logo';const busy=ai.isPending||up.isPending;
 const imageTools=<div className="space-y-3 border-t border-border pt-4"><Label htmlFor="inline-image-prompt">Foto met AI maken of aanpassen</Label><Textarea id="inline-image-prompt" value={instruction} maxLength={500} onChange={e=>setInstruction(e.target.value)} placeholder="Bijvoorbeeld: lichter, warmer, met planten"/><Button disabled={busy} onClick={()=>ai.mutate({data:{shopId:shop.id,target:imageTarget,...(p?{productId:p.id}:{}),instruction}})}>{ai.isPending?<Loader2 className="animate-spin"/>:<Sparkles/>}Maak met AI</Button><Label htmlFor="inline-upload">Of upload een foto</Label><Input id="inline-upload" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={async e=>{const f=e.target.files?.[0];if(!f) return;if(f.size>5*1024*1024){toast.error('Max 5 MB');return;}if(f.type!=='image/png'&&f.type!=='image/jpeg'&&f.type!=='image/webp'){toast.error('Kies PNG, JPG of WebP');return;}const bytes=new Uint8Array(await f.arrayBuffer());let b='';for(const x of bytes) b+=String.fromCharCode(x);up.mutate({data:{shopId:shop.id,target:imageTarget,...(p?{productId:p.id}:{}),mime:f.type,base64:btoa(b)}});}}/></div>;
 return <Dialog open onOpenChange={o=>{if(!o&&!busy) close();}}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogTitle>{target.kind==='maker'?'Maak digitaal product':target.kind==='menu'?'Menu aanpassen':target.kind==='text'?'Teksten aanpassen':target.kind==='product'?'Product aanpassen':target.kind==='banner'?'Banner aanpassen':'Logo aanpassen'}</DialogTitle>
 {target.kind==='maker'&&<DigitalMaker shopId={shop.id} slug={shop.slug}/>}
 {target.kind==='logo'&&<LogoStudio shop={shop} done={done}/>}
 {target.kind==='banner'&&imageTools}
 {target.kind==='menu'&&<><Label htmlFor="inline-menu">Eén menu-item per regel</Label><Textarea id="inline-menu" rows={8} value={menu} onChange={e=>setMenu(e.target.value)}/><Button disabled={save.isPending} onClick={()=>save.mutate({data:{shopId:shop.id,menu:menu.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12)}})}>Menu opslaan</Button></>}
 {target.kind==='text'&&<><Label htmlFor="inline-name">Winkelnaam</Label><Input id="inline-name" value={text.name} onChange={e=>setText({...text,name:e.target.value})}/><Label htmlFor="inline-slogan">Slogan</Label><Input id="inline-slogan" value={text.slogan} onChange={e=>setText({...text,slogan:e.target.value})}/><Label htmlFor="inline-about">Over de winkel</Label><Textarea id="inline-about" rows={5} value={text.about} onChange={e=>setText({...text,about:e.target.value})}/><Button disabled={save.isPending||text.name.trim().length<2} onClick={()=>save.mutate({data:{shopId:shop.id,...text}})}>Teksten opslaan</Button></>}
 {target.kind==='product'&&p&&<><Label htmlFor="inline-product-name">Naam</Label><Input id="inline-product-name" value={item.name} onChange={e=>setItem({...item,name:e.target.value})}/><Label htmlFor="inline-product-description">Beschrijving</Label><Textarea id="inline-product-description" value={item.description} onChange={e=>setItem({...item,description:e.target.value})}/><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="inline-price">Prijs (€)</Label><Input id="inline-price" type="number" min="0" step="0.01" value={item.price} onChange={e=>setItem({...item,price:e.target.value})}/></div><div><Label htmlFor="inline-category">Categorie</Label><Input id="inline-category" value={item.category} onChange={e=>setItem({...item,category:e.target.value})}/></div></div><Button disabled={prod.isPending||!item.name.trim()} onClick={()=>prod.mutate({data:{id:p.id,shopId:shop.id,name:item.name,description:item.description,price_cents:Math.round(Number(item.price)*100),category:item.category}})}>Product opslaan</Button>{imageTools}</>}
 </DialogContent></Dialog>;
}
