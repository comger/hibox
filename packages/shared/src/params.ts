// 参数定义 — 调参队列可操作的参数清单

export type ParamId =
  | 'alert_threshold'
  | 'sample_interval'
  | 'report_interval'
  | 'htt_t2_threshold';

export interface ParamDef {
  id: ParamId;
  name: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export const PARAM_DEFS: Record<ParamId, ParamDef> = {
  alert_threshold: {
    id: 'alert_threshold',
    name: '告警阈值',
    unit: '米',
    min: 0,
    max: 20,
    step: 0.1,
    default: 5.5,
  },
  sample_interval: {
    id: 'sample_interval',
    name: '采样间隔',
    unit: '秒',
    min: 10,
    max: 600,
    step: 10,
    default: 30,
  },
  report_interval: {
    id: 'report_interval',
    name: '上报间隔',
    unit: '秒',
    min: 30,
    max: 3600,
    step: 30,
    default: 60,
  },
  htt_t2_threshold: {
    id: 'htt_t2_threshold',
    name: 'T2 涨落率阈值',
    unit: '米/分钟',
    min: 0.1,
    max: 5.0,
    step: 0.1,
    default: 0.5,
  },
};

// 中文参数名 → ParamId 映射（意图识别用）
export const PARAM_NAME_MAP: Record<string, ParamId> = {
  告警阈值: 'alert_threshold',
  阈值: 'alert_threshold',
  告警: 'alert_threshold',
  采样间隔: 'sample_interval',
  采样: 'sample_interval',
  上报间隔: 'report_interval',
  上报: 'report_interval',
  涨落率: 'htt_t2_threshold',
  t2阈值: 'htt_t2_threshold',
};