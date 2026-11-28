import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useLang } from "@/lib/i18n";

export function SearchBar({ initial = "", shop, size = "lg" }: { initial?: string; shop?: string; size?: "lg" | "sm" }) {
  const { t } = useLang();
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (shop) navigate({ to: "/s/$slug/zoeken", params: { slug: shop }, search: { q } });
        else navigate({ to: "/zoeken", search: { q } });
      }}
      className={`flex w-full items-center gap-2 rounded-full border border-input bg-card ps-4 pe-1.5 shadow-soft ${size === "lg" ? "py-1.5" : "py-1"}`}
    >
      <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.searchPlaceholder}
        aria-label={t.search}
        className={`min-w-0 flex-1 bg-transparent outline-hidden ${size === "lg" ? "py-2 text-base" : "py-1 text-sm"}`}
      />
      <Button type="submit" className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        {t.search}
      </Button>
    </form>
  );
}
