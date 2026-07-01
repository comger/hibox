// 对话 SSE 路由
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { handleChat } from './chat';

const app = new Hono();

app.post('/', async (c) => {
  const body = await c.req.json();
  const text: string = body.text ?? '';
  const sessionId: string = body.session_id ?? 'default';

  return streamSSE(c, async (stream) => {
    try {
      for await (const ev of handleChat(text, sessionId)) {
        await stream.writeSSE({
          event: ev.event,
          data: JSON.stringify(ev.data),
        });
      }
    } catch (err) {
      console.error('[chat] error:', err);
      await stream.writeSSE({
        event: 'error',
        data: JSON.stringify({ message: String(err) }),
      });
    }
  });
});

export default app;