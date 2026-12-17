import type { ClientToServerEvents, ServerToClientEvents } from '@mini-trader/shared';
import { io, type Socket } from 'socket.io-client';

// One connection shared by the whole app. With no URL, socket.io connects to the page's own origin.
export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io();
