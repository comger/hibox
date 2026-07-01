// 真实数据 Store — 从后端 REST API 拉取
import { create } from 'zustand';
import { apiGet, apiPost } from '@/lib/api';
import type {
  WaterStatus,
  Fault,
  ParamQueueState,
} from '@/lib/types';

interface SiteState {
  status: WaterStatus | null;
  faults: Fault[];
  paramQueue: ParamQueueState | null;
  loading: boolean;
  initialized: boolean;  // 是否已经从 API 拉过数据

  refresh: () => Promise<void>;
  triggerDemo: (scenario: string) => Promise<void>;
  resetDemo: () => Promise<void>;
  enqueueParam: (paramId: string, value: number) => Promise<void>;
  clearQueue: () => Promise<void>;
  removeFromQueue: (paramId: string) => Promise<void>;
  markHandled: (faultId: string) => Promise<void>;
}

export const useSiteStore = create<SiteState>((set, get) => ({
  // 全部初始化为 null — SSR 和客户端首次渲染一致
  status: null,
  faults: [],
  paramQueue: null,
  loading: false,
  initialized: false,

  refresh: async () => {
    set({ loading: true });
    try {
      const [statusR, faultsR, queueR] = await Promise.all([
        apiGet<any>('/api/status'),
        apiGet<any>('/api/faults/ST-005'),
        apiGet<any>('/api/params/ST-005/preview'),
      ]);
      set({
        status: statusR.data,
        faults: faultsR.data?.faults ?? [],
        paramQueue: queueR.data ?? null,
        initialized: true,
      });
    } catch (err) {
      // 静默失败：UI 用 initialized 标记即可，不污染 console
      console.warn('[site] refresh failed:', err instanceof Error ? err.message : err);
      set({ initialized: true });
    } finally {
      set({ loading: false });
    }
  },

  triggerDemo: async (scenario: string) => {
    await apiPost(`/api/demo/${scenario}`);
    await get().refresh();
  },

  resetDemo: async () => {
    await apiPost('/api/demo/reset');
    await get().refresh();
  },

  enqueueParam: async (paramId: string, value: number) => {
    await apiPost('/api/params/enqueue', {
      station_id: 'ST-005',
      param_id: paramId,
      new_value: value,
    });
    await get().refresh();
  },

  clearQueue: async () => {
    await apiPost('/api/params/ST-005/clear');
    await get().refresh();
  },

  removeFromQueue: async (paramId: string) => {
    await fetch(`http://${window.location.hostname}:8787/api/params/ST-005/${paramId}`, {
      method: 'DELETE',
    });
    await get().refresh();
  },

  markHandled: async (faultId: string) => {
    await apiPost(`/api/faults/${faultId}/handle`);
    await get().refresh();
  },
}));