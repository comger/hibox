'use client';

import { useEffect, useState } from 'react';
import { useSiteStore } from '@/stores/siteStore';
import type { Fault } from '@/lib/types';

const LEVEL_COLOR: Record<Fault['level'], string> = {
  red: 'border-status-red bg-status-red/10',
  yellow: 'border-status-yellow bg-status-yellow/10',
  green: 'border-status-green bg-status-green/10',
};

const LEVEL_TEXT: Record<Fault['level'], string> = {
  red: '🚨 红色',
  yellow: '⚠️ 黄色',
  green: '✓ 绿色',
};

const ACTION_LABEL: Record<Fault['action'], string> = {
  need_dispatch: '建议派人',
  remote_handled: '已远程处理',
  watch: '持续观察',
};

function timeAgo(iso: string, mounted: boolean): string {
  if (!mounted) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  return `${Math.floor(min / 60)} 小时前`;
}

export function FaultList() {
  const faults = useSiteStore((s) => s.faults);
  const markHandled = useSiteStore((s) => s.markHandled);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (faults.length === 0) {
    return (
      <div className="text-center text-text-muted py-6">暂无故障</div>
    );
  }

  return (
    <div className="space-y-3">
      {faults.filter(f => !f.handled).slice(0, 5).map((f) => (
        <div key={f.fault_id} className={`rounded-xl border-2 p-4 ${LEVEL_COLOR[f.level]}`}>
          <div className="flex justify-between items-start mb-2">
            <span className="text-caption font-semibold">{LEVEL_TEXT[f.level]}</span>
            <span className="text-caption text-text-muted" suppressHydrationWarning>
              {timeAgo(f.timestamp, mounted)}
            </span>
          </div>
          <div className="text-body font-semibold mb-1">{f.title}</div>
          <div className="text-caption text-text-secondary mb-3">{f.cause}</div>
          <div className="flex items-center justify-between">
            <span className="text-caption text-text-secondary">{ACTION_LABEL[f.action]}</span>
            <button
              className="text-caption px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20"
              onClick={() => markHandled(f.fault_id)}
            >
              标记已处理
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}