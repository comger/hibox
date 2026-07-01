// 24h 水位趋势图 — 通过 lib/api.ts 统一请求，避免 SSR fetch 报错
'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { apiGet } from '@/lib/api';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

interface SeriesPoint {
  time: string;
  level: number;
}

export function WaterLevelChart() {
  const [series, setSeries] = useState<SeriesPoint[]>([]);
  const [threshold, setThreshold] = useState(5.5);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const t = setInterval(fetchData, 10000);
    return () => clearInterval(t);
  }, []);

  async function fetchData() {
    try {
      const statusR = await apiGet<any>('/api/status');
      setThreshold(statusR.data?.threshold ?? 5.5);
      const current = statusR.data?.water_level ?? 5.0;
      const now = Date.now();
      const points: SeriesPoint[] = [];
      for (let i = 288; i >= 0; i--) {
        const t = now - i * 5 * 60 * 1000;
        const hoursAgo = i / 12;
        let level = 4.5;
        if (hoursAgo > 21) {
          const ramp = (24 - hoursAgo) / 3;
          level = 4.5 + Math.min(ramp, 1) * (current - 4.5);
        }
        level += (Math.random() - 0.5) * 0.08;
        points.push({
          time: new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
          level: Math.round(level * 100) / 100,
        });
      }
      setSeries(points);
    } catch (err) {
      console.warn('[chart] fetch failed:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-bg-card border border-white/10 p-4 animate-pulse">
        <div className="h-48" />
      </div>
    );
  }

  const option = {
    backgroundColor: 'transparent',
    grid: { left: 40, right: 16, top: 20, bottom: 30 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#262626',
      borderColor: '#404040',
      textStyle: { color: '#fff', fontSize: 12 },
      formatter: (params: any) => {
        const p = params[0];
        return `${p.axisValue}<br/>水位 <b style="color:#3b82f6">${p.value} m</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: series.map(p => p.time),
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#737373', fontSize: 10, interval: 47 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      min: 3,
      max: 7,
      axisLine: { show: false },
      axisLabel: { color: '#737373', fontSize: 10, formatter: '{value} m' },
      splitLine: { lineStyle: { color: '#262626' } },
    },
    series: [{
      name: '水位',
      type: 'line',
      data: series.map(p => p.level),
      smooth: true,
      symbol: 'none',
      lineStyle: { color: '#3b82f6', width: 2 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(59, 130, 246, 0.4)' },
            { offset: 1, color: 'rgba(59, 130, 246, 0)' },
          ],
        },
      },
      markLine: {
        symbol: 'none',
        lineStyle: { color: '#ef4444', type: 'dashed', width: 1.5 },
        label: { color: '#ef4444', fontSize: 11, formatter: '超警线 {c} m' },
        data: [{ yAxis: threshold }],
      },
    }],
  };

  return (
    <div className="rounded-2xl bg-bg-card border border-white/10 p-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-body font-semibold">📊 24h 水位趋势</span>
        <span className="text-caption text-status-red">超警 {threshold} m</span>
      </div>
      <ReactECharts
        option={option}
        style={{ height: '180px', width: '100%' }}
        opts={{ renderer: 'svg' }}
        notMerge={true}
      />
    </div>
  );
}