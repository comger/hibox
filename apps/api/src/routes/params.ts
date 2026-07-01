// 调参队列路由
import { Hono } from 'hono';
import { z } from 'zod';
import * as queueStore from '../params/queue';
import { dispatchSync } from '../params/dispatcher';
import type { ParamId } from '@waterstation/shared';

const app = new Hono();

// 入队
const enqueueSchema = z.object({
  station_id: z.string(),
  param_id: z.enum(['alert_threshold', 'sample_interval', 'report_interval', 'htt_t2_threshold']),
  new_value: z.number(),
});

app.post('/enqueue', async (c) => {
  const body = await c.req.json();
  const parsed = enqueueSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, reason: '参数错误', errors: parsed.error.issues }, 400);
  }

  const result = queueStore.enqueue(
    parsed.data.station_id,
    parsed.data.param_id as ParamId,
    parsed.data.new_value
  );
  return c.json(result);
});

// 查看队列
app.get('/:stationId/preview', (c) => {
  const stationId = c.req.param('stationId');
  return c.json({ ok: true, data: queueStore.preview(stationId) });
});

// 删除单项
app.delete('/:stationId/:paramId', (c) => {
  const stationId = c.req.param('stationId');
  const paramId = c.req.param('paramId') as ParamId;
  return c.json(queueStore.remove(stationId, paramId));
});

// 清空
app.post('/:stationId/clear', (c) => {
  const stationId = c.req.param('stationId');
  return c.json(queueStore.clear(stationId));
});

// 事务式下发
const dispatchSchema = z.object({
  simulate_failure: z.enum(['alert_threshold', 'sample_interval', 'report_interval', 'htt_t2_threshold']).optional(),
});

app.post('/:stationId/dispatch', async (c) => {
  const stationId = c.req.param('stationId');
  const body = await c.req.json().catch(() => ({}));
  const parsed = dispatchSchema.safeParse(body);
  const options = parsed.success ? parsed.data : {};

  const result = await dispatchSync(stationId, {
    simulateFailure: options.simulate_failure as ParamId | undefined,
  });
  return c.json(result);
});

export default app;