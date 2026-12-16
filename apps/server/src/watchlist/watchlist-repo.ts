/**
 * Storage for the watchlist. Methods are async even though the in-memory version
 * doesn't need it, so a database-backed version can implement the same interface.
 * There is a single demo user; a real version would take a userId on each method.
 */
export interface WatchlistRepo {
  list(): Promise<string[]>;
  /** Adding a symbol that is already there does nothing. */
  add(symbol: string): Promise<void>;
  /** Removing a symbol that isn't there does nothing. */
  remove(symbol: string): Promise<void>;
}

/** Lives in memory, so it resets when the server restarts. */
export class InMemoryWatchlistRepo implements WatchlistRepo {
  // A Set ignores duplicates and remembers insertion order, which is exactly what we want.
  private readonly symbols = new Set<string>();

  async list(): Promise<string[]> {
    return [...this.symbols];
  }

  async add(symbol: string): Promise<void> {
    this.symbols.add(symbol);
  }

  async remove(symbol: string): Promise<void> {
    this.symbols.delete(symbol);
  }
}
