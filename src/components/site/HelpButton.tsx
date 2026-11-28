import { Link } from "@tanstack/react-router";
import { LifeBuoy } from "lucide-react";
import { useLang } from "@/lib/i18n";

export function HelpButton() {
  const { t } = useLang();
  return (
    <Link
      to="/hulp"
      className="fixed bottom-4 end-4 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
    >
      <LifeBuoy className="h-5 w-5" aria-hidden="true" />
      {t.help}
    </Link>
  );
}
