// 共享类型（前端使用，简化版）
export type FaultLevel = 'red' | 'yellow' | 'green';
export type FaultAction = 'need_dispatch' | 'remote_handled' | 'watch';

export interface WaterStatus {
  station_id: string;
  water_level: number;
  threshold: number;
  alert_active: boolean;
  data_sources: {
    radar: { ok: boolean; note?: string };
    video: { ok: boolean; note?: string };
    rainfall: { ok: boolean; note?: string };
  };
  timestamp: string;
}

export interface Fault {
  fault_id: string;
  level: FaultLevel;
  title: string;
  cause: string;
  action: FaultAction;
  sources: string[];
  timestamp: string;
  handled: boolean;
}

export interface ParamChange {
  param_id: string;
  param_name: string;
  old_value: number;
  new_value: number;
  changed_at: string;
}

export interface ParamQueueState {
  station_id: string;
  queue_length: number;
  changes: ParamChange[];
}

export interface ConfirmData {
  title: string;
  description: string;
  confirm_label?: string;
  cancel_label?: string;
  action: string;
}

// === LLM 编排的 UI 卡片类型 ===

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

export interface ThresholdConfigPanel {
  station_id: string;
  current_value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  param_id: string;
  param_name: string;
  description: string;
  suggested_values: number[];
  impact_preview: {
    will_alert: boolean;
    nearest_recent: number;
    current_water_level: number;
  };
}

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

export interface FaultDetailPanel {
  fault: Fault;
  related_events: Array<{ time: string; type: string; note: string }>;
  suggested_actions: string[];
}

export interface ExportWizardPanel {
  station_id: string;
  default_scope: 'today' | '24h' | '7d';
  default_data_type: 'water_level' | 'rainfall' | 'faults';
  scope_options: Array<{ value: string; label: string }>;
  type_options: Array<{ value: string; label: string }>;
}

export interface FirmwareUpdatePanel {
  station_id: string;
  current_version: string;
  target_version: string;
  changelog: string[];
  estimated_seconds: number;
}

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