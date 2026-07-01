'use client';

import { useState } from 'react';
import type {
  StationDashboard,
  ThresholdConfigPanel,
  FaultDetailPanel,
  ExportWizardPanel,
  FirmwareUpdatePanel,
  ParamBatchPanel,
  VideoViewerPanel,
} from '@/lib/types';

// === 状态仪表盘 ===
export function StationDashboardPanel({ data }: { data: StationDashboard }) {
  const statusColor = data.alert_active ? 'text-status-red' : 'text-status-green';
  const bgTint = data.alert_active ? 'bg-status-red/10' : 'bg-status-green/10';

  // 简易 sparkline（折线点）
  const max = Math.max(...data.trend_24h.map((p) => p.level), data.threshold + 0.5);
  const min = Math.min(...data.trend_24h.map((p) => p.level), 3);
  const range = max - min || 1;
  const width = 280;
  const height = 60;
  const points = data.trend_24h
    .map((p, i) => {
      const x = (i / (data.trend_24h.length - 1)) * width;
      const y = height - ((p.level - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  const thresholdY = height - ((data.threshold - min) / range) * height;

  return (
    <div className={`rounded-2xl ${bgTint} border border-white/10 p-4 space-y-3`}>
      {/* 核心数字 */}
      <div className="text-center">
        <div className={`text-display font-bold leading-none ${statusColor}`}>
          {data.water_level.toFixed(2)}
          <span className="text-xl ml-1 text-text-secondary">m</span>
        </div>
        <div className={`text-body mt-1 ${statusColor}`}>
          {data.alert_active ? `⚠️ 超警 ${(data.water_level - data.threshold).toFixed(2)} 米` : '✓ 正常'}
        </div>
      </div>

      {/* 数据源状态 */}
      <div className="grid grid-cols-3 gap-2 text-center text-caption">
        <div className={`p-2 rounded ${data.data_sources.radar.ok ? 'bg-status-green/10' : 'bg-status-red/10'}`}>
          雷达 {data.data_sources.radar.ok ? '✓' : '✗'}
        </div>
        <div className={`p-2 rounded ${data.data_sources.video.ok ? 'bg-status-green/10' : 'bg-status-red/10'}`}>
          视频 {data.data_sources.video.ok ? '✓' : '✗'}
        </div>
        <div className={`p-2 rounded ${data.data_sources.rainfall.ok ? 'bg-status-green/10' : 'bg-status-red/10'}`}>
          雨量 {data.data_sources.rainfall.ok ? '✓' : '✗'}
        </div>
      </div>

      {/* Mini 趋势图 */}
      {data.trend_24h.length > 1 && (
        <div className="bg-bg-base/40 rounded-xl p-2">
          <div className="text-caption text-text-muted mb-1">近 3 小时</div>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height: 60 }}>
            {/* 超警虚线 */}
            <line
              x1="0" y1={thresholdY} x2={width} y2={thresholdY}
              stroke="#ef4444" strokeWidth="1" strokeDasharray="4 2"
            />
            {/* 折线 */}
            <polyline
              fill="none" stroke="#3b82f6" strokeWidth="2"
              points={points}
            />
          </svg>
        </div>
      )}

      {/* 附加信息 */}
      <div className="grid grid-cols-3 gap-2 text-caption text-center pt-2 border-t border-white/5">
        <div>
          <div className="text-text-muted">降雨</div>
          <div className="font-semibold">{data.rainfall_today_mm.toFixed(1)} mm</div>
        </div>
        <div>
          <div className="text-text-muted">视频</div>
          <div className="font-semibold">{(data.video_confidence * 100).toFixed(0)}%</div>
        </div>
        <div>
          <div className="text-text-muted">未处理</div>
          <div className={`font-semibold ${data.faults_count > 0 ? 'text-status-red' : ''}`}>
            {data.faults_count} 条
          </div>
        </div>
      </div>
    </div>
  );
}

// === 阈值配置面板 ===
export function ThresholdConfigPanelView({ data }: { data: ThresholdConfigPanel }) {
  const [value, setValue] = useState(data.current_value);
  const changed = value !== data.current_value;
  const currentWater = data.impact_preview.current_water_level ?? 0;
  const willAlert = data.impact_preview.will_alert;

  return (
    <div className="rounded-2xl border-2 border-status-blue bg-status-blue/5 p-4 space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-body font-semibold">⚙️ {data.param_name}</span>
        <span className="text-caption text-text-muted">{data.unit}</span>
      </div>

      <div className="text-caption text-text-secondary">{data.description}</div>

      {/* 当前值大数字 + 调整按钮 */}
      <div className="flex items-center justify-center gap-3 py-2">
        <button
          onClick={() => setValue(Math.max(data.min, +(value - data.step).toFixed(2)))}
          className="w-10 h-10 rounded-full bg-white/10 text-xl"
        >−</button>
        <div className="text-display font-bold text-status-blue tabular-nums" style={{ fontSize: '2.5rem' }}>
          {value.toFixed(data.step < 1 ? 2 : 0)}
        </div>
        <button
          onClick={() => setValue(Math.min(data.max, +(value + data.step).toFixed(2)))}
          className="w-10 h-10 rounded-full bg-white/10 text-xl"
        >+</button>
      </div>

      {/* 滑块 */}
      <input
        type="range"
        min={data.min}
        max={data.max}
        step={data.step}
        value={value}
        onChange={(e) => setValue(parseFloat(e.target.value))}
        className="w-full accent-status-blue"
      />

      {/* 推荐值 */}
      <div className="flex flex-wrap gap-2">
        {data.suggested_values.map((v) => (
          <button
            key={v}
            onClick={() => setValue(v)}
            className={`px-3 py-1 rounded-full text-caption ${
              value === v ? 'bg-status-blue text-white' : 'bg-white/10'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {/* 影响预览 */}
      <div className={`rounded-lg p-2 text-caption ${
        willAlert ? 'bg-status-red/10 text-status-red' : 'bg-status-green/10 text-status-green'
      }`}>
        {willAlert
          ? `⚠️ 当前 ${currentWater.toFixed(2)}m，超过阈值 ${value} ${data.unit}，会触发告警`
          : `✓ 当前 ${currentWater.toFixed(2)}m，设为 ${value} ${data.unit} 后不会告警`}
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-2">
        <button
          onClick={() => setValue(data.current_value)}
          className="flex-1 py-3 rounded-lg bg-white/10 text-body"
          disabled={!changed}
        >
          撤销
        </button>
        <button
          className="flex-1 py-3 rounded-lg bg-status-blue text-body font-semibold disabled:opacity-50"
          disabled={!changed}
        >
          加入队列
        </button>
      </div>
    </div>
  );
}

// === 故障详情 ===
export function FaultDetailPanelView({ data }: { data: FaultDetailPanel }) {
  const levelColor = {
    red: 'border-status-red bg-status-red/5',
    yellow: 'border-status-yellow bg-status-yellow/5',
    green: 'border-status-green bg-status-green/5',
  }[data.fault.level];

  return (
    <div className={`rounded-2xl border-2 ${levelColor} p-4 space-y-3`}>
      <div className="flex justify-between items-start">
        <div>
          <div className="text-caption text-text-muted">
            {new Date(data.fault.timestamp).toLocaleTimeString('zh-CN')}
          </div>
          <div className="text-body font-semibold mt-1">{data.fault.title}</div>
        </div>
        <span className="text-2xl">
          {data.fault.level === 'red' ? '🚨' : data.fault.level === 'yellow' ? '⚠️' : '✓'}
        </span>
      </div>

      <div className="text-caption text-text-secondary">{data.fault.cause}</div>

      {/* 关联事件时间线 */}
      <div className="border-t border-white/10 pt-3">
        <div className="text-caption text-text-muted mb-2">事件时间线</div>
        <div className="space-y-2">
          {data.related_events.map((e, i) => (
            <div key={i} className="flex gap-2 text-caption">
              <div className="text-text-muted whitespace-nowrap">
                {new Date(e.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="flex-1">{e.note}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 建议动作 */}
      <div className="border-t border-white/10 pt-3">
        <div className="text-caption text-text-muted mb-2">建议动作</div>
        <div className="space-y-1">
          {data.suggested_actions.map((a, i) => (
            <div key={i} className="flex gap-2 text-caption">
              <span className="text-status-blue">▸</span>
              <div className="flex-1">{a}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-2 pt-2">
        <button className="flex-1 py-3 rounded-lg bg-status-blue text-body font-semibold">
          派人现场
        </button>
        <button className="flex-1 py-3 rounded-lg bg-white/10 text-body">
          标记已处理
        </button>
      </div>
    </div>
  );
}

// === 固件升级面板 ===
export function FirmwareUpdatePanelView({ data }: { data: FirmwareUpdatePanel }) {
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);

  const start = () => {
    setRunning(true);
    setProgress(0);
    const t = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(t);
          setRunning(false);
          return 100;
        }
        return p + 10;
      });
    }, 200);
  };

  return (
    <div className="rounded-2xl border-2 border-status-yellow bg-status-yellow/5 p-4 space-y-3">
      <div className="flex justify-between items-center">
        <div>
          <div className="text-caption text-text-muted">固件升级</div>
          <div className="text-body font-semibold mt-1">
            {data.current_version} → {data.target_version}
          </div>
        </div>
        <span className="text-3xl">🔧</span>
      </div>

      {/* 更新内容 */}
      <div className="border-t border-white/10 pt-3">
        <div className="text-caption text-text-muted mb-2">本次更新</div>
        <div className="space-y-1">
          {data.changelog.map((c, i) => (
            <div key={i} className="text-caption">{c}</div>
          ))}
        </div>
      </div>

      {/* 进度条 */}
      {(running || progress > 0) && (
        <div>
          <div className="flex justify-between text-caption mb-1">
            <span>升级中...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded overflow-hidden">
            <div
              className={`h-full transition-all ${progress === 100 ? 'bg-status-green' : 'bg-status-blue'}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* 操作按钮 */}
      {!running && progress < 100 && (
        <div className="flex gap-2">
          <button className="flex-1 py-3 rounded-lg bg-white/10 text-body">
            取消
          </button>
          <button
            onClick={start}
            className="flex-1 py-3 rounded-lg bg-status-blue text-body font-semibold"
          >
            开始升级（约 {Math.round(data.estimated_seconds / 60)} 分钟）
          </button>
        </div>
      )}

      {progress === 100 && (
        <div className="text-center text-status-green text-body font-semibold py-2">
          ✓ 升级完成 {data.target_version}
        </div>
      )}
    </div>
  );
}

// === 导出向导 ===
export function ExportWizardPanelView({ data }: { data: ExportWizardPanel }) {
  const [scope, setScope] = useState(data.default_scope);
  const [type, setType] = useState(data.default_data_type);
  const [exporting, setExporting] = useState(false);
  const [done, setDone] = useState(false);

  const start = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      setDone(true);
    }, 1500);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-bg-card p-4 space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-body font-semibold">📊 导出数据</span>
        <span className="text-3xl">📥</span>
      </div>

      {/* 时间范围 */}
      <div>
        <div className="text-caption text-text-muted mb-2">时间范围</div>
        <div className="flex gap-2">
          {data.scope_options.map((s) => (
            <button
              key={s.value}
              onClick={() => setScope(s.value)}
              className={`flex-1 py-2 rounded-lg text-caption ${
                scope === s.value ? 'bg-status-blue text-white' : 'bg-white/10'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* 数据类型 */}
      <div>
        <div className="text-caption text-text-muted mb-2">数据类型</div>
        <div className="flex gap-2">
          {data.type_options.map((t) => (
            <button
              key={t.value}
              onClick={() => setType(t.value)}
              className={`flex-1 py-2 rounded-lg text-caption ${
                type === t.value ? 'bg-status-blue text-white' : 'bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 状态 / 完成 */}
      {done ? (
        <div className="rounded-lg bg-status-green/10 border border-status-green/30 p-3">
          <div className="text-status-green text-body font-semibold">✓ 已生成 CSV</div>
          <a
            href={`/exports/ST-005_${scope}.csv`}
            className="text-caption text-status-blue underline block mt-1"
          >
            点击下载（{scope}_{type}.csv）
          </a>
        </div>
      ) : (
        <button
          onClick={start}
          disabled={exporting}
          className="w-full py-3 rounded-lg bg-status-blue text-body font-semibold disabled:opacity-50"
        >
          {exporting ? '⏳ 生成中...' : '开始导出'}
        </button>
      )}
    </div>
  );
}

// === 参数批量编辑面板 ===
export function ParamBatchPanelView({ data }: { data: ParamBatchPanel }) {
  const [params, setParams] = useState(data.params);
  const changedCount = params.filter((p) => p.changed).length;

  const update = (paramId: string, val: number) => {
    setParams((prev) =>
      prev.map((p) => (p.param_id === paramId ? { ...p, new_value: val, changed: val !== p.current_value } : p))
    );
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-bg-card p-4 space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-body font-semibold">📋 参数批量编辑</span>
        <span className="text-caption text-status-blue">{changedCount} 项已修改</span>
      </div>

      {params.map((p) => (
        <div key={p.param_id} className="space-y-1">
          <div className="flex justify-between text-caption">
            <span className="font-semibold">{p.param_name}</span>
            <span className={p.changed ? 'text-status-blue' : 'text-text-muted'}>
              {p.current_value} → {p.new_value} {p.unit}
            </span>
          </div>
          <input
            type="range"
            min={p.min}
            max={p.max}
            step={p.step}
            value={p.new_value}
            onChange={(e) => update(p.param_id, parseFloat(e.target.value))}
            className="w-full accent-status-blue"
          />
        </div>
      ))}

      <div className="flex gap-2 pt-2">
        <button className="flex-1 py-3 rounded-lg bg-white/10 text-body">
          重置
        </button>
        <button
          className="flex-1 py-3 rounded-lg bg-status-blue text-body font-semibold disabled:opacity-50"
          disabled={changedCount === 0}
        >
          统一下发 {changedCount > 0 && `(${changedCount})`}
        </button>
      </div>
    </div>
  );
}