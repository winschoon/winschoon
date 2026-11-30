import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { Download, Share2, Smartphone, Bell, BellOff, Send, WifiOff } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import { registerAppWorker, appWorkerAllowed } from '@/lib/app-worker';
import { offlineCatalogue } from '@/lib/offline-catalogue';
import { getPushKey, myShopPush, saveShopPush, removeShopPush, sendShopOffer } from '@/lib/app-push.functions';
import { useSessionUser } from '@/hooks/use-session';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync(); window.addEventListener('online', sync); window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);
  return online;
}

export function AppWorkerRoot() {
  const qc = useQueryClient();
  const path = useRouterState({ select: s => s.location.pathname });
  useEffect(() => {
    void registerAppWorker().catch(() => undefined);
    const persist = (key: readonly unknown[], value: unknown) => {
      const kind = key[0];
      if (value === undefined || (kind !== 'shop' && kind !== 'library' && kind !== 'related' && kind !== 'page' && kind !== 'library-product')) return;
      const id = kind === 'library' ? 'all' : key.slice(1).join(':');
      void offlineCatalogue(kind, id, async () => value).catch(() => undefined);
    };
    for (const query of qc.getQueryCache().getAll()) persist(query.queryKey, query.state.data);
    return qc.getQueryCache().subscribe(event => { if (event.type === 'updated') persist(event.query.queryKey, event.query.state.data); });
  }, [qc, path]);
  return path.startsWith('/s/') ? null : <AppInstall name="WINSCHOON" />;
}

export function AppInstall({ name, shopId, slug, canSend = false }: { name: string; shopId?: string; slug?: string; canSend?: boolean }) {
  const { lang } = useLang();
  const online = useOnline();
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(false);
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [offers, setOffers] = useState(false);
  const [offerBody, setOfferBody] = useState('');
  const [sending, setSending] = useState(false);
  const user = useSessionUser();
  const publicKey = useServerFn(getPushKey), mine = useServerFn(myShopPush), save = useServerFn(saveShopPush), remove = useServerFn(removeShopPush), send = useServerFn(sendShopOffer);
  const text = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    setInstalled(media.matches || ('standalone' in navigator && navigator.standalone === true));
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    setSupported(appWorkerAllowed() && 'PushManager' in window && 'Notification' in window);
    const available = (event: Event) => { event.preventDefault(); setPrompt(event as InstallEvent); };
    const added = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener('beforeinstallprompt', available); window.addEventListener('appinstalled', added);
    return () => { window.removeEventListener('beforeinstallprompt', available); window.removeEventListener('appinstalled', added); };
  }, []);
  useEffect(() => {
    setOffers(false); setEndpoint(null);
    if (!shopId || !user || !supported || !online) return;
    let active = true;
    void (async () => {
      const registration = await registerAppWorker();
      if (!registration) return;
      const subscription = await registration.pushManager.getSubscription();
      const rows = await mine({ data: { shopId } });
      if (active && subscription) { setEndpoint(subscription.endpoint); setOffers(rows.some(r => r.endpoint === subscription.endpoint)); }
    })().catch(() => undefined);
    return () => { active = false; };
  }, [shopId, user?.id, supported, online, mine]);
  const install = async () => {
    if (!prompt) { setOpen(true); return; }
    setBusy(true);
    try { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') setInstalled(true); setPrompt(null); }
    catch { setOpen(true); }
    finally { setBusy(false); }
  };
  const toggleOffers = async () => {
    if (!shopId || !user) return;
    setBusy(true);
    try {
      if (offers && endpoint) { await remove({ data: { shopId, endpoint } }); setOffers(false); return; }
      if (ios && !installed) { setOpen(true); return; }
      // Permission is requested only following this explicit button click.
      if (await Notification.requestPermission() !== 'granted') throw new Error(text('Meldingen zijn niet toegestaan.', 'Notifications are not allowed.', 'خبرتیاوو ته اجازه نشته.'));
      const key = await publicKey();
      if (!key) throw new Error(text('Meldingen zijn nog niet beschikbaar.', 'Notifications are not available yet.', 'خبرتیاوې لا شتون نه لري.'));
      const registration = await registerAppWorker();
      if (!registration) throw new Error(text('Open de gepubliceerde winkel.', 'Open the published shop.', 'خپور شوی پلورنځی پرانیزئ.'));
      await navigator.serviceWorker.ready;
      const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
      const subscription = await registration.pushManager.getSubscription() ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
      const json = subscription.toJSON();
      const p256dh = json.keys?.['p256dh'], auth = json.keys?.['auth'];
      if (!p256dh || !auth) throw new Error('Notification subscription failed.');
      await save({ data: { shopId, endpoint: subscription.endpoint, p256dh, auth } });
      setEndpoint(subscription.endpoint); setOffers(true);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Notifications unavailable.'); }
    finally { setBusy(false); }
  };
  return <>
    {!online && <div role="status" className="border-b border-border bg-secondary px-4 py-3 text-center text-sm"><WifiOff className="me-2 inline h-4 w-4" />{text('Offline · opgeslagen producten en prijzen kunnen verouderd zijn. Bestellen kan zodra je online bent.', 'Offline · saved products and prices may be outdated. Reconnect to order.', 'آفلاین · خوندي شوي توکي او بیې زاړه کېدای شي. د فرمایش لپاره انټرنیټ وصل کړئ.')}</div>}
    <section aria-label={text('Winkelapp', 'Shop app', 'د پلورنځي اپلیکیشن')} className="border-b border-border bg-secondary/40">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><Smartphone className="h-4 w-4 shrink-0" />{name}</span>
        <div className="flex flex-wrap gap-2">
          {!installed && <Button size="sm" variant="outline" disabled={busy} onClick={() => void install()}><Download />{text('Installeer de app', 'Install app', 'اپلیکیشن نصب کړئ')}</Button>}
          {installed && <span className="self-center text-sm text-muted-foreground">{text('App geïnstalleerd', 'App installed', 'اپلیکیشن نصب شوی')}</span>}
          {shopId && <Button size="sm" variant="ghost" onClick={() => setOpen(true)}><Bell />{text('Aanbiedingen', 'Offers', 'وړاندیزونه')}</Button>}
          {canSend && <Button size="sm" variant="outline" onClick={() => setSending(true)}><Send />{text('Aanbieding versturen', 'Send offer', 'وړاندیز ولېږئ')}</Button>}
        </div>
      </div>
    </section>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogTitle>{name}</DialogTitle>
      <DialogDescription>{text('Op je beginscherm', 'On your home screen', 'ستاسو په اصلي پرده')}</DialogDescription>
      {!installed && <div className="space-y-3">
        {ios ? <><p className="text-sm">{text('Open deze winkel in Safari.', 'Open this shop in Safari.', 'دا پلورنځی په Safari کې پرانیزئ.')}</p><p className="flex items-center gap-2 font-medium"><Share2 className="h-5 w-5" />{text('Deel → Zet op beginscherm', 'Share → Add to Home Screen', 'شریکول → اصلي پردې ته اضافه کړئ')}</p></> : <p className="text-sm">{text('Open het browsermenu → App installeren of Toevoegen aan startscherm.', 'Open the browser menu → Install app or Add to Home Screen.', 'د براوزر مینو → اپلیکیشن نصب یا اصلي پردې ته اضافه کړئ.')}</p>}
        {prompt && <Button onClick={() => void install()} disabled={busy}><Download />{text('Installeer de app', 'Install app', 'اپلیکیشن نصب کړئ')}</Button>}
      </div>}
      {shopId && <div className="space-y-3 border-t border-border pt-4">
        <h3 className="font-semibold">{text('Aanbiedingen van deze winkel', 'Offers from this shop', 'د دې پلورنځي وړاندیزونه')}</h3>
        {!supported ? <p className="text-sm text-muted-foreground">{text('Meldingen zijn beschikbaar in ondersteunde browsers op de gepubliceerde winkel; op iPhone vanaf iOS 16.4 via de geïnstalleerde app.', 'Notifications require a supported browser on the published shop; on iPhone, iOS 16.4+ and home-screen installation.', 'خبرتیاوې په خپور شوي پلورنځي کې ملاتړ شوي براوزر ته اړتیا لري؛ په iPhone کې iOS 16.4+ او نصب ته اړتیا ده.')}</p> : !user ? <Button asChild variant="outline"><a href="/auth">{text('Inloggen voor meldingen', 'Sign in for notifications', 'د خبرتیاوو لپاره ننوتل')}</a></Button> : <Button variant="outline" disabled={busy || !online} onClick={() => void toggleOffers()}>{offers ? <BellOff /> : <Bell />}{offers ? text('Meldingen uitschakelen', 'Turn off notifications', 'خبرتیاوې بندې کړئ') : text('Aanbiedingen ontvangen', 'Receive offers', 'وړاندیزونه ترلاسه کړئ')}</Button>}
      </div>}
    </DialogContent></Dialog>
    <Dialog open={sending} onOpenChange={setSending}><DialogContent><DialogTitle>{text('Aanbieding versturen', 'Send offer', 'وړاندیز ولېږئ')}</DialogTitle><DialogDescription>{text('Alleen naar klanten die meldingen hebben ingeschakeld. Eén bericht per 24 uur, maximaal 100 ontvangers.', 'Only customers who opted in. One message per 24 hours, up to 100 recipients.', 'یوازې رضایت لرونکي پیرودونکي. په ۲۴ ساعتونو کې یو پیغام، تر ۱۰۰ کسانو.')}</DialogDescription>
      <Label htmlFor="offer-body">{text('Bericht', 'Message', 'پیغام')}</Label><Textarea id="offer-body" maxLength={180} value={offerBody} onChange={e => setOfferBody(e.target.value)} />
      <Button disabled={busy || !online || !offerBody.trim()} onClick={async () => {
        if (!shopId) return;
        setBusy(true);
        try { const result = await send({ data: { shopId, body: offerBody } }); toast.success(`${result.delivered} ${text('verzonden', 'sent', 'لېږل شوي')} · ${result.failed} ${text('mislukt', 'failed', 'ناکام')}`); setSending(false); }
        catch (error) { toast.error(error instanceof Error ? error.message : 'Sending failed.'); }
        finally { setBusy(false); }
      }}><Send />{text('Bevestigen en versturen', 'Confirm and send', 'تایید او لېږل')}</Button>
    </DialogContent></Dialog>
  </>;
}