import type { Lang } from './i18n';

const DARI: Record<string, string> = {
  '(domain connection pending)': '(اتصال دامنه در انتظار است)',
  'Also in other Winschoon shops': 'در دیگر فروشگاه‌های Winschoon',
  '3 digital products': '۳ محصول دیجیتال',
  Accept: 'پذیرفتن', 'Account link copied': 'لینک حساب کاپی شد', Active: 'فعال', Add: 'افزودن', 'Add direction': 'افزودن جهت',
  'Add products from a CSV file.': 'محصولات را از یک فایل CSV اضافه کنید.', 'Add via link': 'افزودن با لینک', 'Add your first product.': 'نخستین محصول خود را اضافه کنید.',
  'Add your registration number and company details to your legal pages.': 'شماره ثبت و مشخصات شرکت خود را در صفحه‌های حقوقی بنویسید.', 'Adding failed': 'افزودن ناموفق بود',
  'Affiliate product': 'محصول همکاری در فروش', 'Affiliate products': 'محصولات همکاری در فروش', 'App installed': 'برنامه نصب شد', Autopilot: 'هدایت خودکار',
  'Buy ready-made': 'خرید فروشگاه آماده', 'CSV import': 'ورود از CSV', Cancel: 'لغو', Category: 'دسته‌بندی', 'Change directions': 'تغییر جهت‌ها',
  'Check your email. The confirmation link automatically continues your request.': 'ایمیل خود را بررسی کنید. لینک تأیید، درخواست شما را به‌طور خودکار ادامه می‌دهد.',
  'Coming soon': 'به‌زودی', 'Confirm and send': 'تأیید و ارسال', 'Confirm your own email': 'ایمیل خود را تأیید کنید', 'Connect payouts': 'اتصال پرداخت‌ها',
  Copy: 'کپی', 'Copy account link': 'کپی لینک حساب', 'Delete product?': 'محصول حذف شود؟', 'Deletion failed': 'حذف ناموفق بود', Description: 'توضیحات',
  'Digital product price (€)': 'قیمت محصول دیجیتال (€)', 'Digital products per week': 'محصولات دیجیتال در هفته', Directions: 'جهت‌ها', Draft: 'پیش‌نویس', Editor: 'ویرایشگر',
  'Email address': 'ایمیل', 'Email delivery is not configured yet. Share the account link; the invitation appears after signing in with the invited email.': 'ارسال ایمیل هنوز تنظیم نشده است. لینک حساب را شریک سازید؛ دعوت پس از ورود با ایمیل دعوت‌شده نمایان می‌شود.',
  Expired: 'منقضی شده', 'For example: light background, warm light': 'مثلاً: پس‌زمینه روشن، نور گرم', 'Free & organic': 'رایگان و طبیعی', 'Generation failed': 'ساخت ناموفق بود',
  'Identity and bank checks through the payment provider. Platform connection not configured yet.': 'بررسی هویت و بانک از طریق ارائه‌دهنده پرداخت. اتصال پلتفرم هنوز تنظیم نشده است.',
  'Image URL': 'لینک تصویر', 'Image saved': 'تصویر ذخیره شد', Import: 'ورود', 'Install app': 'نصب برنامه', 'Invitation ready; share the account link': 'دعوت آماده است؛ لینک حساب را شریک سازید',
  'Invitation role': 'نقش دعوت', Invite: 'دعوت', Invited: 'دعوت شده', Manager: 'مدیر', Marketing: 'بازاریابی', 'Maximum 2 MB': 'حداکثر ۲ مگابایت', Member: 'عضو', Message: 'پیام',
  'NFC / QR short links': 'لینک‌های کوتاه NFC / QR', 'New version with AI': 'نسخه جدید با هوش مصنوعی', 'No products found. Check the headers.': 'محصولی یافت نشد. نام ستون‌ها را بررسی کنید.',
  'Not available yet': 'هنوز در دسترس نیست', 'Notifications are not allowed.': 'اجازه اعلان‌ها داده نشده است.', 'Notifications are not available yet.': 'اعلان‌ها هنوز در دسترس نیستند.',
  'Notifications require a supported browser on the published shop; on iPhone, iOS 16.4+ and home-screen installation.': 'اعلان‌ها در فروشگاه منتشرشده به مرورگر پشتیبانی‌شده نیاز دارند؛ در آیفون، iOS 16.4 یا جدیدتر و نصب روی صفحه اصلی لازم است.',
  Offers: 'پیشنهادها', 'Offers from this shop': 'پیشنهادهای این فروشگاه', 'Offline · saved products and prices may be outdated. Reconnect to order.': 'آفلاین · محصولات و قیمت‌های ذخیره‌شده ممکن است قدیمی باشند. برای سفارش دوباره متصل شوید.',
  'On your home screen': 'روی صفحه اصلی شما', 'Only customers who opted in. One message per 24 hours, up to 100 recipients.': 'فقط مشتریانی که اجازه داده‌اند. یک پیام در ۲۴ ساعت، حداکثر برای ۱۰۰ نفر.',
  'Open the browser menu → Install app or Add to Home Screen.': 'منوی مرورگر را باز کنید ← نصب برنامه یا افزودن به صفحه اصلی.', 'Open the published shop.': 'فروشگاه منتشرشده را باز کنید.',
  'Open this shop in Safari.': 'این فروشگاه را در Safari باز کنید.', 'Or upload your own image': 'یا تصویر خود را بارگذاری کنید', Orders: 'سفارش‌ها', 'Organic post planning': 'برنامه‌ریزی پست‌های طبیعی',
  'Own Chamber of Commerce number': 'شماره ثبت تجاری خود', 'Own email confirmed': 'ایمیل شما تأیید شد', Owner: 'مالک', 'Page saved': 'صفحه ذخیره شد', Pages: 'صفحه‌ها',
  'Partner link': 'لینک شریک', 'Prepared connections — not connected yet. No automatic orders.': 'اتصال‌های آماده — هنوز وصل نشده‌اند. سفارش خودکاری وجود ندارد.', 'Price (€)': 'قیمت (€)',
  'Primary owner': 'مالک اصلی', 'Private download URL': 'لینک دانلود خصوصی', 'Private download links for digital products.': 'لینک‌های دانلود خصوصی برای محصولات دیجیتال.',
  'Processing your request…': 'درخواست شما در حال پردازش است…', 'Product added': 'محصول اضافه شد', Products: 'محصولات', 'Read only': 'فقط خواندنی', 'Receive offers': 'دریافت پیشنهادها',
  'Remove direction': 'حذف جهت', 'Request paused': 'درخواست متوقف شد', 'Revoke access': 'لغو دسترسی', Role: 'نقش', Save: 'ذخیره', 'Save failed': 'ذخیره ناموفق بود', Saved: 'ذخیره شد',
  'Self-healing checks': 'بررسی‌های ترمیم خودکار', 'Send offer': 'ارسال پیشنهاد', 'Share → Add to Home Screen': 'شریک‌سازی ← افزودن به صفحه اصلی', 'Shop access invitation': 'دعوت برای دسترسی به فروشگاه',
  'Shop app': 'برنامه فروشگاه', 'Shop autopilot': 'هدایت خودکار فروشگاه', 'Shop team': 'تیم فروشگاه', 'Sign in for notifications': 'ورود برای اعلان‌ها', 'Sign in with Google': 'ورود با Google',
  'Start my webshop': 'فروشگاه من را شروع کن', Supplier: 'تأمین‌کننده', Suppliers: 'تأمین‌کنندگان', 'Team invitations': 'دعوت‌های تیمی', Text: 'متن', Title: 'عنوان',
  'Turn off notifications': 'خاموش کردن اعلان‌ها', 'Upload failed': 'بارگذاری ناموفق بود', 'Use this logo': 'استفاده از این لوگو', 'Valid until': 'معتبر تا', 'View shop': 'مشاهده فروشگاه',
  Viewer: 'بیننده', 'Visible in shop': 'نمایش در فروشگاه', 'Visible only to you. Share with your customer after payment.': 'فقط برای شما قابل مشاهده است. پس از پرداخت با مشتری شریک سازید.',
  'Weekly plan': 'برنامه هفتگی', 'What would you like to change?': 'چه چیزی را می‌خواهید تغییر دهید؟', 'Your checklist': 'فهرست کارهای شما', 'Your new webshop': 'فروشگاه جدید شما',
  'Your own direction': 'جهت شخصی شما', 'Your shop is being prepared': 'فروشگاه شما در حال آماده‌سازی است', 'auto-assigned': 'به‌طور خودکار دسته‌بندی شده', dark: 'تاریک', failed: 'ناموفق', light: 'روشن', sent: 'ارسال شد',
};

export function localizedText(lang: Lang, nl: string, en: string, ps: string) {
  return lang === 'nl' ? nl : lang === 'ps' ? ps : lang === 'fa' ? DARI[en] ?? en : en;
}
