import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { startSimulator } from './scenarios/simulator';
import { getCurrentStatus } from './utils/status';
import { radarTool } from './tools/radar';
import { videoTool } from './tools/video';
import { rainfallTool } from './tools/rainfall';
import { faultsTool } from './tools/faults';
import paramsRoute from './routes/params';
import demoRoute from './routes/demo';
import chatRoute from './routes/chatHandler';

const app = new Hono();

app.use('*', cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
}));

// 健康检查
app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    service: 'waterstation-api',
    version: '1.0.0',
    uptime_sec: Math.floor(process.uptime?.() ?? 0),
    timestamp: new Date().toISOString(),
  });
});

// === 站点总览 ===
app.get('/api/status', (c) => {
  return c.json({ ok: true, data: getCurrentStatus() });
});

// === 5 大子系统 Tool 端点 ===

// 雷达
app.get('/api/radar/:stationId', async (c) => {
  const stationId = c.req.param('stationId');
  const result = await radarTool.execute({ station_id: stationId });
  return c.json(result);
});

// 视频快照
app.get('/api/video/:stationId/snapshot', async (c) => {
  const stationId = c.req.param('stationId');
  const result = await videoTool.getSnapshot.execute({ station_id: stationId });
  return c.json(result);
});

// 雨量
app.get('/api/rainfall/:stationId', async (c) => {
  const stationId = c.req.param('stationId');
  const range = (c.req.query('range') as '1h' | '24h' | 'today') ?? 'today';
  const result = await rainfallTool.execute({ station_id: stationId, range });
  return c.json(result);
});

// 故障列表
app.get('/api/faults/:stationId', async (c) => {
  const stationId = c.req.param('stationId');
  const limit = Number(c.req.query('limit') ?? 10);
  const result = await faultsTool.getList.execute({ station_id: stationId, limit });
  return c.json(result);
});

// 标记故障已处理
app.post('/api/faults/:faultId/handle', (c) => {
  const faultId = c.req.param('faultId');
  faultsTool.markHandled(faultId);
  return c.json({ ok: true });
});

// === 调参队列路由 ===
app.route('/api/params', paramsRoute);

// === 演示场景路由 ===
app.route('/api/demo', demoRoute);

// === 对话 SSE 路由 ===
app.route('/api/chat', chatRoute);

const port = Number(process.env.PORT ?? 8787);

// 启动数据模拟器
startSimulator();

console.log(`🌊 水站助手 API 启动中...`);
console.log(`📡 监听端口: ${port}`);

export default {
  port,
  fetch: app.fetch,
};