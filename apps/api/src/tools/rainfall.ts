// 雨量计 Tool
import { generate24hRainfall } from '../scenarios/mockData';

export const rainfallTool = {
  name: 'get_rainfall',
  description: '获取雨量数据',
  execute: async (input: { station_id: string; range: '1h' | '24h' | 'today' }) => {
    const data = generate24hRainfall();
    return { ok: true, data };
  },
};