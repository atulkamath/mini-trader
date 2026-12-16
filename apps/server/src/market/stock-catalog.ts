// The fixed set of stocks the mock market trades.
// `volatility` scales how far a price moves per tick: 1 is an average stock,
// TSLA swings ~3x harder, KO barely moves.

export interface CatalogEntry {
  symbol: string;
  name: string;
  /** Opening price when the server starts. */
  basePrice: number;
  volatility: number;
}

export const STOCK_CATALOG: readonly CatalogEntry[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', basePrice: 228.5, volatility: 1 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', basePrice: 415.2, volatility: 0.9 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', basePrice: 138.4, volatility: 2.2 },
  { symbol: 'TSLA', name: 'Tesla Inc.', basePrice: 245.6, volatility: 3 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', basePrice: 186.3, volatility: 1.3 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', basePrice: 165.8, volatility: 1.1 },
  { symbol: 'META', name: 'Meta Platforms Inc.', basePrice: 562.1, volatility: 1.6 },
  { symbol: 'KO', name: 'Coca-Cola Co.', basePrice: 62.4, volatility: 0.4 },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.', basePrice: 212.7, volatility: 0.8 },
  { symbol: 'V', name: 'Visa Inc.', basePrice: 281.9, volatility: 0.7 },
  { symbol: 'NFLX', name: 'Netflix Inc.', basePrice: 702.3, volatility: 1.7 },
  { symbol: 'DIS', name: 'Walt Disney Co.', basePrice: 96.5, volatility: 1 },
  { symbol: 'NKE', name: 'Nike Inc.', basePrice: 78.2, volatility: 1.2 },
  { symbol: 'AMD', name: 'Advanced Micro Devices Inc.', basePrice: 152.9, volatility: 2.4 },
  { symbol: 'ADBE', name: 'Adobe Inc.', basePrice: 498.6, volatility: 1.3 },
];
