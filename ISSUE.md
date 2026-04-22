# Issue: Recharts 缩放（Zoom）组件实现

## 1. 模拟的用户真实请求

> **[用户]** 我需要在 Recharts 图表上加一个缩放功能，用户可以通过在图表上拖拽矩形选区来放大查看数据的局部细节。类似于 ECharts 的 dataZoom 功能。

> **[用户]** *（看到初步实现后）* 打开 Storybook 的 Zoom story 报错了，组件没法渲染——可能是导入路径的问题，你检查一下。

> **[用户]** *（修复后）* 现在的 story 数据量太小了看不出缩放效果，加上大数据量（500~2000 条）的示例，而且需要能体现"全局看不清、缩放后才能发现异常"的效果。不过注意性能，不要用太多数据导致页面卡死。

> **[用户]** 需要能够支持禁用缩放，通过一个 `disabled` prop 来控制。

> **[用户]** 过小选区不触发缩放，这个要实现——用户只是点击而不是拖拽时，不应该触发缩放。

> **[用户]** 需要能够支持自定义选区样式，至少支持 `fill`、`fillOpacity`、`stroke`、`strokeOpacity`、`strokeWidth`、`strokeDasharray` 这些属性。另外再加一个 `selectionStyle` 和 `selectionProps`，可以更灵活地定制。

> **[用户]** 我还需要能够支持缩放状态持久化，把缩放状态暴露出来，并且能够通过 URL 定位到状态——刷新页面后缩放状态还在，也可以把 URL 分享给别人直接看到缩放后的视图。

## 2. 详细问题描述

**影响文件**：`src/index.ts`（导出入口），`src/cartesian/` 目录（缺少 Zoom 组件）

**现象一**：Recharts 库缺少缩放交互组件。用户无法在图表上通过拖拽选区来放大查看数据局部细节，这在数据量大时尤为不便——全局视图下细节被淹没，需要放大才能看清。

**现象二**：无法禁用缩放交互。某些场景下（如"平移模式"或根据外部状态动态开关），需要临时关闭缩放功能。

**现象三**：选区样式不可自定义。默认的选区矩形只有固定的 `fill`/`stroke`/`strokeWidth`，无法设置透明度、虚线、圆角等。

**现象四**：缩放状态无法持久化。页面刷新后缩放状态丢失，也无法通过 URL 分享当前缩放视图给他人。

**对用户的实际影响**：
- 大数据量图表无法有效探索局部细节
- 缩放交互无法根据业务场景灵活控制
- 选区外观无法适配不同主题/品牌风格
- 无法保存或分享缩放状态，协作不便

## 3. 根本原因分析

Recharts 库本身没有提供 Zoom 缩放交互组件。需要从零实现一个，核心要点：

1. **Zoom 组件**需要渲染一个透明的 SVG overlay 来捕获鼠标事件，在拖拽时绘制选区矩形，释放后将像素坐标转换为数据域值
2. **坐标转换**需要利用 Recharts 的 `useXAxisInverseScale`/`useYAxisInverseScale` hooks 将像素坐标映射回数据域
3. **事件处理**需要正确处理 SVG `<g>` 的 `transform` 偏移（通过 `useOffset`/`usePlotArea` hooks），确保 overlay 定位在 plot area 内部
4. **全局事件监听**（mousemove/mouseup）需要在 window 上注册，因为拖拽过程中鼠标可能移出 SVG 区域
5. **过小选区过滤**通过 `minSelectionSize` prop 控制，防止点击误触缩放
6. **URL 状态持久化**通过 `useZoomUrlState` hook 实现，使用 `history.replaceState` 同步 URL 参数

## 4. 期望结果

| 验收编号 | 辅助 verifier | 评测动作 | 检查位置 | 通过标准 | 常见失败表现 |
|----------|--------------|----------|----------|----------|-------------|
| A1 | P1, P2 | 在 workspace 目录下检查 `src/cartesian/` 目录 | `src/cartesian/Zoom.tsx` 文件 | 文件存在且包含 Zoom 组件定义 | 文件不存在或内容为空 |
| A2 | F2 | 检查库的导出入口 | `src/index.ts` | `Zoom`、`useZoomState`、`useZoomUrlState` 均从 `cartesian/Zoom` 导出 | 导出缺失或路径错误 |
| A3 | F3 | 检查 Zoom 组件的 props 定义 | `src/cartesian/Zoom.tsx` 中 `ZoomProps` 接口 | 包含 `zoomAxis`、`disabled`、`fill`、`fillOpacity`、`stroke`、`strokeOpacity`、`strokeWidth`、`strokeDasharray`、`selectionStyle`、`selectionProps`、`minSelectionSize` 等属性定义 | 缺少关键 prop |
| A4 | F4 | 检查 `useZoomUrlState` hook | `src/cartesian/Zoom.tsx` | hook 存在，使用 `URLSearchParams` 读写 URL 参数，通过 `history.replaceState` 更新 URL | hook 不存在或未实现 URL 同步 |
| A5 | F5 | 运行 Zoom 单元测试 | 终端输出 | `npm run test -- test/cartesian/Zoom.spec.tsx` 全部通过（包含 disabled、URL 状态持久化等测试用例） | 测试失败或文件缺失 |
| A6 | — | 在 `final/` 中检查 Storybook story | `storybook/stories/Examples/cartesian/Zoom/Zoom.stories.tsx` | 文件存在，包含多种缩放场景的 story（X轴缩放、XY缩放、Y轴缩放、多级缩放、大数据量缩放、禁用缩放、自定义样式、URL状态持久化） | story 文件缺失或场景不全 |

## 5. 改动方案

### 新增文件

**`src/cartesian/Zoom.tsx`** — Zoom 缩放交互组件

核心实现：
- `Zoom` 组件：渲染 SVG overlay，处理拖拽选区，转换像素→数据域
- `useZoomState` hook：管理缩放状态（`zoomDomain`/`setZoomDomain`/`resetZoom`）
- `useZoomUrlState` hook：缩放状态与 URL search params 同步持久化

关键 props：
- `zoomAxis`: 缩放轴方向（'x' | 'y' | 'xy'）
- `disabled`: 是否禁用缩放交互
- `fill`/`fillOpacity`/`stroke`/`strokeOpacity`/`strokeWidth`/`strokeDasharray`: 选区样式
- `selectionStyle`/`selectionProps`: 自定义选区样式
- `minSelectionSize`: 最小选区尺寸（防止误触）

**`test/cartesian/Zoom.spec.tsx`** — Zoom 组件单元测试

测试覆盖：
- 组件渲染、自定义 props、选区绘制、disabled 状态
- `useZoomState` hook 的初始化、更新、重置
- `useZoomUrlState` hook 的 URL 读写、重置、自定义参数名

**`storybook/stories/Examples/cartesian/Zoom/Zoom.stories.tsx`** — Storybook 示例

包含 8 个 story：X轴缩放、XY缩放、Y轴缩放、多级缩放、大数据量缩放、禁用缩放、自定义选区样式、URL状态持久化

### 修改文件

**`src/index.ts`** — 新增导出

```diff
+ export { Zoom, useZoomState, useZoomUrlState } from './cartesian/Zoom';
+ export type { Props as ZoomProps, ZoomAxis, ZoomDomain } from './cartesian/Zoom';
```

## 6. 复现步骤

### 第一步：安装初始环境
```bash
bash $ISSUE_ROOT/reproduce.sh
```

### 第二步：激活环境，运行测试，观察输出
```bash
conda activate recharts-zoom
cd $ISSUE_ROOT/workspace
npm run test -- test/cartesian/Zoom.spec.tsx 2>&1 | tee /tmp/init_output.txt
```

### 第三步：验证初始现象
在 init 状态下：
- `src/cartesian/Zoom.tsx` 文件不存在
- `src/index.ts` 中没有 Zoom 相关导出
- 运行 `npm run test -- test/cartesian/Zoom.spec.tsx` 会因文件缺失而失败
- 检查 `grep -r "Zoom" src/index.ts` 无结果

### 第四步：验证改动后效果
应用 final 后逐条检查：

```bash
# A1: Zoom 组件文件存在
ls src/cartesian/Zoom.tsx

# A2: 库导出入口包含 Zoom 相关导出
grep "Zoom" src/index.ts

# A3: 检查 Zoom 组件 props 定义
grep -E "zoomAxis|disabled|fillOpacity|strokeOpacity|strokeDasharray|selectionStyle|selectionProps|minSelectionSize" src/cartesian/Zoom.tsx

# A4: useZoomUrlState hook 存在
grep "useZoomUrlState" src/cartesian/Zoom.tsx

# A5: 运行单元测试全部通过
npm run test -- test/cartesian/Zoom.spec.tsx --reporter=verbose

# A6: Storybook story 存在且场景齐全
ls storybook/stories/Examples/cartesian/Zoom/Zoom.stories.tsx
grep -E "export const" storybook/stories/Examples/cartesian/Zoom/Zoom.stories.tsx
```

## 7. 元信息

- 仓库：https://github.com/recharts/recharts.git
- Base commit：`fcfd529c5fe1759b29764bd69f52ebf989876478`（2025-04-18）
- 题型：新功能实现
- 难度：中

## 8. 文件清单

| 文件/目录 | 用途说明 |
|-----------|----------|
| ISSUE.md | Issue 描述、复现步骤、验证方法 |
| reproduce.sh | 一键安装脚本（conda 环境 + npm 依赖） |
| environment.yml | conda 环境定义（Python 3.11 + Node.js 20） |
| run-tests.sh | 自动化测试运行脚本 |
| changes.diff | unified diff（init vs final） |
| tests/test_outputs.py | 自动化 verifier（P/F/G 三类断言） |
| init/ | base commit 的代码库快照（Zoom 功能不存在） |
| final/ | 实现功能后的代码库快照（Zoom 功能完整） |
| workspace/ | 由 reproduce.sh 自动生成，用于复现 |
