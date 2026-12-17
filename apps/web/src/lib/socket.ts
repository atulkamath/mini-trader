import type { ClientToServerEvents, ServerToClientEvents } from '@mini-trader/shared';
import { io, type Socket } from 'socket.io-client';

// One connection shared by the whole app. With no URL, socket.io connects to the page's own origin.
export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io();

// How many components want each symbol. The server only needs to hear about the first and the last.
const subscriberCounts = new Map<string, number>();

// Runs on the first connection and on every reconnect. The server forgets us when the connection
// drops, so ask again for everything on screen. It answers with the current prices straight away.
socket.on('connect', () => {
  if (subscriberCounts.size > 0) socket.emit('subscribe', [...subscriberCounts.keys()]);
});

export function subscribe(symbols: string[]): void {
  const added: string[] = [];
  for (const symbol of symbols) {
    const count = subscriberCounts.get(symbol) ?? 0;
    subscriberCounts.set(symbol, count + 1);
    if (count === 0) added.push(symbol);
  }
  send('subscribe', added);
}

export function unsubscribe(symbols: string[]): void {
  const removed: string[] = [];
  for (const symbol of symbols) {
    const count = subscriberCounts.get(symbol) ?? 0;
    if (count > 1) {
      subscriberCounts.set(symbol, count - 1);
    } else {
      subscriberCounts.delete(symbol);
      removed.push(symbol);
    }
  }
  send('unsubscribe', removed);
}

function send(event: 'subscribe' | 'unsubscribe', symbols: string[]): void {
  // While offline, socket.io would queue this and send it on top of the 'connect' handler above.
  // Skip it: that handler already sends the up-to-date list.
  if (socket.connected && symbols.length > 0) socket.emit(event, symbols);
}
