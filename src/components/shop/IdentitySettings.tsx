import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { updateShopIdentity } from '@/lib/live.functions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { ShopRow } from '@/lib/owner-types';
export function IdentitySettings({shop,refresh}:{shop:ShopRow;refresh:()=>void}) {
 const save=useServerFn(updateShopIdentity);const mut=useMutation({mutationFn:save,onSuccess:()=>{refresh();toast.success('Saved');},onError:()=>toast.error('Save failed')});
 return <form className="mt-8 space-y-4 border-t border-border pt-6" onSubmit={(e)=>{e.preventDefault();const f=new FormData(e.currentTarget);mut.mutate({data:{shopId:shop.id,requested_domain:String(f.get('domain')??''),google_verification:String(f.get('google')??''),title_template:String(f.get('title')??'')}});}}><h3 className="text-xl font-bold">Google identity</h3><div><Label htmlFor="identity-domain">Custom domain</Label><Input id="identity-domain" name="domain" defaultValue={shop.requested_domain??''} placeholder="weekvonkje.winschoon.com"/><p className="mt-1 text-xs text-muted-foreground">{shop.verified_domain?`Active: ${shop.verified_domain}`:'Pending domain connection and platform-owner verification.'}</p></div><div><Label htmlFor="identity-google">Google Search Console verification</Label><Input id="identity-google" name="google" defaultValue={shop.google_verification??''}/></div><div><Label htmlFor="identity-title">Title template</Label><Input id="identity-title" name="title" defaultValue={shop.title_template}/></div><p className="text-xs text-muted-foreground">{`{page} | {shop}`}</p><div className="space-y-1 text-xs text-muted-foreground"><p>/s/{shop.slug}/sitemap.xml</p><p>/s/{shop.slug}/robots.txt</p><p>/s/{shop.slug}/merchant.xml</p></div><Button disabled={mut.isPending}>Save identity</Button></form>;
}
