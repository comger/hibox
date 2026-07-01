import { create } from 'zustand';

export interface MockStatus {
  station_id: string;
  station_name: string;
  water_level: number;
  threshold: number;
  alert_active: boolean;
  sources: {
    radar: { ok: boolean; note?: string };
    video: { ok: boolean; note?: string };
    rainfall: { ok: boolean; note?: string };
  };
  updated_at: string;
}

export interface MockFault {
  fault_id: string;
  level: 'red' | 'yellow' | 'green';
  title: string;
  cause: string;
  action: 'need_dispatch' | 'remote_handled' | 'watch';
  sources: string[];
  timestamp: string;
  handled: boolean;
}

export interface MockVideoSnapshot {
  snapshot_url: string;
  scene: 'normal' | 'rainstorm' | 'night' | 'debris';
  confidence: number;
  ai_note: string;
}

interface DemoState {
  // 站点状态
  status: MockStatus;

  // 故障列表
  faults: MockFault[];

  // 视频
  video: MockVideoSnapshot;

  // 演示场景
  scenarioFlags: {
    radar_fault: boolean;
    rain_gauge_blocked: boolean;
    upstream_breach: boolean;
  };

  // 操作
  triggerRainstorm: () => void;
  triggerNight: () => void;
  triggerRadarFault: () => void;
  triggerRainGaugeBlocked: () => void;
  triggerUpstreamBreach: () => void;
  resetDemo: () => void;
}

const initialStatus: MockStatus = {
  station_id: 'ST-005',
  station_name: '5 号水位站',
  water_level: 5.82,
  threshold: 5.5,
  alert_active: true,
  sources: {
    radar: { ok: true },
    video: { ok: true },
    rainfall: { ok: true },
  },
  updated_at: new Date().toISOString(),
};

const initialFaults: MockFault[] = [
  {
    fault_id: 'F-001',
    level: 'red',
    title: '水位超警 0.32 米',
    cause: '暴雨导致水位快速上涨',
    action: 'need_dispatch',
    sources: ['radar', 'video'],
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    handled: false,
  },
];

const initialVideo: MockVideoSnapshot = {
  snapshot_url: '/scenarios/normal.svg',
  scene: 'normal',
  confidence: 0.96,
  ai_note: '水尺清晰，视野良好',
};

const SCENE_MAP = {
  normal: {
    snapshot_url: '/scenarios/normal.svg',
    scene: 'normal' as const,
    confidence: 0.96,
    ai_note: '水尺清晰，视野良好',
  },
  rainstorm: {
    snapshot_url: '/scenarios/rainstorm.svg',
    scene: 'rainstorm' as const,
    confidence: 0.72,
    ai_note: '暴雨，画面模糊',
  },
  night: {
    snapshot_url: '/scenarios/night.svg',
    scene: 'night' as const,
    confidence: 0.81,
    ai_note: '夜间低光照，已切红外',
  },
  debris: {
    snapshot_url: '/scenarios/debris.svg',
    scene: 'debris' as const,
    confidence: 0.65,
    ai_note: '水面有漂浮物干扰',
  },
};

export const useDemoStore = create<DemoState>((set) => ({
  status: initialStatus,
  faults: initialFaults,
  video: initialVideo,
  scenarioFlags: {
    radar_fault: false,
    rain_gauge_blocked: false,
    upstream_breach: false,
  },

  triggerRainstorm: () => {
    set((s) => ({
      video: SCENE_MAP.rainstorm,
      status: {
        ...s.status,
        water_level: 5.92,
        sources: {
          ...s.status.sources,
          video: { ok: true, note: '置信度低，已切雷达为主' },
        },
        updated_at: new Date().toISOString(),
      },
    }));
  },

  triggerNight: () => {
    set((s) => ({
      video: SCENE_MAP.night,
      status: {
        ...s.status,
        sources: {
          ...s.status.sources,
          video: { ok: true, note: '夜间模式，置信度中' },
        },
      },
    }));
  },

  triggerRadarFault: () => {
    const fault: MockFault = {
      fault_id: `F-${Date.now()}`,
      level: 'red',
      title: '雷达信号丢失',
      cause: '雷达读数持续异常，已切视频为主',
      action: 'need_dispatch',
      sources: ['video'],
      timestamp: new Date().toISOString(),
      handled: false,
    };
    set((s) => ({
      status: {
        ...s.status,
        sources: {
          radar: { ok: false, note: '信号丢失' },
          video: { ok: true },
          rainfall: { ok: true },
        },
        updated_at: new Date().toISOString(),
      },
      faults: [fault, ...s.faults],
      scenarioFlags: { ...s.scenarioFlags, radar_fault: true },
    }));
  },

  triggerRainGaugeBlocked: () => {
    const fault: MockFault = {
      fault_id: `F-${Date.now()}`,
      level: 'yellow',
      title: '雨量计可能堵塞',
      cause: '水位上涨但雨量为 0，因果链断裂',
      action: 'remote_handled',
      sources: ['radar'],
      timestamp: new Date().toISOString(),
      handled: false,
    };
    set((s) => ({
      status: {
        ...s.status,
        sources: {
          ...s.status.sources,
          rainfall: { ok: false, note: '疑似堵塞' },
        },
      },
      faults: [fault, ...s.faults],
      scenarioFlags: { ...s.scenarioFlags, rain_gauge_blocked: true },
    }));
  },

  triggerUpstreamBreach: () => {
    const fault: MockFault = {
      fault_id: `F-${Date.now()}`,
      level: 'red',
      title: '上游溃坝 — 真实险情',
      cause: '水位骤升 + 上游放水事件，建议启动应急',
      action: 'need_dispatch',
      sources: ['radar', 'upstream'],
      timestamp: new Date().toISOString(),
      handled: false,
    };
    set((s) => ({
      status: {
        ...s.status,
        water_level: 6.45,
        updated_at: new Date().toISOString(),
      },
      faults: [fault, ...s.faults],
      scenarioFlags: { ...s.scenarioFlags, upstream_breach: true },
    }));
  },

  resetDemo: () => {
    set({
      status: { ...initialStatus, updated_at: new Date().toISOString() },
      faults: [...initialFaults],
      video: initialVideo,
      scenarioFlags: {
        radar_fault: false,
        rain_gauge_blocked: false,
        upstream_breach: false,
      },
    });
  },
}));