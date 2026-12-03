import { beforeEach, expect, it, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';

const mocks = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(), getBucket: vi.fn(), updateBucket: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    let validate = (data: unknown) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (fn: typeof validate) => { validate = fn; return builder; },
      handler: (fn: (arg: unknown) => unknown) => (arg: { data: unknown }) => fn({ ...arg, data: validate(arg.data) }),
    };
    return builder;
  },
}));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove }), getBucket: mocks.getBucket, updateBucket: mocks.updateBucket } },
}));
import { saveProduct } from '@/lib/owner.functions';

const shop = '11111111-1111-4111-8111-111111111111';
const id = '22222222-2222-4222-8222-222222222222';
const previous = `${shop}/33333333-3333-4333-8333-333333333333.pdf`;
const save = saveProduct as unknown as (arg: { context: { supabase: unknown }; data: unknown }) => Promise<unknown>;
const writes: { table: string; op: string; value: unknown }[] = [];
let role = 'owner'; let linkError = false; let payload: Record<string, unknown>; let newLibrary = false;
const sb = {
  rpc: async () => ({ data: role, error: null }),
  from: (table: string) => {
    let op = 'read';
    const result = () => ({ data: op === 'read' ? table === 'products' ? newLibrary ? null : { id } : table === 'product_files' ? { url: previous } : table === 'library_products' ? { id: '66666666-6666-4666-8666-666666666666', title: 'Bestaand boek', description: 'Bestaande omschrijving', original_price: newLibrary ? '4.49' : '9.90', image: null } : { language: 'nl' } : op === 'insert' ? { id } : null, error: table === 'product_files' && op === 'upsert' && linkError ? new Error('failed') : null });
    const write = (kind: string, value: unknown) => { op = kind; writes.push({ table, op, value }); return chain; };
    const chain = {
      select: () => chain, eq: () => chain,
      update: (value: unknown) => write('update', value), insert: (value: unknown) => write('insert', value),
      upsert: (value: unknown) => write('upsert', value), delete: () => write('delete', null),
      maybeSingle: async () => result(), single: async () => result(),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(result()).then(resolve),
    };
    return chain;
  },
};
beforeEach(async () => {
  vi.clearAllMocks(); writes.length = 0; role = 'owner'; linkError = false; newLibrary = false;
  mocks.upload.mockResolvedValue({ error: null }); mocks.remove.mockResolvedValue({ error: null });
  mocks.getBucket.mockResolvedValue({data:{public:false,file_size_limit:2*1024*1024,allowed_mime_types:['image/png','application/pdf']},error:null});
  mocks.updateBucket.mockResolvedValue({error:null});
  const pdf = await PDFDocument.create(); pdf.addPage();
  payload = { shopId: shop, id, name: 'Planner', description: 'Eigen tekst', price_cents: 390, category: 'Planners', image_url: '', is_digital: true, is_affiliate: false, affiliate_url: '', supplier: 'Winschoon', active: true, download_url: previous, pdf: { name: 'planner.pdf', base64: Buffer.from(await pdf.save()).toString('base64') } };
});
it('denies viewers before uploading bytes or changing records', async () => {
  role = 'viewer';
  await expect(save({ context: { supabase: sb }, data: payload })).rejects.toThrow('Geen toegang');
  expect(mocks.upload).not.toHaveBeenCalled(); expect(writes).toEqual([]);
});
it('does not save product changes when uploading fails', async () => {
  mocks.upload.mockResolvedValue({ error: new Error('storage') });
  await expect(save({ context: { supabase: sb }, data: payload })).rejects.toThrow('PDF uploaden mislukt');
  expect(writes).toEqual([]);
});
it('replaces only the private file reference and keeps the old object on success', async () => {
  await save({ context: { supabase: sb }, data: payload });
  expect(writes.find(w => w.table === 'product_files' && w.op === 'upsert')?.value).toMatchObject({ shop_id: shop, product_id: id, url: expect.stringMatching(new RegExp(`^${shop}/.+\\.pdf$`)) });
  expect(mocks.remove).not.toHaveBeenCalled();
  expect(writes.find(w => w.table === 'products')?.value).not.toHaveProperty('pdf');
});
it('cleans up the new object and leaves the existing link intact on attachment failure', async () => {
  linkError = true;
  await expect(save({ context: { supabase: sb }, data: payload })).rejects.toThrow('vorige bestand is behouden');
  expect(mocks.remove).toHaveBeenCalledTimes(1);
  expect(mocks.remove.mock.calls[0]?.[0]).not.toContain(previous);
  expect(writes.some(w => w.table === 'product_files' && w.op === 'delete')).toBe(false);
});
it('refuses a forged internal reference before uploading', async () => {
  payload['download_url'] = `${shop}/44444444-4444-4444-8444-444444444444.pdf`;
  await expect(save({ context: { supabase: sb }, data: payload })).rejects.toThrow('Ongeldig PDF-bestand');
  expect(mocks.upload).not.toHaveBeenCalled();
});
it('uses the existing library price and explicitly selected language rather than browser-supplied values', async () => {
  payload['library'] = { id: '66666666-6666-4666-8666-666666666666', language: 'ps' };
  payload['price_cents'] = 1;
  await save({ context: { supabase: sb }, data: payload });
  expect(writes.find(w => w.table === 'products')?.value).toMatchObject({ name: 'Bestaand boek (PS)', price_cents: 990, category: 'Bibliotheek' });
});
it('preserves the original 4.49 library price when inserting a new Zorgkast PDF', async () => {
  newLibrary = true; delete payload['id']; payload['shopId'] = '1f2d13a4-e62d-4c5f-9db1-20a61ca57002'; payload['download_url'] = '';
  payload['library'] = { id: '66666666-6666-4666-8666-666666666666', language: 'nl' }; payload['price_cents'] = 1;
  await save({ context: { supabase: sb }, data: payload });
  expect(writes.find(w => w.table === 'products' && w.op === 'insert')?.value).toMatchObject({ price_cents: 449, active: false });
});
it('allows a large Zorgkast PDF without changing private access or MIME restrictions', async () => {
  const validation = await import('@/lib/product-pdf.server');
  const spy = vi.spyOn(validation,'validateProductPdf').mockResolvedValueOnce(new Uint8Array(3*1024*1024));
  payload['shopId']='1f2d13a4-e62d-4c5f-9db1-20a61ca57002';payload['download_url']='';
  try {
    await save({context:{supabase:sb},data:payload});
    expect(mocks.updateBucket).toHaveBeenCalledWith('shop-media',{public:false,fileSizeLimit:20*1024*1024,allowedMimeTypes:['image/png','application/pdf']});
    expect(mocks.upload).toHaveBeenCalledTimes(1);
  } finally {spy.mockRestore();}
});
it('does not upload or save anything if the private bucket limit cannot be repaired', async () => {
  const validation=await import('@/lib/product-pdf.server');
  const spy=vi.spyOn(validation,'validateProductPdf').mockResolvedValueOnce(new Uint8Array(3*1024*1024));
  payload['shopId']='1f2d13a4-e62d-4c5f-9db1-20a61ca57002';payload['download_url']='';mocks.updateBucket.mockResolvedValueOnce({error:new Error('failed')});
  try {
    await expect(save({context:{supabase:sb},data:payload})).rejects.toThrow('opslaglimiet herstellen mislukt');
    expect(mocks.upload).not.toHaveBeenCalled();expect(writes).toEqual([]);
  } finally {spy.mockRestore();}
});
