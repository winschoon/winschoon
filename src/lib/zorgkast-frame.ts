// The shared feed also contains a physical photo frame whose type starts with
// 'Digitaal'. Keep the correction scoped to Zorgkast, without changing its source.
export function isZorgkastFrame(slug: string, product: { handle: string }) {
  return slug === 'zorgkast' && product.handle === 'digitale-fotolijst-van-acryl-5-inch-speelt-je-fotos-en-videos-af-met-ingebouwde-accu-gratis-verzending';
}

