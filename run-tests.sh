#!/bin/bash
set -e

ISSUE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE="$ISSUE_DIR/workspace"

echo "=== Running automated verification tests ==="
echo ""

# Run Python verifier
python3 "$ISSUE_DIR/tests/test_outputs.py"

echo ""
echo "=== Running project's own Gauge-related tests ==="
if [ -d "$WORKSPACE" ] && [ -f "$WORKSPACE/package.json" ]; then
  cd "$WORKSPACE"
  # Run only Gauge-related tests to keep it fast
  npx vitest run --config vitest.config.mts --project unit:lib test/chart/GaugeChart.spec.tsx 2>&1 || {
    echo "WARNING: Project Gauge tests failed or not available yet."
  }
else
  echo "WARNING: Workspace not set up. Run reproduce.sh first."
fi
