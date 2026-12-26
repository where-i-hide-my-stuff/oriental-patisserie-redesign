import { brand } from './brand';
import { Language, texts, Texts } from './texts';

export type CakeOrder = {
  cake?: string;
  name?: string;
  color?: keyof Texts['order']['colors'];
  people?: string;
  flavor?: string;
  date?: string;
  receive?: 'pickup' | 'delivery';
  note?: string;
};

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
export function cakeMessage(order: CakeOrder, language: Language) {
  const { message, order: form } = texts[language];
  const lines: [string, string | undefined][] = [
    [message.cake, order.cake],
    [message.name, order.name],
    [message.color, order.color && form.colors[order.color]],
    [message.people, order.people],
    [message.flavor, order.flavor],
    [message.when, when(order.date, language)],
    [message.receive, order.receive && message[order.receive]],
    [message.note, order.note],
  ];
  const filled = lines.flatMap(([label, value]) => (value?.trim() ? [`${label}: ${value.trim()}`] : []));
  return [message.greeting, ...filled].join('\n');
}

// Without a number, WhatsApp lets the person choose a chat
export const whatsappLink = (text: string) => `https://wa.me/${brand.whatsapp ?? ''}?text=${encodeURIComponent(text)}`;
