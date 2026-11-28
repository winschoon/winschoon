import { Package, FileDown } from "lucide-react";

/** Product image, or a tinted shop-coloured tile with the product initials when no photo exists yet. */
export function ProductVisual({ name, imageUrl, color, digital, priority = false, alt }: { name: string; imageUrl: string | null; color: string; digital?: boolean; priority?: boolean; alt?: string }) {
  if (imageUrl) {
    return (
      <img src={imageUrl} alt={alt || name} width={600} height={600} loading={priority ? "eager" : "lazy"} decoding="async" className="aspect-square w-full rounded-[var(--radius)] object-cover" />
    );
  }
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  const Icon = digital ? FileDown : Package;
  return (
    <div
      role="img"
      aria-label={name}
      className="product-placeholder relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg"
      style={{ ["--shop-primary" as string]: color }}
    >
      <span className="font-display text-5xl font-bold text-primary-foreground drop-shadow-sm">{initials}</span>
      <Icon className="absolute bottom-3 end-3 h-5 w-5 text-primary-foreground" aria-hidden="true" />
    </div>
  );
}
