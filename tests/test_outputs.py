#!/usr/bin/env python3
"""
Automated verifier for GaugeChart feature implementation.

Test categories:
  P* - Problem reproduction tests (init should fail, final should pass)
  F* - Feature acceptance tests (init should not have feature, final should)
  G* - Non-regression guard tests (both init and final should pass)
"""

import subprocess
import sys
import os
import json
import re

ISSUE_DIR = os.environ.get("ISSUE_DIR", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORKSPACE = os.path.join(ISSUE_DIR, "workspace")


def run_cmd(cmd, cwd=None, timeout=120):
    """Run a shell command and return (returncode, stdout, stderr)."""
    result = subprocess.run(
        cmd, shell=True, cwd=cwd or WORKSPACE,
        capture_output=True, text=True, timeout=timeout
    )
    return result.returncode, result.stdout, result.stderr


def file_exists(path):
    return os.path.exists(path)


def grep_file(path, pattern):
    """Search for pattern in file, return list of matches."""
    if not file_exists(path):
        return []
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    return re.findall(pattern, content)


def check_gauge_component_exists():
    """F1: Verify Gauge component file exists and exports Gauge."""
    gauge_path = os.path.join(WORKSPACE, "src", "polar", "Gauge.tsx")
    if not file_exists(gauge_path):
        return False, "Gauge.tsx not found in src/polar/"
    matches = grep_file(gauge_path, r"export\s+const\s+Gauge")
    if not matches:
        return False, "Gauge component not exported from Gauge.tsx"
    return True, "Gauge component exists and is exported"


def check_gaugechart_component_exists():
    """F2: Verify GaugeChart component file exists and exports GaugeChart."""
    gaugechart_path = os.path.join(WORKSPACE, "src", "chart", "GaugeChart.tsx")
    if not file_exists(gaugechart_path):
        return False, "GaugeChart.tsx not found in src/chart/"
    matches = grep_file(gaugechart_path, r"export\s+const\s+GaugeChart")
    if not matches:
        return False, "GaugeChart component not exported from GaugeChart.tsx"
    return True, "GaugeChart component exists and is exported"


def check_gauge_exported_from_index():
    """F3: Verify Gauge and GaugeChart are exported from the main index."""
    index_path = os.path.join(WORKSPACE, "src", "index.ts")
    if not file_exists(index_path):
        return False, "src/index.ts not found"
    content = ""
    with open(index_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    has_gauge = "Gauge" in content
    has_gaugechart = "GaugeChart" in content
    if not has_gauge:
        return False, "Gauge not exported from src/index.ts"
    if not has_gaugechart:
        return False, "GaugeChart not exported from src/index.ts"
    return True, "Gauge and GaugeChart are exported from the main entry"


def check_gauge_props_include_value():
    """F4: Verify Gauge component has required props (value, min, max, startAngle, endAngle)."""
    gauge_path = os.path.join(WORKSPACE, "src", "polar", "Gauge.tsx")
    if not file_exists(gauge_path):
        return False, "Gauge.tsx not found"
    content = ""
    with open(gauge_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    required_props = ["value", "min", "max", "startAngle", "endAngle"]
    missing = [p for p in required_props if f"{p}?" not in content and f"{p}:" not in content]
    if missing:
        return False, f"Missing required props in Gauge: {missing}"
    return True, "Gauge component has all required props"


def check_gauge_has_animation():
    """F5: Verify Gauge component supports animation props."""
    gauge_path = os.path.join(WORKSPACE, "src", "polar", "Gauge.tsx")
    if not file_exists(gauge_path):
        return False, "Gauge.tsx not found"
    content = ""
    with open(gauge_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    anim_props = ["isAnimationActive", "animationBegin", "animationDuration", "animationEasing"]
    missing = [p for p in anim_props if p not in content]
    if missing:
        return False, f"Missing animation props: {missing}"
    return True, "Gauge component has animation support"


def check_gauge_has_needle():
    """F6: Verify Gauge component supports needle/pointer feature."""
    gauge_path = os.path.join(WORKSPACE, "src", "polar", "Gauge.tsx")
    if not file_exists(gauge_path):
        return False, "Gauge.tsx not found"
    matches = grep_file(gauge_path, r"needle")
    if not matches:
        return False, "Needle feature not found in Gauge component"
    return True, "Gauge component has needle/pointer support"


def check_gauge_test_exists():
    """F7: Verify test file for GaugeChart exists."""
    test_path = os.path.join(WORKSPACE, "test", "chart", "GaugeChart.spec.tsx")
    if not file_exists(test_path):
        return False, "GaugeChart.spec.tsx test file not found"
    return True, "GaugeChart test file exists"


def check_omnidoc_exemptions():
    """G1: Verify Gauge-related exports are in the omnidoc exemption list."""
    verify_path = os.path.join(WORKSPACE, "omnidoc", "verifyExamples.spec.ts")
    if not file_exists(verify_path):
        return False, "omnidoc/verifyExamples.spec.ts not found"
    content = ""
    with open(verify_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()
    required_exports = ["Gauge", "GaugeChart", "GaugeProps"]
    missing = [e for e in required_exports if f"'{e}'" not in content]
    if missing:
        return False, f"Missing omnidoc exemptions: {missing}"
    return True, "Gauge exports are in omnidoc exemption list"


def check_storybook_story_exists():
    """F8: Verify Storybook story file for GaugeChart exists."""
    story_path = os.path.join(WORKSPACE, "storybook", "stories", "API", "chart", "GaugeChart.stories.tsx")
    if not file_exists(story_path):
        return False, "GaugeChart.stories.tsx not found"
    return True, "GaugeChart storybook story exists"


def run_tests():
    """Run all verification tests and report results."""
    tests = [
        ("F1", check_gauge_component_exists),
        ("F2", check_gaugechart_component_exists),
        ("F3", check_gauge_exported_from_index),
        ("F4", check_gauge_props_include_value),
        ("F5", check_gauge_has_animation),
        ("F6", check_gauge_has_needle),
        ("F7", check_gauge_test_exists),
        ("F8", check_storybook_story_exists),
        ("G1", check_omnidoc_exemptions),
    ]

    results = []
    all_pass = True

    for test_id, test_fn in tests:
        try:
            passed, msg = test_fn()
            status = "PASS" if passed else "FAIL"
        except Exception as e:
            passed = False
            status = "ERROR"
            msg = str(e)

        if not passed:
            all_pass = False
        results.append((test_id, status, msg))
        print(f"  [{status}] {test_id}: {msg}")

    print(f"\n{'='*50}")
    print(f"Total: {len(results)} tests, {sum(1 for _,s,_ in results if s=='PASS')} passed, {sum(1 for _,s,_ in results if s!='PASS')} failed")
    print(f"{'='*50}")

    return 0 if all_pass else 1


if __name__ == "__main__":
    sys.exit(run_tests())
