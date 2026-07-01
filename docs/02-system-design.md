# 《多源融合智能水位站 Agent 演示系统》系统设计方案

**文档版本**：v1.0
**编制日期**：2026/06/30
**项目代号**：WaterStation-App-Demo
**输入文档**：`docs/01-requirements-spec.md`（需求规格书 v0.4）
**文档状态**：作为编码实现阶段的输入

---

## 文档索引

| # | 章节 | 内容 |
|---|---|---|
| 1 | 架构设计 | 分层、模块、技术栈、数据流 |
| 2 | APP 原型线框 | 移动端页面、信息架构、交互 |
| 3 | 对话意图路由 | 80/20 策略、意图清单、路由表 |
| 4 | MCP Tool 契约 | 五项功能 + 调参队列接口 |
| 5 | 调参队列实现 | 数据结构 + 事务式下发 mock |
| 6 | 演示脚本 + 项目结构 | 5 分钟讲解词 + 目录 + 启动 |

---

# 1. 架构设计

## 1.1 整体架构（移动端优先）

```
┌────────────────────────────────────────────────────┐
│  移动端 Web App（Next.js 15，野外 PWA 形态）        │
│  - 移动优先 UI（大字体、大按钮、高对比度）          │
│  - SSE 流式接收                                     │
│  - Web Speech API（语音 ASR/TTS）                  │
│  - IndexedDB（离线缓存）                            │
│  - Service Worker（PWA 离线）                       │
└────────────────────┬───────────────────────────────┘
                     │ HTTPS (SSE + REST)
                     │ mDNS: agent.local:3000
┌────────────────────▼───────────────────────────────┐
│  Agent API 网关（Bun + Hono）                       │
│  - 对话路由（80% 本地 / 20% 云端）                   │
│  - 调参队列管理（事务式下发）                        │
│  - SSE 流式转发                                     │
│  - 演示场景编排                                     │
└────────────────────┬───────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
   本地规则引擎   工具调度层    云端 LLM
   (毫秒级)       (MCP)      (Claude API)
        │            │
        │            ▼
        │     ┌──────┴──────┐
        │     │             │
        │     ▼             ▼
        │   5 大子系统 Mock Tools
        │     │             │
        │     ├─ rtu        ├─ radar
        │     ├─ dataFusion ├─ video
        │     ├─ faultDiag  ├─ rain
        │     └─ params     └─ export
        │
        └─ 调参队列（事务）
```

## 1.2 模块划分

| 模块 | 职责 | 技术 |
|---|---|---|
| **前端（apps/web）** | UI、SSE 客户端、语音、PWA | Next.js 15 + Tailwind + ECharts |
| **API 网关（apps/api）** | 对话路由、SSE、队列管理 | Bun + Hono |
| **意图路由（apps/api/intent）** | 规则化意图识别 | 正则 + 字典（本地） |
| **工具层（apps/api/tools）** | 5 大子系统 mock + MCP | TypeScript + MCP SDK |
| **队列（apps/api/params）** | 调参累积 + 事务下发 | 内存 Map + 持久化 JSON |
| **场景编排（apps/api/scenarios）** | 故障/暴雨触发 | 定时器 + 事件总线 |
| **LLM 客户端（apps/api/llm）** | Claude API + 本地 Qwen fallback | Anthropic SDK |
| **共享类型（packages/shared）** | 跨端类型定义 | TypeScript |

## 1.3 数据流

### 1.3.1 对话流

```
用户语音/文字
   ↓
[前端 ASR] Web Speech API → 文本
   ↓ POST /api/chat
[API 网关] classifyIntent() < 20ms
   ↓
[意图路由] decideRoute() < 5ms
   ↓
┌──────────────┬──────────────┐
▼              ▼              ▼
本地规则      工具调用       云端 LLM
< 1s          < 2s          3-5s (流式)
   ↓              ↓              ↓
模板渲染      MCP result     流式文本
   ↓              ↓              ↓
└──────────────┴──────────────┘
                ↓ SSE
[前端] 富卡片 / 文本 / TTS
```

### 1.3.2 调参流（事务式）

```
用户: "告警改成6米"
   ↓
[API 网关] params.enqueue() → 队列 +1
   ↓ 返回: "✓ 已记录"
[前端] 顶部栏徽章 +1

用户: "统一下发"
   ↓
[API 网关] params.preview() → 返回队列
   ↓ 返回: 3 项变更
[前端] 显示确认卡片

用户: "确认"
   ↓
[API 网关] params.dispatch()
   ├─ 校验全部参数
   ├─ 逐项 mock 下发
   ├─ 任一失败 → 全部回滚
   └─ SSE 推送进度
   ↓ 返回: success / rollback
[前端] 进度条 → 完成 / 失败提示
```

## 1.4 技术栈定稿

| 层 | 选型 | 理由 |
|---|---|---|
| 前端 | Next.js 15 + React 19 + Tailwind v4 | mobile-first 默认、移动端组件丰富 |
| 后端 | Bun + Hono | 启动快、TS 原生、SSE 简单 |
| LLM 云端 | claude-haiku-4-5 | 性价比最优 |
| LLM 本地 | Qwen3-1.7B-Instruct (Q4_K_M, llama.cpp) | 离线兜底 |
| 图表 | ECharts | 移动端响应式 |
| 状态 | Zustand（前端） + 内存 Map（后端） | 轻量、够用 |
| 持久化 | JSON 文件（演示用） | 避免引入 DB |
| 协议 | MCP（tool 契约） + SSE（流式） | 演示标准 |
| PWA | next-pwa | 一键装桌面 |
| Monorepo | Bun workspaces | 轻量、原生 TS |

## 1.5 部署架构

### M1 全速开发模式（默认）

```
进程 1: llama-server (port 8080)  ← 可选，本地 LLM
进程 2: bun run dev (port 8787)   ← Agent API
进程 3: next dev (port 3000)      ← Web App
```

### Docker 模拟 RK3568 模式（可选）

```yaml
# docker-compose.yml
services:
  api:
    image: waterstation-demo
    deploy:
      resources:
        limits:
          memory: 600M
  web:
    image: waterstation-web
    deploy:
      resources:
        limits:
          memory: 200M
# 总计 800MB < 2GB ✓
```

---

# 2. APP 原型线框

## 2.1 设计原则（野外一线）

| 原则 | 实现 |
|---|---|
| 首屏 3 秒看到水位 | 顶部大数字 + 颜色状态 |
| 大字体 | 关键数字 48pt、按钮文字 18pt |
| 大按钮 | 最小 56×56pt（比 Apple HIG 44pt 还大） |
| 高对比度 | 背景 #000、文字 #FFF、状态色饱和 |
| 防误触 | 二次确认、滑动而非点击 |
| 语音优先 | 按住说话按钮常驻屏幕中下部 |

## 2.2 页面信息架构

```
[首页 / 总览]
   ├─ 当前状态大卡
   ├─ 快捷操作栏
   ├─ 故障列表（折叠）
   ├─ 调参队列（折叠，有变更时高亮）
   └─ 对话入口（语音按钮）

[详情页]
   ├─ 24h 水位趋势
   ├─ 故障详情
   └─ 参数详情

[演示控制台]（侧边抽屉）
   ├─ 触发暴雨
   ├─ 触发黑夜
   ├─ 触发雷达故障
   ├─ 触发雨量筒堵塞
   ├─ 触发上游溃坝
   ├─ 模拟下发失败
   └─ 一键重置
```

## 2.3 首页线框（核心）

```
┌─────────────────────────────────────┐
│  5号站 📶4G  ⚙️设置        │ ← 顶栏 44pt
├─────────────────────────────────────┤
│                                     │
│   5.82 m              10:32         │ ← 数字 64pt
│                                     │
│   ⚠️ 超警 0.32 米  红色告警          │ ← 状态 24pt
│                                     │
│   雷达 ✓  视频 ✓  雨量 ✓             │ ← 数据源 18pt
│                                     │
├─────────────────────────────────────┤
│                                     │
│   🚨 10 分钟前 · 红色                │
│   暴雨导致水位上涨                  │
│   [看现场] [转发班长] [已处理]       │ ← 按钮 56pt
│                                     │
├─────────────────────────────────────┤
│                                     │
│   📋 待下发 3 项  [查看]             │ ← 队列徽章
│                                     │
├─────────────────────────────────────┤
│                                     │
│         ┌─────────────┐             │
│         │  🎤 按住说话 │             │ ← 语音按钮 80pt
│         └─────────────┘             │
│         💬 或输入文字                │
│                                     │
└─────────────────────────────────────┘
```

## 2.4 调参队列详情卡片

```
┌─────────────────────────────────────┐
│  📋 待下发配置（3 项）         [×]   │ ← 标题 20pt
├─────────────────────────────────────┤
│  1. 告警阈值                         │
│     5.50 m → 6.00 m       [删除]   │ ← 18pt
│                                     │
│  2. 采样间隔                         │
│     10 s → 60 s            [删除]   │
│                                     │
│  3. 上报间隔                         │
│     30 s → 300 s           [删除]   │
│                                     │
├─────────────────────────────────────┤
│  [清空全部]    [统一下发 →]          │ ← 主操作
└─────────────────────────────────────┘
```

## 2.5 对话消息流

### 调参累积演示

```
[用户]  告警改成6米
[系统]  ✓ 已记录：告警阈值 5.50 → 6.00 m

[用户]  采样改成1分钟
[系统]  ✓ 已记录：采样间隔 10 → 60 s

[用户]  上报改成5分钟
[系统]  ✓ 已记录：上报间隔 30 → 300 s

[用户]  看看改了啥
[系统]  [调参队列卡片]

[用户]  统一下发
[系统]  ⚠️ 确认下发 3 项配置到设备？  [取消] [确认]

[用户]  确认
[系统]  ⏳ 正在下发...
        ▓▓▓▓▓▓▓░░░ 70%
        ✓ 1/3 告警阈值已应用
        ✓ 2/3 采样间隔已应用
        ✓ 3/3 上报间隔已应用
        ✓ 下发完成
```

---

# 3. 对话意图路由

## 3.1 路由策略（80/20）

| 路由 | 占比 | 延迟 | 场景 |
|---|---|---|---|
| **本地规则** | 80% | < 1 秒 | 五项核心功能 |
| **云端 LLM** | 20% | 3-5 秒 | 闲聊、汇总、模糊消歧 |

## 3.2 完整意图清单

### ① 看状态（本地）

| 正则 / 关键词 | 实体 | 路由 |
|---|---|---|
| 现在水位多少 / 当前水位 / 水位多高 | - | query_status |
| 超警了吗 / 超警没 / 报警没 | - | query_alert |
| 数据稳不稳 / 数据正常吗 / 数据源 | - | query_data_sources |
| 5号站怎么样 / 当前状态 | station | query_status |
| 今天涨了没 / 涨了多少 | - | query_status (compare) |
| 雷达好用吗 / 视频清楚吗 | source | query_data_sources |

### ② 查故障（本地）

| 正则 / 关键词 | 实体 | 路由 |
|---|---|---|
| 为啥报警 / 为什么报警 / 报警原因 | - | query_fault (latest) |
| 还有啥问题 / 还有什么故障 / 故障列表 | - | query_fault (list) |
| 要派人去吗 / 要不要派人 | - | query_fault (action) |
| 刚才咋了 / 刚才那个报警 | - | query_fault (latest) |
| 故障多久了 / 报警多久了 | - | query_fault (timestamp) |
| 这几天出过几次错 | range | query_fault (history) |

### ③ 调参数（本地 + 队列）

| 正则 / 关键词 | 实体 | 路由 |
|---|---|---|
| 告警改成 X 米 / 阈值调到 X | param, value | params_enqueue |
| 采样改成 X 秒/分钟 | param, value | params_enqueue |
| 上报间隔 X 分钟/秒 | param, value | params_enqueue |
| 调高点 / 调低点 | direction | params_enqueue (context) |
| 改回去 / 撤销 / 不要这条 | - | params_undo |
| 全部清空 / 清空 | - | params_clear |
| 看看改了啥 / 当前队列 / 待下发 | - | params_preview |
| 统一下发 / 下发 / 应用 | - | params_dispatch |
| 确认 / 是 / 好的 | - | params_dispatch_confirm |
| 取消 / 不 / 不要 | - | params_dispatch_cancel |

### ④ 更新程序（本地 + 二次确认 + 进度）

| 正则 / 关键词 | 实体 | 路由 |
|---|---|---|
| 升级固件 / 更新程序 | - | update_firmware (preview) |
| 升到 vX.X / 更新到 X.X | version | update_firmware (preview) |
| 重启设备 / 重启 | - | update_firmware (reboot) |
| 回滚 / 回退 | - | update_firmware (rollback) |
| 确认升级 / 是 | - | update_firmware_confirm |
| 取消升级 / 不要 | - | update_firmware_cancel |

### ⑤ 导数据（本地 + 进度）

| 正则 / 关键词 | 实体 | 路由 |
|---|---|---|
| 导出今天数据 / 导出 X 数据 | scope | export_csv |
| 备份一下 / 备份最近 X 天 | range | export_csv |
| 生成报告 / 巡检报告 | - | export_report |
| 转给班长 / 发给王师傅 | target | forward |
| 把 X 发我 / 推给我 | scope | forward |

### ⑥ 闲聊（云端 LLM）

| 正则 / 关键词 | 路由 |
|---|---|
| 你好 / 你是谁 / 介绍下 | cloud_chitchat |
| 今天还有啥问题 / 还有啥站有问题 | cloud_summary |
| 帮我总结下 / 总结一下 | cloud_summary |
| 刚才那个参数是啥 | cloud_context |

## 3.3 路由决策表

```typescript
function decideRoute(intent: Intent, confidence: number): Route {
  // 1. 五项核心功能 → 本地（即使置信度低）
  const CORE_INTENTS = ['query_status', 'query_fault', 'params_*',
                        'update_firmware', 'export_csv', 'forward'];
  if (CORE_INTENTS.some(i => intent.startsWith(i))) {
    return 'local';
  }

  // 2. 闲聊 / 模糊 → 云端
  if (intent.startsWith('cloud_')) {
    return 'cloud';
  }

  // 3. 低置信度兜底 → 云端消歧
  if (confidence < 0.5) {
    return 'cloud';
  }

  // 4. 默认本地
  return 'local';
}
```

## 3.4 路由标识（前端展示）

| 标识 | 含义 | UI |
|---|---|---|
| ⚡ 即时 | 本地规则 | 绿色徽章 |
| 🧠 思考中 | 云端 LLM | 蓝色徽章 + loading |

---

# 4. MCP Tool 契约

## 4.1 Tool 设计原则

- 每个 Tool 一个明确职责
- 输入输出用 Zod 校验
- 返回结构化数据（前端直接渲染）
- Mock 实现，延迟模拟真实场景

## 4.2 Tool 清单（按子系统）

### 雷达水位计

```typescript
// get_radar_status
{
  name: 'get_radar_status',
  description: '获取雷达水位计当前读数',
  input: { station_id: string },
  output: {
    station_id: string,
    water_level: number,        // 米
    timestamp: string,
    health: 'normal' | 'drift' | 'lost',
    signal_strength: number,    // 0-100
  }
}
```

### 视频 AI

```typescript
// get_video_snapshot
{
  name: 'get_video_snapshot',
  description: '获取最新视频截图 + AI 识别结果',
  input: { station_id: string },
  output: {
    snapshot_url: string,
    scene: 'normal' | 'rainstorm' | 'night' | 'debris',
    confidence: number,        // 0-1
    water_level_reading: number | null,  // AI 读数（场景差时为 null）
    ai_note: string,            // 大白话标注
  }
}

// trigger_video_scene
{
  name: 'trigger_video_scene',
  description: '演示用：切换视频场景',
  input: { scene: 'normal' | 'rainstorm' | 'night' | 'debris' },
  output: { ok: boolean, current_scene: string }
}
```

### 雨量计

```typescript
// get_rainfall
{
  name: 'get_rainfall',
  description: '获取雨量数据',
  input: { station_id: string, range: '1h' | '24h' | 'today' },
  output: {
    cumulative_mm: number,
    intensity_mmh: number,      // mm/小时
    series: Array<{ time: string; mm: number }>,
  }
}
```

### 故障诊断（后台 HTT 结果，对 APP 暴露极简）

```typescript
// get_fault_list
{
  name: 'get_fault_list',
  description: '获取故障列表（极简结构）',
  input: { station_id: string, limit?: number },
  output: {
    faults: Array<{
      fault_id: string,
      level: 'red' | 'yellow' | 'green',
      title: string,            // 一句话
      cause: string,            // 大白话
      action: 'need_dispatch' | 'remote_handled' | 'watch',
      sources: string[],
      timestamp: string,
    }>
  }
}

// trigger_fault_scenario
{
  name: 'trigger_fault_scenario',
  description: '演示用：触发故障场景',
  input: { scenario: 'radar_lost' | 'video_blur' | 'rain_gauge_blocked' | 'upstream_breach' },
  output: { ok: boolean, fault_id?: string }
}
```

### 调参队列（**核心**）

```typescript
// params_enqueue
{
  name: 'params_enqueue',
  description: '加入调参队列（不立即下发）',
  input: {
    station_id: string,
    param_id: 'alert_threshold' | 'sample_interval' | 'report_interval' | 'htt_t2_threshold',
    new_value: number | string,
  },
  output: {
    ok: boolean,
    queue_length: number,
    change: { old_value: any, new_value: any },
  }
}

// params_preview
{
  name: 'params_preview',
  description: '查看待下发队列',
  input: { station_id: string },
  output: {
    queue_length: number,
    changes: Array<{
      param_id: string,
      param_name: string,
      old_value: any,
      new_value: any,
    }>
  }
}

// params_remove
{
  name: 'params_remove',
  description: '从队列移除单项',
  input: { station_id: string, param_id: string },
  output: { ok: boolean, queue_length: number }
}

// params_clear
{
  name: 'params_clear',
  description: '清空队列',
  input: { station_id: string },
  output: { ok: boolean }
}

// params_dispatch
{
  name: 'params_dispatch',
  description: '事务式下发队列（全部成功或全部回滚）',
  input: { station_id: string, simulate_failure?: string },
  output: {
    ok: boolean,
    applied: number,
    failed_at?: string,         // 失败时的 param_id
    rolled_back: boolean,
  }
}
```

### 更新程序

```typescript
// update_firmware_preview
{
  name: 'update_firmware_preview',
  description: '查看可用固件版本',
  input: { station_id: string },
  output: {
    current_version: string,
    target_version: string,
    estimated_seconds: number,
  }
}

// update_firmware_execute
{
  name: 'update_firmware_execute',
  description: '执行固件升级（带进度 SSE）',
  input: { station_id: string, target_version: string },
  output: {
    ok: boolean,
    duration_seconds: number,
  }
  // SSE events: progress 0-100, completed, failed
}
```

### 导出

```typescript
// export_csv
{
  name: 'export_csv',
  description: '导出 CSV 文件',
  input: {
    station_id: string,
    scope: 'today' | '24h' | '7d',
    data_type: 'water_level' | 'rainfall' | 'faults',
  },
  output: {
    job_id: string,
    download_url: string,
    file_size_kb: number,
  }
}

// forward
{
  name: 'forward',
  description: '转发消息/数据给指定人员（mock）',
  input: {
    target: string,           // "班长" / "王师傅"
    content_type: 'fault' | 'data' | 'report',
    content_id: string,
  },
  output: { ok: boolean, forwarded_at: string }
}
```

---

# 5. 调参队列实现

## 5.1 核心数据结构

```typescript
// apps/api/src/params/types.ts

export interface ParamChange {
  param_id: string;
  param_name: string;
  old_value: any;
  new_value: any;
  changed_at: string;
}

export interface ParamQueue {
  station_id: string;
  changes: Map<string, ParamChange>;  // key: param_id（去重）
  created_at: string;
  updated_at: string;
}

// 内存存储（演示用）
const queues = new Map<string, ParamQueue>();
```

## 5.2 参数定义

```typescript
export const PARAM_DEFS = {
  alert_threshold: {
    name: '告警阈值',
    unit: '米',
    min: 0,
    max: 20,
    step: 0.1,
    default: 5.5,
  },
  sample_interval: {
    name: '采样间隔',
    unit: '秒',
    min: 10,
    max: 600,
    step: 10,
    default: 30,
  },
  report_interval: {
    name: '上报间隔',
    unit: '秒',
    min: 30,
    max: 3600,
    step: 30,
    default: 60,
  },
  htt_t2_threshold: {
    name: 'HTT T2 涨落率阈值',
    unit: '米/分钟',
    min: 0.1,
    max: 5.0,
    step: 0.1,
    default: 0.5,
  },
};
```

## 5.3 队列操作

```typescript
// apps/api/src/params/queue.ts

export function enqueue(
  station_id: string,
  param_id: string,
  new_value: any
): EnqueueResult {
  const queue = getOrCreateQueue(station_id);
  const def = PARAM_DEFS[param_id];

  // 校验
  if (new_value < def.min || new_value > def.max) {
    return { ok: false, reason: `超出范围 [${def.min}, ${def.max}]` };
  }

  const old_value = getCurrentValue(station_id, param_id, def.default);
  queue.changes.set(param_id, {
    param_id,
    param_name: def.name,
    old_value,
    new_value,
    changed_at: new Date().toISOString(),
  });
  queue.updated_at = new Date().toISOString();

  return {
    ok: true,
    queue_length: queue.changes.size,
    change: { old_value, new_value },
  };
}

export function preview(station_id: string): PreviewResult {
  const queue = queues.get(station_id);
  if (!queue) return { queue_length: 0, changes: [] };
  return {
    queue_length: queue.changes.size,
    changes: Array.from(queue.changes.values()),
  };
}

export function remove(station_id: string, param_id: string): RemoveResult {
  const queue = queues.get(station_id);
  if (!queue) return { ok: false };
  queue.changes.delete(param_id);
  return { ok: true, queue_length: queue.changes.size };
}

export function clear(station_id: string): ClearResult {
  queues.delete(station_id);
  return { ok: true };
}
```

## 5.4 事务式下发

```typescript
// apps/api/src/params/dispatcher.ts

export async function* dispatch(
  station_id: string,
  simulate_failure?: string  // 演示用：模拟某项失败
): AsyncGenerator<DispatchEvent> {
  const queue = queues.get(station_id);
  if (!queue || queue.changes.size === 0) {
    yield { type: 'error', message: '队列为空' };
    return;
  }

  const changes = Array.from(queue.changes.values());
  const applied: ParamChange[] = [];

  yield { type: 'start', total: changes.length };

  for (let i = 0; i < changes.length; i++) {
    const change = changes[i];
    yield { type: 'progress', current: i, total: changes.length, param_id: change.param_id };

    // 模拟失败（演示用）
    if (simulate_failure === change.param_id) {
      yield { type: 'item_failed', param_id: change.param_id, reason: '设备无响应' };
      // 回滚已应用项
      for (const a of applied.reverse()) {
        await mockDevice.rollback(a);
        yield { type: 'rollback', param_id: a.param_id };
      }
      yield { type: 'failed', rolled_back: true };
      return;  // 队列保留，不清空
    }

    // 模拟下发（500ms）
    await sleep(500);
    await mockDevice.apply(change);
    applied.push(change);

    yield { type: 'item_done', param_id: change.param_id };
  }

  yield { type: 'completed', applied: changes.length };

  // 成功后清空队列
  queues.delete(station_id);
}

// SSE 转发
export async function dispatchSSE(station_id: string, stream: SSEStream) {
  for await (const event of dispatch(station_id)) {
    await stream.writeSSE({ event: 'dispatch', data: JSON.stringify(event) });
  }
}
```

## 5.5 演示场景映射

```typescript
// apps/api/src/params/demo.ts

// 演示按钮："模拟下发失败"
export const DEMO_SCENARIOS = {
  fail_sample_interval: {
    param_id: 'sample_interval',
    description: '模拟采样间隔下发失败（演示事务回滚）',
  },
};
```

---

# 6. 演示脚本 + 项目结构

## 6.1 5 分钟演示叙事脚本

```
[0:00 - 0:15] 开场（15s）
"今天我们看老张在 5 号水位站的一天。
 一线运维人员拿着手机在野外作业。
 这是他用的 APP——'水站助手'。"

[0:15 - 0:45] 看状态（30s）
[触发] APP 打开
👤 "现在水位多少"
🤖 [状态卡] 5.82 米，超警 0.32 米，红色
"老张一眼就知道：超警了，要关注。"

[0:45 - 1:15] 查故障（30s）
👤 "为啥报警"
🤖 暴雨导致水位上涨
"不用看复杂日志，一句话明白。"

[1:15 - 1:45] 触发故障演示（30s）
[演示按钮] 触发雷达故障
→ 顶部红色告警："雷达故障，建议派人"
👤 "要派人去吗"
🤖 建议派人核实

[1:45 - 2:45] 调参（队列 + 统一下发，60s）
👤 "告警改成6米"
🤖 ✓ 已记录
👤 "采样改成1分钟"
🤖 ✓ 已记录
👤 "上报改成5分钟"
🤖 ✓ 已记录
👤 "看看改了啥"
🤖 [队列卡片] 3 项待下发
"野外一次巡检可能要改多个参数，
 APP 不一个一个下，先攒着。"
👤 "统一下发"
🤖 ⚠️ 二次确认
👤 "确认"
🤖 ⏳ 1/3 → 2/3 → 3/3 ✓
"事务式下发，要么全成功，要么全回滚。"

[2:45 - 3:30] 更新程序（45s）
👤 "升级固件"
🤖 当前 v1.2.3 → v1.3.0，预计 3 分钟
👤 "确认"
🤖 ⏳ 进度条 → ✓ 完成
"野外升级固件，进度可见，不焦虑。"

[3:30 - 4:15] 导数据 + 转发（45s）
👤 "导出今天数据"
🤖 ⏳ 生成中 → ✓ 下载链接
👤 "转给班长"
🤖 ✓ 已转发
"野外作业，发数据给班长协同处理。"

[4:15 - 4:45] 闲聊（30s）
👤 "今天还有啥问题"
🤖 🧠 云端 LLM 流式汇总
"复杂问题交给云端。"

[4:45 - 5:00] 收尾（15s）
[演示按钮] 一键重置
"一键回到初始状态，可以再演一遍。"
```

## 6.2 演示按钮清单（Demo Console）

| 按钮 | 触发 | 影响 |
|---|---|---|
| **触发暴雨** | video.triggerScene('rainstorm') | 视频变模糊 + AI 置信度低 + 自动切换雷达 |
| **触发黑夜** | video.triggerScene('night') | 视频变暗 + AI 置信度低 |
| **触发雷达故障** | faults.trigger('radar_lost') | 顶部红色告警 + "建议派人" |
| **触发雨量筒堵塞** | faults.trigger('rain_gauge_blocked') | T3 因果链断裂 + 隐蔽故障提示 |
| **触发上游溃坝** | faults.trigger('upstream_breach') | 真实险情 + 四预联动（mock） |
| **模拟下发失败** | params.dispatch(simulate_failure='sample_interval') | 事务回滚演示 |
| **一键重置** | demo.reset() | 恢复初始状态 |

## 6.3 项目目录结构

```
waterstation-app-demo/
├── README.md
├── package.json                      # workspace root
├── bun.lockb
│
├── apps/
│   ├── web/                          # Next.js 15 前端
│   │   ├── package.json
│   │   ├── next.config.js
│   │   ├── tailwind.config.ts
│   │   ├── public/
│   │   │   ├── manifest.json         # PWA
│   │   │   ├── icons/
│   │   │   └── scenarios/            # 视频截图素材
│   │   │       ├── normal.jpg
│   │   │       ├── rainstorm.jpg
│   │   │       ├── night.jpg
│   │   │       └── debris.jpg
│   │   └── src/
│   │       ├── app/
│   │       │   ├── layout.tsx
│   │       │   ├── page.tsx          # 首页
│   │       │   └── globals.css
│   │       ├── components/
│   │       │   ├── StatusCard.tsx
│   │       │   ├── FaultList.tsx
│   │       │   ├── ParamQueue.tsx
│   │       │   ├── ChatPanel.tsx
│   │       │   ├── VoiceButton.tsx
│   │       │   ├── DispatchConfirm.tsx
│   │       │   └── DemoConsole.tsx
│   │       ├── hooks/
│   │       │   ├── useSSE.ts
│   │       │   ├── useASR.ts
│   │       │   └── useTTS.ts
│   │       ├── stores/
│   │       │   ├── chatStore.ts      # Zustand
│   │       │   └── queueStore.ts
│   │       └── lib/
│   │           ├── api.ts            # SSE client
│   │           └── speech.ts         # Web Speech API wrapper
│   │
│   └── api/                          # Bun + Hono 后端
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts              # Hono app
│           ├── routes/
│           │   ├── chat.ts           # /api/chat (SSE)
│           │   ├── status.ts         # /api/status
│           │   ├── faults.ts         # /api/faults
│           │   ├── params.ts         # /api/params/*
│           │   ├── update.ts         # /api/update/*
│           │   ├── export.ts         # /api/export
│           │   ├── video.ts          # /api/video/*
│           │   └── demo.ts           # /api/demo/* (场景触发)
│           ├── intent/
│           │   ├── classifier.ts     # 正则 + 关键词
│           │   ├── router.ts         # 80/20 路由
│           │   └── entities.ts       # 实体抽取
│           ├── tools/                # MCP tools
│           │   ├── radar.ts
│           │   ├── video.ts
│           │   ├── rainfall.ts
│           │   ├── faults.ts
│           │   ├── params.ts         # 队列管理
│           │   ├── update.ts         # 固件升级
│           │   └── export.ts         # 导出 + 转发
│           ├── params/
│           │   ├── types.ts
│           │   ├── queue.ts          # 队列 CRUD
│           │   ├── dispatcher.ts     # 事务式下发
│           │   └── demo.ts           # 失败场景
│           ├── llm/
│           │   ├── cloud.ts          # Claude API
│           │   └── local.ts          # Qwen fallback
│           ├── scenarios/
│           │   ├── mockData.ts       # 站点 mock 数据
│           │   ├── simulator.ts      # 数据动态变化
│           │   └── triggers.ts       # 演示按钮
│           └── utils/
│               ├── sse.ts
│               └── format.ts
│
├── packages/
│   └── shared/                       # 共享类型
│       ├── package.json
│       └── src/
│           ├── types.ts              # ParamChange, Fault, Status...
│           └── constants.ts          # PARAM_DEFS, FAULT_TEMPLATES
│
├── scripts/
│   ├── start-dev.sh                  # M1 全速
│   ├── start-simulate.sh             # Docker 2GB
│   └── reset-demo.sh                 # 一键重置
│
├── docker/
│   ├── docker-compose.yml
│   ├── Dockerfile.api
│   └── Dockerfile.web
│
└── docs/
    ├── 01-requirements-spec.md       # 需求规格书
    └── 02-system-design.md           # 本文档
```

## 6.4 一键启动脚本

### scripts/start-dev.sh（M1 全速开发）

```bash
#!/bin/bash
set -e

echo "🚀 启动水站助手演示系统..."

# 检查 bun
if ! command -v bun &> /dev/null; then
  echo "❌ 需要安装 bun: curl -fsSL https://bun.sh/install | bash"
  exit 1
fi

# 安装依赖
bun install

# 启动 API（后台）
cd apps/api
bun run dev > ../../logs/api.log 2>&1 &
API_PID=$!
echo "✓ API 启动 PID=$API_PID port=8787"

# 启动 Web（后台）
cd ../web
bun run dev > ../../logs/web.log 2>&1 &
WEB_PID=$!
echo "✓ Web 启动 PID=$WEB_PID port=3000"

# 等待启动
sleep 5

echo ""
echo "✅ 全栈已启动"
echo "  📱 手机访问: http://$(ipconfig getifaddr en0):3000"
echo "  💻 电脑访问: http://localhost:3000"
echo "  🔧 API:     http://localhost:8787"
echo ""
echo "📋 演示控制台在页面右侧抽屉"
echo "🔄 一键重置: ./scripts/reset-demo.sh"
echo ""
echo "停止: kill $API_PID $WEB_PID"
```

### scripts/reset-demo.sh

```bash
#!/bin/bash
curl -s -X POST http://localhost:8787/api/demo/reset
echo "✓ 演示数据已重置"
```

---

# 7. 实施计划

## 7.1 编码顺序

| 阶段 | 内容 | 工时 |
|---|---|---|
| **1. 基础设施** | `packages/shared` 类型 + 项目骨架 + workspace 配置 | 0.5 天 |
| **2. 后端核心** | API 网关 + 意图路由 + 调参队列 + Mock Tools | 1.5 天 |
| **3. 后端集成** | SSE 流式 + 演示场景编排 + Claude API 接入 | 0.5 天 |
| **4. 前端核心** | 首页 + 状态卡 + 调参队列 UI + 对话面板 | 2 天 |
| **5. 前端增强** | 语音 ASR/TTS + PWA + ECharts 集成 | 1 天 |
| **6. 联调打磨** | 端到端演示 + 故障场景 + 视频素材 | 0.5 天 |
| **总计** | | **6 天** |

## 7.2 关键里程碑

- **M1（第 1 天）**：后端核心可独立 curl 调通
- **M2（第 3 天）**：前端基本可对话，状态卡可见
- **M3（第 5 天）**：语音 + 调参队列 + 演示场景全部就绪
- **M4（第 6 天）**：5 分钟演示可一气呵成

## 7.3 风险与缓解

| 风险 | 缓解 |
|---|---|
| iOS Safari 麦克风权限拒绝 | 明确引导 + 文字降级 |
| 视频截图素材准备耗时 | 用 AI 生图（如 fal.ai）快速产出 4 张场景图 |
| Claude API 网络延迟 | 本地 Qwen 兜底 + 错误降级 |
| 演示过程紧张忘记触发 | 演示按钮集中放侧边抽屉，单击触发 |

---

# 8. 配套文档

| 文档 | 路径 |
|---|---|
| 需求规格书 v0.4 | `docs/01-requirements-spec.md` |
| 系统设计 v1.0（本文件） | `docs/02-system-design.md` |

---

**版本历史**：

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026/06/30 | 初稿，基于需求规格书 v0.4 定稿 |