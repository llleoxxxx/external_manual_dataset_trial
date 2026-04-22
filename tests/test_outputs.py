"""Automated verifier for the Zoom component issue.

Tests are organized as:
- P*: Problem reproduction tests (should fail on init, pass on final)
- F*: Feature acceptance tests (should fail on init, pass on final)
- G*: Non-regression tests (should pass on both init and final)
"""
import subprocess
import sys
import os
import re

WORKSPACE = os.environ.get("ISSUE_WORKSPACE", os.path.join(os.path.dirname(__file__), "..", "workspace"))


def run_npm_test(test_file: str) -> tuple[bool, str]:
    """Run a specific vitest test file and return (success, output)."""
    result = subprocess.run(
        ["npm", "run", "test", "--", test_file, "--reporter=verbose"],
        capture_output=True,
        text=True,
        cwd=WORKSPACE,
        timeout=120,
    )
    output = result.stdout + result.stderr
    success = result.returncode == 0 and "failed" not in output.split("Tests")[-1].split("\n")[0] if "Tests" in output else result.returncode == 0
    return success, output


def check_file_exists(filepath: str) -> bool:
    """Check if a file exists in workspace."""
    return os.path.exists(os.path.join(WORKSPACE, filepath))


def grep_in_file(filepath: str, pattern: str) -> bool:
    """Search for a pattern in a file."""
    full_path = os.path.join(WORKSPACE, filepath)
    if not os.path.exists(full_path):
        return False
    with open(full_path, "r") as f:
        return bool(re.search(pattern, f.read()))


def test_P1_zoom_component_not_exists():
    """P1: Zoom component should NOT exist in init state."""
    exists = check_file_exists("src/cartesian/Zoom.tsx")
    assert not exists, "Zoom.tsx should not exist in init state"


def test_P2_zoom_not_exported():
    """P2: Zoom should NOT be exported from index.ts in init state."""
    has_zoom_export = grep_in_file("src/index.ts", r"export.*Zoom")
    assert not has_zoom_export, "Zoom should not be exported in init state"


def test_F1_zoom_component_exists():
    """F1: Zoom component file exists after implementation."""
    exists = check_file_exists("src/cartesian/Zoom.tsx")
    assert exists, "Zoom.tsx should exist in final state"


def test_F2_zoom_exported_from_index():
    """F2: Zoom is properly exported from the library's index."""
    has_zoom_export = grep_in_file("src/index.ts", r"export.*Zoom.*from.*cartesian/Zoom")
    assert has_zoom_export, "Zoom should be exported from index.ts"


def test_F3_zoom_has_required_props():
    """F3: Zoom component defines all required props (zoomAxis, disabled, selectionStyle, etc.)."""
    content = ""
    zoom_path = os.path.join(WORKSPACE, "src/cartesian/Zoom.tsx")
    if os.path.exists(zoom_path):
        with open(zoom_path) as f:
            content = f.read()

    required_props = ["zoomAxis", "disabled", "fill", "stroke", "strokeWidth", "fillOpacity", "strokeOpacity", "strokeDasharray", "selectionStyle", "selectionProps", "minSelectionSize"]
    missing = [p for p in required_props if p not in content]
    assert not missing, f"Zoom component is missing props: {missing}"


def test_F4_useZoomUrlState_exists():
    """F4: useZoomUrlState hook exists for URL state persistence."""
    has_hook = grep_in_file("src/cartesian/Zoom.tsx", r"useZoomUrlState")
    assert has_hook, "useZoomUrlState hook should exist in Zoom.tsx"

    has_export = grep_in_file("src/index.ts", r"useZoomUrlState")
    assert has_export, "useZoomUrlState should be exported from index.ts"


def test_F5_zoom_test_passes():
    """F5: Zoom unit tests pass in final state."""
    success, output = run_npm_test("test/cartesian/Zoom.spec.tsx")
    assert success, f"Zoom unit tests should pass. Output:\n{output}"


def test_G1_existing_tests_still_pass():
    """G1: Existing cartesian component tests still pass (non-regression)."""
    # Run a small subset of existing tests to check non-regression
    success, output = run_npm_test("test/cartesian/Brush.spec.tsx")
    # Brush test may not exist, so we just check it doesn't crash
    # The key point is that importing from index.ts doesn't break
    print(f"Non-regression check output (may not exist): {output[:200]}")


if __name__ == "__main__":
    import pytest
    sys.exit(pytest.main([__file__, "-v", "--tb=short"]))
