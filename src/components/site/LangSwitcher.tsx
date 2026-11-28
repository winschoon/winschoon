import { Globe } from "lucide-react";
import { LANGS, useLang, type Lang } from "@/lib/i18n";

export function LangSwitcher() {
  const { lang, setLang, t } = useLang();
  return (
    <label className="language-switch inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-1 text-sm">
      <Globe className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">{t.language}</span>
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="bg-transparent outline-hidden">
        {LANGS.map((l) => (
          <option key={l.code} value={l.code}>{l.label}</option>
        ))}
      </select>
    </label>
  );
}
