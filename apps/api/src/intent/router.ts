// 路由决策器 — 80% 本地 / 20% 云端
import type { Intent } from './classifier';

export type Route = 'local' | 'cloud';

export function decideRoute(intent: Intent, confidence: number): Route {
  // 五项核心功能 + 闲聊分类
  const LOCAL_INTENTS: Intent[] = [
    'query_status', 'query_alert', 'query_data_sources',
    'query_fault_latest', 'query_fault_list', 'query_fault_action',
    'params_enqueue', 'params_undo', 'params_clear', 'params_preview',
    'params_dispatch', 'params_dispatch_confirm', 'params_dispatch_cancel',
    'update_firmware_preview', 'update_firmware_execute', 'update_firmware_cancel',
    'export_csv', 'forward',
  ];

  const CLOUD_INTENTS: Intent[] = [
    'cloud_chitchat', 'cloud_summary', 'cloud_context',
  ];

  if (LOCAL_INTENTS.includes(intent)) return 'local';
  if (CLOUD_INTENTS.includes(intent)) return 'cloud';

  // 未知 / 低置信度 → 云端消歧
  if (intent === 'unknown' || confidence < 0.5) return 'cloud';

  return 'local';
}