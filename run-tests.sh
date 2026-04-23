#!/bin/bash
ISSUE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
W="$ISSUE_DIR/workspace"
PASS=0
FAIL=0

check() {
    local id="$1" desc="$2"
    shift 2
    if "$@" &>/dev/null; then
        echo "✅ $id: $desc"
        PASS=$((PASS+1))
    else
        echo "❌ $id: $desc"
        FAIL=$((FAIL+1))
    fi
}

# F1: build:registry 产物存在
check "F1" "registry.json exists" test -f "$W/apps/www/registry.json"

# F2: 组件源码存在且使用 Canvas
check "F2" "component file exists and uses Canvas" grep -q "canvas" "$W/apps/www/registry/magicui/aurora-gradient-background.tsx"

# F3: 组件支持 5 个可配置属性
F3_COUNT=$(grep -cE "colors\?|speed\?|opacity\?|blur\?|intensity\?" "$W/apps/www/registry/magicui/aurora-gradient-background.tsx" 2>/dev/null || echo 0)
if [ "$F3_COUNT" -ge 5 ]; then
    echo "✅ F3: component has all 5 configurable props"
    PASS=$((PASS+1))
else
    echo "❌ F3: component missing configurable props (found $F3_COUNT/5)"
    FAIL=$((FAIL+1))
fi

# F4: registry-ui.ts 注册了组件
check "F4" "component registered in registry-ui.ts" grep -q "aurora-gradient-background" "$W/apps/www/registry/registry-ui.ts"

# F5: 至少 2 个 demo 文件
F5_COUNT=$(ls "$W/apps/www/registry/example/aurora-gradient-background-demo"*.tsx 2>/dev/null | wc -l | tr -d ' ')
if [ "$F5_COUNT" -ge 2 ]; then
    echo "✅ F5: at least 2 demo files exist (found $F5_COUNT)"
    PASS=$((PASS+1))
else
    echo "❌ F5: demo files missing (found $F5_COUNT)"
    FAIL=$((FAIL+1))
fi

# F6: demo-2 包含交互滑块
F6_COUNT=$(grep -c 'type="range"' "$W/apps/www/registry/example/aurora-gradient-background-demo-2.tsx" 2>/dev/null || echo 0)
if [ "$F6_COUNT" -ge 4 ]; then
    echo "✅ F6: demo-2 has interactive sliders ($F6_COUNT found)"
    PASS=$((PASS+1))
else
    echo "❌ F6: demo-2 missing sliders (found $F6_COUNT)"
    FAIL=$((FAIL+1))
fi

# F7: 侧边栏导航存在
check "F7" "sidebar navigation entry exists" grep -q "Aurora Gradient Background" "$W/apps/www/config/docs.ts"

# F8: MDX 文档存在且包含 4 个章节
F8_MISSING=""
for s in "## Installation" "## Usage" "## Examples" "## Props"; do
    grep -q "$s" "$W/apps/www/content/docs/components/aurora-gradient-background.mdx" 2>/dev/null || F8_MISSING="$F8_MISSING $s"
done
if [ -z "$F8_MISSING" ]; then
    echo "✅ F8: MDX doc has all required sections"
    PASS=$((PASS+1))
else
    echo "❌ F8: MDX doc missing sections:$F8_MISSING"
    FAIL=$((FAIL+1))
fi

# F9: MDX Props 表包含 4 个关键属性
F9_MISSING=""
for p in "opacity" "blur" "intensity" "speed"; do
    grep -q "$p" "$W/apps/www/content/docs/components/aurora-gradient-background.mdx" 2>/dev/null || F9_MISSING="$F9_MISSING $p"
done
if [ -z "$F9_MISSING" ]; then
    echo "✅ F9: Props table documents all key properties"
    PASS=$((PASS+1))
else
    echo "❌ F9: Props table missing:$F9_MISSING"
    FAIL=$((FAIL+1))
fi

echo ""
echo "=== Results: $PASS passed, $FAIL failed ==="
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
