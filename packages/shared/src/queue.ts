// 调参队列类型

import type { ParamId } from './params';

export interface ParamChange {
  param_id: ParamId;
  param_name: string;
  old_value: number;
  new_value: number;
  changed_at: string;
}

export interface ParamQueue {
  station_id: string;
  changes: Map<ParamId, ParamChange>;
  created_at: string;
  updated_at: string;
}

export interface ParamQueueState {
  station_id: string;
  queue_length: number;
  changes: ParamChange[];
}