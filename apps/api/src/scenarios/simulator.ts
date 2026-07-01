// 数据动态模拟器 — 每 5 秒更新水位，模拟真实数据演进
import { WATER_LEVEL_24H, getCurrentWaterLevel } from './mockData';

let simulatorRunning = false;
let intervalId: Timer | null = null;

// 当前动态水位
let currentWaterLevel = getCurrentWaterLevel();

export function getDynamicWaterLevel(): number {
  return Math.round(currentWaterLevel * 100) / 100;
}

// 启动模拟器
export function startSimulator(): void {
  if (simulatorRunning) return;
  simulatorRunning = true;

  intervalId = setInterval(() => {
    // 水位小波动 ±2cm
    const delta = (Math.random() - 0.5) * 0.04;
    currentWaterLevel = Math.round((currentWaterLevel + delta) * 100) / 100;

    // 边界保护
    if (currentWaterLevel < 3) currentWaterLevel = 3;
    if (currentWaterLevel > 8) currentWaterLevel = 8;

    // 更新 24h 序列最后一点
    const last = WATER_LEVEL_24H[WATER_LEVEL_24H.length - 1];
    last.level = currentWaterLevel;
    last.time = new Date().toISOString();
  }, 5000);

  console.log('🌊 数据模拟器启动（每 5 秒更新）');
}

export function stopSimulator(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  simulatorRunning = false;
}

// 用于外部触发：手动设置水位
export function setWaterLevel(level: number): void {
  currentWaterLevel = Math.round(level * 100) / 100;
  const last = WATER_LEVEL_24H[WATER_LEVEL_24H.length - 1];
  last.level = currentWaterLevel;
  last.time = new Date().toISOString();
}