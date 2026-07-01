// 雷达水位计 Tool
import { getRadarState } from '../scenarios/mockData';

export const radarTool = {
  name: 'get_radar_status',
  description: '获取雷达水位计当前读数',
  execute: async (input: { station_id: string }) => {
    const state = getRadarState();
    return {
      ok: true,
      data: {
        station_id: input.station_id,
        water_level: state.water_level,
        health: state.health,
        signal_strength: state.signal_strength,
        timestamp: state.timestamp,
      },
    };
  },
};