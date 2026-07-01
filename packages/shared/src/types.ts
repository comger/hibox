// 共享类型定义 — 跨前后端使用
// 设计原则：APP 视角（v0.4），只关心"有没有事、要不要派人、怎么改"

export type FaultLevel = 'red' | 'yellow' | 'green';
export type FaultAction = 'need_dispatch' | 'remote_handled' | 'watch';

export interface Station {
  station_id: string;
  name: string;
  location: string;
  alert_threshold: number; // 米
}

export interface WaterStatus {
  station_id: string;
  water_level: number;        // 当前水位（米）
  threshold: number;          // 当前告警阈值
  alert_active: boolean;      // 是否正在告警
  data_sources: {
    radar: { ok: boolean; note?: string };
    video: { ok: boolean; note?: string };
    rainfall: { ok: boolean; note?: string };
  };
  timestamp: string;
}

export interface Fault {
  fault_id: string;
  station_id: string;
  level: FaultLevel;
  title: string;            // 一句话标题
  cause: string;             // 大白话原因
  action: FaultAction;       // 关键决策
  sources: string[];         // 用了哪些数据源
  timestamp: string;
  handled: boolean;
}

export interface VideoSnapshot {
  snapshot_url: string;
  scene: 'normal' | 'rainstorm' | 'night' | 'debris';
  confidence: number;
  water_level_reading: number | null;
  ai_note: string;
}

export interface Rainfall {
  cumulative_mm: number;
  intensity_mmh: number;
  series: Array<{ time: string; mm: number }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  route?: 'local' | 'cloud';
  cards?: ChatCard[];
  timestamp: string;
}

// === 扩展的 UI 卡片类型（LLM 编排） ===

// 状态仪表盘 — 单站点全貌
export interface StationDashboard {
  station_id: string;
  station_name: string;
  water_level: number;
  threshold: number;
  alert_active: boolean;
  data_sources: WaterStatus['data_sources'];
  trend_24h: Array<{ time: string; level: number }>;
  rainfall_today_mm: number;
  video_scene: string;
  video_confidence: number;
  faults_count: number;
  updated_at: string;
}

// 阈值配置面板
export interface ThresholdConfigPanel {
  station_id: string;
  current_value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  param_id: string;
  param_name: string;
  description: string;        // 影响说明："超过此值触发红色告警"
  suggested_values: number[]; // 推荐值
  impact_preview: {           // 改后影响预览
    will_alert: boolean;
    nearest_recent: number;   // 最近一次接近此阈值的事件
    current_water_level: number;
  };
}

// 视频查看器面板
export interface VideoViewerPanel {
  station_id: string;
  snapshots: Array<{
    url: string;
    scene: string;
    confidence: number;
    ai_note: string;
    captured_at: string;
  }>;
  current_index: number;
}

// 故障详情抽屉
export interface FaultDetailPanel {
  fault: Fault;
  related_events: Array<{ time: string; type: string; note: string }>;
  suggested_actions: string[];
}

// 导出向导
export interface ExportWizardPanel {
  station_id: string;
  default_scope: 'today' | '24h' | '7d';
  default_data_type: 'water_level' | 'rainfall' | 'faults';
  scope_options: Array<{ value: string; label: string }>;
  type_options: Array<{ value: string; label: string }>;
}

// 固件升级面板
export interface FirmwareUpdatePanel {
  station_id: string;
  current_version: string;
  target_version: string;
  changelog: string[];
  estimated_seconds: number;
}

// 参数批量编辑面板
export interface ParamBatchPanel {
  station_id: string;
  params: Array<{
    param_id: string;
    param_name: string;
    unit: string;
    current_value: number;
    new_value: number;
    min: number;
    max: number;
    step: number;
    changed: boolean;
  }>;
}

export type ChatCard =
  | { type: 'status'; data: WaterStatus }
  | { type: 'station_dashboard'; data: StationDashboard }  // 新增
  | { type: 'fault_list'; data: { faults: Fault[] } }
  | { type: 'fault_detail'; data: FaultDetailPanel }      // 新增
  | { type: 'video'; data: VideoViewerPanel }             // 升级
  | { type: 'chart'; data: { series: Array<{ time: string; level: number }> } }
  | { type: 'param_queue'; data: ParamQueueState }
  | { type: 'param_batch'; data: ParamBatchPanel }        // 新增
  | { type: 'threshold_config'; data: ThresholdConfigPanel } // 新增
  | { type: 'firmware_update'; data: FirmwareUpdatePanel }   // 新增
  | { type: 'export_wizard'; data: ExportWizardPanel }       // 新增
  | { type: 'export'; data: { download_url: string; file_size_kb: number } };
  | { type: 'video'; data: VideoSnapshot }
  | { type: 'chart'; data: { series: Array<{ time: string; level: number }> } }
  | { type: 'param_queue'; data: ParamQueueState }
  | { type: 'confirm'; data: ConfirmData }
  | { type: 'progress'; data: ProgressData }
  | { type: 'export'; data: { download_url: string; file_size_kb: number } };

export interface ConfirmData {
  title: string;
  description: string;
  confirm_label?: string;
  cancel_label?: string;
  payload: Record<string, any>;
}

export interface ProgressData {
  label: string;
  current: number;
  total: number;
  status: 'running' | 'completed' | 'failed' | 'rolling_back';
  failed_param_id?: string;
}