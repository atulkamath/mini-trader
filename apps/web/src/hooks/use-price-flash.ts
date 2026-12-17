import { useEffect, useRef, useState } from 'react';

export type PriceFlash = 'up' | 'down' | null;

const FLASH_MS = 800;

/** Returns 'up' or 'down' for a moment after the price changes, so the UI can flash it green or red. */
export function usePriceFlash(price: number): PriceFlash {
  const previous = useRef(price);
  const [flash, setFlash] = useState<PriceFlash>(null);

  useEffect(() => {
    if (price === previous.current) return;
    setFlash(price > previous.current ? 'up' : 'down');
    previous.current = price;

    const timer = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [price]);

  return flash;
}

/** Background tint for a flashing price: on at once, then a fade out (no fade if reduced motion is on). */
export function flashClass(flash: PriceFlash): string {
  const base = 'rounded px-1 -mx-1';
  if (flash === 'up') return `${base} bg-gain/20`;
  if (flash === 'down') return `${base} bg-loss/20`;
  return `${base} bg-transparent transition-colors duration-700 motion-reduce:transition-none`;
}
