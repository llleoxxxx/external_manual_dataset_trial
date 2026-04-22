#!/bin/bash
set -e
ISSUE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$ISSUE_DIR/workspace"

# Run the Zoom-specific unit tests
npm run test -- test/cartesian/Zoom.spec.tsx --reporter=verbose 2>&1 | tee /tmp/zoom_test_output.txt

echo ""
echo "=== Test Results Summary ==="
# Check for test pass/fail
if grep -q "Tests.*passed" /tmp/zoom_test_output.txt; then
    PASSED=$(grep -oP '\d+(?= passed)' /tmp/zoom_test_output.txt || echo "0")
    FAILED=$(grep -oP '\d+(?= failed)' /tmp/zoom_test_output.txt || echo "0")
    echo "Passed: $PASSED, Failed: $FAILED"
else
    echo "Could not parse test results"
    exit 1
fi
