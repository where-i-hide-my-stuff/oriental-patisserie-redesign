import { brand } from './brand';
import { Language, texts, Texts } from './texts';

export type CakeOrder = {
  cake?: string;
  quantity?: string;
  name?: string;
  color?: keyof Texts['order']['colors'];
  people?: string;
  flavor?: string;
  date?: string;
  receive?: 'pickup' | 'delivery';
  note?: string;
};

// A day in the visitor's own time zone, as a date field wants it: 2030-01-05
export function dayFromNow(days: number) {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

// 2030-01-05 becomes "Saturday, January 5"
export function when(date: string | undefined, language: Language) {
  if (!date) return '';
  const day = new Date(`${date}T12:00`);
  if (isNaN(day.getTime())) return '';
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-LB-u-nu-latn' : 'en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(day);
}

// Only what the customer filled in, one line each
export function orderLines(order: CakeOrder, language: Language) {
  const { message, order: form } = texts[language];
  const lines: [string, string | undefined][] = [
    [message.cake, order.cake],
    [message.quantity, order.quantity],
    [message.name, order.name],
    [message.color, order.color && form.colors[order.color]],
    [message.people, order.people],
    [message.flavor, order.flavor],
    [message.when, when(order.date, language)],
    [message.receive, order.receive && message[order.receive]],
    [message.note, order.note],
  ];
  return lines.flatMap(([label, value]) => (value?.trim() ? [`${label}: ${value.trim()}`] : [])).join('\n');
}

export const cakeMessage = (order: CakeOrder, language: Language) =>
  `${texts[language].message.greeting}\n${orderLines(order, language)}`;

// Without a number, WhatsApp lets the person choose a chat
export const whatsappLink = (text: string) => `https://wa.me/${brand.whatsapp ?? ''}?text=${encodeURIComponent(text)}`;

// A chat with a customer. A number without a country code is from Lebanon: 70 123 456 or 03 123 456
export function chatLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, '');
  const full = phone.trim().startsWith('+') ? digits : digits.startsWith('00') ? digits.slice(2) : '';
  const local = digits.startsWith('961') && digits.length > 9 ? digits : `961${digits.replace(/^0/, '')}`;
  return `https://wa.me/${full || local}?text=${encodeURIComponent(text)}`;
}
