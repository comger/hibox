'use client';

import { useEffect, useState } from 'react';
import { useChatStore } from '@/stores/chatStore';
import { useSiteStore } from '@/stores/siteStore';
import type { ConfirmData, ChatCard, ProgressView } from '@/stores/chatStore';
import type { ParamQueueState, WaterStatus, Fault } from '@/lib/types';
import {
  StationDashboardPanel,
  ThresholdConfigPanelView,
  FaultDetailPanelView,
  FirmwareUpdatePanelView,
  ExportWizardPanelView,
  ParamBatchPanelView,
} from './Panels';

export function ChatPanel() {
  const bubbles = useChatStore((s) => s.bubbles);
  const sending = useChatStore((s) => s.sending);
  const route = useChatStore((s) => s.route);
  const pendingConfirm = useChatStore((s) => s.pendingConfirm);
  const confirmDispatch = useChatStore((s) => s.confirmDispatch);
  const cancelDispatch = useChatStore((s) => s.cancelDispatch);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="space-y-3">
      {mounted && route && (
        <div className={`text-caption px-3 py-1 rounded-full inline-block ${
          route === 'local' ? 'bg-status-green/20 text-status-green' : 'bg-status-blue/20 text-status-blue'
        }`}>
          {route === 'local' ? '⚡ 即时响应' : '🧠 云端推理中...'}
        </div>
      )}

      {mounted && bubbles.map((b) => (
        <div
          key={b.id}
          className={`flex ${b.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[80%] rounded-2xl px-4 py-3 ${
              b.role === 'user' ? 'bg-status-blue/30' : 'bg-bg-card border border-white/10'
            }`}
          >
            {b.role === 'user' ? (
              <div className="text-body">{b.text}</div>
            ) : (
              <>
                {b.text && <div className="text-body whitespace-pre-wrap">{b.text}</div>}
                {b.cards?.map((c, i) => <CardRenderer key={i} card={c} />)}
                {b.progress && <ProgressRenderer progress={b.progress} />}
              </>
            )}
          </div>
        </div>
      ))}

      {mounted && sending && (
        <div className="text-caption text-text-muted">⏳ 思考中…</div>
      )}

      {mounted && pendingConfirm && (
        <ConfirmDialog
          data={pendingConfirm}
          onConfirm={confirmDispatch}
          onCancel={cancelDispatch}
        />
      )}
    </div>
  );
}

function CardRenderer({ card }: { card: ChatCard }) {
  switch (card.type) {
    case 'status':
      return <StatusInline data={card.data} />;
    case 'station_dashboard':
      return <StationDashboardPanel data={card.data} />;
    case 'fault_list':
      return <FaultListInline faults={card.data.faults} />;
    case 'fault_detail':
      return <FaultDetailPanelView data={card.data} />;
    case 'param_queue':
      return <ParamQueueInline data={card.data} />;
    case 'param_batch':
      return <ParamBatchPanelView data={card.data} />;
    case 'threshold_config':
      return <ThresholdConfigPanelView data={card.data} />;
    case 'firmware_update':
      return <FirmwareUpdatePanelView data={card.data} />;
    case 'export_wizard':
      return <ExportWizardPanelView data={card.data} />;
    case 'export':
      return (
        <div className="mt-2 p-3 bg-status-green/10 border border-status-green/30 rounded-lg">
          <div className="text-caption text-status-green">✓ 已生成 CSV</div>
          <a href={`http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:8787${card.data.download_url}`} className="text-caption underline">
            下载（{card.data.file_size_kb} KB）
          </a>
        </div>
      );
  }
}

function StatusInline({ data }: { data: WaterStatus }) {
  return (
    <div className="mt-2 text-caption text-text-secondary">
      阈值 {data.threshold} · {data.alert_active ? '⚠️ 告警中' : '✓ 正常'}
    </div>
  );
}

function FaultListInline({ faults }: { faults: Fault[] }) {
  return (
    <div className="mt-2 space-y-1">
      {faults.slice(0, 3).map((f) => (
        <div key={f.fault_id} className="text-caption text-text-secondary">
          • {f.title}
        </div>
      ))}
    </div>
  );
}

function ParamQueueInline({ data }: { data: ParamQueueState }) {
  return (
    <div className="mt-2 space-y-1">
      {data.changes.map((c) => (
        <div key={c.param_id} className="text-caption text-text-secondary">
          {c.param_name}: {c.old_value} → <span className="text-status-blue">{c.new_value}</span>
        </div>
      ))}
    </div>
  );
}

function ProgressRenderer({ progress }: { progress: ProgressView }) {
  const percent = progress.total ? Math.round((progress.applied / progress.total) * 100) : 0;
  const label = progress.status === 'completed' ? '✓ 下发完成' :
                progress.status === 'failed' ? `✗ 下发失败${progress.failed_param_id ? ` (${progress.failed_param_id})` : ''}` :
                progress.status === 'rolling_back' ? '⏪ 回滚中...' :
                `⏳ 下发中 ${progress.applied}/${progress.total}`;

  const barColor = progress.status === 'failed' ? 'bg-status-red' :
                   progress.status === 'completed' ? 'bg-status-green' :
                   'bg-status-blue';

  return (
    <div className="mt-2">
      <div className="text-caption mb-1">{label}</div>
      <div className="h-2 bg-white/10 rounded overflow-hidden">
        <div className={`h-full ${barColor} transition-all`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function ConfirmDialog({ data, onConfirm, onCancel }: {
  data: ConfirmData;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="rounded-xl border-2 border-status-yellow bg-status-yellow/10 p-4">
      <div className="text-body font-semibold mb-2">{data.title}</div>
      <div className="text-caption text-text-secondary mb-4">{data.description}</div>
      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="flex-1 py-3 rounded-lg bg-white/10 text-body"
        >
          {data.cancel_label ?? '取消'}
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 py-3 rounded-lg bg-status-blue text-body font-semibold"
        >
          {data.confirm_label ?? '确认'}
        </button>
      </div>
    </div>
  );
}