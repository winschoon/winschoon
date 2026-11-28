import { brandLogos } from '@/lib/brand-assets';
import type { LogoPack } from '@/lib/logo';

export function BrandLogo({ pack = brandLogos.winschoon, name = 'WINSCHOON', symbol = false, className = 'h-9 w-44' }: { pack?: LogoPack; name?: string; symbol?: boolean; className?: string }) {
  return <span className={`brand-logo relative inline-block shrink-0 ${className}`} role="img" aria-label={`${name} logo`}>
    <img src={symbol ? pack.markLight : pack.lockupLight} alt="" className="brand-logo-light h-full w-full object-contain object-left" />
    <img src={symbol ? pack.markDark : pack.lockupDark} alt="" className="brand-logo-dark absolute inset-0 h-full w-full object-contain object-left" />
  </span>;
}