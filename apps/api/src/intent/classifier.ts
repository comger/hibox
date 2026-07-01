// 意图分类器 — 正则 + 关键词权重
import type { ParamId } from '@waterstation/shared';
import { PARAM_NAME_MAP } from '@waterstation/shared';

export type Intent =
  // 看状态
  | 'query_status'
  | 'query_alert'
  | 'query_data_sources'
  // 查故障
  | 'query_fault_latest'
  | 'query_fault_list'
  | 'query_fault_action'
  // 调参数
  | 'params_enqueue'
  | 'params_undo'
  | 'params_clear'
  | 'params_preview'
  | 'params_dispatch'
  | 'params_dispatch_confirm'
  | 'params_dispatch_cancel'
  // 更新程序
  | 'update_firmware_preview'
  | 'update_firmware_execute'
  | 'update_firmware_cancel'
  // 导数据
  | 'export_csv'
  | 'forward'
  // 闲聊
  | 'cloud_chitchat'
  | 'cloud_summary'
  | 'cloud_context'
  // 兜底
  | 'unknown';

export interface IntentResult {
  intent: Intent;
  confidence: number;
  entities: Record<string, any>;
  matchedRule?: string;
}

// === 精确规则（优先匹配）===
const EXACT_RULES: Array<{
  pattern: RegExp;
  intent: Intent;
  extract: (m: RegExpMatchArray) => Record<string, any>;
}> = [
  // 调参数 — 数值 + 参数
  {
    pattern: /(?:告警阈值|告警|阈值|报警值).*?(?:改成|设为|调到|改为|改成|设置到|设为)\s*([\d.]+)/,
    intent: 'params_enqueue',
    extract: (m) => ({ param_id: 'alert_threshold', param_name: '告警阈值', new_value: parseFloat(m[1]) }),
  },
  {
    pattern: /(?:采样间隔|采样).*?(?:改成|设为|调到|改为)\s*([\d.]+)\s*(秒|分钟|s|m)?/,
    intent: 'params_enqueue',
    extract: (m) => {
      let v = parseFloat(m[1]);
      if (m[2] === '分钟' || m[2] === 'm') v *= 60;
      return { param_id: 'sample_interval', param_name: '采样间隔', new_value: v };
    },
  },
  {
    pattern: /(?:上报间隔|上报).*?(?:改成|设为|调到|改为)\s*([\d.]+)\s*(秒|分钟|s|m)?/,
    intent: 'params_enqueue',
    extract: (m) => {
      let v = parseFloat(m[1]);
      if (m[2] === '分钟' || m[2] === 'm') v *= 60;
      return { param_id: 'report_interval', param_name: '上报间隔', new_value: v };
    },
  },
  // 查看 / 下发 / 撤销 / 清空
  { pattern: /^(?:看看|看下|查看|显示)(?:改了什么|改了啥|队列|待下发)/, intent: 'params_preview', extract: () => ({}) },
  { pattern: /^(?:统一下发|下发|应用|提交)$/, intent: 'params_dispatch', extract: () => ({}) },
  { pattern: /^(?:确认|是|好的|可以|没问题)$/, intent: 'params_dispatch_confirm', extract: () => ({}) },
  { pattern: /^(?:取消|不|不要|算了)$/, intent: 'params_dispatch_cancel', extract: () => ({}) },
  { pattern: /^(?:改回去|撤销|撤回)/, intent: 'params_undo', extract: () => ({}) },
  { pattern: /^(?:全部)?清空/, intent: 'params_clear', extract: () => ({}) },
  // 闲聊优先（避免被 query 吞掉）
  { pattern: /^(?:你好|hello|hi)/i, intent: 'cloud_chitchat', extract: () => ({}) },
  { pattern: /^(?:你是谁|介绍|自我介绍)/, intent: 'cloud_chitchat', extract: () => ({}) },
  { pattern: /(?:总结|汇总|今天.*?(?:怎么样|如何|啥问题))/, intent: 'cloud_summary', extract: () => ({}) },
  // 更新程序
  { pattern: /(?:升级固件|更新程序|更新固件|升级|升到)/, intent: 'update_firmware_preview', extract: (m) => ({ version: m[0] }) },
  { pattern: /^(?:确认升级|升级吧|开始升级)$/, intent: 'update_firmware_execute', extract: () => ({}) },
  { pattern: /(?:取消升级|不要升级)/, intent: 'update_firmware_cancel', extract: () => ({}) },
  // 导数据
  { pattern: /(?:导出|下载).*?数据/, intent: 'export_csv', extract: () => ({ scope: 'today' }) },
  { pattern: /(?:转给|发给|推给)\s*(.+)/, intent: 'forward', extract: (m) => ({ target: m[1].trim() }) },
  // 看状态
  { pattern: /(?:为啥|为什么).*?(?:报警|故障|告警)/, intent: 'query_fault_latest', extract: () => ({}) },
  { pattern: /(?:超警|报警|超警了吗)/, intent: 'query_alert', extract: () => ({}) },
  { pattern: /(?:数据|源|传感器).*?(?:稳|正常|好用|清楚)/, intent: 'query_data_sources', extract: () => ({}) },
  { pattern: /(?:现在|当前)?水位.*?(?:多少|多高|怎么样)|(?:看看|查).*?水位/, intent: 'query_status', extract: () => ({}) },
  // 查故障
  { pattern: /(?:为啥|为什么|什么)(?:报警|故障)/, intent: 'query_fault_latest', extract: () => ({}) },
  { pattern: /(?:还有|有什么|什么)(?:故障|问题|报警)/, intent: 'query_fault_list', extract: () => ({}) },
  { pattern: /(?:要|需要|该不该|要不要)派[人|人]/, intent: 'query_fault_action', extract: () => ({}) },
];

// === 关键词权重（兜底）===
const KEYWORD_WEIGHTS: Record<string, string[]> = {
  query_status: ['水位', '多少', '当前', '现在', '多高'],
  query_alert: ['超警', '报警'],
  query_data_sources: ['数据', '源', '传感器', '稳'],
  query_fault_latest: ['为啥', '为什么', '原因', '咋了'],
  query_fault_list: ['还有', '什么', '故障', '问题'],
  query_fault_action: ['派', '人', '去现场'],
  params_enqueue: ['改成', '设为', '调到', '改为', '设置'],
  params_preview: ['看看', '改了', '队列', '待下发'],
  params_dispatch: ['下发', '应用', '提交', '统一下发'],
  update_firmware_preview: ['升级', '更新', '固件', '程序'],
  export_csv: ['导出', '下载', '备份'],
  forward: ['转给', '发给', '推给'],
  cloud_chitchat: ['你好', '你是谁', '介绍'],
  cloud_summary: ['总结', '汇总', '怎么样', '如何'],
};

export function classifyIntent(text: string): IntentResult {
  const normalized = text.trim().toLowerCase();

  // 1. 精确规则
  for (const rule of EXACT_RULES) {
    const m = normalized.match(rule.pattern);
    if (m) {
      return {
        intent: rule.intent,
        confidence: 1,
        entities: rule.extract(m),
        matchedRule: rule.pattern.source,
      };
    }
  }

  // 2. 关键词打分
  const scores: Record<string, number> = {};
  for (const [intent, keywords] of Object.entries(KEYWORD_WEIGHTS)) {
    let score = 0;
    for (const kw of keywords) {
      if (normalized.includes(kw)) score += kw.length * 2;
    }
    scores[intent] = score;
  }

  // 排序取最高
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topIntent, topScore] = sorted[0];

  if (!topScore || topScore < 4) {
    return { intent: 'unknown', confidence: 0, entities: {} };
  }

  return {
    intent: topIntent as Intent,
    confidence: Math.min(topScore / 20, 1),
    entities: {},
  };
}