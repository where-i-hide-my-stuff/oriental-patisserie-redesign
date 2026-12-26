// Everything about the shop, in one place. Colors are in styles.css, page texts in texts.ts.
// null means the shop has not confirmed it yet: the website then shows a marked placeholder.
type Both = { en: string; ar: string };

export const brand = {
  name: 'Oriental Pâtisserie',
  currency: 'USD', // Also set CURRENCY in the server settings
  since: 1992,
  instagram: 'https://www.instagram.com/oriental.patisserie/',
  // Customers can make an account and order on the website too. false: only WhatsApp.
  // The static version has no server, so there it is always only WhatsApp
  onlineOrders: true,

  // Digits only, with the country code: '9613123456'
  // The same as the phone. Orders arrive only if this number has WhatsApp: send it a test message first
  whatsapp: '9617742057' as string | null,
  // As people should read it: '+961 3 123 456'
  phone: '+961 7 742 057' as string | null,
  address: { en: 'South entrance of the city', ar: 'مدخل المدينة الجنوبي' } as Both | null,
  hours: { en: '8 am to 6 pm', ar: 'من 8 صباحاً حتى 6 مساءً' } as Both | null,
  delivery: { en: 'We deliver in Tyre and nearby towns.', ar: 'نوصل في صور والبلدات القريبة.' } as Both | null,
  // When people get their money back
  // A proposal, not yet agreed by the shop
  refunds: {
    en: 'Cancel 2 days or more before the day of your order, and you get back everything you paid. Later than that, we have already started on a cake made for you, so we cannot refund it. If something is wrong or damaged, send us a photo on WhatsApp the same day: we make it again or give your money back.',
    ar: 'إذا ألغيت طلبك قبل موعده بيومين أو أكثر، نعيد لك كل ما دفعته. بعد ذلك نكون قد بدأنا بتحضير الكيك الخاص بك، فلا يمكننا إعادة ثمنه. إذا كان في الطلب خطأ أو ضرر، أرسل لنا صورة عبر واتساب في اليوم نفسه: نحضّره من جديد أو نعيد لك المال.',
  } as Both | null,
  // true once someone who knows the law has read the texts under "legal" in texts.ts
  legalReviewed: false,
  // true once the shop has checked every name, price and ingredient at /staff
  menuConfirmed: false,
  // How many days before the shop needs an order
  daysAhead: null as number | null,
};

export const isDraft =
  !brand.menuConfirmed ||
  !brand.legalReviewed ||
  [brand.whatsapp, brand.phone, brand.address, brand.hours, brand.delivery, brand.refunds, brand.daysAhead].includes(
    null,
  );
