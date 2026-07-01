// 事务式 Dispatcher — async generator + 回滚 + SSE 进度
import type { ParamChange, ParamId } from '@waterstation/shared';
import * as queueStore from './queue';

export type DispatchEvent =
  | { type: 'start'; total: number }
  | { type: 'progress'; current: number; total: number; param_id: ParamId }
  | { type: 'item_done'; param_id: ParamId }
  | { type: 'item_failed'; param_id: ParamId; reason: string }
  | { type: 'rollback'; param_id: ParamId }
  | { type: 'completed'; applied: number }
  | { type: 'failed'; rolled_back: boolean; reason: string }
  | { type: 'error'; message: string };

interface DispatchOptions {
  simulateFailure?: ParamId;  // 演示用：模拟某项失败
  itemDelayMs?: number;       // 每项模拟下发延迟
}

// 内存设备状态（mock 设备的"实际应用值"）
const deviceApplied = new Map<string, Map<ParamId, number>>();

function getDeviceApplied(stationId: string): Map<ParamId, number> {
  if (!deviceApplied.has(stationId)) {
    deviceApplied.set(stationId, new Map());
  }
  return deviceApplied.get(stationId)!;
}

export async function* dispatch(
  stationId: string,
  options: DispatchOptions = {}
): AsyncGenerator<DispatchEvent> {
  const { simulateFailure, itemDelayMs = 600 } = options;

  const state = queueStore.preview(stationId);
  if (state.queue_length === 0) {
    yield { type: 'error', message: '队列为空' };
    return;
  }

  const changes = state.changes;
  const total = changes.length;
  const applied: ParamChange[] = [];

  yield { type: 'start', total };

  for (let i = 0; i < changes.length; i++) {
    const change = changes[i];

    yield {
      type: 'progress',
      current: i,
      total,
      param_id: change.param_id,
    };

    // 模拟下发延迟
    await new Promise((r) => setTimeout(r, itemDelayMs));

    // 模拟失败
    if (simulateFailure === change.param_id) {
      yield {
        type: 'item_failed',
        param_id: change.param_id,
        reason: '设备无响应（模拟）',
      };

      // 回滚已应用项（反向）
      for (const a of [...applied].reverse()) {
        await new Promise((r) => setTimeout(r, 200));
        const device = getDeviceApplied(stationId);
        device.set(a.param_id, a.old_value);
        yield { type: 'rollback', param_id: a.param_id };
      }

      yield {
        type: 'failed',
        rolled_back: true,
        reason: `${change.param_id} 下发失败，已回滚`,
      };
      return;  // 队列保留，不清空
    }

    // 应用到 mock 设备
    const device = getDeviceApplied(stationId);
    device.set(change.param_id, change.new_value);
    applied.push(change);

    yield { type: 'item_done', param_id: change.param_id };
  }

  // 全部成功：更新 store 状态 + 清空队列
  queueStore.applyChanges(stationId, applied);

  yield { type: 'completed', applied: applied.length };
}

// 同步模式：等待全部完成，返回最终结果（用于 REST）
export async function dispatchSync(
  stationId: string,
  options: DispatchOptions = {}
): Promise<{
  ok: boolean;
  applied: number;
  failed_at?: ParamId;
  rolled_back: boolean;
  events: DispatchEvent[];
}> {
  const events: DispatchEvent[] = [];
  for await (const ev of dispatch(stationId, options)) {
    events.push(ev);
  }

  const failed = events.find((e) => e.type === 'failed');
  if (failed) {
    return {
      ok: false,
      applied: events.filter((e) => e.type === 'item_done').length,
      failed_at: events.find((e) => e.type === 'item_failed')?.type === 'item_failed'
        ? (events.find((e) => e.type === 'item_failed') as any).param_id
        : undefined,
      rolled_back: true,
      events,
    };
  }

  return {
    ok: true,
    applied: events.filter((e) => e.type === 'item_done').length,
    rolled_back: false,
    events,
  };
}