#!/bin/bash
# 停止水站助手所有服务
cd "$(dirname "$0")/.."

echo "🛑 停止服务..."
pkill -f "src/index.ts" 2>/dev/null && echo "  ✓ API 已停止" || echo "  · API 未运行"
pkill -f "next dev" 2>/dev/null && echo "  ✓ Web 已停止" || echo "  · Web 未运行"
echo "完成"