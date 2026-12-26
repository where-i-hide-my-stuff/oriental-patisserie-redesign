import { afterEach, expect, test, vi } from 'vitest';
import { api, signedOut } from './api';

const reply = (status: number, body: object) =>
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

test('shows every input error', async () => {
  reply(400, { message: 'Invalid input', errors: ['a is wrong', 'b is wrong'] });
  await expect(api('items')).rejects.toThrow('a is wrong, b is wrong');
});

test('an expired session is announced, a wrong password is not', async () => {
  const page = new EventTarget();
  const heard = vi.fn();
  page.addEventListener(signedOut, heard);
  vi.stubGlobal('window', page);
  reply(401, { message: 'Unauthorized' });
  await expect(api('auth/login', 'POST', {})).rejects.toThrow();
  expect(heard).not.toHaveBeenCalled();
  await expect(api('orders')).rejects.toThrow();
  expect(heard).toHaveBeenCalledOnce();
});

test('a lost connection gives a clear message', async () => {
  vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('offline')));
  await expect(api('items')).rejects.toThrow('not reachable');
});

test('a web page instead of data is an error', async () => {
  const headers = { 'Content-Type': 'text/html; charset=utf-8' };
  vi.stubGlobal('fetch', async () => new Response('<!doctype html>', { headers }));
  await expect(api('items')).rejects.toThrow('Server is not reachable');
});

test('the server hears the language of the page, for emails', async () => {
  const fetched = vi.fn<(path: string, init: RequestInit) => Promise<Response>>(async () => new Response('{}'));
  vi.stubGlobal('fetch', fetched);
  vi.stubGlobal('document', { documentElement: { lang: 'ar' } });
  await api('orders');
  expect(fetched.mock.calls[0][1].headers).toMatchObject({ 'Accept-Language': 'ar' });
});

test('too many tries is said in plain words, everywhere', async () => {
  reply(429, { message: 'ThrottlerException: Too Many Requests' });
  await expect(api('contact', 'POST', {})).rejects.toThrow('Too many tries. Wait a minute, then try again.');
});
