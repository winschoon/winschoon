export const PUBLIC_APP_KEYS = ['reviews','newsletter','discounts','referral','livechat','analytics'] as const;
export function cleanCode(code: string) { return code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32); }
export function applyDiscount(totalCents: number, percent: number | null) { if (!percent) return totalCents; return totalCents - Math.floor(totalCents * percent / 100); }
export function isGaId(id: string) { return /^G-[A-Z0-9]{4,16}$/.test(id); }
export function trackedUrl(base: string, productSlug: string, code: string) { return `${base}/p/${productSlug}?post=${encodeURIComponent(code)}`; }
