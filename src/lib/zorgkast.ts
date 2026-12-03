import type { Lang } from './i18n';

const labels: Record<string, [string, string, string, string]> = {
  Hoofdkussen: ['Hoofdkussen', 'Pillows', 'بالښتونه', 'بالش‌ها'],
  Overig: ['Overige producten', 'Other products', 'نور محصولات', 'سایر محصولات'],
  Bibliotheek: ['Bibliotheek', 'Library', 'کتابتون', 'کتابخانه'],
  'Over ons': ['Over ons', 'About us', 'زموږ په اړه', 'درباره ما'],
  'Hulp & contact': ['Hulp & contact', 'Help & contact', 'مرسته او اړیکه', 'کمک و تماس'],
  'Retourbeleid': ['Retourbeleid', 'Returns', 'د بېرته ستنولو تګلاره', 'شرایط بازگشت'],
  'Algemene voorwaarden': ['Algemene voorwaarden', 'Terms & conditions', 'عمومي شرایط', 'شرایط و مقررات'],
  Privacyverklaring: ['Privacyverklaring', 'Privacy policy', 'د محرمیت تګلاره', 'پالیسی حریم خصوصی'],
  Betalen: ['Betalen', 'Payment', 'تادیه', 'پرداخت'],
  'Zorg- en praktijkspullen': ['Zorg- en praktijkspullen', 'Care & practice essentials', 'د پاملرنې او کلینیک توکي', 'لوازم مراقبت و مطب'],
  'Dr. Imran – praktische spullen voor zorg, praktijk en apotheek': ['Dr. Imran – praktische spullen voor zorg, praktijk en apotheek', 'Dr. Imran – practical essentials for care, practices and pharmacies', 'ډاکټر عمران – د پاملرنې، کلینیک او درملتون لپاره عملي توکي', 'داکتر عمران – لوازم کاربردی برای مراقبت، مطب و دواخانه'],
  'Beheerd door': ['Beheerd door', 'Managed by', 'اداره کوونکی', 'مدیریت توسط'],
  'Onderdeel van Winschoon': ['Onderdeel van Winschoon', 'Part of Winschoon', 'د Winschoon برخه', 'بخشی از Winschoon'],
  'Zoek in bibliotheek': ['Zoek in bibliotheek', 'Search the library', 'په کتابتون کې لټون', 'جستجو در کتابخانه'],
  'Zoek een boek of planner…': ['Zoek een boek of planner…', 'Search for a book or planner…', 'کتاب یا پلانر ولټوئ…', 'کتاب یا برنامه‌ریز را جستجو کنید…'],
  'Geen bibliotheekproducten gevonden.': ['Geen bibliotheekproducten gevonden.', 'No library products found.', 'د کتابتون محصولات ونه موندل شول.', 'محصولی در کتابخانه یافت نشد.'],
  'Meer boeken': ['Meer boeken', 'More books', 'نور کتابونه', 'کتاب‌های بیشتر'],
  'PDF-taal': ['PDF-taal', 'PDF language', 'د PDF ژبه', 'زبان PDF'],
  'nog niet beschikbaar': ['nog niet beschikbaar', 'not available yet', 'لا نه دی شته', 'هنوز موجود نیست'],
  'Deze PDF-taal is nog niet beschikbaar. Kies een beschikbare taal.': ['Deze PDF-taal is nog niet beschikbaar. Kies een beschikbare taal.', 'This PDF language is not available yet. Choose an available language.', 'دا PDF په دې ژبه لا نه دی شته. شته ژبه وټاکئ.', 'این زبان PDF هنوز موجود نیست. یک زبان موجود را انتخاب کنید.'],
};
export function zorgkastText(text: string | null, lang: Lang) {
  return text ? labels[text]?.[(['nl', 'en', 'ps', 'fa'] as const).indexOf(lang)] ?? text : '';
}
