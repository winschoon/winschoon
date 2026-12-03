import type { Lang } from './i18n';
import catalog from './zorgkast-pdf-catalog.json';

export const ZORGKAST_ID = '1f2d13a4-e62d-4c5f-9db1-20a61ca57002';
const pdfs: Record<string, { pages: number; language: string }> = catalog;
export function zorgkastPdf(title: string) {
  return pdfs[title.replace(/ \((?:NL|EN|PS)\)$/, '')];
}
export const digitalCopy = {
  nl: { original: 'Oorspronkelijke productbeschrijving', short: 'Korte productomschrijving', missing: 'PDF nog niet beschikbaar in Zorgkast', notice: 'De taalkeuze vertaalt de winkeltekst. De PDF blijft in de hieronder vermelde bestandstaal.', back: 'Terug naar de winkel', summary: (pages: number, language: string) => `Digitale PDF met ${pages} pagina’s. Bestandstaal: ${language === 'en' ? 'Engels' : 'Nederlands'}. Na bevestigde betaling beschikbaar als download. Er wordt geen fysiek boek verzonden.` },
  en: { original: 'Original product description', short: 'Short product description', missing: 'PDF not yet available in Zorgkast', notice: 'The language selector translates the shop text. The PDF remains in the file language shown below.', back: 'Back to the shop', summary: (pages: number, language: string) => `Digital PDF with ${pages} pages. File language: ${language === 'en' ? 'English' : 'Dutch'}. Available to download after confirmed payment. No physical book is shipped.` },
  ps: { original: 'د محصول اصلي تشریح', short: 'د محصول لنډه تشریح', missing: 'PDF لا په Zorgkast کې نشته', notice: 'د ژبې ټاکنه د پلورنځي متن ژباړي. د PDF ژبه هماغه ده چې لاندې ښودل شوې ده.', back: 'پلورنځي ته بېرته', summary: (pages: number, language: string) => `ډیجیټل PDF له ${pages} پاڼو سره. د فایل ژبه: ${language === 'en' ? 'انګلیسي' : 'هالنډي'}. د تادیې له تایید وروسته د ښکته کولو لپاره چمتو کېږي. فزیکي کتاب نه لېږل کېږي.` },
  fa: { original: 'توضیحات اصلی محصول', short: 'توضیحات کوتاه محصول', missing: 'PDF هنوز در Zorgkast موجود نیست', notice: 'انتخاب زبان، متن فروشگاه را ترجمه می‌کند. زبان فایل PDF همان است که در زیر ذکر شده است.', back: 'بازگشت به فروشگاه', summary: (pages: number, language: string) => `فایل PDF دیجیتالی با ${pages} صفحه. زبان فایل: ${language === 'en' ? 'انگلیسی' : 'هالندی'}. پس از تأیید پرداخت برای دانلود آماده می‌شود. کتاب فزیکی ارسال نمی‌شود.` },
};

const physical: Record<string, Record<Lang, [string, string]>> = {
  'Hoofdkussen van traagschuim 63 × 36 × 13,5 cm': {
    nl: ['Hoofdkussen van traagschuim 63 × 36 × 13,5 cm', 'Hoofdkussen met langzaam terugverend traagschuim en een stoffen buitenkant met structuur. Afmetingen: 63 × 36 × 13,5 cm. Kleuren, afhankelijk van de variant: wit-blauw, blauw en wit-grijs. Inhoud: 1 kussen. De leverancier vermeldt een levertijd van ongeveer 11 werkdagen.'],
    en: ['Memory foam pillow 63 × 36 × 13.5 cm', 'Pillow with slow-rebound memory foam and a textured fabric cover. Dimensions: 63 × 36 × 13.5 cm. Depending on the selected variant: white-blue, blue or white-grey. Includes 1 pillow. The supplier states delivery in approximately 11 working days.'],
    ps: ['د حافظې فوم بالښت ۶۳ × ۳۶ × ۱۳٫۵ سانتي متره', 'بالښت له ورو بېرته راګرځېدونکي حافظې فوم او جوړښت لرونکي ټوکر پوښ سره. اندازه: ۶۳ × ۳۶ × ۱۳٫۵ سانتي متره. د ټاکل شوې بڼې له مخې رنګونه: سپین-آبي، آبي یا سپین-خړ. یو بالښت شامل دی. د عرضه کوونکي په وینا رسول شاوخوا ۱۱ کاري ورځې وخت نیسي.'],
    fa: ['بالش فوم حافظه‌دار ۶۳ × ۳۶ × ۱۳٫۵ سانتی‌متر', 'بالش با فوم حافظه‌دار با برگشت آهسته و روکش پارچه‌ای بافت‌دار. اندازه: ۶۳ × ۳۶ × ۱۳٫۵ سانتی‌متر. رنگ‌ها بر اساس گزینه انتخابی: سفید-آبی، آبی یا سفید-خاکستری. شامل یک بالش. عرضه‌کننده زمان تحویل را حدود ۱۱ روز کاری ذکر کرده است.'],
  },
  "Overfoot shoes outdoor men's shoes hiking shoes": {
    nl: ['Herenwandelschoenen met veters', 'Veterschoenen voor heren, geschikt voor buiten en wandelen. Met een voering van mesh. De leverancier noemt gebruik in alle vier seizoenen en een levertijd van ongeveer 11 werkdagen.'],
    en: ["Men’s lace-up hiking shoes", 'Lace-up outdoor and hiking shoes for adult men, with a mesh lining. The supplier lists all four seasons and delivery in approximately 11 working days.'],
    ps: ['د نارینه وو د پلي تګ تسمه لرونکي بوټان', 'د بالغو نارینه وو لپاره د بهر او پلي تګ تسمه لرونکي بوټان، د جالۍ له داخلي پوښ سره. عرضه کوونکی یې د څلورو واړو فصلونو لپاره یادوي. رسول شاوخوا ۱۱ کاري ورځې وخت نیسي.'],
    fa: ['کفش بنددار پیاده‌روی مردانه', 'کفش بنددار برای فضای باز و پیاده‌روی مردان بزرگسال، با آستر مشبک. عرضه‌کننده استفاده در هر چهار فصل و تحویل حدود ۱۱ روز کاری را ذکر کرده است.'],
  },
  "Slip Shoes Breathable Sports Single Shoes Men's Fashion Shoes Canvas": {
    nl: ['Ademende canvas schoenen met laag hakje', 'Canvas schoenen voor dames en heren, met een ademend ontwerp, strepen en kleurvlakken. Lage hak van 1–3 cm. De leverancier noemt alle vier seizoenen en een levertijd van ongeveer 11 werkdagen.'],
    en: ['Breathable canvas shoes with a low heel', 'Unisex canvas shoes with a breathable design, stripes and colour panels. Low heel of 1–3 cm. The supplier lists all four seasons and delivery in approximately 11 working days.'],
    ps: ['هوا تېرونکي کینوس بوټان له ټیټې پوندې سره', 'د ښځو او نارینه وو لپاره کینوس بوټان، له هوا تېرونکي ډیزاین، کرښو او رنګه برخو سره. ټیټه پونده: ۱–۳ سانتي متره. عرضه کوونکی یې د څلورو فصلونو لپاره یادوي. رسول شاوخوا ۱۱ کاري ورځې وخت نیسي.'],
    fa: ['کفش کتان قابل تنفس با پاشنه کوتاه', 'کفش کتان زنانه و مردانه با طراحی قابل تنفس، طرح راه‌راه و بخش‌های رنگی. ارتفاع پاشنه: ۱ تا ۳ سانتی‌متر. عرضه‌کننده استفاده در چهار فصل و تحویل حدود ۱۱ روز کاری را ذکر کرده است.'],
  },
  "Fashion Retro Women's Coat, Warm Printed Long Coat": {
    nl: ['Lange damesjas met print', 'Lange damesjas met print. Vermelde maten: S, M, L, XL en 2XL. Vermelde kleuren: geel en rood. Inhoud: 1 jas. De leverancier vermeldt een levertijd van ongeveer 11 werkdagen.'],
    en: ["Women’s long printed coat", 'Long printed coat for women. Listed sizes: S, M, L, XL and 2XL. Listed colours: yellow and red. Includes 1 coat. The supplier states delivery in approximately 11 working days.'],
    ps: ['د ښځو اوږد چاپ لرونکی کوټ', 'د ښځو اوږد کوټ له چاپ شوي ډیزاین سره. یادې شوې اندازې: S، M، L، XL او 2XL. رنګونه: ژېړ او سور. یو کوټ شامل دی. د عرضه کوونکي په وینا رسول شاوخوا ۱۱ کاري ورځې وخت نیسي.'],
    fa: ['پالتوی بلند طرح‌دار زنانه', 'پالتوی بلند زنانه با طرح چاپی. اندازه‌های ذکرشده: S، M، L، XL و 2XL. رنگ‌های ذکرشده: زرد و سرخ. شامل یک پالتو. عرضه‌کننده زمان تحویل را حدود ۱۱ روز کاری ذکر کرده است.'],
  },
};
type ProductText = { name: string; description: string | null; shop_id?: string; is_digital?: boolean };
// A factual localized summary, not a claim that the source PDF was translated.
export function localizeZorgkastProduct<T extends ProductText>(product: T, lang: Lang): T | undefined {
  if (product.shop_id !== ZORGKAST_ID) return undefined;
  if (!product.is_digital) {
    const copy = physical[product.name]?.[lang];
    return copy ? { ...product, name: copy[0], description: copy[1] } : product;
  }
  const pdf = zorgkastPdf(product.name);
  if (!pdf) return undefined;
  if (lang === pdf.language) return product;
  return { ...product, description: digitalCopy[lang].summary(pdf.pages, pdf.language) };
}
