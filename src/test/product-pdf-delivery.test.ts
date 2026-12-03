import { beforeEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  retrieve: vi.fn(), sign: vi.fn(), from: vi.fn(),
}));
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (handler: unknown) => handler }) }),
}));
vi.mock('@/lib/stripe.server', () => ({ createStripeClient: () => ({ checkout: { sessions: { retrieve: state.retrieve } } }) }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { from: state.from, storage: { from: () => ({ createSignedUrl: state.sign }) } },
}));
import { getOrderDownloads } from '@/lib/payments.functions';
const downloads = getOrderDownloads as unknown as (args: { data: { sessionId: string } }) => Promise<{ downloads: { name: string; url: string }[] }>;
const shop = '11111111-1111-4111-8111-111111111111';
const path = `${shop}/22222222-2222-4222-8222-222222222222.pdf`;
let paid = true;
let file = path;

beforeEach(() => {
  vi.clearAllMocks(); paid = true; file = path;
  state.retrieve.mockResolvedValue({ livemode: true, payment_status: 'paid', metadata: { orderId: 'order' } });
  state.sign.mockResolvedValue({ data: { signedUrl: 'https://storage.example/signed-pdf' }, error: null });
  state.from.mockImplementation((table: string) => {
    const data = table === 'orders' ? { shop_id: shop, status: paid ? 'betaald' : 'nieuw', payment_verified_at: paid ? 'verified' : null, items: [{ product_id: 'p' }] }
      : table === 'products' ? [{ id: 'p', name: 'Planner', download_url: null }] : [{ product_id: 'p', url: file }];
    const chain = { select: () => chain, eq: () => chain, in: () => Promise.resolve({ data }), maybeSingle: () => Promise.resolve({ data }) };
    return chain;
  });
});

it('signs the private object only after verified live payment', async () => {
  expect(await downloads({ data: { sessionId: 'cs_live_example' } })).toEqual({ downloads: [{ name: 'Planner', url: 'https://storage.example/signed-pdf' }] });
  expect(state.sign).toHaveBeenCalledWith(path, 300, { download: 'Planner.pdf' });
});
it('does not expose PDFs for sandbox, unpaid, or unverified orders', async () => {
  expect(await downloads({ data: { sessionId: 'cs_test_example' } })).toEqual({ downloads: [] });
  expect(state.retrieve).not.toHaveBeenCalled();
  paid = false;
  expect(await downloads({ data: { sessionId: 'cs_live_example' } })).toEqual({ downloads: [] });
  expect(state.sign).not.toHaveBeenCalled();
});
it('refuses another shop’s private object and retains legacy external links', async () => {
  file = '33333333-3333-4333-8333-333333333333/22222222-2222-4222-8222-222222222222.pdf';
  expect(await downloads({ data: { sessionId: 'cs_live_example' } })).toEqual({ downloads: [] });
  expect(state.sign).not.toHaveBeenCalled();
  file = 'https://drive.google.com/existing-download';
  expect(await downloads({ data: { sessionId: 'cs_live_example' } })).toEqual({ downloads: [{ name: 'Planner', url: file }] });
});
