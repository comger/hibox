// SSE 工具
import type { Context } from 'hono';
import { streamSSE } from 'hono/streaming';

export type SSEEvent =
  | { event: 'route'; data: { type: 'local' | 'cloud'; reason: string; intent?: string } }
  | { event: 'message'; data: { type: 'text' | 'card' | 'confirm'; content?: string; card?: any; confirm?: any } }
  | { event: 'dispatch'; data: any }
  | { event: 'done'; data: {} };

export async function sendSSE(c: Context, events: SSEEvent[] | AsyncIterable<SSEEvent>) {
  return streamSSE(c, async (stream) => {
    if (Array.isArray(events)) {
      for (const ev of events) {
        await stream.writeSSE({
          event: ev.event,
          data: JSON.stringify(ev.data),
        });
      }
    } else {
      for await (const ev of events) {
        await stream.writeSSE({
          event: ev.event,
          data: JSON.stringify(ev.data),
        });
      }
    }
  });
}