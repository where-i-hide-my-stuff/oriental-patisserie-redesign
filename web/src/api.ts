export type User = {
  email: string;
  role: 'ADMIN' | 'STAFF' | 'CUSTOMER';
  twoFactor: boolean;
  // An admin who must turn on two-factor login first. Until then the server treats them as a customer
  needsTwoFactor: boolean;
};

export const signedOut = 'signed-out';
// No answer came. The request may still have arrived
export const noAnswer = 'Server is not reachable. Check your connection and try again.';
const tooMany = 'ThrottlerException: Too Many Requests';

export async function api<T = unknown>(path: string, method = 'GET', body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch('/api/v1/' + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        // Emails from the server are in the language of the page, not of the browser
        'Accept-Language': globalThis.document?.documentElement.lang || 'en',
      },
      body: body && JSON.stringify(body),
      // Do not leave a button waiting forever on a bad connection
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error(noAnswer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // The session ran out: tell the app to show the sign-in screen
    if (res.status === 401 && path !== 'auth/login' && path !== 'auth/me') window.dispatchEvent(new Event(signedOut));
    if (data.message === tooMany) throw new Error('Too many tries. Wait a minute, then try again.');
    throw new Error([data.errors ?? data.message ?? 'Server is not reachable'].flat().join(', '));
  }
  // A web page instead of data: the website is online, but its server is not
  if (res.headers.get('content-type')?.includes('text/html')) throw new Error('Server is not reachable');
  return data as T;
}
