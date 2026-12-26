import { Item, localText } from './item';
import { Language, texts, Texts } from './texts';
import { orderLines } from './whatsapp';

// What the customer wrote about one cake
export type CakeDetails = {
  name?: string;
  color?: keyof Texts['order']['colors'];
  people?: string;
  flavor?: string;
  note?: string;
};

// One thing in the basket. Every cake is its own line, because each has its own details
export type Line = {
  id: string;
  // The item on the menu, and its English name. A cake that is only described has no item
  item?: number;
  name: string;
  quantity: number;
  // The price when it was put in, to say so when it changed. The menu of today decides
  priceCents?: number;
  cake?: CakeDetails;
};

export type Delivery = { date?: string; receive: 'pickup' | 'delivery' };

// So the note about all cakes stays short enough for the server and for WhatsApp
export const maxCakes = 5;
export const maxQuantity = 1000;

// A cake that is made to order is on the menu as a cake without a price
const ownCake = (items: Item[]) => items.find(({ category, priceCents }) => category === 'CAKE' && !priceCents);

// What a line is on the menu of today. undefined when the shop took it off.
// The name has to match too: in the static version the numbers move when the menu changes
export const itemOf = (line: Line, items: Item[]) =>
  line.item ? items.find(({ id, name }) => id === line.item && name === line.name) : ownCake(items);

export function nameOf(line: Line, items: Item[] | null, language: Language) {
  const item = line.item && items && itemOf(line, items);
  return item ? localText(item, language).name : line.name;
}

// The details of every cake. Next to other things, a cake without a name says that it is made to order
const cakeTexts = (lines: Line[], items: Item[] | null, language: Language) =>
  lines
    .filter((line) => line.cake)
    .map((line) => {
      const name = nameOf(line, items, language) || (lines.length > 1 ? texts[language].message.ownCake : '');
      return orderLines({ cake: name, ...line.cake }, language);
    });

// The whole order as text, without a greeting: cakes with their details first, then everything else
export function basketText(
  lines: Line[],
  rest: Partial<Delivery> & { note?: string },
  items: Item[] | null,
  language: Language,
) {
  const alone = lines.length === 1;
  const cakes = cakeTexts(lines, items, language);
  const others = lines
    .filter((line) => !line.cake)
    .map((line) => `${line.quantity} × ${nameOf(line, items, language)}`)
    .join('\n');
  return [...cakes, others, orderLines(rest, language)].filter(Boolean).join(alone ? '\n' : '\n\n');
}

export function whatsappOrder(...order: Parameters<typeof basketText>) {
  const [lines, , , language] = order;
  const { greeting, several } = texts[language].message;
  const text = basketText(...order);
  return lines.length === 1 && lines[0].cake ? `${greeting}\n${text}` : `${several}\n\n${text}`;
}

// What the server needs. It wants every item once, so cakes of one kind are counted together
// and the note tells them apart
export function serverOrder(lines: Line[], items: Item[], note: string | undefined, language: Language) {
  const counts = new Map<number, number>();
  for (const line of lines) {
    const item = itemOf(line, items);
    if (!item) return null;
    counts.set(item.id, (counts.get(item.id) ?? 0) + line.quantity);
  }
  // A single cake from the menu is already named by its item
  const [only] = lines;
  const named = lines.length === 1 && only.item ? [{ ...only, item: undefined, name: '' }] : lines;
  const cakes = cakeTexts(named, items, language);
  return {
    lines: [...counts].map(([itemId, quantity]) => ({ itemId, quantity })),
    note: [...cakes, orderLines({ note }, language)].filter(Boolean).join('\n\n'),
  };
}

const isLine = (line: Line) =>
  typeof line?.id === 'string' &&
  typeof line.name === 'string' &&
  Number.isInteger(line.quantity) &&
  line.quantity > 0 &&
  line.quantity <= maxQuantity &&
  ['undefined', 'number'].includes(typeof line.priceCents) &&
  (line.cake === undefined || (!!line.cake && Object.values(line.cake).every((value) => typeof value === 'string')));

// The browser keeps the basket. Whatever is there may be old or changed by hand
export function readBasket(saved: string | null, firstDay: string): { lines: Line[]; delivery: Delivery } {
  try {
    const { lines, delivery } = JSON.parse(saved ?? '');
    const date = typeof delivery?.date === 'string' && delivery.date >= firstDay ? delivery.date : undefined;
    return {
      lines: Array.isArray(lines) ? lines.filter(isLine) : [],
      delivery: { date, receive: delivery?.receive === 'delivery' ? 'delivery' : 'pickup' },
    };
  } catch {
    return { lines: [], delivery: { receive: 'pickup' } };
  }
}

// Cakes go through the order form for their details. Everything else goes straight into the basket
export const needsForm = (item: Item) => item.category === 'CAKE';
