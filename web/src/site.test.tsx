// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { nameLines } from './art';
import { whatsappOrder } from './basket';
import { LanguageProvider } from './language';
import { Site } from './Site';
import { whatsappLink, when } from './whatsapp';

const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
const menuItem = (id: number, name: string, category: string, more = {}) => ({
  id,
  name,
  nameAr: null,
  description: null,
  descriptionAr: null,
  category,
  priceCents: 250,
  version: 0,
  imageVersion: null,
  ...more,
});

function open(address: string) {
  history.replaceState(null, '', address);
  render(
    <LanguageProvider>
      <Site />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('scrollTo', () => {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('the message holds only what was filled in, in the right language', () => {
  const cake = (details: object) => [{ id: 'a', name: '', quantity: 1, cake: details }];
  expect(whatsappOrder(cake({ name: ' Sara ', flavor: '  ' }), { receive: 'pickup' }, null, 'en')).toBe(
    'Hello! I would like to order a cake.\nOn the cake: Sara\nPickup or delivery: Pickup',
  );
  expect(whatsappOrder(cake({ color: 'sky' }), {}, null, 'ar')).toMatch(/اللون: أزرق سماوي$/);
});

test('days are written out, and a half-typed day is left out', () => {
  expect(when('2030-01-05', 'en')).toBe('Saturday, January 5');
  expect(when('2030-01-05', 'ar')).toMatch(/السبت.*5/);
  expect(when('20', 'en')).toBe('');
});

test('names and line breaks survive the WhatsApp link', () => {
  const link = new URL(whatsappLink('A & B\nسارة #1'));
  expect(link.host).toBe('wa.me');
  expect(link.searchParams.get('text')).toBe('A & B\nسارة #1');
});

test('long names go on two lines', () => {
  expect(nameLines('Sara')).toEqual(['Sara']);
  expect(nameLines('Happy birthday Ali')).toEqual(['Happy', 'birthday Ali']);
  expect(nameLines('Konstantinopel')).toEqual(['Konstantinopel']);
});

test('the home page says what the shop makes and leads to the menu', async () => {
  vi.stubGlobal('fetch', async () =>
    json({ items: [menuItem(1, 'Croissant', 'CROISSANT'), menuItem(2, 'Rose cake', 'CAKE')], hasMore: false }),
  );
  open('/');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/^Birthday cakes, made.by.hand in.Tyre$/);
  fireEvent.click(screen.getByRole('link', { name: /^Croissants/ }));
  expect(await screen.findByRole('heading', { name: 'Croissant' })).toBeTruthy();
  expect(screen.queryByText('Rose cake')).toBeNull();
  expect(screen.getByText(/^Sample menu/)).toBeTruthy();
});

test('the button changes the design, keeps what was typed, and remembers the choice', async () => {
  vi.stubGlobal('fetch', async () =>
    json({ items: [menuItem(1, 'Cortina', 'CAKE', { nameAr: 'كورتينا' })], hasMore: false }),
  );
  open('/');
  const design = () => document.documentElement.dataset.design;
  expect(design()).toBe('chocolate');
  const words = () => screen.getByLabelText<HTMLInputElement>('What should we write on it?');
  fireEvent.change(words(), { target: { value: 'Sara' } });
  fireEvent.click(screen.getByRole('button', { name: 'Gift box' }));
  expect(design()).toBe('box');
  expect(screen.getByRole('button', { name: 'Gift box' }).getAttribute('aria-pressed')).toBe('true');
  expect(words().value).toBe('Sara');
  // The cakes and their links are the same in both designs
  expect((await screen.findByRole('link', { name: /Cortina/ })).getAttribute('href')).toBe('/order?cake=Cortina');
  cleanup();
  expect(design()).toBeUndefined();
  open('/menu');
  expect(design()).toBe('box');
  cleanup();
  open('/?design=chocolate');
  expect(design()).toBe('chocolate');
  expect(await screen.findByRole('link', { name: /Cortina/ })).toBeTruthy();
});

test('the name typed on the home page is on the drawn cake and goes along to the order', () => {
  open('/');
  fireEvent.change(screen.getByLabelText('What should we write on it?'), { target: { value: 'Sara & Ali' } });
  expect(screen.getByRole('img', { name: /Sara & Ali/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Order this cake' }));
  expect(screen.getByLabelText<HTMLInputElement>('Writing on the cake (optional)').value).toBe('Sara & Ali');
});

test('the writing is on the cake and the order goes to WhatsApp', () => {
  open('/order');
  expect(screen.getByRole('link', { name: 'Order a cake' }).getAttribute('aria-current')).toBe('page');
  for (const [label, value] of [
    ['Writing on the cake (optional)', 'Haidar'],
    ['For how many people?', '12'],
    ['For which day?', '2030-01-05'],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  expect(screen.getByRole('img', { name: /Haidar/ })).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Pistachio'));
  const opened = vi.fn();
  vi.stubGlobal('open', opened);
  fireEvent.click(screen.getByRole('button', { name: 'Send my order on WhatsApp' }));
  const text = new URL(opened.mock.calls[0][0]).searchParams.get('text');
  expect(text).toMatch(/On the cake: Haidar\nColor: Pistachio\nPeople: 12\nNeeded: Saturday, January 5\n/);
});

test('a cake picked on the menu is shown on the order page, and only its own details are sent', async () => {
  shop({
    items: [
      menuItem(1, 'Cortina', 'CAKE', { nameAr: 'كورتينا', priceCents: 3500, photo: '/cortina.jpg' }),
      menuItem(2, 'Your own cake', 'CAKE', { priceCents: 0 }),
    ],
  });
  open('/menu');
  fireEvent.click(await screen.findByRole('link', { name: /Order this cake: Cortina/ }));
  expect(await screen.findByRole('heading', { name: 'Cortina' })).toBeTruthy();
  expect(screen.getByText('$35.00')).toBeTruthy();
  expect(document.querySelector('.order-cake img')?.getAttribute('src')).toBe('/cortina.jpg');
  // The drawing and its color are for cakes made to order
  expect(screen.queryByRole('img', { name: /Writing on the cake/ })).toBeNull();
  expect(screen.queryByLabelText('Raspberry')).toBeNull();

  const opened = vi.fn();
  vi.stubGlobal('open', opened);
  fireEvent.change(screen.getByLabelText('For how many people?'), { target: { value: '8' } });
  fireEvent.change(screen.getByLabelText('For which day?'), { target: { value: '2030-01-05' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send my order on WhatsApp' }));
  const text = new URL(opened.mock.calls[0][0]).searchParams.get('text');
  expect(text).toMatch(/Cake: Cortina\nPeople: 8\n/);
  expect(text).not.toMatch(/Color/);

  // The name follows the language
  fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
  expect(screen.getByRole('heading', { name: 'كورتينا' })).toBeTruthy();
});

test('a cake made to order keeps the drawing and the colors', async () => {
  vi.stubGlobal('fetch', async () =>
    json({ items: [menuItem(2, 'Your own cake', 'CAKE', { priceCents: 0 })], hasMore: false }),
  );
  open('/order?cake=Your%20own%20cake');
  expect(await screen.findByLabelText('Raspberry')).toBeTruthy();
  expect(screen.getByRole('img', { name: /Writing on the cake/ })).toBeTruthy();
  expect(screen.getByText('Your own cake')).toBeTruthy();
});

test('the menu is grouped, can be filtered, and speaks Arabic', async () => {
  vi.stubGlobal('fetch', async () =>
    json({
      items: [
        menuItem(1, 'Butter croissant', 'CROISSANT', { nameAr: 'كرواسون بالزبدة' }),
        menuItem(2, 'Custom cake', 'CAKE', { priceCents: 0 }),
      ],
      hasMore: false,
    }),
  );
  open('/menu?group=PETIT_FOUR');
  // Nothing in that group: everything is shown
  expect(await screen.findByText('$2.50')).toBeTruthy();
  expect(screen.getByText('Price on request')).toBeTruthy();
  expect(screen.getByRole('link', { name: /Order this cake: Custom cake/ }).getAttribute('href')).toBe(
    '/order?cake=Custom%20cake',
  );
  fireEvent.click(screen.getByRole('radio', { name: 'Croissants' }));
  expect(screen.queryByText('Custom cake')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
  expect(screen.getByRole('heading', { name: 'كرواسون بالزبدة' })).toBeTruthy();
  expect(document.documentElement.dir).toBe('rtl');
  expect(screen.getByText('$2.50')).toBeTruthy();
});

test('a menu that fails to load can be tried again, and an empty one says what to do', async () => {
  let works = false;
  vi.stubGlobal('fetch', async () => (works ? json({ items: [], hasMore: false }) : json({ message: 'Down' }, 500)));
  open('/menu');
  expect((await screen.findByRole('alert')).textContent).toMatch(/Down/);
  works = true;
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('link', { name: 'Ask on WhatsApp' })).toBeTruthy();
});

test('the contact form says Sent only after the server has the message', async () => {
  let works = false;
  const bodies: string[] = [];
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    bodies.push(String(init.body));
    return works ? json({ ok: true }) : json({ message: 'Too many requests' }, 429);
  });
  open('/about');
  for (const [label, value] of [
    ['Your name', 'Ali'],
    ['Your email', 'ali@example.com'],
    ['Your message', 'Do you deliver?'],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Send my message' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/Too many/);
  expect(screen.queryByRole('button', { name: 'Sent' })).toBeNull();
  works = true;
  fireEvent.click(await screen.findByRole('button', { name: 'Send my message' }));
  expect(await screen.findByRole('button', { name: 'Sent' })).toBeTruthy();
  expect(JSON.parse(bodies[1])).toEqual({
    name: 'Ali',
    email: 'ali@example.com',
    message: 'Do you deliver?',
    website: '',
  });
});

// A small server with accounts. Remembers what was sent
function shop({ signedIn = false, items = [] as object[], orders = [] as object[], role = 'CUSTOMER' } = {}) {
  const state = { signedIn, code: false, sent: [] as { path: string; body: Record<string, unknown> }[], fail: '' };
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = url.replace('/api/v1/', '');
    const body = init?.body && JSON.parse(String(init.body));
    if (init?.method !== 'GET') state.sent.push({ path: `${init?.method} ${path}`, body });
    if (path === 'auth/me')
      return state.signedIn ? json({ email: 'sara@example.com', role }) : json({ message: 'Unauthorized' }, 401);
    if (state.fail) return json({ message: state.fail }, 400);
    if (path === 'auth/login') {
      if (state.code && !body.code)
        return json({ message: 'Enter a new 6-digit code from your authenticator app' }, 401);
      state.signedIn = true;
    }
    if (path === 'auth/logout') state.signedIn = false;
    if (path.startsWith('items')) return json({ items, hasMore: false });
    if (path.startsWith('orders?')) return json({ items: orders, hasMore: false });
    if (path === 'orders') return json({ id: 7 });
    return json({ ok: true });
  });
  return state;
}
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test('a customer signs in on the way to an order and places it', async () => {
  const server = shop({ items: [menuItem(1, 'Cortina', 'CAKE', { priceCents: 3500 })] });
  server.code = true;
  open('/order?cake=Cortina');
  // Without an account WhatsApp is the way, as before
  expect(screen.getByRole('button', { name: 'Send my order on WhatsApp' })).toBeTruthy();
  fireEvent.click(await screen.findByRole('link', { name: 'Sign in first' }));
  type('Email', 'sara@example.com');
  type('Password', 'password123');
  const send = () => fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  send();
  // Asked only from people who use two-factor login
  await screen.findByLabelText('Code from your authenticator app');
  expect(screen.queryByRole('alert')).toBeNull();
  type('Code from your authenticator app', '123456');
  send();

  fireEvent.click(await screen.findByLabelText('Delivery, if possible'));
  type('Writing on the cake (optional)', 'Haidar');
  type('For how many people?', '12');
  type('For which day?', '2030-01-05');
  // Once the menu is there, so the shop knows which cake it is
  await screen.findByLabelText('Your name');
  type('Your name', 'Sara');
  type('Phone number', '70 123 456');
  type('Where should we bring it?', 'Main street 1');
  server.fail = 'Enter a valid phone number';
  fireEvent.click(screen.getByRole('button', { name: 'Order now' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Enter a valid phone number');
  server.fail = '';
  fireEvent.click(await screen.findByRole('button', { name: 'Order now' }));
  expect(await screen.findByRole('heading', { name: 'Order #7 is with the shop' })).toBeTruthy();
  const [first, second] = server.sent.filter(({ path }) => path === 'POST orders').map(({ body }) => body);
  expect(second).toEqual({
    requestId: expect.any(String),
    lines: [{ itemId: 1, quantity: 1 }],
    paymentMethod: 'CASH',
    receive: 'DELIVERY',
    neededOn: '2030-01-05',
    customerName: 'Sara',
    phone: '70 123 456',
    address: 'Main street 1',
    note: 'On the cake: Haidar\nPeople: 12',
  });
  // Trying again without a change is the same order, so it cannot arrive twice
  expect(first.requestId).toBe(second.requestId);
  const tell = screen.getByRole('link', { name: 'Tell us on WhatsApp' }).getAttribute('href')!;
  expect(new URL(tell).searchParams.get('text')).toMatch(/order #7\.\nCake: Cortina\nOn the cake: Haidar/);
});

const shopItems = [
  menuItem(1, 'Cortina', 'CAKE', { nameAr: 'كورتينا', priceCents: 3500 }),
  menuItem(2, 'Your own cake', 'CAKE', { priceCents: 0 }),
  menuItem(4, 'Croissant', 'CROISSANT', { nameAr: 'كرواسون', priceCents: 200 }),
];
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

test('several things go into the basket and out in one WhatsApp message', async () => {
  shop({ items: shopItems });
  const opened = vi.fn();
  vi.stubGlobal('open', opened);
  open('/menu');
  fireEvent.click(await screen.findByRole('button', { name: 'Add to basket: Croissant' }));
  press('One more: Croissant');
  type('How many: Croissant', '12');
  // Half typed is not zero
  type('How many: Croissant', '');
  expect(screen.getByRole('link', { name: 'See my basket 12 items, $24.00' })).toBeTruthy();

  // With something in the basket a cake goes there too, and the day is asked once
  fireEvent.click(screen.getByRole('link', { name: 'Order this cake: Cortina' }));
  expect(screen.queryByLabelText('For which day?')).toBeNull();
  await screen.findByRole('heading', { name: 'Cortina' });
  type('Writing on the cake (optional)', 'Haidar');
  type('For how many people?', '8');
  press('Add to basket');
  expect(await screen.findByRole('heading', { level: 1, name: 'Your basket' })).toBeTruthy();
  expect(await screen.findByText('$59.00')).toBeTruthy();
  expect(screen.queryByRole('link', { name: /See my basket/ })).toBeNull();

  // Still there after closing the page
  cleanup();
  open('/basket');
  fireEvent.click(await screen.findByRole('link', { name: 'Change: Cortina' }));
  await screen.findByRole('heading', { name: 'Cortina' });
  expect(screen.getByLabelText<HTMLInputElement>('For how many people?').value).toBe('8');
  type('Writing on the cake (optional)', 'Hadi');
  press('Save the changes');
  await screen.findByText('$59.00');

  type('For which day?', '2030-01-05');
  type('Anything else? (optional)', 'Call me first');
  press('Send my order on WhatsApp');
  const text = () => new URL(opened.mock.lastCall![0]).searchParams.get('text');
  expect(text()).toBe(
    'Hello! I would like to order:\n\nCake: Cortina\nOn the cake: Hadi\nPeople: 8\n\n12 × Croissant\n\n' +
      'Needed: Saturday, January 5\nPickup or delivery: Pickup\nNote: Call me first',
  );
  press('العربية');
  fireEvent.click(screen.getByRole('button', { name: 'أرسل طلبي عبر واتساب' }));
  expect(text()).toMatch(/الكيك: كورتينا[^]*12 × كرواسون/);
  press('English');

  // The website cannot know whether the message was sent
  press('Empty the basket');
  expect(screen.getByText(/^It is empty again/)).toBeTruthy();
});

test('a basket is ordered on the website, with cakes of one kind counted together', async () => {
  const server = shop({ signedIn: true, items: shopItems });
  open('/order');
  for (const name of ['Sara', 'Ali']) {
    // The first cake could also be ordered alone, so it asks for the day
    if (name === 'Sara') type('For which day?', '2030-01-05');
    type('Writing on the cake (optional)', name);
    type('For how many people?', '10');
    press(/^Add to basket/);
    await screen.findByRole('heading', { level: 1, name: 'Your basket' });
    fireEvent.click(screen.getByRole('link', { name: 'Order a cake' }));
  }
  fireEvent.click(screen.getByRole('link', { name: 'Menu' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Add to basket: Croissant' }));
  fireEvent.click(screen.getByRole('link', { name: /See my basket/ }));
  // The day from the first cake is remembered
  expect(screen.getByLabelText<HTMLInputElement>('For which day?').value).toBe('2030-01-05');
  expect(await screen.findByText('Without what has a price on request.')).toBeTruthy();
  type('Your name', 'Sara');
  type('Phone number', '70 123 456');
  server.fail = 'Down';
  press('Order now');
  await screen.findByRole('alert');
  server.fail = '';
  fireEvent.click(await screen.findByRole('button', { name: 'Order now' }));
  await screen.findByRole('heading', { name: 'Order #7 is with the shop' });
  const [first, second] = server.sent.filter(({ path }) => path === 'POST orders').map(({ body }) => body);
  expect(second.lines).toEqual([
    { itemId: 2, quantity: 2 },
    { itemId: 4, quantity: 1 },
  ]);
  const cake = (name: string) => `Cake: made to order\nOn the cake: ${name}\nColor: Raspberry\nPeople: 10`;
  expect(second.note).toBe(`${cake('Sara')}\n\n${cake('Ali')}`);
  expect(first.requestId).toBe(second.requestId);
  cleanup();
  open('/basket');
  expect(screen.getByText(/^It is empty\./)).toBeTruthy();
});

test('an old or broken basket does no harm', async () => {
  const line = (id: string, item: number, name: string, more = {}) => ({ id, item, name, quantity: 2, ...more });
  const save = (basket: unknown) => localStorage.setItem('basket', JSON.stringify(basket));
  shop({ items: shopItems });
  const opened = vi.fn();
  vi.stubGlobal('open', opened);
  save({
    // Item 1 is something else by now, and 9 is gone
    lines: [
      line('a', 1, 'Eclair'),
      line('b', 9, 'Muffin'),
      line('c', 4, 'Croissant', { priceCents: 150 }),
      null,
      { id: 'd' },
    ],
    delivery: { date: '2020-01-01', receive: 'balloon' },
  });
  open('/basket');
  expect((await screen.findAllByText(/^No longer on the menu/)).length).toBe(2);
  expect(screen.getByText('The price changed from $1.50 to $2.00 each.')).toBeTruthy();
  // A day in the past is forgotten
  expect(screen.getByLabelText<HTMLInputElement>('For which day?').value).toBe('');
  type('For which day?', '2030-01-05');
  press('Send my order on WhatsApp');
  const text = new URL(opened.mock.lastCall![0]).searchParams.get('text');
  expect(text).toMatch(/2 × Croissant/);
  expect(text).not.toMatch(/Eclair|Muffin/);
  press('Remove: Eclair');
  expect(screen.queryByText('Eclair')).toBeNull();
  cleanup();
  for (const broken of [null, 5, { lines: 'x' }, []]) {
    save(broken);
    open('/basket');
    expect(screen.getByText(/^It is empty/)).toBeTruthy();
    cleanup();
  }
});

test('a cake leaves the basket only after a question, and there is a limit', async () => {
  shop({ items: shopItems });
  const cake = (id: number) => ({ id: `c${id}`, item: 1, name: 'Cortina', quantity: 1, cake: { people: '8' } });
  localStorage.setItem('basket', JSON.stringify({ lines: [1, 2, 3, 4, 5].map(cake), delivery: {} }));
  open('/order?cake=Cortina');
  expect(screen.getByText(/already has 5 cakes/)).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Add to basket' }).disabled).toBe(true);
  fireEvent.click(screen.getByRole('link', { name: 'Back to the basket' }));
  const ask = vi.fn(() => false);
  vi.stubGlobal('confirm', ask);
  const removes = () => screen.getAllByRole('button', { name: 'Remove: Cortina' });
  fireEvent.click(removes()[0]);
  expect(removes().length).toBe(5);
  ask.mockReturnValue(true);
  fireEvent.click(removes()[0]);
  expect(removes().length).toBe(4);
});

test('a customer sees their orders, can cancel a new one, and signs out', async () => {
  const line = { id: 1, name: 'Your own cake', quantity: 1, priceCents: 0 };
  const row = { lines: [line], totalCents: 0, receive: 'PICKUP', neededOn: '2030-01-05T00:00:00.000Z' };
  const server = shop({
    signedIn: true,
    orders: [
      { id: 5, status: 'NEW', ...row },
      { id: 4, status: 'PAID', ...row },
    ],
  });
  vi.stubGlobal('confirm', () => true);
  open('/account');
  expect(await screen.findByText('Waiting for the shop')).toBeTruthy();
  expect(screen.getAllByText('Saturday, January 5, Pickup').length).toBe(2);
  expect(screen.getAllByText('Price on request').length).toBe(2);
  expect(screen.getAllByRole('button', { name: /Cancel this order/ }).length).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel this order: #5' }));
  await vi.waitFor(() => expect(server.sent[0]?.path).toBe('POST orders/5/cancel'));
  expect(screen.queryByRole('link', { name: 'Go to the staff page' })).toBeNull();
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy();
});

test('making an account, a forgotten password, and errors in Arabic', async () => {
  const server = shop();
  open('/account?next=//evil.example');
  fireEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
  type('Email', 'new@example.com');
  type('Password', 'password123');
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  expect(await screen.findByText(/^Almost done/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'I forgot my password' }));
  expect(screen.queryByLabelText('Password')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Send me a link' }));
  expect(await screen.findByText(/we sent it a link/)).toBeTruthy();
  expect(server.sent.map(({ path }) => path)).toEqual(['POST auth/register', 'POST auth/forgot']);

  fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
  type('كلمة المرور', 'password123');
  server.fail = 'Incorrect email or password';
  const send = () => fireEvent.click(document.querySelector('.sign-in form .button')!);
  send();
  expect((await screen.findByRole('alert')).textContent).toBe('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
  // A link cannot send people to another website after signing in
  server.fail = '';
  send();
  await screen.findByRole('heading', { name: 'طلباتك' });
  expect(location.pathname).toBe('/account');
});

test('a link from an email opens its own page and works once', async () => {
  const server = shop();
  open('/#reset=abc-123');
  expect(screen.getByRole('heading', { name: 'Choose a new password' })).toBeTruthy();
  type('New password', 'password123');
  fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
  expect(await screen.findByText('Your password is changed.')).toBeTruthy();
  expect(server.sent[0].body).toEqual({ token: 'abc-123', newPassword: 'password123' });
  expect(location.hash).toBe('');
  expect(screen.getAllByRole('link', { name: 'Sign in' }).at(-1)?.getAttribute('href')).toBe('/account');
});

test('unconfirmed facts are marked, and a wrong address has a way home', () => {
  open('/about');
  expect(screen.getByText('To confirm: Phone')).toBeTruthy();
  cleanup();
  open('/constructor');
  expect(screen.getByRole('link', { name: 'Go to the home page' })).toBeTruthy();
});

test('the static version shows the menu without a server, and no form or staff link', async () => {
  vi.stubEnv('MODE', 'static');
  const fetched = vi.fn();
  vi.stubGlobal('fetch', fetched);
  open('/menu');
  expect(await screen.findByRole('heading', { name: 'Cortina' })).toBeTruthy();
  expect(document.querySelectorAll('.menu img').length).toBe(7);
  expect(screen.queryByRole('link', { name: 'Staff sign-in' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Add to basket: Croissant' }));
  fireEvent.click(screen.getByRole('link', { name: /See my basket/ }));
  expect(await screen.findByRole('button', { name: 'Send my order on WhatsApp' })).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Contact' }));
  expect(screen.queryByLabelText('Your message')).toBeNull();
  expect(fetched).not.toHaveBeenCalled();
});
