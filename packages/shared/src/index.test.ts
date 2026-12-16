import { describe, expect, it } from 'vitest';
import { ApiErrorSchema, RangeSchema, StockSchema, SymbolSchema } from './index';

describe('RangeSchema', () => {
  it('accepts exactly 1D, 1W, 1M and 1Y', () => {
    expect(RangeSchema.options).toEqual(['1D', '1W', '1M', '1Y']);
    for (const range of ['1D', '1W', '1M', '1Y']) {
      expect(RangeSchema.safeParse(range).success).toBe(true);
    }
  });

  it('rejects other ranges', () => {
    expect(RangeSchema.safeParse('5Y').success).toBe(false);
    expect(RangeSchema.safeParse('1d').success).toBe(false);
  });
});

describe('SymbolSchema', () => {
  it('accepts 1-5 uppercase letters', () => {
    expect(SymbolSchema.safeParse('AAPL').success).toBe(true);
    expect(SymbolSchema.safeParse('V').success).toBe(true);
  });

  it('rejects lowercase, too long, empty or non-letter symbols', () => {
    for (const bad of ['aapl', 'TOOLONG', '', 'BRK.B', 42]) {
      expect(SymbolSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('StockSchema', () => {
  it('parses a valid stock', () => {
    const stock = {
      symbol: 'AAPL',
      name: 'Apple',
      price: 190.12,
      change: 1.2,
      changePercent: 0.63,
      updatedAt: 1_700_000_000_000,
    };
    expect(StockSchema.parse(stock)).toEqual(stock);
  });
});

describe('ApiErrorSchema', () => {
  it('requires a code and a message', () => {
    expect(ApiErrorSchema.safeParse({ error: { code: 'NOT_FOUND', message: 'nope' } }).success).toBe(true);
    expect(ApiErrorSchema.safeParse({ error: { code: 'NOT_FOUND' } }).success).toBe(false);
  });
});
