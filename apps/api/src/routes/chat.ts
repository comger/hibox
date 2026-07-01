// 对话编排 — 把意图路由 + 工具调用 + 模板渲染串成 SSE 流
import { classifyIntent, type IntentResult } from '../intent/classifier';
import { decideRoute, type Route } from '../intent/router';
import { getCurrentStatus } from '../utils/status';
import { faultsTool } from '../tools/faults';
import * as queueStore from '../params/queue';
import { dispatchSync } from '../params/dispatcher';
import { callCloudLLM } from '../llm/cloud';
import {
  buildStationDashboard,
  buildThresholdConfig,
  buildVideoViewer,
  buildFaultDetail,
  buildExportWizard,
  buildFirmwareUpdate,
  buildParamBatch,
} from '../panels/builders';

const STATION_ID = 'ST-005';

// 简单会话历史（演示用）
const sessions = new Map<string, Array<{ role: 'user' | 'assistant'; content: string }>>();

function getSession(sid: string) {
  if (!sessions.has(sid)) sessions.set(sid, []);
  return sessions.get(sid)!;
}

export type ChatEvent =
  | { event: 'route'; data: { type: Route; intent?: string; confidence?: number } }
  | { event: 'message'; data: { type: 'text'; content: string } }
  | { event: 'message'; data: { type: 'card'; card: any } }
  | { event: 'message'; data: { type: 'confirm'; confirm: any } }
  | { event: 'dispatch'; data: any }
  | { event: 'done'; data: {} };

export async function* handleChat(text: string, sessionId: string): AsyncGenerator<ChatEvent> {
  const session = getSession(sessionId);
  session.push({ role: 'user', content: text });

  // 1. 分类
  const result = classifyIntent(text);
  const route = decideRoute(result.intent, result.confidence);

  yield {
    event: 'route',
    data: { type: route, intent: result.intent, confidence: result.confidence },
  };

  if (route === 'local') {
    // 2. 本地执行
    for await (const ev of executeLocal(result)) {
      yield ev;
    }
  } else {
    // 3. 云端 LLM
    const reply = await callCloudLLM({
      messages: session.slice(-6),  // 最近 3 轮
    });
    yield { event: 'message', data: { type: 'text', content: reply } };
  }

  yield { event: 'done', data: {} };
}

async function* executeLocal(result: IntentResult): AsyncGenerator<ChatEvent> {
  const { intent, entities } = result;

  switch (intent) {
    case 'query_status': {
      // 升级：返回完整 station_dashboard 仪表盘卡片
      const status = getCurrentStatus();
      const diff = (status.water_level - status.threshold).toFixed(2);
      const text = status.alert_active
        ? `当前水位 ${status.water_level.toFixed(2)} 米，超警 ${diff} 米。点击下方卡片看完整数据。`
        : `当前水位 ${status.water_level.toFixed(2)} 米，运行正常。`;
      yield { event: 'message', data: { type: 'text', content: text } };
      yield {
        event: 'message',
        data: {
          type: 'card',
          card: {
            type: 'station_dashboard',
            data: buildStationDashboard(STATION_ID),
          },
        },
      };
      return;
    }

    case 'query_alert': {
      const status = getCurrentStatus();
      const text = status.alert_active ? '是，正在告警' : '否，未告警';
      yield { event: 'message', data: { type: 'text', content: text } };
      return;
    }

    case 'query_data_sources': {
      const status = getCurrentStatus();
      const parts: string[] = [];
      for (const [k, v] of Object.entries(status.data_sources)) {
        parts.push(`${k}: ${v.ok ? '正常' : '异常'}${v.note ? `(${v.note})` : ''}`);
      }
      yield { event: 'message', data: { type: 'text', content: parts.join('，') } };
      return;
    }

    case 'query_fault_latest': {
      const faults = faultsTool.getAll();
      const latest = faults.find((f) => !f.handled) ?? faults[0];
      if (!latest) {
        yield { event: 'message', data: { type: 'text', content: '暂无故障' } };
        return;
      }
      yield { event: 'message', data: { type: 'text', content: `${latest.title} — ${latest.cause}` } };
      // 升级：返回完整故障详情面板
      const detail = buildFaultDetail(latest.fault_id);
      if (detail) {
        yield {
          event: 'message',
          data: { type: 'card', card: { type: 'fault_detail', data: detail } },
        };
      }
      return;
    }

    case 'query_fault_list': {
      const faults = faultsTool.getAll().filter((f) => !f.handled).slice(0, 5);
      if (faults.length === 0) {
        yield { event: 'message', data: { type: 'text', content: '暂无未处理故障' } };
      } else {
        const text = faults.map((f) => `${f.title}`).join('；');
        yield { event: 'message', data: { type: 'text', content: `共 ${faults.length} 条：${text}` } };
        yield { event: 'message', data: { type: 'card', card: { type: 'fault_list', data: { faults } } } };
      }
      return;
    }

    case 'query_fault_action': {
      const faults = faultsTool.getAll().filter((f) => !f.handled);
      const needDispatch = faults.some((f) => f.action === 'need_dispatch');
      yield {
        event: 'message',
        data: {
          type: 'text',
          content: needDispatch ? '建议派人到现场核实' : '当前可远程处理或持续观察',
        },
      };
      return;
    }

    case 'params_enqueue': {
      const { param_id, new_value, param_name } = entities;
      const r = queueStore.enqueue(STATION_ID, param_id, new_value);
      if (!r.ok) {
        yield { event: 'message', data: { type: 'text', content: r.reason ?? '入队失败' } };
        return;
      }
      // 升级：入队后直接弹出该参数的完整配置面板，让用户确认/微调
      yield {
        event: 'message',
        data: {
          type: 'text',
          content: `✓ 已记录：${param_name} ${r.change!.old_value} → ${r.change!.new_value}。可在下方面板微调后再下发。`,
        },
      };
      yield {
        event: 'message',
        data: {
          type: 'card',
          card: {
            type: 'threshold_config',
            data: buildThresholdConfig(STATION_ID, param_id),
          },
        },
      };
      return;
    }

    case 'params_preview': {
      const preview = queueStore.preview(STATION_ID);
      if (preview.queue_length === 0) {
        yield { event: 'message', data: { type: 'text', content: '队列为空' } };
        return;
      }
      const text = preview.changes.map((c) => `${c.param_name} ${c.old_value}→${c.new_value}`).join('；');
      yield { event: 'message', data: { type: 'text', content: `待下发 ${preview.queue_length} 项：${text}` } };
      // 升级：返回完整参数批量编辑面板
      yield {
        event: 'message',
        data: {
          type: 'card',
          card: {
            type: 'param_batch',
            data: buildParamBatch(STATION_ID, preview.changes),
          },
        },
      };
      return;
    }

    case 'params_dispatch': {
      const preview = queueStore.preview(STATION_ID);
      if (preview.queue_length === 0) {
        yield { event: 'message', data: { type: 'text', content: '队列为空，无可下发项' } };
        return;
      }
      // 弹二次确认
      yield {
        event: 'message',
        data: {
          type: 'confirm',
          confirm: {
            title: '确认下发配置',
            description: `共 ${preview.queue_length} 项配置待下发，确认应用到设备？`,
            confirm_label: '确认下发',
            cancel_label: '取消',
            action: 'dispatch',
          },
        },
      };
      return;
    }

    case 'params_dispatch_confirm': {
      const result = await dispatchSync(STATION_ID, {});
      for (const ev of result.events) {
        yield { event: 'dispatch', data: ev };
      }
      if (result.ok) {
        yield { event: 'message', data: { type: 'text', content: `✓ 下发完成（${result.applied} 项）` } };
      } else {
        yield { event: 'message', data: { type: 'text', content: `✗ 下发失败已回滚：${result.failed_at}` } };
      }
      return;
    }

    case 'params_dispatch_cancel': {
      yield { event: 'message', data: { type: 'text', content: '已取消下发，配置仍在队列中' } };
      return;
    }

    case 'params_undo': {
      const preview = queueStore.preview(STATION_ID);
      if (preview.queue_length === 0) {
        yield { event: 'message', data: { type: 'text', content: '队列为空' } };
        return;
      }
      const last = preview.changes[preview.changes.length - 1];
      queueStore.remove(STATION_ID, last.param_id);
      yield { event: 'message', data: { type: 'text', content: `已撤销：${last.param_name}` } };
      return;
    }

    case 'params_clear': {
      queueStore.clear(STATION_ID);
      yield { event: 'message', data: { type: 'text', content: '已清空队列' } };
      return;
    }

    case 'update_firmware_preview': {
      // 升级：返回完整固件升级面板（含 changelog）
      yield {
        event: 'message',
        data: {
          type: 'text',
          content: '请查看下方升级面板，确认后开始升级。',
        },
      };
      yield {
        event: 'message',
        data: {
          type: 'card',
          card: {
            type: 'firmware_update',
            data: buildFirmwareUpdate(STATION_ID),
          },
        },
      };
      return;
    }

    case 'update_firmware_execute': {
      yield { event: 'message', data: { type: 'text', content: '⏳ 升级中... 35%' } };
      yield { event: 'message', data: { type: 'text', content: '✓ 升级完成 v1.3.0' } };
      return;
    }

    case 'update_firmware_cancel': {
      yield { event: 'message', data: { type: 'text', content: '已取消升级' } };
      return;
    }

    case 'export_csv': {
      // 升级：返回导出向导（让用户选时间范围和字段）
      yield {
        event: 'message',
        data: {
          type: 'text',
          content: '请选择导出范围和数据类型。',
        },
      };
      yield {
        event: 'message',
        data: {
          type: 'card',
          card: {
            type: 'export_wizard',
            data: buildExportWizard(STATION_ID),
          },
        },
      };
      return;
    }

    case 'forward': {
      const target = entities.target ?? '班长';
      yield { event: 'message', data: { type: 'text', content: `✓ 已转给 ${target}` } };
      return;
    }

    default: {
      yield { event: 'message', data: { type: 'text', content: '没太理解，能换个说法吗？' } };
    }
  }
}