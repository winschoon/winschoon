import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { logoPack, vectorPackSchema } from '@/lib/logo';
import { previewLogo, saveLogo } from '@/lib/logo.functions';
import { svgDataUri } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
type Vectors=z.infer<typeof vectorPackSchema>;
export function LogoStudio({shop,done}:{shop:{id:string;name:string;logo_variants:unknown};done:()=>void}) {
  const {lang}=useLang(); const txt=(nl:string,en:string,ps:string)=>localizedText(lang,nl,en,ps);
  const preview=useServerFn(previewLogo);const save=useServerFn(saveLogo);
  const [prompt,setPrompt]=useState('');const [vectors,setVectors]=useState<Vectors|null>(null);const [busy,setBusy]=useState(false);
  const pack=logoPack(shop.logo_variants);
  const light=vectors?svgDataUri(vectors.lockupLight):pack?.lockupLight;
  const dark=vectors?svgDataUri(vectors.lockupDark):pack?.lockupDark;
  const mark=vectors?svgDataUri(vectors.markLight):pack?.markLight;
  async function generate(){setBusy(true);try{setVectors(await preview({data:{shopId:shop.id,instruction:prompt}}));}catch(e){toast.error(e instanceof Error?e.message:'Logo maken mislukt');}finally{setBusy(false);}}
  async function approve(){if(!vectors)return;setBusy(true);try{
    const image=new Image();image.src=svgDataUri(vectors.markLight);await image.decode();
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('PNG maken mislukt');
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,512);ctx.drawImage(image,0,0,512,512);
    await save({data:{shopId:shop.id,vectors,png:canvas.toDataURL('image/png').split(',')[1]??''}});done();
  }catch(e){toast.error(e instanceof Error?e.message:'Logo opslaan mislukt');}finally{setBusy(false);}}
  return <div className="space-y-4">
    <div className="grid gap-2"><div className="flex h-24 items-center justify-center border border-border bg-background px-5">{light&&<img src={light} alt={`${shop.name} — ${txt('licht','light','روښانه')}`} className="h-16 w-full object-contain"/>}</div><div className="logo-dark-preview flex h-24 items-center justify-center px-5">{dark&&<img src={dark} alt={`${shop.name} — ${txt('donker','dark','تیاره')}`} className="h-16 w-full object-contain"/>}</div><div className="flex items-center justify-center gap-4 py-2">{[16,32,64].map(size=><img key={size} src={mark} width={size} height={size} alt={`${shop.name} ${size}px`} />)}</div></div>
    <Label htmlFor="logo-refinement">{txt('Wat wil je veranderen?','What would you like to change?','څه بدلول غواړئ؟')}</Label>
    <Textarea id="logo-refinement" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={500} disabled={busy}/>
    <div className="flex flex-wrap gap-2"><Button onClick={()=>void generate()} disabled={busy||prompt.trim().length<3}>{busy?<Loader2 className="animate-spin"/>:<Sparkles/>}{txt('Nieuwe versie met AI','New version with AI','د AI نوې بڼه')}</Button>{vectors&&<Button variant="outline" disabled={busy} onClick={()=>void approve()}><Check/>{txt('Dit logo gebruiken','Use this logo','دا لوګو وکاروئ')}</Button>}</div>
  </div>;
}