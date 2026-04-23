#!/bin/bash
set -e
ISSUE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOLS_DIR="$HOME/.tools"
ENV_FILE="$HOME/.issue_env"

# ──────────────────────────────────────────
# 1. 安装运行环境
# ──────────────────────────────────────────

# 安装 pnpm（Node.js 已通过 conda 提供）
if ! command -v pnpm &>/dev/null; then
    npm install -g pnpm@9.15.0
fi

# ──────────────────────────────────────────
# 2. 将 init/ 复制为 workspace/（此步必须成功）
# ──────────────────────────────────────────
[ -d "$ISSUE_DIR/workspace" ] && rm -rf "$ISSUE_DIR/workspace"
cp -r "$ISSUE_DIR/init" "$ISSUE_DIR/workspace"

# ──────────────────────────────────────────
# 3. 安装项目依赖
# ──────────────────────────────────────────
cd "$ISSUE_DIR/workspace"
pnpm install --frozen-lockfile 2>/dev/null || pnpm install

echo ""
echo "✅ 环境准备完成！"
echo "   cd $ISSUE_DIR/workspace"
echo "   pnpm dev          # 启动开发服务器"
echo "   pnpm build:registry  # 构建 registry"
