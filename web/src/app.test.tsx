// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Account } from './Account';
import { Activity } from './Activity';
import { Items } from './Items';
import { Orders } from './Orders';
import { Staff } from './Staff';
import { Users } from './Users';
import { chatLink, dayFromNow } from './whatsapp';

const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
const item = (id: number, name: string) => ({
  id,
  name,
  nameAr: null,
  description: null,
  descriptionAr: null,
  category: 'CAKE',
  priceCents: 100,
  version: 0,
  imageVersion: null,
});

// Two pages of items, one item on each
const twoPages = async (url: string) => {
  const second = url.includes('page=2');
  return json({ items: [second ? item(2, 'Second') : item(1, 'First')], hasMore: !second });
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('the item list can reach the next page', async () => {
  vi.stubGlobal('fetch', twoPages);
  render(<Items />);
  await screen.findByText(/First/);
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByText(/Second/)).toBeTruthy();
});

// Answers from a list of 'METHOD path' replies and remembers what was sent
function serve(replies: Record<string, object>) {
  const sent: { route: string; body?: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const route = `${init?.method ?? 'GET'} ${url.replace('/api/v1/', '')}`;
    sent.push({ route, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    return json(replies[route] ?? { items: [], hasMore: false });
  });
  return sent;
}
const changes = (sent: { route: string }[]) => sent.filter(({ route }) => !route.startsWith('GET'));

test('a slow answer for an earlier page does not replace the current page', async () => {
  let releaseSecond = () => {};
  vi.stubGlobal('fetch', async (url: string) => {
    const page = Number(url.match(/page=(\d)/)![1]);
    if (page === 2) await new Promise<void>((resolve) => (releaseSecond = resolve));
    return json({ items: [item(page, `Item of page ${page}`)], hasMore: page < 3 });
  });
  render(<Items />);
  await screen.findByText(/page 1/);
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText(/page 3/);
  releaseSecond();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(screen.getByText(/page 3/)).toBeTruthy();
});

test('edit moves to the form, and cancel leaves it', async () => {
  vi.stubGlobal('scrollTo', () => {});
  serve({ 'GET items?page=1': { items: [item(1, 'Lamp')], hasMore: false } });
  render(<Items />);
  const edit = await screen.findByRole('button', { name: 'Edit Lamp' });
  expect(screen.getByText(/\$1\.00/)).toBeTruthy();
  fireEvent.click(edit);
  const name = screen.getByRole<HTMLInputElement>('textbox', { name: 'Name in English' });
  expect(name.value).toBe('Lamp');
  expect(document.activeElement).toBe(name);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('button', { name: 'Add item' })).toBeTruthy();
  expect(document.activeElement).toBe(edit);
});

const order = (id: number, more = {}) => ({
  id,
  status: 'NEW',
  totalCents: 3500,
  lines: [{ id, name: 'Cortina', quantity: 1, priceCents: 3500 }],
  receive: 'PICKUP',
  neededOn: null,
  customerName: 'Anna',
  phone: '70 123 456',
  address: null,
  note: null,
  ...more,
});
const toMake = `GET orders?from=${dayFromNow(0)}&page=1`;

test('changing people and orders asks first', async () => {
  const user = { id: 2, email: 'b@example.com', role: 'STAFF', disabled: false };
  const sent = serve({
    'GET users?page=1': { items: [user], hasMore: false },
    [toMake]: { items: [order(3, { status: 'PAID' })], hasMore: false },
  });
  const ask = vi.fn(() => false);
  vi.stubGlobal('confirm', ask);
  render(<Users myEmail="a@example.com" />);
  render(<Orders />);
  fireEvent.click(await screen.findByRole('button', { name: 'Block b@example.com' }));
  fireEvent.change(screen.getByRole('combobox', { name: /Role of/ }), { target: { value: 'ADMIN' } });
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel order' }));
  expect(ask).toHaveBeenCalledTimes(3);
  expect(changes(sent)).toEqual([]);
  ask.mockReturnValue(true);
  fireEvent.click(screen.getByRole('button', { name: 'Block b@example.com' }));
  await vi.waitFor(() => expect(changes(sent)).toEqual([{ route: 'PATCH users/2', body: { disabled: true } }]));
});

test('orders to make are under their day, with who to call', async () => {
  const on = (days: number) => ({ neededOn: `${dayFromNow(days)}T00:00:00.000Z` });
  const custom = { lines: [{ id: 9, name: 'Your own cake', quantity: 1, priceCents: 0 }], totalCents: 0 };
  serve({
    [toMake]: {
      items: [
        order(1, on(-2)),
        order(2, on(0)),
        order(3, { ...on(0), ...custom, note: 'On the cake: Sara' }),
        order(4),
      ],
      hasMore: false,
    },
    'GET orders?page=1': { items: [order(8, { status: 'CANCELLED' })], hasMore: false },
  });
  render(<Orders />);
  await screen.findByText('On the cake: Sara');
  const days = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
  expect(days[0]).toMatch(/^Late: /);
  expect(days[1]).toMatch(/^Today, /);
  expect(days.slice(2)).toEqual(['No day given']);
  // Never shown as $0.00
  expect(screen.getByText('Price on request')).toBeTruthy();
  expect(screen.getAllByRole('link', { name: 'WhatsApp' })[0].getAttribute('href')).toMatch(/wa\.me\/96170123456\?/);
  fireEvent.click(screen.getByRole('button', { name: 'All orders' }));
  expect(await screen.findByText('Cancelled')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();
});

test('phone numbers become WhatsApp links, with or without a country code', () => {
  const number = (phone: string) => new URL(chatLink(phone, 'Hi')).pathname.slice(1);
  expect(number('70 123 456')).toBe('96170123456');
  expect(number('03 123 456')).toBe('9613123456');
  expect(number('+961 (70) 123-456')).toBe('96170123456');
  expect(number('00961 3 123456')).toBe('9613123456');
  expect(number('961 70 123 456')).toBe('96170123456');
  expect(number('+33 6 12 34 56 78')).toBe('33612345678');
});

test('an item whose picture failed is not added twice', async () => {
  let works = false;
  const sent: string[] = [];
  vi.stubGlobal('createImageBitmap', async () => ({ width: 10, height: 10, close: () => {} }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: () => {},
    drawImage: () => {},
  } as unknown as null);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,abc');
  vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method !== 'GET') sent.push(`${init?.method} ${url.replace('/api/v1/', '')}`);
    if (url.endsWith('/image')) return works ? json({ ok: true }) : json({ message: 'Too large' }, 400);
    if (init?.method === 'GET') return json({ items: [], hasMore: false });
    return json({ ...item(5, 'Tart'), version: sent.length });
  });
  render(<Items />);
  fireEvent.click(await screen.findByRole('button', { name: 'Add item' }));
  fireEvent.change(screen.getByLabelText('Name in English'), { target: { value: 'Tart' } });
  fireEvent.change(screen.getByLabelText('Price in USD'), { target: { value: '4.5' } });
  fireEvent.change(screen.getByLabelText('Add a picture'), { target: { files: [new File(['x'], 'tart.jpg')] } });
  expect((await screen.findByRole('img', { name: 'Picture of this item' })).getAttribute('src')).toMatch(/abc$/);
  fireEvent.click(screen.getByRole('button', { name: 'Add to the menu' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Too large');
  works = true;
  fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
  await vi.waitFor(() => expect(screen.queryByLabelText('Name in English')).toBeNull());
  expect(sent).toEqual(['POST items', 'PUT items/5/image', 'PATCH items/5', 'PUT items/5/image']);
  vi.restoreAllMocks();
});

test('a new admin turns on two-factor login first, and sees the backup codes', async () => {
  let on = false;
  location.hash = '';
  vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('/auth/me'))
      return json({ email: 'a@example.com', role: 'ADMIN', twoFactor: on, needsTwoFactor: !on });
    if (url.endsWith('/2fa/setup')) return json({ secret: 'KEY' });
    if (url.endsWith('/2fa/enable')) {
      on = true;
      return json({ codes: ['code-one', 'code-two'] });
    }
    return json({ items: [], hasMore: false });
  });
  render(<Staff />);
  await screen.findByText('One step left.');
  expect(screen.queryByRole('link', { name: 'Orders' })).toBeNull();
  fireEvent.change(screen.getAllByLabelText('Your password')[0], { target: { value: 'password123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get a key' }));
  fireEvent.change(await screen.findByLabelText('6-digit code from the app'), { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Turn on' }));
  expect(await screen.findByRole('link', { name: 'Orders' })).toBeTruthy();
  expect(screen.getByText(/code-one/)).toBeTruthy();
});

test('the activity list says in words who did what', async () => {
  const entry = (id: number, action: string, actorEmail: string | null = 'a@example.com') => ({
    id,
    action,
    actorId: 4,
    actorEmail,
    targetId: 12,
    createdAt: '2026-01-02T10:00:00.000Z',
  });
  serve({
    'GET users/audit?page=1': {
      items: [
        entry(4, 'item.deleted'),
        entry(3, 'user.changed role=STAFF disabled=true'),
        entry(2, 'something.new', null),
      ],
      hasMore: true,
    },
    'GET users/audit?page=2': { items: [entry(1, 'login')], hasMore: false },
  });
  render(<Activity />);
  const row = async (text: RegExp) => (await screen.findByText(text)).textContent;
  expect(await row(/menu item/)).toBe('a@example.com deleted menu item #12');
  expect(await row(/changed person/)).toBe('a@example.com changed person #12: staff, blocked');
  expect(await row(/something/)).toBe('Person #4 something.new #12');
  fireEvent.click(screen.getByRole('button', { name: 'Older' }));
  expect(await row(/signed in/)).toBe('a@example.com signed in');
});

test('two-factor login can be turned off', async () => {
  const sent = serve({ 'POST auth/2fa/disable': { ok: true } });
  vi.stubGlobal('confirm', () => true);
  const changed = vi.fn(async () => {});
  render(<Account email="a@example.com" twoFactor onTwoFactorChange={changed} />);
  expect(screen.queryByRole('button', { name: 'Get a key' })).toBeNull();
  const form = screen.getByRole('button', { name: 'Turn off' }).closest('form')!;
  fireEvent.change(form.querySelector('[name=password]')!, { target: { value: 'secret-1' } });
  fireEvent.change(form.querySelector('[name=code]')!, { target: { value: '123456' } });
  fireEvent.submit(form);
  await vi.waitFor(() => expect(changed).toHaveBeenCalled());
  expect(changes(sent)).toEqual([{ route: 'POST auth/2fa/disable', body: { password: 'secret-1', code: '123456' } }]);
});

// Last: it starts the whole app, which stays on the page
test('staff sign in at /staff, and a failed sign out keeps you signed in and says so', async () => {
  let signedIn = false;
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('auth/login')) signedIn = true;
    if (!signedIn && url.endsWith('auth/me')) return json({ message: 'Unauthorized' }, 401);
    if (url.endsWith('auth/logout')) throw new TypeError('offline');
    if (url.endsWith('auth/me')) return json({ email: 'a@example.com', role: 'STAFF' });
    if (url.includes('items')) return json({ items: [item(1, 'Lamp')], hasMore: false });
    return json({ items: [], hasMore: false });
  });
  history.replaceState(null, '', '/staff');
  document.body.innerHTML = '<div id="root"></div>';
  await import('./main');
  await screen.findByRole('heading', { name: 'Staff sign-in' });
  expect(screen.queryByText(/Lamp/)).toBeNull();
  for (const [label, value] of [
    ['Email', 'a@example.com'],
    ['Password', 'password12345'],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  // Staff see their three parts, not the people and the activity
  expect(await screen.findByRole('heading', { level: 1, name: 'Orders' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'People' })).toBeNull();
  location.hash = 'menu';
  window.dispatchEvent(new Event('hashchange'));
  expect(await screen.findByRole('button', { name: 'Edit Lamp' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/still signed in/);
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
});
