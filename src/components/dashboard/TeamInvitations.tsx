import {useMutation,useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {useNavigate} from '@tanstack/react-router';
import {Mail,Check} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {acceptTeam} from '@/lib/team.functions';
import {useLang} from '@/lib/i18n';
import {localizedText} from '@/lib/localized-text';
export function TeamInvitations({invitations}:{invitations:{id:string;shop_id:string;role:string;expires_at:string}[]}) {
  const {lang}=useLang();const txt=(nl:string,en:string,ps:string)=>localizedText(lang,nl,en,ps);
  const qc=useQueryClient();const nav=useNavigate();const accept=useMutation({mutationFn:useServerFn(acceptTeam),onSuccess:async (r:{shopId:string})=>{await qc.invalidateQueries({queryKey:['my-shops']});await qc.invalidateQueries({queryKey:['can-edit']});await nav({to:'/beheer/$shopId',params:{shopId:r.shopId},search:{tab:'results'}});},onError:e=>toast.error(e.message)});
  if(!invitations.length)return null;
  return <section className="mb-8 space-y-3 border-y border-border py-6"><h2 className="flex items-center gap-2 text-xl font-bold"><Mail/>{txt('Teamuitnodigingen','Team invitations','د ټیم بلنې')}</h2>{invitations.map(i=><div key={i.id} className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{txt('Toegang tot een winkel','Shop access invitation','پلورنځي ته د لاس رسي بلنه')} · {i.role}</p><p className="text-xs text-muted-foreground">{txt('Geldig tot','Valid until','تر دې نېټې اعتبار لري')} {new Date(i.expires_at).toLocaleDateString()}</p></div><Button disabled={accept.isPending} onClick={()=>accept.mutate({data:{inviteId:i.id}})}><Check/>{txt('Accepteren','Accept','ومنئ')}</Button></div>)}</section>;
}