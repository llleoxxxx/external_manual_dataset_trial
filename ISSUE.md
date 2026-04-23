# Issue: Add GaugeChart and Gauge components to Recharts

## 1. 模拟的用户真实请求

> **[用户]** Recharts 目前没有仪表盘/Gauge 图表组件。我需要像汽车仪表盘那样展示一个 0-100 的进度指标，带圆弧背景、前景值弧、可选的指针/needle，还有刻度线和刻度标签。Pie 组件不太适合做这个，因为它不支持 needle 指针、也不支持独立的 backgroundFill 背景弧颜色。能不能加一个 Gauge 组件和对应的 GaugeChart 图表？

> **[用户]** 补充一下需求细节：
> - Gauge 组件应该支持 `value`（当前值）、`min`、`max` 来定义量程
> - 背景弧和前景弧的颜色应该可以分别设置（`backgroundFill` 和 `fill`）
> - 需要 `startAngle` 和 `endAngle` 来控制弧的朝向
> - 支持 `needle` 指针，可以是布尔值开关或对象自定义样式
> - 支持 `tickCount`、`tickLine`、`tickLabels` 来显示刻度
> - 支持动画（`isAnimationActive`、`animationBegin`、`animationDuration`、`animationEasing`）
> - 支持 `shape` 自定义渲染
> - 需要一个 `GaugeChart` 图表组件，类似 `PieChart` 对 `Pie` 的关系
> - 需要在 `src/index.ts` 中导出所有新的类型和组件
> - omnidoc 测试需要处理新增的导出符号（豁免列表和注释相似性例外）

## 2. 详细问题描述

- **影响文件**：Recharts 不存在 `src/polar/Gauge.tsx`、`src/chart/GaugeChart.tsx` 及相关状态管理文件
- **现象**：Recharts 缺少仪表盘图表组件，用户无法用原生组件创建半圆/全圆仪表盘可视化
- **对用户的实际影响**：用户只能用 Pie 组件勉强模拟，但 Pie 不支持 needle 指针、独立背景色、刻度线等仪表盘特有功能

## 3. 根本原因分析

Recharts 目前提供了 Pie、Radar、RadialBar 等极坐标组件，但缺少专门用于仪表盘（Gauge）场景的组件。Gauge 与 Pie 的核心区别在于：
- Gauge 有独立的背景弧（backgroundFill）和前景值弧（fill），Pie 只有一个 fill
- Gauge 支持 needle/指针指示器
- Gauge 支持沿弧线的刻度线（tickLine）和刻度标签（tickLabels）
- Gauge 的数据模型是单个值（value），而 Pie 是多段数据

## 4. 期望结果

| 验收编号 | 辅助 verifier | 评测动作 | 检查位置 | 通过标准 | 常见失败表现 |
|----------|--------------|----------|----------|----------|-------------|
| A1 | F1 | 检查 `src/polar/` 目录 | `src/polar/Gauge.tsx` | 文件存在且导出 `Gauge` 组件 | 文件不存在或未导出 Gauge |
| A2 | F2 | 检查 `src/chart/` 目录 | `src/chart/GaugeChart.tsx` | 文件存在且导出 `GaugeChart` 组件 | 文件不存在或未导出 GaugeChart |
| A3 | F3 | 检查主入口文件 | `src/index.ts` | 同时导出 Gauge、GaugeChart 及相关类型 | 只导出部分类型或完全缺失 |
| A4 | F4 | 阅读 Gauge 组件 props 定义 | `src/polar/Gauge.tsx` | 包含 value、min、max、startAngle、endAngle 等核心 props | 缺少核心 props |
| A5 | F5 | 阅读 Gauge 组件 props 定义 | `src/polar/Gauge.tsx` | 包含 isAnimationActive、animationBegin 等动画 props | 不支持动画 |
| A6 | F6 | 阅读 Gauge 组件源码 | `src/polar/Gauge.tsx` | 包含 needle 指针相关代码 | 无 needle 支持 |
| A7 | F7 | 检查测试目录 | `test/chart/GaugeChart.spec.tsx` | GaugeChart 测试文件存在 | 无测试文件 |
| A8 | F8 | 检查 Storybook stories 目录 | `storybook/stories/API/chart/GaugeChart.stories.tsx` | Storybook 故事文件存在 | 无故事文件 |
| A9 | G1 | 运行 omnidoc 测试 | 终端输出 | `npm run test -- omnidoc/verifyExamples.spec.ts omnidoc/cross-component-prop-comments.spec.ts` 全部通过 | omnidoc 测试失败 |
| A10 | - | 运行 Gauge 单元测试 | 终端输出 | `npm run test -- test/chart/GaugeChart.spec.tsx` 通过 | 测试失败或文件缺失 |

## 5. 改动方案

### 新增文件

1. **`src/polar/Gauge.tsx`** — Gauge 核心组件，包含：
   - `GaugeSectorData`、`GaugeSectorDataItem`、`GaugeSectorShapeProps`、`GaugeShape` 类型
   - `NeedleProps` 类型 + `GaugeNeedle` 子组件（指针渲染）
   - `GaugeTicks` 子组件（刻度线和标签渲染）
   - `GaugeSectors` 子组件（扇区渲染 + tooltip 高亮）
   - `SectorsWithAnimation` 动画包装组件
   - `Gauge` 公开组件（注册到 polar graphical item 系统）

2. **`src/chart/GaugeChart.tsx`** — GaugeChart 图表组件，继承 PolarChart 基础，类似 PieChart

3. **`src/state/types/GaugeSettings.ts`** — Gauge 状态类型定义

4. **`src/state/selectors/gaugeSelectors.ts`** — Gauge 的 Redux selector

5. **`storybook/stories/API/chart/GaugeChart.stories.tsx`** — Storybook 示例

6. **`test/chart/GaugeChart.spec.tsx`** — 单元测试

### 修改文件

7. **`src/index.ts`** — 导出 Gauge、GaugeChart 及所有新类型

8. **`src/state/graphicalItemsSlice.ts`** — 在 polar graphical item 类型中添加 gauge 支持

9. **`omnidoc/verifyExamples.spec.ts`** — 将 Gauge 相关导出加入豁免列表

10. **`omnidoc/commentSimilarityExceptions.ts`** — 添加 Gauge 的 shape、fill、tickCount、tickLine、value 注释相似性例外

## 6. 复现步骤

### 第一步：安装初始环境

```bash
bash $ISSUE_ROOT/reproduce.sh
```

### 第二步：激活环境，验证初始状态

```bash
cd $ISSUE_ROOT/workspace
npm run test -- omnidoc/verifyExamples.spec.ts omnidoc/cross-component-prop-comments.spec.ts 2>&1 | tee /tmp/init_output.txt
```

### 第三步：验证初始现象

- `src/polar/Gauge.tsx` 不存在
- `src/chart/GaugeChart.tsx` 不存在
- `src/index.ts` 中无 Gauge/GaugeChart 导出
- omnidoc 测试应通过（因为 Gauge 相关导出还不存在，不会被检查到）

### 第四步：应用 final 并验证改动后效果

```bash
# 用 final 覆盖 workspace
rm -rf $ISSUE_ROOT/workspace
cp -r $ISSUE_ROOT/final $ISSUE_ROOT/workspace
cd $ISSUE_ROOT/workspace
npm install --ignore-scripts

# A1: 检查 Gauge 组件
ls src/polar/Gauge.tsx

# A2: 检查 GaugeChart 组件
ls src/chart/GaugeChart.tsx

# A3: 检查主入口导出
grep -E "Gauge|GaugeChart" src/index.ts

# A7: 检查测试文件
ls test/chart/GaugeChart.spec.tsx

# A8: 检查 Storybook 故事
ls storybook/stories/API/chart/GaugeChart.stories.tsx

# A9: 运行 omnidoc 测试
npm run test -- omnidoc/verifyExamples.spec.ts omnidoc/cross-component-prop-comments.spec.ts

# A10: 运行 Gauge 单元测试
npm run test -- test/chart/GaugeChart.spec.tsx

# 可选：运行自动化 verifier
bash $ISSUE_ROOT/run-tests.sh
```

## 7. 元信息

- 仓库：https://github.com/recharts/recharts
- Base commit：`fcfd529c5fe1759b29764bd69f52ebf989876478`（2026-04-21）
- 题型：新功能实现
- 难度：高

## 8. 文件清单

| 文件/目录 | 用途说明 |
|-----------|----------|
| ISSUE.md | Issue 描述、复现步骤、验证方法 |
| reproduce.sh | 一键安装脚本 |
| environment.yml | conda 环境定义 |
| changes.diff | unified diff |
| run-tests.sh | 自动化测试入口 |
| tests/test_outputs.py | 自动化 verifier |
| init/ | base commit 的代码库快照 |
| final/ | 实现功能后的代码库快照 |
| workspace/ | 由 reproduce.sh 自动生成，用于复现 |
