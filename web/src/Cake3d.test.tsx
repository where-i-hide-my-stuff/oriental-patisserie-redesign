// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Cake3d } from './Cake3d';
import { startCake } from './cakeScene';
import { LanguageProvider } from './language';

// The drawing itself needs a graphics card: these tests check when it runs and what it is told
vi.mock('./cakeScene', () => ({ startCake: vi.fn() }));
const scene = { show: vi.fn(), turn: vi.fn(), slice: vi.fn(), stop: vi.fn() };
const calm = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));

const cake = (name: string, color: 'sky' | 'cocoa' = 'cocoa') => (
  <LanguageProvider>
    <Cake3d name={name} color={color} label={`On the cake: ${name}`} boxed={false}>
      <svg data-testid="drawing" />
    </Cake3d>
  </LanguageProvider>
);
const drawn = () => screen.getByTestId('drawing').parentElement!;

beforeEach(() => {
  calm(false);
  vi.mocked(startCake).mockReset().mockResolvedValue(scene);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test('the 3D cake takes the place of the drawing and follows the name and color', async () => {
  const { rerender, unmount } = render(cake('Sara'));
  expect(drawn().className).not.toContain('invisible');
  const turn = await screen.findByRole('button', { name: 'Turn the cake' });
  expect(drawn().className).toContain('invisible');
  expect(scene.show).toHaveBeenLastCalledWith('Sara', 'cocoa');

  rerender(cake('Ali', 'sky'));
  expect(scene.show).toHaveBeenLastCalledWith('Ali', 'sky');
  expect(screen.getByRole('img', { name: 'On the cake: Ali' })).toBeTruthy();
  fireEvent.click(turn);
  expect(scene.turn).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Take a slice' }));
  expect(scene.slice).toHaveBeenLastCalledWith(true);
  fireEvent.click(screen.getByRole('button', { name: 'Put it back' }));
  expect(scene.slice).toHaveBeenLastCalledWith(false);
  unmount();
  expect(scene.stop).toHaveBeenCalled();
});

test('the drawing stays when 3D does not work, or stops working', async () => {
  vi.mocked(startCake).mockRejectedValueOnce(new Error('No WebGL'));
  render(cake('Sara'));
  await waitFor(() => expect(startCake).toHaveBeenCalled());
  await act(async () => {});
  expect(drawn().className).not.toContain('invisible');
  expect(screen.queryByRole('button')).toBeNull();
  cleanup();

  render(cake('Sara'));
  await screen.findByRole('button', { name: 'Turn the cake' });
  const lost = vi.mocked(startCake).mock.lastCall![0].onLost;
  act(() => lost());
  expect(drawn().className).not.toContain('invisible');
});

test('with less motion, only the drawing', async () => {
  calm(true);
  render(cake('Sara'));
  await act(async () => {});
  expect(startCake).not.toHaveBeenCalled();
});
