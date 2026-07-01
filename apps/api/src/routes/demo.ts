// 场景触发端点（演示按钮用）
import { Hono } from 'hono';
import { setWaterLevel } from '../scenarios/simulator';
import { setVideoScene, getCurrentStatus } from '../utils/status';
import { faultsTool } from '../tools/faults';
import { queueStore } from '../params/index';

const app = new Hono();

// 触发暴雨
app.post('/rainstorm', (c) => {
  setVideoScene('rainstorm');
  setWaterLevel(5.92);
  return c.json({ ok: true, status: getCurrentStatus() });
});

// 触发黑夜
app.post('/night', (c) => {
  setVideoScene('night');
  return c.json({ ok: true, status: getCurrentStatus() });
});

// 触发雷达故障
app.post('/radar-fault', (c) => {
  faultsTool.addFault({
    fault_id: `F-${Date.now()}`,
    station_id: 'ST-005',
    level: 'red',
    title: '雷达信号丢失',
    cause: '雷达读数持续异常，已切视频为主',
    action: 'need_dispatch',
    sources: ['video'],
    timestamp: new Date().toISOString(),
    handled: false,
  });
  return c.json({ ok: true });
});

// 触发雨量筒堵塞
app.post('/rain-gauge-blocked', (c) => {
  faultsTool.addFault({
    fault_id: `F-${Date.now()}`,
    station_id: 'ST-005',
    level: 'yellow',
    title: '雨量计可能堵塞',
    cause: '水位上涨但雨量为 0，因果链断裂',
    action: 'remote_handled',
    sources: ['radar'],
    timestamp: new Date().toISOString(),
    handled: false,
  });
  return c.json({ ok: true });
});

// 触发上游溃坝
app.post('/upstream-breach', (c) => {
  setWaterLevel(6.45);
  faultsTool.addFault({
    fault_id: `F-${Date.now()}`,
    station_id: 'ST-005',
    level: 'red',
    title: '上游溃坝 — 真实险情',
    cause: '水位骤升 + 上游放水事件，建议启动应急',
    action: 'need_dispatch',
    sources: ['radar', 'upstream'],
    timestamp: new Date().toISOString(),
    handled: false,
  });
  return c.json({ ok: true });
});

// 一键重置
app.post('/reset', (c) => {
  faultsTool.reset();
  queueStore.reset('ST-005');
  setVideoScene('normal');
  setWaterLevel(5.82);
  return c.json({ ok: true });
});

export default app;