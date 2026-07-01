// 对话 Store
import { create } from 'zustand';
import type { SSEEvent } from '@/lib/api';
import { sendChat, apiGet, apiPost } from '@/lib/api';
import { speak } from '@/lib/tts';
import type {
  WaterStatus,
  Fault,
  ParamQueueState,
  ConfirmData,
  StationDashboard,
  ThresholdConfigPanel,
  VideoViewerPanel,
  FaultDetailPanel,
  ExportWizardPanel,
  FirmwareUpdatePanel,
  ParamBatchPanel,
} from '@/lib/types';

export interface ChatBubble {
  id: string;
  role: 'user' | 'bot';
  text: string;
  route?: 'local' | 'cloud';
  cards?: ChatCard[];
  confirm?: ConfirmData;
  progress?: ProgressView;
  timestamp: number;
}

export type ChatCard =
  | { type: 'status'; data: WaterStatus }
  | { type: 'station_dashboard'; data: StationDashboard }
  | { type: 'fault_list'; data: { faults: Fault[] } }
  | { type: 'fault_detail'; data: FaultDetailPanel }
  | { type: 'video'; data: VideoViewerPanel }
  | { type: 'chart'; data: { series: Array<{ time: string; level: number }> } }
  | { type: 'param_queue'; data: ParamQueueState }
  | { type: 'param_batch'; data: ParamBatchPanel }
  | { type: 'threshold_config'; data: ThresholdConfigPanel }
  | { type: 'firmware_update'; data: FirmwareUpdatePanel }
  | { type: 'export_wizard'; data: ExportWizardPanel }
  | { type: 'export'; data: { download_url: string; file_size_kb: number } };

export interface ProgressView {
  total: number;
  applied: number;
  status: 'running' | 'completed' | 'failed' | 'rolling_back';
  failed_param_id?: string;
  items: Array<{ param_id: string; status: 'pending' | 'done' | 'failed' | 'rolled_back' }>;
}

interface ChatState {
  bubbles: ChatBubble[];
  sending: boolean;
  route: 'local' | 'cloud' | null;
  pendingConfirm: ConfirmData | null;
  paramQueue: ParamQueueState | null;

  send: (text: string) => Promise<void>;
  confirmDispatch: () => Promise<void>;
  cancelDispatch: () => void;
  clearChat: () => void;
}

let bubbleIdCounter = 0;
const nextId = () => `b-${Date.now()}-${++bubbleIdCounter}`;

export const useChatStore = create<ChatState>((set, get) => ({
  bubbles: [],
  sending: false,
  route: null,
  pendingConfirm: null,
  paramQueue: null,

  send: async (text: string) => {
    set({ sending: true, route: null });

    // 用户消息
    const userBubble: ChatBubble = {
      id: nextId(),
      role: 'user',
      text,
      timestamp: Date.now(),
    };
    set({ bubbles: [...get().bubbles, userBubble] });

    // 临时 bot bubble 累积
    const botId = nextId();
    let textAccum = '';
    let cardsAccum: ChatCard[] = [];
    let progressView: ProgressView | null = null;

    try {
      for await (const ev of sendChat(text)) {
        handleEvent(ev, botId, {
          onText: (s) => { textAccum += (textAccum ? '\n' : '') + s; },
          onCard: (c) => { cardsAccum.push(c); },
          onProgress: (p) => { progressView = p; },
          onRoute: (r) => set({ route: r }),
          onConfirm: (c) => set({ pendingConfirm: c }),
          onQueue: (q) => set({ paramQueue: q }),
          onFlush: () => {
            const bot: ChatBubble = {
              id: botId,
              role: 'bot',
              text: textAccum,
              cards: cardsAccum.length ? [...cardsAccum] : undefined,
              progress: progressView ?? undefined,
              route: get().route ?? undefined,
              timestamp: Date.now(),
            };
            set({ bubbles: [...get().bubbles.filter(b => b.id !== botId), bot] });
            // TTS 朗读（短文本）
            if (textAccum && textAccum.length < 80) {
              speak(textAccum);
            }
          },
          onReset: () => { textAccum = ''; cardsAccum = []; progressView = null; },
        });
      }
    } catch (err) {
      console.error('[chat] error:', err);
      set({
        bubbles: [
          ...get().bubbles,
          {
            id: botId,
            role: 'bot',
            text: `出错：${err}`,
            timestamp: Date.now(),
          },
        ],
      });
    } finally {
      set({ sending: false });
    }
  },

  confirmDispatch: async () => {
    set({ pendingConfirm: null });
    // 触发实际下发（对话流会收到 confirm 事件进入下发路径）
    await get().send('确认');
  },

  cancelDispatch: () => {
    set({ pendingConfirm: null });
    get().send('取消');
  },

  clearChat: () => set({ bubbles: [], route: null, pendingConfirm: null }),
}));

interface EventHandlers {
  onText: (s: string) => void;
  onCard: (c: ChatCard) => void;
  onProgress: (p: ProgressView) => void;
  onRoute: (r: 'local' | 'cloud') => void;
  onConfirm: (c: ConfirmData) => void;
  onQueue: (q: ParamQueueState) => void;
  onFlush: () => void;
  onReset: () => void;
}

function handleEvent(ev: SSEEvent, _botId: string, h: EventHandlers) {
  switch (ev.event) {
    case 'route':
      h.onRoute(ev.data.type);
      h.onFlush();
      h.onReset();
      break;
    case 'message': {
      const { type, content, card, confirm } = ev.data;
      if (type === 'text' && content) {
        h.onText(content);
      } else if (type === 'card' && card) {
        h.onCard(card);
        if (card.type === 'param_queue') h.onQueue(card.data);
      } else if (type === 'confirm' && confirm) {
        h.onConfirm(confirm);
      }
      h.onFlush();
      break;
    }
    case 'dispatch': {
      const d = ev.data;
      h.onProgress(buildProgress(d));
      h.onFlush();
      break;
    }
    case 'done':
      h.onFlush();
      break;
  }
}

function buildProgress(ev: any): ProgressView {
  // 从事件流累加
  const view: ProgressView = {
    total: ev.total ?? 0,
    applied: 0,
    status: 'running',
    items: [],
  };
  // 这里简化：每次 dispatch 事件触发时刷新整个视图（实际应有累加逻辑）
  if (ev.type === 'start') {
    view.total = ev.total;
    view.items = Array(ev.total).fill({ param_id: '', status: 'pending' });
  } else if (ev.type === 'item_done') {
    view.status = 'running';
    view.applied += 1;
    view.items.push({ param_id: ev.param_id, status: 'done' });
  } else if (ev.type === 'item_failed') {
    view.status = 'failed';
    view.failed_param_id = ev.param_id;
  } else if (ev.type === 'rollback') {
    view.status = 'rolling_back';
  } else if (ev.type === 'completed') {
    view.status = 'completed';
    view.applied = ev.applied;
  } else if (ev.type === 'failed') {
    view.status = 'failed';
  }
  return view;
}