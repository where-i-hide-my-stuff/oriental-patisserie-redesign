// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { christmasTime } from './Christmas';
import { Clip } from './Clip';
import { LanguageProvider } from './language';

const play = vi.fn(async () => {});
// Browsers tell the page when a video stops
const pause = vi.fn(() => void fireEvent.pause(video()!));
const calm = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));
const video = () => document.querySelector('video');

function show() {
  render(
    <LanguageProvider>
      <Clip src="/video/test.mp4">
        <img src="/cake.webp" alt="A cake" />
      </Clip>
    </LanguageProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause);
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  calm(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  play.mockClear();
  pause.mockClear();
});

test('the picture is there first, then the video plays without sound and can be stopped', () => {
  show();
  expect(video()).toBeNull();
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByAltText('A cake')).toBeTruthy();
  expect(video()).toMatchObject({ muted: true, loop: true, playsInline: true });

  fireEvent.canPlayThrough(video()!);
  expect(play).toHaveBeenCalled();
  fireEvent.playing(video()!);
  fireEvent.click(screen.getByRole('button', { name: 'Stop the video' }));
  expect(pause).toHaveBeenCalled();
  play.mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Play the video' }));
  expect(play).toHaveBeenCalled();
});

test('with less motion or a data saver, the video only loads when asked', () => {
  calm(true);
  show();
  act(() => vi.advanceTimersByTime(20_000));
  expect(video()).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Play the video' }));
  expect(video()).toBeTruthy();
  cleanup();

  calm(false);
  vi.stubGlobal('navigator', { language: 'en', languages: ['en'], connection: { saveData: true } });
  show();
  act(() => vi.advanceTimersByTime(20_000));
  expect(video()).toBeNull();
});

test('a video that is not ready after 8 seconds is given up, and the picture stays', () => {
  show();
  act(() => vi.advanceTimersByTime(1000));
  expect(video()).toBeTruthy();
  act(() => vi.advanceTimersByTime(8000));
  expect(video()).toBeNull();
  expect(screen.getByAltText('A cake')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Play the video' })).toBeTruthy();
});

test('Christmas is on the home page from December 1 to January 6', () => {
  expect(christmasTime(new Date(2026, 10, 30))).toBe(false);
  expect(christmasTime(new Date(2026, 11, 1))).toBe(true);
  expect(christmasTime(new Date(2027, 0, 6, 23))).toBe(true);
  expect(christmasTime(new Date(2027, 0, 7))).toBe(false);
});
