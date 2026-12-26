// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { nameLines } from './art';
import { LanguageProvider } from './language';
import { Site } from './Site';
import { cakeMessage, whatsappLink, when } from './whatsapp';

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
  expect(cakeMessage({ name: ' Sara ', flavor: '  ', receive: 'pickup' }, 'en')).toBe(
    'Hello! I would like to order a cake.\nOn the cake: Sara\nPickup or delivery: Pickup',
  );
  expect(cakeMessage({ color: 'sky' }, 'ar')).toMatch(/اللون: أزرق سماوي$/);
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
  vi.stubGlobal('fetch', async () =>
    json({
      items: [
        menuItem(1, 'Cortina', 'CAKE', { nameAr: 'كورتينا', priceCents: 3500, photo: '/cortina.jpg' }),
        menuItem(2, 'Your own cake', 'CAKE', { priceCents: 0 }),
      ],
      hasMore: false,
    }),
  );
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
  fireEvent.click(screen.getByRole('link', { name: 'Contact' }));
  expect(screen.queryByLabelText('Your message')).toBeNull();
  expect(fetched).not.toHaveBeenCalled();
});
