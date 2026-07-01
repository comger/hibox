# 水位站 APP 演示系统 · 实施任务计划

**文档版本**：v1.0
**编制日期**：2026/06/30
**项目代号**：WaterStation-App-Demo
**输入文档**：
- `docs/01-requirements-spec.md`（需求规格书 v0.4）
- `docs/02-system-design.md`（系统设计方案 v1.0）

---

## 0. 使用说明

### 0.1 任务确认机制

每个任务用 `AskUserQuestion` 让用户**快速确认 / 修改 / 跳过**：

| 选项 | 含义 |
|---|---|
| ✅ 确认 | 按计划执行 |
| 🔧 修改 | 用户提供反馈，调整任务后重新确认 |
| ⏭️ 跳过 | 当前阶段不需要 |

### 0.2 三文档同步规则

当用户对任务计划有反馈（增/删/改），**必须同步更新**：

| 反馈类型 | 同步文档 |
|---|---|
| 范围变化 | 01-requirements-spec.md（功能性需求） |
| 架构变化 | 02-system-design.md（架构 / 模块 / 数据流） |
| 计划变化 | 03-task-plan.md（本文件） |

同步操作会在每次反馈后自动执行，无需用户重复确认。

### 0.3 优先级与工时标记

| 标记 | 含义 |
|---|---|
| **P0** | 必须完成，阻塞演示 |
| **P1** | 重要但非阻塞 |
| **P2** | 可选 / 锦上添花 |
| ⏱️ | 预估工时（人·小时） |

---

## 阶段总览

| 阶段 | 名称 | 任务数 | 总工时 | 状态 |
|---|---|---|---|---|
| 1 | 基础设施 | 5 | 4h | ⏳ 待启动 |
| 2 | 后端核心 | 6 | 12h | ⏳ 待启动 |
| 3 | 后端集成 | 4 | 4h | ⏳ 待启动 |
| 4 | 前端核心 | 7 | 16h | ⏳ 待启动 |
| 5 | 前端增强 | 5 | 8h | ⏳ 待启动 |
| 6 | 联调打磨 | 4 | 4h | ⏳ 待启动 |
| **合计** | | **31** | **48h ≈ 6 天** | |

---

## 阶段 1：基础设施（P0 · 4h）

> 目标：项目骨架可运行，前后端 hello world 互通。

### 任务 1.1 · 创建 Monorepo 工作区
- **描述**：初始化 Bun workspaces，配置根 `package.json`，建立 `apps/` 和 `packages/` 目录
- **产出**：`package.json`（workspace root）+ `bun.lockb` + 目录结构
- **⏱️**：0.5h

### 任务 1.2 · 创建共享类型包 packages/shared
- **描述**：定义跨端共享的 TypeScript 类型（ParamChange / Fault / Status / ParamQueue 等）
- **产出**：`packages/shared/src/types.ts` + `packages/shared/src/constants.ts`（PARAM_DEFS）
- **⏱️**：1h

### 任务 1.3 · 后端 API 骨架（Bun + Hono）
- **描述**：初始化 `apps/api`，Hono app 启动，`GET /api/health` 返回 200
- **产出**：`apps/api/src/index.ts` + `package.json`，监听 8787
- **⏱️**：1h

### 任务 1.4 · 前端 Web 骨架（Next.js 15）
- **描述**：初始化 `apps/web`，Next.js 15 + Tailwind v4，`/` 渲染"Hello 水站助手"
- **产出**：`apps/web/src/app/page.tsx`，监听 3000
- **⏱️**：1h

### 任务 1.5 · 一键启动脚本
- **描述**：编写 `scripts/start-dev.sh`，并发启动 API 和 Web，等待就绪后打印访问地址
- **产出**：`scripts/start-dev.sh`（可执行）
- **⏱️**：0.5h

**✅ 阶段 1 确认点**：跑 `./scripts/start-dev.sh`，浏览器访问 `localhost:3000` 看到 Hello 页面，访问 `localhost:8787/api/health` 返回 200。

---

## 阶段 2：后端核心（P0 · 12h）

> 目标：5 大子系统 Mock Tools 全部可用，调参队列 + 事务下发可用。

### 任务 2.1 · Mock 数据生成器
- **描述**：编写 `apps/api/src/scenarios/mockData.ts`，生成 1 个水位站 24h 时序数据（水位 / 降雨 / 雷达读数 / 视频标注），包含 5 条预置故障
- **产出**：`mockData.ts` + `types.ts`（数据形状定义）
- **⏱️**：2h

### 任务 2.2 · 数据动态模拟器
- **描述**：编写 `simulator.ts`，每 5 秒更新一次水位（基于时间趋势 + 噪声），模拟真实数据演进
- **产出**：`simulator.ts`（内存数据随时间变化）
- **⏱️**：1.5h

### 任务 2.3 · 5 大子系统 Tool 实现
- **描述**：实现 radar / video / rainfall / faults 四个 Tool，返回结构化数据（按 02-system-design 第 4.2 节定义）
- **产出**：`apps/api/src/tools/{radar,video,rainfall,faults}.ts`
- **⏱️**：3h

### 任务 2.4 · 调参队列 CRUD
- **描述**：实现 enqueue / preview / remove / clear 四个操作，内存 Map 存储，按 station 隔离
- **产出**：`apps/api/src/params/queue.ts`
- **⏱️**：1.5h

### 任务 2.5 · 事务式下发 Dispatcher
- **描述**：实现事务式 dispatcher（async generator），逐项下发、失败回滚、SSE 推送进度，支持 `simulate_failure` 演示参数
- **产出**：`apps/api/src/params/dispatcher.ts`
- **⏱️**：2h

### 任务 2.6 · REST 路由注册
- **描述**：注册 5 个 Tool + 调参队列的 REST 端点（`/api/status`、`/api/faults`、`/api/params/*` 等），用 Zod 校验输入
- **产出**：`apps/api/src/routes/{status,faults,params,video,rainfall}.ts`
- **⏱️**：2h

**✅ 阶段 2 确认点**：用 curl 调通所有 REST 端点，返回符合契约的 JSON。

---

## 阶段 3：后端集成（P0 · 4h）

> 目标：对话路由完整，SSE 流式可用，云端 LLM 接入。

### 任务 3.1 · 意图分类器
- **描述**：实现正则 + 关键词权重的意图分类器，支持 5 类核心意图 + 闲聊意图
- **产出**：`apps/api/src/intent/classifier.ts` + `entities.ts`
- **⏱️**：1.5h

### 任务 3.2 · 路由决策器
- **描述**：实现 80/20 路由决策（核心意图 → 本地，闲聊 → 云端），返回 `route` 标识
- **产出**：`apps/api/src/intent/router.ts`
- **⏱️**：0.5h

### 任务 3.3 · 对话编排 + SSE
- **描述**：实现 `/api/chat` SSE 端点，串联分类 → 路由 → 执行 → 流式返回（route 事件 + message 事件 + done 事件）
- **产出**：`apps/api/src/routes/chat.ts` + `utils/sse.ts`
- **⏱️**：1.5h

### 任务 3.4 · Claude API 客户端 + 降级
- **描述**：接入 Anthropic SDK，claude-haiku-4-5 模型，处理闲聊 / 汇总场景，网络失败时降级到固定回复
- **产出**：`apps/api/src/llm/cloud.ts`（含 ANTHROPIC_API_KEY 环境变量处理）
- **⏱️**：0.5h

**✅ 阶段 3 确认点**：`curl -N http://localhost:8787/api/chat` 测试 SSE 流式返回。

---

## 阶段 4：前端核心（P0 · 16h）

> 目标：移动端首屏 + 状态卡 + 调参队列 UI + 对话面板全部可用。

### 任务 4.1 · Tailwind 移动端样式基线
- **描述**：配置 Tailwind v4 mobile-first，设置野外专用色板（高对比度）、字号尺度（关键数字 64pt）、按钮最小尺寸 56pt
- **产出**：`tailwind.config.ts` + `globals.css`
- **⏱️**：1h

### 任务 4.2 · SSE 客户端 Hook
- **描述**：实现 `useSSE` hook，监听 `/api/chat` 流，处理 `route` / `message` / `done` 事件，存入 Zustand store
- **产出**：`apps/web/src/hooks/useSSE.ts` + `lib/api.ts`
- **⏱️**：2h

### 任务 4.3 · 首页布局（顶栏 + 状态卡 + 故障列表）
- **描述**：实现首页布局，包含顶栏（站点选择 / 网络状态 / 设置）、核心状态卡（大数字 + 颜色）、故障列表（折叠卡片）
- **产出**：`apps/web/src/app/page.tsx` + `components/StatusCard.tsx` + `components/FaultList.tsx`
- **⏱️**：3h

### 任务 4.4 · 对话面板（消息流 + 输入框）
- **描述**：实现聊天面板，支持文本输入、消息流展示、富卡片渲染（状态 / 图表 / 视频 / 确认）、路由标识（⚡/🧠）
- **产出**：`apps/web/src/components/ChatPanel.tsx` + `stores/chatStore.ts`
- **⏱️**：3h

### 任务 4.5 · 调参队列 UI（顶部徽章 + 详情卡片 + 统一下发按钮）
- **描述**：实现调参队列的可视化：顶部"待下发 X 项"徽章、点击展开详情卡片、单项删除、清空、统一下发触发二次确认
- **产出**：`apps/web/src/components/ParamQueue.tsx` + `stores/queueStore.ts`
- **⏱️**：3h

### 任务 4.6 · 二次确认弹窗组件
- **描述**：实现通用确认弹窗（调参 / 转发 / 固件升级使用），支持取消 / 确认两按钮，焦点默认在取消（防误触）
- **产出**：`apps/web/src/components/ConfirmDialog.tsx`
- **⏱️**：1h

### 任务 4.7 · 调参事务下发进度展示
- **描述**：监听 SSE dispatch 事件，展示进度条（1/3 → 2/3 → 3/3），失败时展示回滚过程和重试按钮
- **产出**：`apps/web/src/components/DispatchProgress.tsx`
- **⏱️**：3h

**✅ 阶段 4 确认点**：浏览器访问，模拟从打开 APP → 调参 3 项 → 统一下发 → 看到进度条 → 完成的完整流程。

---

## 阶段 5：前端增强（P0/P1 · 8h）

> 目标：语音对话可用，演示控制台可用。

### 任务 5.1 · 语音 ASR（Web Speech API）
- **描述**：实现 `useASR` hook，封装 Web Speech API 的 SpeechRecognition，按住说话按钮触发，松开发送
- **产出**：`apps/web/src/hooks/useASR.ts` + `components/VoiceButton.tsx`
- **⏱️**：2h
- **注意**：iOS Safari 16.4+ 需明确引导麦克风权限

### 任务 5.2 · 语音 TTS（Web Speech API）
- **描述**：实现 `useTTS` hook，封装 speechSynthesis，Agent 回复可朗读（中文 zh-CN）
- **产出**：`apps/web/src/hooks/useTTS.ts`
- **⏱️**：1h

### 任务 5.3 · 演示控制台（侧边抽屉）
- **描述**：实现右侧抽屉，含 7 个演示按钮（触发暴雨 / 黑夜 / 雷达故障 / 雨量筒堵塞 / 上游溃坝 / 模拟下发失败 / 一键重置）
- **产出**：`apps/web/src/components/DemoConsole.tsx`
- **⏱️**：3h

### 任务 5.4 · 24h 水位趋势图（ECharts）
- **描述**：实现简单的 24h 水位折线图，关键时间点标注，超警线，移动端响应式
- **产出**：`apps/web/src/components/WaterLevelChart.tsx`
- **⏱️**：1.5h

### 任务 5.5 · PWA 配置（P1 · 可选）
- **描述**：配置 manifest.json + Service Worker，支持"添加到主屏幕"
- **产出**：`public/manifest.json` + `next.config.js` 配置
- **⏱️**：0.5h
- **风险**：iOS Safari PWA 体验有限，可降级

**✅ 阶段 5 确认点**：手机浏览器访问，可按住说话对话，可触发演示按钮看到场景变化。

---

## 阶段 6：联调打磨（P0/P1 · 4h）

> 目标：5 分钟演示脚本可一气呵成。

### 任务 6.1 · 视频场景素材准备
- **描述**：准备 4 张视频场景截图（正常 / 暴雨 / 黑夜 / 漂浮物），存放到 `public/scenarios/`
- **产出**：4 张 jpg 文件
- **⏱️**：1h
- **建议**：用 AI 生图工具（如 fal.ai）快速产出

### 任务 6.2 · 演示按钮 REST 端点
- **描述**：实现 `/api/demo/*` 端点（场景触发 + 重置），被前端 DemoConsole 调用
- **产出**：`apps/api/src/routes/demo.ts` + `scenarios/triggers.ts`
- **⏱️**：1h

### 任务 6.3 · 一键重置脚本
- **描述**：实现 `scripts/reset-demo.sh` 和 `/api/demo/reset` 端点，重置内存中的 mock 数据和队列
- **产出**：`scripts/reset-demo.sh`（可执行）
- **⏱️**：0.5h

### 任务 6.4 · 演示走查与微调
- **描述**：按 6.1 演示脚本完整走一遍，记录卡顿 / 异常 / 不顺滑的点，逐项微调（不增加新功能）
- **产出**：微调 commits
- **⏱️**：1.5h

**✅ 阶段 6 确认点**：按 5 分钟演示脚本演练一遍，15 个必过场景全部覆盖。

---

## 任务依赖关系

```
1.1 → 1.2 → 1.3
              ↓
              1.4 → 1.5

1.x → 2.1 → 2.2 → 2.3 → 2.6
              ↓
              2.4 → 2.5 → 2.6

2.x → 3.1 → 3.2 → 3.3
                  ↓
                  3.4

3.x → 4.1 → 4.2 → 4.3 → 4.4
                        ↓
                        4.5
                        ↓
                  4.6 → 4.7

4.x → 5.1 → 5.3
      ↓
      5.2 → 5.4
            ↓
            5.5

5.x → 6.2 → 6.3
      ↓
      6.1 → 6.4
```

---

## 快速确认清单（用户可直接复制回复）

### 阶段 1 确认（基础设施）

```
1.1 ☐ 确认 / 🔧 / ⏭️
1.2 ☐ 确认 / 🔧 / ⏭️
1.3 ☐ 确认 / 🔧 / ⏭️
1.4 ☐ 确认 / 🔧 / ⏭️
1.5 ☐ 确认 / 🔧 / ⏭️
```

### 阶段 2 确认（后端核心）

```
2.1 ☐ 确认 / 🔧 / ⏭️
2.2 ☐ 确认 / 🔧 / ⏭️
2.3 ☐ 确认 / 🔧 / ⏭️
2.4 ☐ 确认 / 🔧 / ⏭️
2.5 ☐ 确认 / 🔧 / ⏭️
2.6 ☐ 确认 / 🔧 / ⏭️
```

### 阶段 3 确认（后端集成）

```
3.1 ☐ 确认 / 🔧 / ⏭️
3.2 ☐ 确认 / 🔧 / ⏭️
3.3 ☐ 确认 / 🔧 / ⏭️
3.4 ☐ 确认 / 🔧 / ⏭️
```

### 阶段 4 确认（前端核心）

```
4.1 ☐ 确认 / 🔧 / ⏭️
4.2 ☐ 确认 / 🔧 / ⏭️
4.3 ☐ 确认 / 🔧 / ⏭️
4.4 ☐ 确认 / 🔧 / ⏭️
4.5 ☐ 确认 / 🔧 / ⏭️
4.6 ☐ 确认 / 🔧 / ⏭️
4.7 ☐ 确认 / 🔧 / ⏭️
```

### 阶段 5 确认（前端增强）

```
5.1 ☐ 确认 / 🔧 / ⏭️
5.2 ☐ 确认 / 🔧 / ⏭️
5.3 ☐ 确认 / 🔧 / ⏭️
5.4 ☐ 确认 / 🔧 / ⏭️
5.5 ☐ 确认 / 🔧 / ⏭️ （P1 可选）
```

### 阶段 6 确认（联调打磨）

```
6.1 ☐ 确认 / 🔧 / ⏭️
6.2 ☐ 确认 / 🔧 / ⏭️
6.3 ☐ 确认 / 🔧 / ⏭️
6.4 ☐ 确认 / 🔧 / ⏭️
```

---

## 反馈同步规则（重要）

当用户对任何任务提供反馈时，**我会同步更新三份文档**：

| 反馈类型 | 同步目标 |
|---|---|
| 任务内容变化（增/删/改） | 03-task-plan.md（本文档） |
| 影响需求范围 | 01-requirements-spec.md |
| 影响技术方案 | 02-system-design.md |

同步完成后会列出 diff 摘要供用户确认。

---

## 版本历史

| 版本 | 日期 | 说明 |
|---|---|---|
| v1.0 | 2026/06/30 | 初稿，基于系统设计 v1.0 第 7 章细化 |

---

**下一步**：我会用 `AskUserQuestion` 让你快速确认阶段 1 的 5 个任务。