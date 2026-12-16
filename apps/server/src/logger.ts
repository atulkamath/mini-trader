// A tiny console logger: timestamp + level is all this app needs.
// Kept behind one object so it could be swapped for a real logger later without touching callers.

type Level = 'info' | 'warn' | 'error';

function log(level: Level, message: string, detail?: unknown): void {
  const line = `${new Date().toISOString()} ${level.toUpperCase()} ${message}`;
  if (detail === undefined) console[level](line);
  else console[level](line, detail);
}

export const logger = {
  info: (message: string, detail?: unknown) => log('info', message, detail),
  warn: (message: string, detail?: unknown) => log('warn', message, detail),
  error: (message: string, detail?: unknown) => log('error', message, detail),
};
