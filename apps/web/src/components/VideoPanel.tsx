'use client';

import { useSiteStore } from '@/stores/siteStore';

const SCENE_EMOJI = {
  normal: '☀️',
  rainstorm: '🌧️',
  night: '🌙',
  debris: '🍂',
};

const SCENE_LABEL = {
  normal: '正常',
  rainstorm: '暴雨',
  night: '黑夜',
  debris: '漂浮物',
};

export function VideoPanel() {
  const status = useSiteStore((s) => s.status);

  // 从 data_sources.video.note 反推场景（演示用简化）
  const note = status?.data_sources.video.note ?? '';
  const isRainstorm = note.includes('暴雨');
  const isNight = note.includes('夜间') || note.includes('黑夜');
  const isDebris = note.includes('漂浮物');

  let scene: keyof typeof SCENE_EMOJI = 'normal';
  if (isRainstorm) scene = 'rainstorm';
  else if (isNight) scene = 'night';
  else if (isDebris) scene = 'debris';

  // 置信度（演示用固定值）
  const conf = isRainstorm ? 0.72 : isNight ? 0.81 : isDebris ? 0.65 : 0.96;
  const confColor = conf >= 0.9 ? 'text-status-green' : conf >= 0.75 ? 'text-status-yellow' : 'text-status-red';

  return (
    <div className="rounded-2xl bg-bg-card border border-white/10 p-4">
      <div className="flex justify-between items-center mb-3">
        <span className="text-body font-semibold">📷 现场画面</span>
        <span className="text-caption text-text-muted">
          {SCENE_LABEL[scene]} · <span className={confColor}>{(conf * 100).toFixed(0)}%</span>
        </span>
      </div>

      <div className="aspect-video rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center mb-3">
        <div className="text-center">
          <div className="text-5xl mb-2">{SCENE_EMOJI[scene]}</div>
          <div className="text-caption text-text-secondary">
            {isRainstorm ? '暴雨，画面模糊' :
             isNight ? '夜间低光照，已切红外' :
             isDebris ? '水面有漂浮物干扰' :
             '水尺清晰，视野良好'}
          </div>
        </div>
      </div>

      {note && <div className="text-caption text-status-yellow">ℹ️ {note}</div>}
    </div>
  );
}