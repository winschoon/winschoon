import { safeLogoSvg } from './logo';
import { PLATFORM_ORIGIN } from './shop-identity';

async function renderer() {
  return import.meta.env.DEV ? import('@cf-wasm/resvg/node') : import('@cf-wasm/resvg/workerd');
}
export async function renderAutopilotLogo(svg: string) {
  const { Resvg } = await renderer();
  const image = await Resvg.async(safeLogoSvg(svg), { fitTo: { mode: 'width', value: 512 }, font: { loadSystemFonts: false } });
  try { return image.render().asPng(); } finally { image.free(); }
}
function xml(value: string) { return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'); }
export async function renderDigitalCover(title: string, content: string, color: string, language: string) {
  const { Resvg } = await renderer();
  const fontPath = language === 'ps' || language === 'fa' ? 'NotoSansArabic/NotoSansArabic-Regular.ttf' : 'NotoSans/NotoSans-Regular.ttf';
  const response = await fetch(`https://raw.githubusercontent.com/notofonts/noto-fonts/main/hinted/ttf/${fontPath}`, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('Preview font unavailable');
  const font = new Uint8Array(await response.arrayBuffer());
  const lines = content.replace(/<[^>]+>/g, ' ').split(/\n+/).filter(line => line.trim()).slice(0, 8);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect width="600" height="800" fill="white"/><rect width="600" height="12" fill="${color}"/><text x="40" y="90" font-family="Noto Sans,Noto Sans Arabic" font-size="25" fill="${color}">${xml(title.slice(0, 36))}</text>${lines.map((line, i) => `<text x="40" y="${160 + i * 54}" font-family="Noto Sans,Noto Sans Arabic" font-size="15" fill="${color}">${xml(line.slice(0, 58))}</text>`).join('')}</svg>`;
  const image = await Resvg.async(svg, { font: { fontBuffers: [font], loadSystemFonts: false }, fitTo: { mode: 'width', value: 600 } });
  try { return image.render().asPng(); } finally { image.free(); }
}
export function autopilotAssetOrigin() { return import.meta.env.DEV ? 'http://localhost:8080' : PLATFORM_ORIGIN; }