import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles, Loader2, CheckCircle2, ArrowUpRight, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';
import { useSessionUser } from '@/hooks/use-session';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { myAutopilotQuery } from '@/lib/autopilot-queries';
import { continueOneEmailSetup, startOneEmailShop } from '@/lib/autopilot.functions';
import { startAutopilotSchema } from '@/lib/autopilot';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import { NichePicker } from './NichePicker';
import { OwnerChecklist } from './OwnerChecklist';
const DRAFT_KEY = 'winschoon-one-email-request';
export function AutopilotStart() {
  const { lang } = useLang(); const t = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const user = useSessionUser(), qc = useQueryClient();
  const [niches, setNiches] = useState<string[]>([]), [email, setEmail] = useState(''), [info, setInfo] = useState(''), [busy, setBusy] = useState(false);
  const resumed = useRef(false);
  const finish = useServerFn(continueOneEmailSetup);
  const query = useQuery({ ...myAutopilotQuery, enabled: !!user, refetchInterval: q => q.state.data?.jobs.some(j => ['queued', 'generating', 'assembling'].includes(j.status)) ? 4000 : false });
  const make = useMutation({ mutationFn: useServerFn(startOneEmailShop), onSuccess: async (result: { id: string; status: string }) => { localStorage.removeItem(DRAFT_KEY); void supabase.auth.updateUser({ data: { autopilot_pending: null } }); qc.invalidateQueries({ queryKey: ['my-autopilot'] }); qc.invalidateQueries({ queryKey: ['my-shops'] }); setInfo(''); try { await finish({ data: { requestId: result.id } }); } catch (error) { toast.error(error instanceof Error ? error.message : 'Verwerking wacht op de volgende controle.'); } qc.invalidateQueries({ queryKey: ['my-autopilot'] }); }, onError: error => toast.error(error.message) });
  useEffect(() => {
    if (!user || resumed.current) return;
    let pending: unknown;
    try { const saved = localStorage.getItem(DRAFT_KEY); pending = saved ? JSON.parse(saved) : user.user_metadata['autopilot_pending']; } catch { return; }
    const parsed = startAutopilotSchema.safeParse(pending); if (!parsed.success) return;
    // Resume only a prior explicit start request after email/Google, not an ordinary page-view job.
    resumed.current = true; setNiches(parsed.data.niches); make.mutate({ data: parsed.data });
  }, [user?.id]);
  function draft() { return startAutopilotSchema.parse({ requestId: crypto.randomUUID(), niches, language: lang }); }
  async function google() {
    setBusy(true); try { const request = draft(); localStorage.setItem(DRAFT_KEY, JSON.stringify(request)); const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: `${window.location.origin}/start`, extraParams: { prompt: 'select_account' } }); if (result.error) throw result.error; } catch (error) { toast.error(error instanceof Error ? error.message : 'Sign-in failed'); } finally { setBusy(false); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); try {
      const request = draft(); if (user) { make.mutate({ data: request }); return; }
      setBusy(true); localStorage.setItem(DRAFT_KEY, JSON.stringify(request));
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/start`, data: { autopilot_pending: request, locale: lang } } }); if (error) throw error;
      setInfo(t('Controleer je e-mail. De bevestigingslink hervat je aanvraag automatisch.', 'Check your email. The confirmation link automatically continues your request.', 'خپل برېښنالیک وګورئ. د تایید لینک ستاسو غوښتنه په اتومات ډول دواموي.'));
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Request failed'); } finally { setBusy(false); }
  }
  const active = query.data?.jobs.find(j => j.kind === 'onboarding' && !['completed', 'cancelled'].includes(j.status));
  const created = active?.shop_id ? query.data?.settings.find(s => s.shop_id === active.shop_id)?.shop : null;
  return <div className="min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-5xl px-4 py-10 sm:py-14"><div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6"><div><p className="mb-2 text-sm font-medium text-muted-foreground">WINSCHOON</p><h1 className="text-3xl font-bold sm:text-4xl">{t('Jouw nieuwe webshop', 'Your new webshop', 'ستاسو نوی پلورنځی')}</h1></div><Button asChild variant="outline"><Link to="/koop-webshop">{t('Kant-en-klaar kopen', 'Buy ready-made', 'چمتو پلورنځی واخلئ')}<ArrowUpRight /></Link></Button></div>
    {active ? <div className="space-y-7"><div role="status" className="flex items-start gap-4 py-5">{active.status === 'completed' ? <CheckCircle2 className="h-7 w-7 shrink-0 text-primary" /> : active.status === 'paused' || active.status === 'error' ? <AlertCircle className="h-7 w-7 shrink-0 text-destructive" /> : <Clock className="h-7 w-7 shrink-0 text-primary" />}<div><h2 className="text-2xl font-semibold">{created?.name ?? (active.status === 'paused' ? t('Aanvraag gepauzeerd', 'Request paused', 'غوښتنه درېدلې') : t('Je winkel wordt voorbereid', 'Your shop is being prepared', 'ستاسو پلورنځی چمتو کېږي'))}</h2><p className="mt-2 text-sm text-muted-foreground">{active.niches.join(' · ')}</p>{active.reason && <p className="mt-3 text-sm text-destructive">{active.reason}</p>}</div></div>
    {created && <div className="flex flex-wrap items-center gap-3"><Button asChild><Link to="/s/$slug" params={{ slug: created.slug }}>{t('Bekijk winkel', 'View shop', 'پلورنځی وګورئ')}<ArrowUpRight /></Link></Button><Button asChild variant="outline"><Link to="/beheer/$shopId" params={{ shopId: created.id }} search={{ tab: 'settings' }}>{t('Richtingen aanpassen', 'Change directions', 'لارې بدلې کړئ')}</Link></Button><p className="w-full text-sm text-muted-foreground">/s/{created.slug} · {created.requested_domain} {created.verified_domain ? '' : t('(domeinkoppeling in afwachting)', '(domain connection pending)', '(د ډومېن اتصال ته په تمه)')}</p></div>}<OwnerChecklist confirmed={query.data?.emailConfirmed === true} /></div>
    : <form onSubmit={submit} className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(280px,.7fr)]"><NichePicker value={niches} onChange={setNiches} disabled={busy || make.isPending} /><div className="space-y-5 md:border-s md:border-border md:ps-8">
      {!user && <Button variant="outline" type="button" className="google-sign-in h-12 w-full gap-2.5 px-3" disabled={busy || niches.length === 0} onClick={() => void google()}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>{t('Inloggen met Google', 'Sign in with Google', 'د Google سره ننوتل')}</Button>}
      {!user ? <div><Label htmlFor="one-email">{t('E-mailadres', 'Email address', 'برېښنالیک')}</Label><Input id="one-email" name="email" autoComplete="email" type="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-2 min-h-12 text-base" /></div> : <p className="text-sm text-muted-foreground">{user.email}</p>}
      <Button type="submit" disabled={busy || make.isPending || niches.length === 0} className="min-h-12 w-full">{busy || make.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}{t('Start mijn webshop', 'Start my webshop', 'زما پلورنځی پیل کړئ')}</Button>
      {make.isPending && <p role="status" className="text-sm text-muted-foreground">{t('Je aanvraag wordt verwerkt…', 'Processing your request…', 'ستاسو غوښتنه پروسس کېږي…')}</p>}{info && <p role="status" className="border-s-2 border-primary ps-4 text-sm leading-relaxed">{info}</p>}
      <dl className="grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm"><div><dt className="text-muted-foreground">{t('Weekplanning', 'Weekly plan', 'اوونیز پلان')}</dt><dd className="mt-1 font-medium">{t('3 digitale producten', '3 digital products', '۳ ډیجیټل توکي')}</dd></div><div><dt className="text-muted-foreground">{t('Marketing', 'Marketing', 'بازارموندنه')}</dt><dd className="mt-1 font-medium">{t('Gratis & organisch', 'Free & organic', 'وړیا او طبیعي')}</dd></div></dl>
    </div></form>}</main><SiteFooter /></div>;
}