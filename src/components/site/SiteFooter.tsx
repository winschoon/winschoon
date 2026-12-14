import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { BrandLogo } from './BrandLogo';

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="mt-20 border-t border-border bg-secondary/50">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <BrandLogo />
          <p className="mt-2 text-muted-foreground">{t.footerNote}</p>
        </div>
        <div className="flex flex-col gap-1">
          <Link to="/cadeauzoeker" search={{ voor: "iedereen", interesse: "verrassing", budget: "tot25", soort: "alles" }} className="hover:underline">Gratis cadeauzoeker</Link>
          <Link to="/markt" className="hover:underline">Webshops te koop</Link>
          <Link to="/contact" className="hover:underline">Klantenservice</Link>
          <Link to="/hulp" className="hover:underline">{t.help}</Link>
          <Link to="/hulp/sjablonen" className="hover:underline">{t.templates}</Link>
          <Link to="/zoeken" search={{ q: "" }} className="hover:underline">{t.search}</Link>
        </div>
        <div className="text-muted-foreground">
          <a href="mailto:shop@winschoon.com" className="hover:underline">shop@winschoon.com</a>
        </div>
      </div>
    </footer>
  );
}
