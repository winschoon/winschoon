import { Link } from "@tanstack/react-router";
import { WinschoonMark } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { useLang } from "@/lib/i18n";
import { useSessionUser } from "@/hooks/use-session";

export function SiteHeader() {
  const { t } = useLang();
  const user = useSessionUser();
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <WinschoonMark />
          <span className="font-display text-lg font-bold tracking-tight">WINSCHOON</span>
        </Link>
        <nav className="flex min-w-0 items-center gap-2 text-sm">
          <Link to="/hulp" className="hidden rounded-full px-3 py-1.5 hover:bg-secondary sm:inline">{t.help}</Link>
          <LangSwitcher />
          {user ? (
            <Link to="/dashboard" className="rounded-full bg-ink px-4 py-1.5 font-medium text-ink-foreground">{t.dashboard}</Link>
          ) : (
            <Link to="/auth" className="rounded-full bg-ink px-4 py-1.5 font-medium text-ink-foreground">{t.login}</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
