import { svgDataUri } from "@/lib/format";
import { logoPack } from '@/lib/logo';
import { BrandLogo } from '@/components/site/BrandLogo';

export function ShopLogo({ name, logoUrl, logoSvg, color, variants, wordmark = false, className = "h-12 w-12" }: { name: string; logoUrl: string | null; logoSvg: string | null; color: string; variants?: unknown; wordmark?: boolean; className?: string }) {
  const pack = logoPack(variants);
  if (pack) return <BrandLogo pack={pack} name={name} symbol={!wordmark} className={className} />;
  const src = logoUrl ?? (logoSvg ? svgDataUri(logoSvg) : null);
  if (src) return <img src={src} alt={`${name} logo`} className={`${className} shrink-0 object-contain`} />;
  return (
    <div className={`${className} flex shrink-0 items-center justify-center rounded-[var(--radius)] font-display text-lg font-bold text-primary-foreground`} style={{ backgroundColor: color }} aria-label={`${name} logo`}>
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
