#!/bin/bash
set -e

ISSUE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOLS_DIR="$HOME/.tools"
ENV_FILE="$HOME/.issue_env"

# ──────────────────────────────────────────
# 1. 安装运行环境
# ──────────────────────────────────────────

# 确保 tools 目录存在
mkdir -p "$TOOLS_DIR"

# 安装 Node.js（若 conda 环境不可用，使用 nvm 备选）
if ! command -v node &>/dev/null; then
  echo "Installing Node.js via conda..."
  if command -v conda &>/dev/null; then
    conda env create -f "$ISSUE_DIR/environment.yml" 2>/dev/null || conda env update -f "$ISSUE_DIR/environment.yml"
  else
    echo "WARNING: conda not found. Node.js must be available in PATH."
    echo "Please install Node.js 20+ manually."
  fi
fi

# 持久化环境变量
touch "$ENV_FILE"
if command -v conda &>/dev/null; then
  grep -qF "conda activate recharts-gauge" "$HOME/.bashrc" 2>/dev/null || echo "conda activate recharts-gauge" >> "$HOME/.bashrc"
fi

# ──────────────────────────────────────────
# 2. 将 init/ 复制为 workspace/（此步必须成功）
# ──────────────────────────────────────────
echo "Creating workspace from init/..."
[ -d "$ISSUE_DIR/workspace" ] && rm -rf "$ISSUE_DIR/workspace"
cp -r "$ISSUE_DIR/init" "$ISSUE_DIR/workspace"

# ──────────────────────────────────────────
# 3. 安装项目依赖
# ──────────────────────────────────────────
echo "Installing project dependencies..."
cd "$ISSUE_DIR/workspace"
npm ci --ignore-scripts 2>/dev/null || npm install --ignore-scripts 2>/dev/null || {
  echo "WARNING: npm install failed. You may need to run it manually."
}

echo ""
echo "=== Setup complete ==="
echo "Workspace is ready at: $ISSUE_DIR/workspace"
echo ""
echo "To activate the environment, run:"
echo "  conda activate recharts-gauge"
echo ""
echo "To run tests, use:"
echo "  cd $ISSUE_DIR/workspace && npm run test -- test/chart/GaugeChart.spec.tsx"
