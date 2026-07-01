'use client';

import { useSiteStore } from '@/stores/siteStore';

export function ParamQueueBanner() {
  const queue = useSiteStore((s) => s.paramQueue);
  const clearQueue = useSiteStore((s) => s.clearQueue);

  if (!queue || queue.queue_length === 0) return null;

  return (
    <div className="rounded-xl border-2 border-status-blue bg-status-blue/10 p-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-body font-semibold">📋 待下发 {queue.queue_length} 项</span>
        <button
          onClick={clearQueue}
          className="text-caption text-text-secondary hover:text-text-primary"
        >
          清空
        </button>
      </div>
      <div className="space-y-1">
        {queue.changes.map((c) => (
          <div key={c.param_id} className="text-caption text-text-secondary flex justify-between">
            <span>{c.param_name}</span>
            <span>
              <span className="text-text-muted">{c.old_value}</span>
              {' → '}
              <span className="text-status-blue">{c.new_value}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}