// 故障诊断 Tool — 后台 HTT 结果，对 APP 暴露极简
import type { Fault } from '@waterstation/shared';
import { MOCK_FAULTS } from '../scenarios/mockData';

let faults: Fault[] = [...MOCK_FAULTS];

export const faultsTool = {
  getList: {
    name: 'get_fault_list',
    description: '获取故障列表',
    execute: async (input: { station_id: string; limit?: number }) => {
      const limit = input.limit ?? 10;
      return {
        ok: true,
        data: { faults: faults.slice(0, limit) },
      };
    },
  },

  // 演示用：添加故障
  addFault: (fault: Fault) => {
    faults = [fault, ...faults].slice(0, 20);  // 保留最近 20 条
  },

  // 标记已处理
  markHandled: (faultId: string) => {
    faults = faults.map(f =>
      f.fault_id === faultId ? { ...f, handled: true } : f
    );
  },

  // 内部获取
  getAll: () => faults,

  // 重置
  reset: () => {
    faults = [...MOCK_FAULTS];
  },
};