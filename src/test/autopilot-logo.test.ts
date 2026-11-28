// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderAutopilotLogo } from '@/lib/autopilot-logo.server';
describe('Automatic phone-app logo', () => {
  it('renders passive SVG as the required 512px PNG without a browser', async () => {
    const bytes = await renderAutopilotLogo('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path fill="#157568" d="M10 10H86V86H10Z"/></svg>');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect([...bytes.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(view.getUint32(16)).toBe(512); expect(view.getUint32(20)).toBe(512);
  });
});