import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { visibleShopMenu } from '@/lib/shop-menu';
import { useLang } from '@/lib/i18n';
import { zorgkastText } from '@/lib/zorgkast';

export function ShopMenu({ entries, slug, categories }: { entries: string[]; slug: string; categories: (string | null)[] }) {
  const { lang } = useLang();
  const zorgkast = slug === 'zorgkast';
  const label = (text: string) => zorgkast ? zorgkastText(text, lang) : text;
  return <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 text-sm">
    {visibleShopMenu(entries, categories).filter(item => !zorgkast || item.name !== 'Bibliotheek').map(item => <div key={item.name} className="flex shrink-0 items-center">
      <Link to="/s/$slug" params={{ slug }} search={{ cat: item.name }} className="shrink-0 rounded-full px-3 py-1 hover:bg-secondary" activeProps={{ className: 'bg-secondary' }}>{label(item.name)}</Link>
      {item.subs.length > 0 && <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 rounded-full hover:bg-secondary" aria-label={item.name} title={item.name}><ChevronDown className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="bg-background text-foreground">
          {item.subs.map(sub => <DropdownMenuItem key={sub} asChild className="rounded-full px-3 py-1 focus:bg-secondary"><Link to="/s/$slug" params={{ slug }} search={{ cat: sub }}>{label(sub)}</Link></DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>}
    </div>)}
    <a href={zorgkast ? `/s/${slug}#bibliotheek` : '#bibliotheek'} className="shrink-0 rounded-full px-3 py-1 hover:bg-secondary">{label('Bibliotheek')}</a>
    {zorgkast && <><Link to="/s/$slug/pagina/$page" params={{slug,page:'over-ons'}} className="shrink-0 rounded-full px-3 py-1 hover:bg-secondary">{label('Over ons')}</Link><Link to="/s/$slug/pagina/$page" params={{slug,page:'hulp'}} className="shrink-0 rounded-full px-3 py-1 hover:bg-secondary">{label('Hulp & contact')}</Link></>}
  </nav>;
}
