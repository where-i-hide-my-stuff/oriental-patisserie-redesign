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
  // TEMPORARY: a number for testing, not the shop's. Replace it before customers use the website
  whatsapp: '96170769793' as string | null,
  // As people should read it: '+961 3 123 456'
  phone: '+961 7 742 057' as string | null,
  address: { en: 'South entrance of the city', ar: 'مدخل المدينة الجنوبي' } as Both | null,
  hours: null as Both | null,
  delivery: null as Both | null,
  // When people get their money back
  refunds: null as Both | null,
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
