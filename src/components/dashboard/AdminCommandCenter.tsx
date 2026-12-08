import { Link } from '@tanstack/react-router';
import { Activity, ShoppingBag, Megaphone, BookOpen, Tags, Store, ListChecks, Gauge } from 'lucide-react';

type ShopLink = { id: string; name: string; slug: string };

const duas = [
  'بِسْمِ اللهِ تَوَكَّلْتُ عَلَى اللهِ',
  'اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
];
const verse = 'إِن تُقْرِضُوا اللَّهَ قَرْضًا حَسَنًا يُضَاعِفْهُ لَكُمْ وَيَغْفِرْ لَكُمْ ۚ وَاللَّهُ شَكُورٌ حَلِيمٌ ۝ عَالِمُ الْغَيْبِ وَالشَّهَادَةِ الْعَزِيزُ الْحَكِيمُ';

const actions = [
  'CJ Wallet opwaarderen en "Auto Pay Order" aanzetten, zodat bestellingen direct worden betaald en verstuurd',
  'Na elke bestelling automatisch om een echte review vragen',
  'Bibliotheek-pdf’s uit de Google Shopping-feed halen',
  'Voordelenbalk bij elke prijs: gratis verzending · levertijd · veilig betalen',
  'Per winkel een korte gids en FAQ voor Google en AI-assistenten',
];

/** Platform-wide command centre at the top of /admin. Links only; every tool keeps its own server-side checks. */
export function AdminCommandCenter({ shops }: { shops: ShopLink[] }) {
  const tools = [
    { icon: Activity, title: 'Live bezoekers', desc: 'Wie is er nu in welke winkel', to: '/admin/live' as const },
    { icon: ShoppingBag, title: 'Bestellingen & CJ', desc: 'Alle bestellingen en de CJ-status', href: '#cj-orders' },
    { icon: Megaphone, title: 'Advertentiemaker', desc: 'Maak een advertentie per winkel', href: '#advertentiemaker' },
    { icon: Gauge, title: 'Kwaliteit & Google', desc: 'Gezondheid en vindbaarheid per winkel', href: '#kwaliteit' },
    { icon: Tags, title: 'Prijzen', desc: 'Prijzen per winkel controleren', href: '#prijzen' },
    { icon: BookOpen, title: 'Bibliotheek', desc: 'Digitale producten en pdf’s', href: '#bibliotheek' },
    { icon: Store, title: 'Winkel voor familie', desc: 'Nieuwe winkel, jij blijft eigenaar', to: '/nieuw' as const },
  ];
  return (
    <section className="mb-8">
      <div className="rounded-2xl bg-[#163F32] px-6 py-6 text-center text-[#F6F1E4]" style={{ fontFamily: 'Vazirmatn, serif' }}>
        <p lang="ar" dir="rtl" className="text-3xl leading-relaxed sm:text-4xl">بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ</p>
        <div className="mx-auto my-3 h-px w-28 bg-[#B8873B]" />
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-2">
          {duas.map((d) => <p key={d} lang="ar" dir="rtl" className="text-xl leading-relaxed">{d}</p>)}
        </div>
        <p lang="ar" dir="rtl" className="mt-3 border-t border-white/15 pt-3 text-lg leading-relaxed">{verse}</p>
      </div>

      <h2 className="mt-8 text-2xl font-bold">Commandocentrum</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((t) => {
          const body = <><t.icon className="h-5 w-5 text-primary" /><p className="mt-2 font-semibold">{t.title}</p><p className="text-sm text-muted-foreground">{t.desc}</p></>;
          return 'to' in t && t.to
            ? <Link key={t.title} to={t.to} className="app-item block hover:border-primary">{body}</Link>
            : <a key={t.title} href={t.href} className="app-item block hover:border-primary">{body}</a>;
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div id="advertentiemaker" className="app-item">
          <p className="flex items-center gap-2 font-semibold"><Megaphone className="h-4 w-4" />Advertentiemaker</p>
          <p className="mt-1 text-sm text-muted-foreground">Kies een winkel: foto, video en tekst voor een advertentie.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {shops.map((s) => <Link key={s.id} to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: 'marketing' }} className="rounded-full border border-border px-3 py-1 text-sm hover:bg-secondary">{s.name}</Link>)}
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
