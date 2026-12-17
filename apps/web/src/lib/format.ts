const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const changeFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', signDisplay: 'exceptZero' });
const percentFormat = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero', // "+1.50%", so colour isn't the only cue
});

/** 228.5 -> "$228.50" */
export function formatPrice(price: number): string {
  return priceFormat.format(price);
}

/** 1.2 -> "+$1.20" */
export function formatChange(change: number): string {
  return changeFormat.format(change);
}

/** The API sends 1.5 for 1.5%, but Intl expects 0.015. */
export function formatPercent(changePercent: number): string {
  return percentFormat.format(changePercent / 100);
}

/** Tailwind text colour for a change: gain, loss, or muted when flat. */
export function changeColour(change: number): string {
  if (change > 0) return 'text-gain';
  if (change < 0) return 'text-loss';
  return 'text-muted-foreground';
}
