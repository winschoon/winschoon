import { generateResponse } from './gemini.server';
import { cleanGeneratedLogoSvg, vectorPackSchema } from './logo';
export async function generateLogo(input: { name: string; niche: string | null; primary_color: string; accent_color: string; instruction: string; current: unknown }) {
  const result = await generateResponse({
    model: 'google/gemini-3.1-flash-lite',
    instructions: 'You are a professional logo designer. Return only passive self-contained SVGs: svg,g,path,circle,ellipse,rect,line,polyline,polygon,text; no scripts, CSS, external links, images, defs or filters. Root viewBox starts at 0 0. Use generous margins. Never use a letter in a square. Create one coherent, original niche-specific symbol and an exact-name horizontal logo with readable lettering. Two colour variants: light surface and dark surface. Same geometry across variants. Symbol recognizable at 16px. Use only the supplied colours, white and lighter accessible tints. Keep lettering precise and legible; favour paths when possible.',
    input: [{ role: 'user', content: `Name: ${input.name}\nNiche: ${input.niche}\nColours: ${input.primary_color}, ${input.accent_color}\nRequested refinement: ${input.instruction}\nCurrent logo pack (preserve concept unless requested otherwise): ${JSON.stringify(input.current)}\nReturn markLight and markDark with square viewBox, lockupLight and lockupDark with horizontal viewBox and the EXACT name "${input.name}". No additional words.` }],
    text: { format: { type: 'json_schema', name: 'logo', strict: true, schema: { type: 'object', additionalProperties: false, required: ['markLight','markDark','lockupLight','lockupDark'], properties: { markLight:{type:'string'},markDark:{type:'string'},lockupLight:{type:'string'},lockupDark:{type:'string'} } } } },
  });
  const text = result.output.flatMap(o => o.type === 'message' ? o.content : []).map(c => c.type === 'output_text' ? c.text : '').join('');
  const pack = vectorPackSchema.parse(JSON.parse(text));
  return { markLight: cleanGeneratedLogoSvg(pack.markLight), markDark: cleanGeneratedLogoSvg(pack.markDark), lockupLight: cleanGeneratedLogoSvg(pack.lockupLight), lockupDark: cleanGeneratedLogoSvg(pack.lockupDark) };
}