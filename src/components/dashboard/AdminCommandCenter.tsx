import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { commandCenterShopStats, commandCenterAutomation } from '@/lib/command-center.functions';
import { Activity, ShoppingBag, Megaphone, BookOpen, Tags, Store, ListChecks, Gauge, Star } from 'lucide-react';

type ShopLink = { id: string; name: string; slug: string };

const topDua = 'بِسْمِ اللهِ تَوَكَّلْتُ عَلَى اللهِ';
const dua = 'اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا';
const verse = 'إِن تُقْرِضُوا اللَّهَ قَرْضًا حَسَنًا يُضَاعِفْهُ لَكُمْ وَيَغْفِرْ لَكُمْ ۚ وَاللَّهُ شَكُورٌ حَلِيمٌ ۝ عَالِمُ الْغَيْبِ وَالشَّهَادَةِ الْعَزِيزُ الْحَكِيمُ';

const actions = [
  'CJ Wallet opwaarderen en "Auto Pay Order" aanzetten, zodat bestellingen direct worden betaald en verstuurd',
  'Per winkel een korte gids en FAQ voor Google en AI-assistenten',
];

/** Platform-wide command centre at the top of /admin. Links only; every tool keeps its own server-side checks. */
export function AdminCommandCenter({ shops, productCount, orderCount, openSupport }: { shops: ShopLink[]; productCount?: number | null; orderCount?: number | null; openSupport?: number }) {
  const tools = [
    { icon: Activity, title: 'Live bezoekers', desc: 'Wie is er nu in welke winkel', to: '/admin/live' as const },
    { icon: ShoppingBag, title: 'Bestellingen & CJ', desc: 'Alle bestellingen en de CJ-status', href: '#cj-orders' },
    { icon: Megaphone, title: 'Advertentiemaker', desc: 'Maak een advertentie per winkel', to: '/admin/advertentiemaker' as const },
    { icon: Gauge, title: 'Kwaliteit & Google', desc: 'Gezondheid en vindbaarheid per winkel', href: '#kwaliteit' },
    { icon: Star, title: 'Reviewverzoek', desc: 'Vraag klanten na een bestelling om een review', href: '#reviewverzoek' },
    { icon: Tags, title: 'Prijzen', desc: 'Prijzen per winkel controleren', href: '#prijzen' },
    { icon: BookOpen, title: 'Bibliotheek', desc: 'Digitale producten en pdf’s', href: '#bibliotheek' },
    { icon: Store, title: 'Winkel voor familie', desc: 'Nieuwe winkel, jij blijft eigenaar', to: '/nieuw' as const },
  ];
  return (
    <section className="mb-8">
      <div className="rounded-2xl bg-[#163F32] px-6 py-6 text-center text-[#F6F1E4]" style={{ fontFamily: 'Vazirmatn, serif' }}>
        <p lang="ar" dir="rtl" className="text-3xl leading-relaxed sm:text-4xl">{topDua}</p>
        <div className="mx-auto my-3 h-px w-28 bg-[#B8873B]" />
        <p lang="ar" dir="rtl" className="text-xl leading-relaxed sm:text-2xl">{dua}</p>
        <div className="mx-auto my-3 h-px w-16 bg-[#B8873B]/60" />
        <p lang="ar" dir="rtl" className="mx-auto max-w-3xl text-lg leading-loose">{verse}</p>
      </div>

      <h2 className="mt-8 text-2xl font-bold">Commandocentrum</h2>
      <nav aria-label="Commandocentrum" className="mt-3 flex flex-wrap gap-2 text-sm">
        <a href="#kwaliteit" className="rounded-full border border-border px-3 py-1 hover:bg-secondary">Google &amp; kwaliteit</a>
        <Link to="/admin/live" className="rounded-full border border-border px-3 py-1 hover:bg-secondary">Live bezoekers</Link>
        <Link to="/admin/advertentiemaker" className="rounded-full border border-border px-3 py-1 hover:bg-secondary">Advertentiemaker</Link>
        <a href="#reviewverzoek" className="rounded-full border border-border px-3 py-1 hover:bg-secondary">Reviews</a>
        <a href="#cj-orders" className="rounded-full border border-border px-3 py-1 hover:bg-secondary">Bestellingen</a>
        <a href="#prijzen" className="rounded-full border border-border px-3 py-1 hover:bg-secondary">Prijzen</a>
      </nav>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[[shops.length, 'Eigen winkels'], [productCount ?? 0, 'Producten (alle winkels)'], [orderCount ?? 0, 'Bestellingen totaal'], [openSupport ?? 0, 'Open hulpvragen']].map(([n, l]) => <div key={String(l)} className="app-item"><p className="text-3xl font-bold">{Number(n).toLocaleString('nl-NL')}</p><p className="text-sm text-muted-foreground">{l}</p></div>)}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((t) => {
          const body = <><t.icon className="h-5 w-5 text-primary" /><p className="mt-2 font-semibold">{t.title}</p><p className="text-sm text-muted-foreground">{t.desc}</p></>;
          return 'to' in t && t.to
            ? <Link key={t.title} to={t.to} className="app-item block hover:border-primary">{body}</Link>
            : <a key={t.title} href={t.href} className="app-item block hover:border-primary">{body}</a>;
        })}
      </div>

      <ShopBars />
      <AutomationStatus />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div id="advertentiemaker" className="app-item">
          <p className="flex items-center gap-2 font-semibold"><Megaphone className="h-4 w-4" />Advertentiemaker</p>
          <p className="mt-1 text-sm text-muted-foreground">Kies een winkel: foto, video en tekst voor een advertentie.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {shops.map((s) => <Link key={s.id} to="/admin/advertentiemaker" search={{ shopId: s.id }} className="rounded-full border border-border px-3 py-1 text-sm hover:bg-secondary">{s.name}</Link>)}
          </div>
        </div>
        <div className="app-item">
          <p className="flex items-center gap-2 font-semibold"><ListChecks className="h-4 w-4" />Aanbevolen acties</p>
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm">
            {actions.map((a) => <li key={a}>{a}</li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}

function ShopBars() {
  const load = useServerFn(commandCenterShopStats);
  const { data } = useQuery({ queryKey: ['command-center-shops'], queryFn: () => load() });
  if (!data?.length) return null;
  const sorted = [...data].sort((a, b) => b.physical - a.physical);
  const max = Math.max(1, ...sorted.map((s) => s.physical));
  return (
    <div className="app-item mt-6">
      <p className="font-semibold">Winkels</p>
      <p className="text-sm text-muted-foreground">Actieve fysieke producten per winkel (balk) en digitale producten (pdf)</p>
      <div className="mt-3 space-y-2">
        {sorted.map((s) => (
          <div key={s.id} className="grid grid-cols-[7.5rem_1fr_6.5rem] items-center gap-3 text-sm">
            <span className="truncate font-medium">{s.name}</span>
            <div className="h-3 rounded bg-secondary"><div className="h-3 rounded bg-primary" style={{ width: `${Math.round((s.physical / max) * 100)}%` }} /></div>
            <span className="text-right text-muted-foreground">{s.physical} · {s.digital} pdf</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AutomationStatus() {
  const load = useServerFn(commandCenterAutomation);
  const { data } = useQuery({ queryKey: ['command-center-automation'], queryFn: () => load() });
  if (!data?.length) return null;
  const now = Date.now();
  const fmt = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <div className="app-item mt-4">
      <p className="font-semibold">Automatisering</p>
      <p className="text-sm text-muted-foreground">Wanneer elk onderdeel voor het laatst iets deed. Rood = langer stil dan normaal.</p>
      <ul className="mt-3 space-y-2 text-sm">
        {data.map((r) => {
          const ok = !!r.at && now - Date.parse(r.at) <= r.maxHours * 3600000;
          return (
            <li key={r.label} className="flex flex-wrap justify-between gap-2">
              <span>{r.label}</span>
              <span className={ok ? 'font-semibold text-emerald-700' : 'font-semibold text-red-700'}>{r.at ? `${ok ? 'Aan' : 'Stil sinds'} · ${fmt.format(new Date(r.at))}` : 'Nog nooit'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
