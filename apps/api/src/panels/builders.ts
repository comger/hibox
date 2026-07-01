// Panel Builders — 把后端数据组装成 LLM 编排的 UI 卡片
import type {
  StationDashboard,
  ThresholdConfigPanel,
  VideoViewerPanel,
  FaultDetailPanel,
  ExportWizardPanel,
  FirmwareUpdatePanel,
  ParamBatchPanel,
  ParamChange,
  Fault,
  WaterStatus,
} from '@waterstation/shared';
import { PARAM_DEFS } from '@waterstation/shared';
import { getDynamicWaterLevel } from '../scenarios/simulator';
import { getCurrentStatus, getVideoScene } from '../utils/status';
import { faultsTool } from '../tools/faults';
import { preview as queuePreview } from '../params/queue';
import { WATER_LEVEL_24H, generate24hRainfall } from '../scenarios/mockData';

// === 状态仪表盘 ===
export function buildStationDashboard(stationId: string): StationDashboard {
  const status = getCurrentStatus();
  const video = getVideoScene();
  const rainfall = generate24hRainfall();
  const faults = faultsTool.getAll().filter((f) => !f.handled);

  // 取最近 12 个点（3 小时，简化展示）
  const trend = WATER_LEVEL_24H.slice(-12).map((p) => ({
    time: new Date(p.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    level: p.level,
  }));

  return {
    station_id: stationId,
    station_name: '5 号水位站',
    water_level: getDynamicWaterLevel(),
    threshold: status.threshold,
    alert_active: status.alert_active,
    data_sources: status.data_sources,
    trend_24h: trend,
    rainfall_today_mm: rainfall.cumulative_mm,
    video_scene: video.scene,
    video_confidence: video.confidence,
    faults_count: faults.length,
    updated_at: new Date().toISOString(),
  };
}

// === 阈值配置面板 ===
export function buildThresholdConfig(
  stationId: string,
  paramId: 'alert_threshold' | 'sample_interval' | 'report_interval' | 'htt_t2_threshold'
): ThresholdConfigPanel {
  const def = PARAM_DEFS[paramId];
  const current = def.default;
  const currentWater = getDynamicWaterLevel();
  const nearest = 5.62; // 演示：最近一次接近阈值的事件

  return {
    station_id: stationId,
    current_value: current,
    min: def.min,
    max: def.max,
    step: def.step,
    unit: def.unit,
    param_id: paramId,
    param_name: def.name,
    description:
      paramId === 'alert_threshold'
        ? `超过此值触发红色告警。建议根据历史最高水位 + 0.3 米安全余量设定。`
        : paramId === 'sample_interval'
        ? `雷达采样频率。值越小数据越实时，但功耗越高。`
        : paramId === 'report_interval'
        ? `向上级平台上报频率。`
        : `HTT T2 时序突跳检测阈值。`,
    suggested_values:
      paramId === 'alert_threshold' ? [5.0, 5.5, 6.0, 6.5]
      : paramId === 'sample_interval' ? [10, 30, 60, 120]
      : paramId === 'report_interval' ? [60, 300, 600, 1800]
      : [0.3, 0.5, 1.0, 2.0],
    impact_preview: {
      will_alert: paramId === 'alert_threshold' ? currentWater >= current : false,
      nearest_recent: nearest,
      current_water_level: currentWater,
    },
  };
}

// === 视频查看器 ===
export function buildVideoViewer(stationId: string): VideoViewerPanel {
  const v = getVideoScene();
  const now = Date.now();

  return {
    station_id: stationId,
    current_index: 0,
    snapshots: [
      {
        url: `/scenarios/${v.scene}.svg`,
        scene: v.scene,
        confidence: v.confidence,
        ai_note: v.note,
        captured_at: new Date(now).toISOString(),
      },
      {
        url: '/scenarios/normal.svg',
        scene: 'normal',
        confidence: 0.96,
        ai_note: '水尺清晰，视野良好',
        captured_at: new Date(now - 5 * 60 * 1000).toISOString(),
      },
      {
        url: '/scenarios/normal.svg',
        scene: 'normal',
        confidence: 0.95,
        ai_note: '正常',
        captured_at: new Date(now - 10 * 60 * 1000).toISOString(),
      },
    ],
  };
}

// === 故障详情 ===
export function buildFaultDetail(faultId: string): FaultDetailPanel | null {
  const fault = faultsTool.getAll().find((f) => f.fault_id === faultId);
  if (!fault) return null;

  return {
    fault,
    related_events: [
      { time: fault.timestamp, type: 'alarm', note: '告警触发' },
      { time: new Date(Date.now() - 5 * 60 * 1000).toISOString(), type: 'data', note: `雷达读数 ${getDynamicWaterLevel()}m` },
      { time: new Date(Date.now() - 15 * 60 * 1000).toISOString(), type: 'data', note: '水位开始上升' },
    ],
    suggested_actions: getSuggestedActions(fault.action),
  };
}

// === 导出向导 ===
export function buildExportWizard(stationId: string): ExportWizardPanel {
  return {
    station_id: stationId,
    default_scope: 'today',
    default_data_type: 'water_level',
    scope_options: [
      { value: 'today', label: '今天' },
      { value: '24h', label: '近 24 小时' },
      { value: '7d', label: '近 7 天' },
    ],
    type_options: [
      { value: 'water_level', label: '水位数据' },
      { value: 'rainfall', label: '雨量数据' },
      { value: 'faults', label: '故障记录' },
    ],
  };
}

// === 固件升级面板 ===
export function buildFirmwareUpdate(stationId: string): FirmwareUpdatePanel {
  return {
    station_id: stationId,
    current_version: 'v1.2.3',
    target_version: 'v1.3.0',
    changelog: [
      '✓ 新增雨量计堵塞自动检测',
      '✓ 修复 T2 涨落率误报问题',
      '✓ 视频 AI 模型升级（置信度 +5%）',
      '✓ 性能优化（启动时间 -30%）',
    ],
    estimated_seconds: 180,
  };
}

// === 参数批量编辑面板 ===
export function buildParamBatch(stationId: string, currentQueue: ParamChange[]): ParamBatchPanel {
  const queuedIds = new Set(currentQueue.map((c) => c.param_id));
  const params = Object.values(PARAM_DEFS).map((def) => {
    const queued = currentQueue.find((c) => c.param_id === def.id);
    return {
      param_id: def.id,
      param_name: def.name,
      unit: def.unit,
      current_value: queued?.new_value ?? def.default,
      new_value: queued?.new_value ?? def.default,
      min: def.min,
      max: def.max,
      step: def.step,
      changed: queuedIds.has(def.id),
    };
  });
  return { station_id: stationId, params };
}

function getSuggestedActions(action: Fault['action']): string[] {
  if (action === 'need_dispatch') {
    return ['派人到现场核实', '检查视频画面是否清晰', '查看上下游水位是否同步'];
  }
  if (action === 'remote_handled') {
    return ['持续观察', '下次巡检重点检查', '无需派人'];
  }
  return ['保持当前采样频率', '定期回看'];
}