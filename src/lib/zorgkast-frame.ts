import type { Lang } from './i18n';

// The shared feed also contains a physical photo frame whose type starts with
// 'Digitaal'. Keep the correction scoped to Zorgkast, without changing its source.
export function isZorgkastFrame(slug: string, product: { handle: string }) {
  return slug === 'zorgkast' && product.handle === 'digitale-fotolijst-van-acryl-5-inch-speelt-je-fotos-en-videos-af-met-ingebouwde-accu-gratis-verzending';
}

export const frameCopy: Record<Lang, { title: string; description: string; category: string; buy: string; source: string; back: string }> = {
  nl: {
    title: 'Digitale fotolijst van acryl – 5 inch',
    description: 'Laat je foto’s en video’s afspelen op een scherm van 5 inch in een acryl lijst, met ingebouwde accu en speakers. Ondersteunt JPG, BMP, MP4, AVI en MP3. Je zet bestanden via de meegeleverde USB-C-kabel vanaf je computer op de fotolijst. Afmetingen: 15,9 × 10,5 × 2,8 cm. In de doos: fotolijst en USB-C-kabel. De aanbieder vermeldt 12–20 werkdagen levertijd en gratis verzending binnen Nederland.',
    category: 'Fysiek product', buy: 'Bekijk product bij Winschoon', source: 'Verkoop en levering via Winschoon. Controleer daar de actuele prijs en beschikbaarheid.', back: 'Terug naar de winkel',
  },
  en: {
    title: '5-inch acrylic digital photo frame',
    description: 'Play your photos and videos on a 5-inch screen in an acrylic frame, with a built-in battery and speakers. Supports JPG, BMP, MP4, AVI and MP3. Transfer files from your computer using the included USB-C cable. Dimensions: 15.9 × 10.5 × 2.8 cm. Includes the frame and USB-C cable. The seller states delivery in 12–20 working days and free shipping within the Netherlands.',
    category: 'Physical product', buy: 'View product at Winschoon', source: 'Sold and delivered through Winschoon. Check the current price and availability there.', back: 'Back to the shop',
  },
  ps: {
    title: 'د اکریلیک ۵ انچه ډیجیټل انځور چوکاټ',
    description: 'خپل انځورونه او ویډیوګانې د اکریلیک چوکاټ پر ۵ انچه سکرین وګورئ. دننه بیټرۍ او سپیکرونه لري. د JPG، BMP، MP4، AVI او MP3 بڼو ملاتړ کوي. د USB-C ورکړل شوي کیبل په وسیله فایلونه له کمپیوټر څخه ورولېږدئ. اندازه: ۱۵٫۹ × ۱۰٫۵ × ۲٫۸ سانتي متره. په بکس کې چوکاټ او USB-C کیبل شامل دي. پلورونکی د ۱۲–۲۰ کاري ورځو د رسولو موده او په هالنډ کې وړیا لېږد یادوي.',
    category: 'فزیکي محصول', buy: 'محصول په Winschoon کې وګورئ', source: 'پلور او رسول د Winschoon له لارې کېږي. هلته اوسنۍ بیه او شتون وګورئ.', back: 'پلورنځي ته بېرته',
  },
  fa: {
    title: 'قاب عکس دیجیتالی اکریلیک ۵ اینچی',
    description: 'عکس‌ها و ویدیوهای خود را روی صفحه ۵ اینچی در قاب اکریلیک تماشا کنید. دارای باتری داخلی و بلندگو است. از فرمت‌های JPG، BMP، MP4، AVI و MP3 پشتیبانی می‌کند. فایل‌ها را با کیبل USB-C همراه از کمپیوتر انتقال دهید. اندازه: ۱۵٫۹ × ۱۰٫۵ × ۲٫۸ سانتی‌متر. شامل قاب و کیبل USB-C است. فروشنده زمان تحویل ۱۲ تا ۲۰ روز کاری و ارسال رایگان در هالند را ذکر کرده است.',
    category: 'محصول فزیکی', buy: 'مشاهده محصول در Winschoon', source: 'فروش و تحویل از طریق Winschoon انجام می‌شود. قیمت و موجودی فعلی را در آنجا بررسی کنید.', back: 'بازگشت به فروشگاه',
  },
};
