'use client';

import { useSiteStore } from '@/stores/siteStore';

const SCENARIOS = [
  { id: 'rainstorm', label: '🌧️ 触发暴雨', color: 'bg-blue-600' },
  { id: 'night', label: '🌙 触发黑夜', color: 'bg-indigo-600' },
  { id: 'radar-fault', label: '📡 雷达故障', color: 'bg-red-600' },
  { id: 'rain-gauge-blocked', label: '🌧️ 雨量筒堵塞', color: 'bg-yellow-600' },
  { id: 'upstream-breach', label: '💥 上游溃坝', color: 'bg-red-700' },
];

interface DemoConsoleProps {
  open: boolean;
  onClose: () => void;
}

export function DemoConsole({ open, onClose }: DemoConsoleProps) {
  const triggerDemo = useSiteStore((s) => s.triggerDemo);
  const resetDemo = useSiteStore((s) => s.resetDemo);

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />}

      <div
        className={`fixed right-0 top-0 bottom-0 w-72 bg-bg-elevated z-50 transform transition-transform ${
          open ? 'translate-x-0' : 'translate-x-full'
        } overflow-y-auto`}
      >
        <div className="p-4 border-b border-white/10 flex justify-between items-center">
          <h2 className="text-body font-semibold">🎬 演示控制台</h2>
          <button onClick={onClose} className="text-2xl">×</button>
        </div>

        <div className="p-4 space-y-3">
          <div className="text-caption text-text-muted mb-2">点击切换演示场景</div>

          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              onClick={() => triggerDemo(s.id)}
              className={`w-full ${s.color} hover:opacity-80 rounded-xl text-body font-medium`}
              style={{ height: '56px' }}
            >
              {s.label}
            </button>
          ))}

          <div className="border-t border-white/10 my-4" />

          <button
            onClick={resetDemo}
            className="w-full bg-white/10 hover:bg-white/20 rounded-xl text-body font-medium"
            style={{ height: '56px' }}
          >
            🔄 一键重置
          </button>
        </div>
      </div>
    </>
  );
}