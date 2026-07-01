// 共享工具 — 当前站点状态
import type { WaterStatus } from '@waterstation/shared';
import { MOCK_STATION } from '../scenarios/mockData';
import { getDynamicWaterLevel } from '../scenarios/simulator';

// 运行时视频状态
let currentVideoScene: 'normal' | 'rainstorm' | 'night' | 'debris' = 'normal';
let currentVideoNote = '水尺清晰，视野良好';
let currentVideoConfidence = 0.96;

export function getCurrentStatus(): WaterStatus {
  const waterLevel = getDynamicWaterLevel();
  const alertActive = waterLevel > MOCK_STATION.alert_threshold;

  // 数据源状态
  const sources = {
    radar: { ok: true as boolean, note: undefined as string | undefined },
    video: { ok: currentVideoScene !== 'debris', note: undefined as string | undefined },
    rainfall: { ok: true as boolean, note: undefined as string | undefined },
  };

  // 视频置信度低时给雷达加权
  if (currentVideoConfidence < 0.8) {
    sources.video = {
      ok: true,
      note: `置信度低(${(currentVideoConfidence * 100).toFixed(0)}%)，已切雷达为主`,
    };
  } else if (currentVideoScene !== 'normal') {
    sources.video = {
      ok: true,
      note: currentVideoNote,
    };
  }

  return {
    station_id: MOCK_STATION.station_id,
    water_level: waterLevel,
    threshold: MOCK_STATION.alert_threshold,
    alert_active: alertActive,
    data_sources: sources,
    timestamp: new Date().toISOString(),
  };
}

// 视频状态控制
export function setVideoScene(scene: 'normal' | 'rainstorm' | 'night' | 'debris'): void {
  currentVideoScene = scene;
  const sceneConf: Record<typeof scene, { conf: number; note: string }> = {
    normal: { conf: 0.96, note: '水尺清晰，视野良好' },
    rainstorm: { conf: 0.72, note: '暴雨，画面模糊' },
    night: { conf: 0.81, note: '夜间低光照，已切红外' },
    debris: { conf: 0.65, note: '水面有漂浮物干扰' },
  };
  currentVideoConfidence = sceneConf[scene].conf;
  currentVideoNote = sceneConf[scene].note;
}

export function getVideoScene() {
  return {
    scene: currentVideoScene,
    confidence: currentVideoConfidence,
    note: currentVideoNote,
  };
}