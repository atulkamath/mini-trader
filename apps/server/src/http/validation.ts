import { RangeSchema, SymbolSchema } from '@mini-trader/shared';
import { z } from 'zod';

// Schemas for URL params and query strings. Parsing an object (not a bare value)
// puts the field name in error messages, e.g. "range: Invalid option...".

/** `/stocks/aapl` works too: the symbol is uppercased before it is checked. */
export const SymbolParamsSchema = z.object({
  symbol: z.string().toUpperCase().pipe(SymbolSchema),
});

export const HistoryQuerySchema = z.object({
  range: RangeSchema.default('1D'),
});
