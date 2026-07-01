#!/bin/bash
# 一键启动水站助手演示系统
# 用法：./scripts/start-dev.sh

set -e

# 切到项目根目录
cd "$(dirname "$0")/.."
ROOT_DIR=$(pwd)

# 颜色
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}🌊 启动水站助手演示系统...${NC}"

# 检查 bun
if ! command -v bun &> /dev/null; then
  echo -e "${RED}❌ 需要安装 bun${NC}"
  echo -e "   安装命令: ${YELLOW}curl -fsSL https://bun.sh/install | bash${NC}"
  exit 1
fi

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
  echo -e "${YELLOW}📦 安装依赖...${NC}"
  bun install
fi

# 创建 logs 目录
mkdir -p logs

# 清理旧进程
pkill -f "waterstation" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true
pkill -f "src/index.ts" 2>/dev/null || true
sleep 1

# 启动 API
echo -e "${YELLOW}🚀 启动 API (端口 8787)...${NC}"
cd "$ROOT_DIR/apps/api"
bun run dev > "$ROOT_DIR/logs/api.log" 2>&1 &
API_PID=$!
echo -e "${GREEN}   ✓ API PID=$API_PID${NC}"

# 启动 Web
echo -e "${YELLOW}🚀 启动 Web (端口 3000)...${NC}"
cd "$ROOT_DIR/apps/web"
bun run dev > "$ROOT_DIR/logs/web.log" 2>&1 &
WEB_PID=$!
echo -e "${GREEN}   ✓ Web PID=$WEB_PID${NC}"

# 等待启动
echo -e "${YELLOW}⏳ 等待服务就绪...${NC}"
sleep 5

# 健康检查
echo ""
echo -e "${YELLOW}🔍 健康检查...${NC}"

if curl -s -o /dev/null -w "%{http_code}" http://localhost:8787/api/health | grep -q "200"; then
  echo -e "${GREEN}   ✓ API 正常 (http://localhost:8787/api/health)${NC}"
else
  echo -e "${RED}   ✗ API 异常，查看 logs/api.log${NC}"
fi

if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 | grep -q "200"; then
  echo -e "${GREEN}   ✓ Web 正常 (http://localhost:3000)${NC}"
else
  echo -e "${RED}   ✗ Web 异常，查看 logs/web.log${NC}"
fi

# 局域网 IP（手机访问用）
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || echo "127.0.0.1")

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✅ 全栈已启动${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  💻 电脑访问: ${YELLOW}http://localhost:3000${NC}"
echo -e "  📱 手机访问: ${YELLOW}http://${LOCAL_IP}:3000${NC}"
echo -e "  🔧 API:     ${YELLOW}http://localhost:8787/api/health${NC}"
echo ""
echo -e "  📋 演示控制台：点击页面右上角\"🎬 演示\"按钮"
echo -e "  🎤 语音按钮：页面底部圆形按钮（演示用，2秒自动识别）"
echo ""
echo -e "  📜 日志: ${YELLOW}tail -f logs/*.log${NC}"
echo -e "  🛑 停止: ${YELLOW}kill $API_PID $WEB_PID${NC}"
echo ""