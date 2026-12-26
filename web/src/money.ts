import { brand } from './brand';

// The same in both languages: Arabic formats write 2.50 as 2,50, which confuses people in Lebanon
export const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: brand.currency }).format(cents / 100);
