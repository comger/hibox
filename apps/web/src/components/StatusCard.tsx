'use client';

import { useEffect, useState } from 'react';
import { useSiteStore } from '@/stores/siteStore';

export function StatusCard() {
  const status = useSiteStore((s) => s.status);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!status) {
    return (
      <div className="rounded-2xl bg-bg-card border border-white/10 p-6 animate-pulse">
        <div className="h-32" />
      </div>
    );
  }

  const levelText = status.alert_active ? '超警' : '正常';
  const diff = (status.water_level - status.threshold).toFixed(2);
  const statusColor = status.alert_active ? 'text-status-red' : 'text-status-green';
  const bgTint = status.alert_active ? 'bg-status-red/10' : 'bg-status-green/10';

  return (
    <div className={`rounded-2xl ${bgTint} border border-white/10 p-6`}>
      <div className="flex justify-between items-center mb-4">
        <span className="text-caption text-text-secondary">5 号水位站</span>
        <span className="text-caption text-text-muted">
          {mounted ? new Date(status.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
        </span>
      </div>

      <div className="text-center my-6">
        <div className={`text-display font-bold leading-none ${statusColor}`}>
          {status.water_level.toFixed(2)}
          <span className="text-2xl ml-2 text-text-secondary">m</span>
        </div>
        <div className={`text-title mt-3 ${statusColor}`}>
          {status.alert_active ? `⚠️ ${levelText} ${diff} 米` : `✓ ${levelText}`}
        </div>
      </div>

      <div className="flex justify-around mt-6 pt-4 border-t border-white/5">
        <SourceBadge label="雷达" ok={status.data_sources.radar.ok} note={status.data_sources.radar.note} />
        <SourceBadge label="视频" ok={status.data_sources.video.ok} note={status.data_sources.video.note} />
        <SourceBadge label="雨量" ok={status.data_sources.rainfall.ok} note={status.data_sources.rainfall.note} />
      </div>
    </div>
  );
}

function SourceBadge({ label, ok, note }: { label: string; ok: boolean; note?: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className={`text-body font-semibold ${ok ? 'text-status-green' : 'text-text-muted'}`}>
        {label} {ok ? '✓' : '✗'}
      </div>
      {note && (
        <div className="text-caption text-text-muted mt-1 text-center max-w-[100px]">
          {note}
        </div>
      )}
    </div>
  );
}