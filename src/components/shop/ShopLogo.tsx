import { svgDataUri } from "@/lib/format";

export function ShopLogo({ name, logoUrl, logoSvg, color, className = "h-12 w-12" }: { name: string; logoUrl: string | null; logoSvg: string | null; color: string; className?: string }) {
  const src = logoUrl ?? (logoSvg ? svgDataUri(logoSvg) : null);
  if (src) return <img src={src} alt={`${name} logo`} className={`${className} shrink-0 rounded-[var(--radius)] bg-card object-contain`} />;
  return (
    <div className={`${className} flex shrink-0 items-center justify-center rounded-[var(--radius)] font-display text-lg font-bold text-primary-foreground`} style={{ backgroundColor: color }} aria-label={`${name} logo`}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
