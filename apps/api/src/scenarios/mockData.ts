// Mock 数据生成器 — 1 个水位站 24h 时序数据 + 预置故障
import type { Station, WaterStatus, Fault, Rainfall, VideoSnapshot } from '@waterstation/shared';

export const MOCK_STATION: Station = {
  station_id: 'ST-005',
  name: '5 号水位站',
  location: '城郊 12km / 临河支流',
  alert_threshold: 5.5,
};

// 24 小时时序水位数据（米）— 凌晨 3 点开始涨，模拟暴雨
function generate24hWaterLevel(): Array<{ time: string; level: number }> {
  const now = Date.now();
  const series: Array<{ time: string; level: number }> = [];

  for (let i = 24 * 12; i >= 0; i--) {  // 每 5 分钟一个点
    const t = now - i * 5 * 60 * 1000;
    const hoursAgo = i / 12;

    // 基础水位 4.5
    let level = 4.5;

    // 凌晨 3 点开始暴雨上涨（当前如果是早上，则历史有涨；如果是其他时间则反向）
    if (hoursAgo > 21) {  // 21 小时前到现在（凌晨 3 点到现在）
      const ramp = (24 - hoursAgo) / 3;  // 3 小时内涨到峰值
      level = 4.5 + Math.min(ramp, 1) * 1.3;  // 涨到 5.8
    }

    // 加噪声
    level += (Math.random() - 0.5) * 0.1;

    series.push({
      time: new Date(t).toISOString(),
      level: Math.round(level * 100) / 100,
    });
  }

  return series;
}

export const WATER_LEVEL_24H = generate24hWaterLevel();

// 当前水位 = 24h 序列最后一点 + 实时波动
export function getCurrentWaterLevel(): number {
  const last = WATER_LEVEL_24H[WATER_LEVEL_24H.length - 1].level;
  return Math.round((last + (Math.random() - 0.5) * 0.05) * 100) / 100;
}

// 预置 5 条故障（覆盖 5 大分类）
export const MOCK_FAULTS: Fault[] = [
  {
    fault_id: 'F-001',
    station_id: 'ST-005',
    level: 'red',
    title: '水位超警 0.32 米',
    cause: '暴雨导致水位快速上涨',
    action: 'need_dispatch',
    sources: ['radar', 'video'],
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    handled: false,
  },
  {
    fault_id: 'F-002',
    station_id: 'ST-005',
    level: 'yellow',
    title: '视频画面模糊',
    cause: '暴雨导致 AI 识别置信度低',
    action: 'remote_handled',
    sources: ['video'],
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    handled: true,
  },
];

// 当前视频快照（默认正常）
export const MOCK_VIDEO: VideoSnapshot = {
  snapshot_url: '/scenarios/normal.svg',
  scene: 'normal',
  confidence: 0.96,
  water_level_reading: 5.82,
  ai_note: '水尺清晰，视野良好',
};

// 24h 雨量数据
export function generate24hRainfall(): Rainfall {
  const now = Date.now();
  const series: Array<{ time: string; mm: number }> = [];

  for (let i = 24; i >= 0; i--) {
    const t = now - i * 60 * 60 * 1000;
    // 凌晨 3 点开始下暴雨
    let mm = 0;
    if (i < 6 && i > 0) mm = Math.random() * 8 + 4;  // 4-12 mm/h
    else if (i < 12) mm = Math.random() * 2;  // 小雨
    series.push({
      time: new Date(t).toISOString(),
      mm: Math.round(mm * 10) / 10,
    });
  }

  const cumulative = series.reduce((s, x) => s + x.mm, 0);
  const lastHour = series[series.length - 1].mm;

  return {
    cumulative_mm: Math.round(cumulative * 10) / 10,
    intensity_mmh: lastHour,
    series,
  };
}

// 当前雷达状态
export interface RadarState {
  water_level: number;
  health: 'normal' | 'drift' | 'lost';
  signal_strength: number;
  timestamp: string;
}

export function getRadarState(): RadarState {
  return {
    water_level: getCurrentWaterLevel(),
    health: 'normal',
    signal_strength: 95,
    timestamp: new Date().toISOString(),
  };
}