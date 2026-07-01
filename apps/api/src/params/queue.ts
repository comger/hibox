// 调参队列 CRUD — 内存 Map 按 station 隔离
import type { ParamChange, ParamQueue, ParamQueueState, ParamId } from '@waterstation/shared';
import { PARAM_DEFS } from '@waterstation/shared';

// 当前已应用的值（站点参数运行时状态）
const appliedValues = new Map<string, Map<ParamId, number>>();

// 队列
const queues = new Map<string, ParamQueue>();

function getOrCreateAppliedValues(stationId: string): Map<ParamId, number> {
  if (!appliedValues.has(stationId)) {
    const m = new Map<ParamId, number>();
    // 初始化为默认值
    for (const def of Object.values(PARAM_DEFS)) {
      m.set(def.id, def.default);
    }
    appliedValues.set(stationId, m);
  }
  return appliedValues.get(stationId)!;
}

function getOrCreateQueue(stationId: string): ParamQueue {
  if (!queues.has(stationId)) {
    queues.set(stationId, {
      station_id: stationId,
      changes: new Map(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }
  return queues.get(stationId)!;
}

export function enqueue(
  stationId: string,
  paramId: ParamId,
  newValue: number
): { ok: boolean; queue_length: number; change?: { old_value: number; new_value: number }; reason?: string } {
  const def = PARAM_DEFS[paramId];
  if (!def) return { ok: false, queue_length: 0, reason: '未知参数' };

  // 校验范围
  if (newValue < def.min || newValue > def.max) {
    return { ok: false, queue_length: 0, reason: `超出范围 [${def.min}, ${def.max}] ${def.unit}` };
  }

  // 当前已应用值（如果队列里已有这个参数，取队列里的）
  const queue = getOrCreateQueue(stationId);
  const existing = queue.changes.get(paramId);
  const applied = getOrCreateAppliedValues(stationId);
  const oldValue = existing?.new_value ?? applied.get(paramId) ?? def.default;

  queue.changes.set(paramId, {
    param_id: paramId,
    param_name: def.name,
    old_value: oldValue,
    new_value: newValue,
    changed_at: new Date().toISOString(),
  });
  queue.updated_at = new Date().toISOString();

  return {
    ok: true,
    queue_length: queue.changes.size,
    change: { old_value: oldValue, new_value: newValue },
  };
}

export function preview(stationId: string): ParamQueueState {
  const queue = queues.get(stationId);
  if (!queue) return { station_id: stationId, queue_length: 0, changes: [] };
  return {
    station_id: stationId,
    queue_length: queue.changes.size,
    changes: Array.from(queue.changes.values()),
  };
}

export function remove(stationId: string, paramId: ParamId): { ok: boolean; queue_length: number } {
  const queue = queues.get(stationId);
  if (!queue) return { ok: false, queue_length: 0 };
  queue.changes.delete(paramId);
  return { ok: true, queue_length: queue.changes.size };
}

export function clear(stationId: string): { ok: boolean } {
  queues.delete(stationId);
  return { ok: true };
}

// 事务式下发成功后，清空队列并写入 appliedValues
export function applyChanges(stationId: string, changes: ParamChange[]): void {
  const applied = getOrCreateAppliedValues(stationId);
  for (const c of changes) {
    applied.set(c.param_id, c.new_value);
  }
  queues.delete(stationId);
}

// 获取当前生效值
export function getAppliedValue(stationId: string, paramId: ParamId): number {
  const applied = getOrCreateAppliedValues(stationId);
  return applied.get(paramId) ?? PARAM_DEFS[paramId].default;
}

// 全部重置
export function reset(stationId: string): void {
  queues.delete(stationId);
  const applied = getOrCreateAppliedValues(stationId);
  for (const def of Object.values(PARAM_DEFS)) {
    applied.set(def.id, def.default);
  }
}