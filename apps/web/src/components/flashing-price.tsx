import { cn } from 'cn';
import { flashClass, usePriceFlash } from '@/hooks/use-price-flash';
import { formatPrice } from '@/lib/format';

/** A price that briefly flashes green or red when it changes. */
export function FlashingPrice({ price, className }: { price: number; className?: string }) {
  const flash = usePriceFlash(price);
  return <p className={cn(className, flashClass(flash))}>{formatPrice(price)}</p>;
}
