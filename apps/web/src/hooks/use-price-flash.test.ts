import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { usePriceFlash } from './use-price-flash';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('flashes up or down when the price changes, then clears', () => {
  const { result, rerender } = renderHook(({ price }) => usePriceFlash(price), { initialProps: { price: 100 } });
  expect(result.current).toBeNull(); // no flash on first render

  rerender({ price: 101 });
  expect(result.current).toBe('up');

  act(() => vi.advanceTimersByTime(800));
  expect(result.current).toBeNull();

  rerender({ price: 99 });
  expect(result.current).toBe('down');
});
