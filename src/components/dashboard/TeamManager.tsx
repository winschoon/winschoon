import { useState } from 'react';
import { useSuspenseQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { UserPlus,Trash2,Copy,Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/components/ui/select';
import { teamQuery } from '@/lib/team-queries';
import { inviteTeam,changeTeam } from '@/lib/team.functions';
import { teamRoleSchema,type TeamRole } from '@/lib/shop-access';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
export function TeamManager({shopId}:{shopId:string}) {
  const {lang}=useLang();const txt=(nl:string,en:string,ps:string)=>localizedText(lang,nl,en,ps);
  const {data}=useSuspenseQuery(teamQuery(shopId));const qc=useQueryClient();const [email,setEmail]=useState('');const [role,setRole]=useState<TeamRole>('editor');
  const refresh=()=>qc.invalidateQueries({queryKey:['shop-team',shopId]});const fail=(e:unknown)=>toast.error(e instanceof Error?e.message:'Opslaan mislukt');
  const invite=useMutation({mutationFn:useServerFn(inviteTeam),onSuccess:()=>{setEmail('');void refresh();toast.success(txt('Uitnodiging klaar; deel de accountlink','Invitation ready; share the account link','بلنه چمتو ده؛ د حساب لینک شریک کړئ'));},onError:fail});
  const change=useMutation({mutationFn:useServerFn(changeTeam),onSuccess:refresh,onError:fail});
  const label=(r:TeamRole)=>r==='owner'?txt('Eigenaar','Owner','مالک'):r==='manager'?txt('Beheerder','Manager','مدیر'):r==='editor'?txt('Bewerker','Editor','سمونګر'):txt('Alleen lezen','Viewer','کتونکی');
  return <section className="space-y-6"><h2 className="flex items-center gap-2 text-2xl font-bold"><Users/>{txt('Winkelteam','Shop team','د پلورنځي ټیم')}</h2>
    <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();invite.mutate({data:{shopId,email,role}});}}><div className="min-w-48 flex-1"><Label htmlFor="team-email">{txt('E-mailadres','Email address','بریښنالیک')}</Label><Input id="team-email" type="email" required maxLength={200} value={email} onChange={e=>setEmail(e.target.value)}/></div><div><Label>{txt('Rol','Role','رول')}</Label><Select value={role} onValueChange={v=>setRole(teamRoleSchema.parse(v))}><SelectTrigger aria-label={txt('Rol voor uitnodiging','Invitation role','د بلنې رول')} className="w-40"><SelectValue/></SelectTrigger><SelectContent>{(['owner','manager','editor','viewer'] as const).map(r=><SelectItem key={r} value={r}>{label(r)}</SelectItem>)}</SelectContent></Select></div><Button type="submit" disabled={invite.isPending}><UserPlus/>{txt('Uitnodigen','Invite','بلنه')}</Button></form>
    <p className="text-sm text-muted-foreground">{txt('E-mailverzending is nog niet ingesteld. Deel de accountlink; de uitnodiging verschijnt na inloggen met het uitgenodigde e-mailadres.','Email delivery is not configured yet. Share the account link; the invitation appears after signing in with the invited email.','د بریښنالیک لېږل لا نه دي برابر شوي. د حساب لینک شریک کړئ؛ بلنه د بلل شوي بریښنالیک له ننوتلو وروسته ښکاري.')}</p>
    <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>{txt('Teamlid','Member','غړی')}</th><th>{txt('Rol','Role','رول')}</th><th>Status</th><th/></tr></thead><tbody><tr><td>{txt('Hoofdeigenaar','Primary owner','اصلي مالک')}</td><td>{label('owner')}</td><td>{txt('Actief','Active','فعال')}</td><td/></tr>{data.members.map(m=><tr key={m.id}><td className="break-all">{m.email}</td><td><Select value={m.role} disabled={change.isPending||m.user_id===data.userId} onValueChange={v=>change.mutate({data:{memberId:m.id,role:teamRoleSchema.parse(v)}})}><SelectTrigger aria-label={`${txt('Rol','Role','رول')} ${m.email}`} className="w-40"><SelectValue/></SelectTrigger><SelectContent>{(['owner','manager','editor','viewer'] as const).map(r=><SelectItem key={r} value={r}>{label(r)}</SelectItem>)}</SelectContent></Select></td><td>{m.accepted_at?txt('Actief','Active','فعال'):Date.parse(m.expires_at)<Date.now()?txt('Verlopen','Expired','تېر شوی'):txt('Uitgenodigd','Invited','بلل شوی')}</td><td><div className="flex gap-1">{!m.accepted_at&&<Button size="icon" variant="ghost" title={txt('Accountlink kopiëren','Copy account link','د حساب لینک کاپي کړئ')} aria-label={`Accountlink ${m.email}`} onClick={()=>{void navigator.clipboard.writeText(`${window.location.origin}/dashboard`);toast.success(txt('Accountlink gekopieerd','Account link copied','لینک کاپي شو'));}}><Copy/></Button>}<Button size="icon" variant="ghost" title={txt('Toegang intrekken','Revoke access','لاس رسی لغوه کړئ')} aria-label={`Verwijder ${m.email}`} disabled={change.isPending||m.user_id===data.userId} onClick={()=>{if(window.confirm(txt(`Toegang van ${m.email} intrekken?`,`Revoke access for ${m.email}?`,`د ${m.email} لاس رسی لغوه کړئ؟`)))change.mutate({data:{memberId:m.id,role:null}});}}><Trash2/></Button></div></td></tr>)}</tbody></table></div>
  </section>;
}