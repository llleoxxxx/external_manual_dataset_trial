# AuroraGradientBackground 组件开发

## 1. 模拟的用户真实请求

> **[用户]** 我想做一个叫 AuroraGradientBackground 的背景组件。它的效果类似极光背景：页面里会有几层柔和的渐变光晕，颜色之间慢慢流动，看起来比较现代、有科技感，也不会像粒子或者强光效那样太抢眼。这个组件主要适合用在官网首屏、AI 产品首页、SaaS landing page、登录页、功能介绍卡片或者 pricing card 里。开发者可以直接把文案、按钮、卡片内容放在这个背景上面，用起来像一个带动画背景的容器。因为 Magic UI 里已经有 Aurora Text，它是文字极光效果，所以这个组件不叫 AuroraBackground，而叫 AuroraGradientBackground，这样可以更清楚地表达它是一个"极光渐变背景组件"。

> **[用户]** *(看到初步实现后)* 打开页面有卡顿的感觉，性能有问题，帮我检查一下并且优化。

> **[用户]** *(优化后)* 还是太模糊了，白底背景上几乎看不到效果。能不能让极光颜色更鲜艳清晰？同时组件默认应该是深色背景的。

> **[用户]** *(进一步调整后)* 背景透明度、模糊程度、整体光效强度这些都能配置吗？需要在文档页的示例里也能体现出来。

## 2. 详细问题描述

**影响文件**：`apps/www/registry/magicui/` 目录（新组件）、`apps/www/registry/registry-ui.ts`、`apps/www/registry/registry-examples.ts`、`apps/www/config/docs.ts`

**现象一**：Magic UI 组件库中缺少极光渐变背景组件，用户无法快速为页面添加柔和流动的极光氛围效果。

**现象二**：已有的 `AuroraText` 仅提供文字极光效果，不适用于整个页面/区域的背景氛围渲染。

**对用户的实际影响**：开发者需要自行实现复杂的渐变动画背景，重复造轮子且效果难以保证。

## 3. 根本原因分析

Magic UI 组件库中没有提供"极光渐变背景"类型的组件。需要：

1. 创建 `aurora-gradient-background.tsx` 组件，使用 Canvas 2D API 绘制多个径向渐变色晕，通过正弦/余弦函数驱动色晕缓慢漂移
2. 在 `registry-ui.ts` 中注册组件
3. 创建至少 2 个 demo 示例（基本用法 + 交互式参数调节）
4. 在 `registry-examples.ts` 中注册示例
5. 在 `config/docs.ts` 中添加侧边栏导航
6. 创建 MDX 文档页面，包含安装说明、用法、Props 表

**性能考量**：使用 Canvas 2D 替代 CSS `filter: blur()` + DOM 元素方案，Canvas 以 50% 分辨率渲染后 CSS 拉伸铺满，配合 24fps 帧率限制，避免在超大 DOM 元素上做模糊运算导致卡顿。

## 4. 期望结果

| 验收编号 | 辅助 verifier | 评测动作（运行什么） | 检查位置（检查哪里） | 通过标准（应得到什么） | 常见失败表现 |
|----------|---------------|----------------------|----------------------|------------------------|--------------|
| A1 | F1 | 在 workspace 中运行 `pnpm build:registry` | 终端退出码 | 构建成功，退出码为 0 | 构建失败或组件未注册 |
| A2 | F2 | 检查组件源码 | `apps/www/registry/magicui/aurora-gradient-background.tsx` | 文件存在，导出名为 `AuroraGradientBackground` 的 React 组件，使用 Canvas 2D 绘制渐变色晕 | 文件不存在、使用 DOM + CSS blur 方案、或组件名不对 |
| A3 | F3 | 检查组件 Props | 组件源码中的 interface 定义 | 组件接受 `colors`、`speed`、`opacity`、`blur`、`intensity` 五个可配置属性 | 缺少任一属性 |
| A4 | F4 | 检查 registry 注册 | `apps/www/registry/registry-ui.ts` | 包含 name 为 `aurora-gradient-background` 的注册条目 | 未注册 |
| A5 | F5 | 检查 demo 文件 | `apps/www/registry/example/` 目录 | 存在至少 2 个 aurora-gradient-background 相关 demo 文件 | 缺少 demo |
| A6 | F6 | 检查其中一个 demo | demo-2 源码 | demo-2 包含交互式滑块控件，可实时调节 opacity、blur、intensity、speed 参数 | 仅有静态展示无交互控制 |
| A7 | F7 | 检查文档导航 | `apps/www/config/docs.ts` | Backgrounds 分类下包含 `Aurora Gradient Background` 导航项 | 缺少导航条目 |
| A8 | F8 | 检查 MDX 文档 | `apps/www/content/docs/components/aurora-gradient-background.mdx` | 文件存在，包含 Installation、Usage、Examples、Props 四个章节 | 文件不存在或章节不全 |
| A9 | F9 | 检查 MDX Props 表 | MDX 文档中的 Props 表格 | 包含 `opacity`、`blur`、`intensity`、`speed` 四个属性的说明行 | 缺少属性说明 |
| A10 | - | 运行 `pnpm dev`，访问 `/docs/components/aurora-gradient-background` | 浏览器页面 | 页面正常渲染，第一个 demo 显示深色背景上流动的极光渐变色晕，第二个 demo 显示交互式控制面板 | 页面报错、极光效果不可见、或控制面板不显示 |

## 5. 改动方案

### 新增文件

1. **`apps/www/registry/magicui/aurora-gradient-background.tsx`**
   - 使用 Canvas 2D API 绘制 5 个径向渐变色晕
   - 每个色晕通过正弦/余弦函数在容器内缓慢漂移
   - Canvas 以 50% 分辨率渲染，CSS 拉伸铺满
   - 支持 `colors`、`speed`、`opacity`、`blur`、`intensity` 五个可配置属性
   - 容器默认深色背景（`bg-black`）

2. **`apps/www/registry/example/aurora-gradient-background-demo.tsx`**
   - 基本用法示例：首屏英雄区

3. **`apps/www/registry/example/aurora-gradient-background-demo-2.tsx`**
   - 交互式示例：4 个滑块实时调节 opacity/blur/intensity/speed

4. **`apps/www/content/docs/components/aurora-gradient-background.mdx`**
   - 文档页：安装、用法、示例、Props 表

5. **`apps/www/public/r/aurora-gradient-background*.json`**
   - 由 `pnpm build:registry` 自动生成

### 修改文件

6. **`apps/www/registry/registry-ui.ts`** — 添加组件注册条目
7. **`apps/www/registry/registry-examples.ts`** — 添加 2 个 demo 注册条目
8. **`apps/www/config/docs.ts`** — 在 Backgrounds 分类下添加侧边栏导航项

## 6. 复现步骤

### 第一步：安装初始环境
```bash
bash $ISSUE_ROOT/reproduce.sh
```

### 第二步：验证初始现象（init 中不存在该组件）
```bash
cd $ISSUE_ROOT/workspace

# 确认组件源码不存在
ls apps/www/registry/magicui/aurora-gradient-background.tsx 2>&1
# 预期：No such file or directory

# 确认 demo 不存在
ls apps/www/registry/example/aurora-gradient-background-demo*.tsx 2>&1
# 预期：No such file or directory

# 确认 MDX 文档不存在
ls apps/www/content/docs/components/aurora-gradient-background.mdx 2>&1
# 预期：No such file or directory
```

### 第三步：验证改动后效果（应用 final）
```bash
# 用 final 覆盖 workspace
cp -r $ISSUE_ROOT/final/apps $ISSUE_ROOT/workspace/

# 按 A1-A9 逐条验收
```

**A1 验收**：
```bash
cd $ISSUE_ROOT/workspace && pnpm build:registry
# 预期：构建成功
```

**A2 验收**：
```bash
grep "AuroraGradientBackground" $ISSUE_ROOT/workspace/apps/www/registry/magicui/aurora-gradient-background.tsx
# 预期：找到导出声明
```

**A3 验收**：
```bash
grep -E "colors\?|speed\?|opacity\?|blur\?|intensity\?" $ISSUE_ROOT/workspace/apps/www/registry/magicui/aurora-gradient-background.tsx
# 预期：5 个属性都存在
```

**A4 验收**：
```bash
grep "aurora-gradient-background" $ISSUE_ROOT/workspace/apps/www/registry/registry-ui.ts
# 预期：找到注册条目
```

**A5 验收**：
```bash
ls $ISSUE_ROOT/workspace/apps/www/registry/example/aurora-gradient-background-demo*.tsx
# 预期：至少 2 个文件
```

**A6 验收**：
```bash
grep -c "type=\"range\"" $ISSUE_ROOT/workspace/apps/www/registry/example/aurora-gradient-background-demo-2.tsx
# 预期：至少 4（4 个滑块控件）
```

**A7 验收**：
```bash
grep "Aurora Gradient Background" $ISSUE_ROOT/workspace/apps/www/config/docs.ts
# 预期：找到导航项
```

**A8 验收**：
```bash
grep -E "## Installation|## Usage|## Examples|## Props" $ISSUE_ROOT/workspace/apps/www/content/docs/components/aurora-gradient-background.mdx
# 预期：4 个章节标题都存在
```

**A9 验收**：
```bash
grep -E "opacity|blur|intensity|speed" $ISSUE_ROOT/workspace/apps/www/content/docs/components/aurora-gradient-background.mdx
# 预期：4 个属性都有说明
```

**A10 验收**：
```bash
cd $ISSUE_ROOT/workspace && pnpm dev
# 浏览器访问 http://localhost:3001/docs/components/aurora-gradient-background
# 预期：页面正常，极光效果可见，交互控件可用
```

## 7. 元信息

- 仓库：https://github.com/llleoxxxx/external_manual_dataset_trial
- Base commit：`3a90841b`（2025-04-23）
- 题型：新功能实现
- 难度：中

## 8. 文件清单

| 文件/目录 | 用途说明 |
|-----------|----------|
| ISSUE.md | Issue 描述、复现步骤、验证方法 |
| reproduce.sh | 一键安装脚本 |
| environment.yml | conda 环境定义 |
| changes.diff | unified diff |
| init/ | base commit 的代码库快照 |
| final/ | 实现功能后的代码库快照 |
| workspace/ | 由 reproduce.sh 自动生成，用于复现 |
