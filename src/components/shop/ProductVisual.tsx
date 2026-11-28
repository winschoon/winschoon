import { Package, FileDown } from "lucide-react";

/** Product image, or a tinted shop-coloured tile with the product initials when no photo exists yet. */
export function ProductVisual({ name, imageUrl, color, digital, priority = false }: { name: string; imageUrl: string | null; color: string; digital?: boolean; priority?: boolean }) {
  if (imageUrl) {
    return (
      <img src={imageUrl} alt={name} width={600} height={600} loading={priority ? "eager" : "lazy"} decoding="async" className="aspect-square w-full rounded-[var(--radius)] object-cover" />
    );
  }
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  const Icon = digital ? FileDown : Package;
  return (
    <div
      role="img"
      aria-label={name}
      className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[var(--radius)]"
      style={{ background: `linear-gradient(140deg, color-mix(in oklab, ${color} 30%, white), color-mix(in oklab, ${color} 70%, white))` }}
    >
      <span className="font-display text-5xl font-bold text-white/90 drop-shadow-sm">{initials}</span>
      <Icon className="absolute bottom-3 end-3 h-5 w-5 text-white/80" aria-hidden="true" />
    </div>
  );
}
