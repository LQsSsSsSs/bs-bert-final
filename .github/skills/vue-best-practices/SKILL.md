---
name: vue-best-practices
description: "Vue.js 任务必用 skill。强烈建议以 Composition API + `<script setup>` + TypeScript 作为标准方案，覆盖 Vue 3、SSR、Volar、vue-tsc。适用于 Vue、.vue、Vue Router、Pinia，以及使用 Vite 的 Vue 工作。除非项目明确要求 Options API，否则默认使用 Composition API。"
license: MIT
metadata:
  author: github.com/vuejs-ai
  version: "18.0.0"
---

# Vue 最佳实践工作流

把这个 skill 当成一份操作说明来用。除非用户明确要求其他顺序，否则请按下面流程执行。

## 核心原则
- **保持状态可预测：** 只保留单一数据源，其他值都通过派生得到。
- **让数据流显式化：** 大多数场景采用 props down、events up。
- **优先小而聚焦的组件：** 更容易测试、复用和维护。
- **避免不必要的重渲染：** 合理使用 computed 和 watcher。
- **可读性优先：** 写出清晰、自解释的代码。

## 1) 编码前先确认架构（必需）

- 默认栈：Vue 3 + Composition API + `<script setup lang="ts">`。
- 如果项目明确使用 Options API，优先加载 `vue-options-api-best-practices` skill（如果可用）。
- 如果项目明确使用 JSX，优先加载 `vue-jsx-best-practices` skill（如果可用）。

### 1.1 必读核心参考（必需）

- 在实现任何 Vue 任务前，先阅读并应用以下核心参考：
  - `reference/reactivity.md`
  - `reference/sfc.md`
  - `reference/component-data-flow.md`
  - `reference/composables.md`
- 这些参考要在整个任务过程中保持活跃上下文，而不是只在某个问题出现时才翻看。

### 1.2 编码前先规划组件边界（必需）

对于任何非平凡功能，在实现前先写一个简短的组件地图。

- 每个组件都用一句话定义它的单一职责。
- 默认把入口 / 根组件和路由级视图组件当成组合层。
- 如果功能有独立部分，就把 UI 和逻辑从入口 / 根 / 视图组件中抽出去。
- 为每个子组件定义清晰的 props / emits 合同。
- 如果新增多个组件，优先采用 feature folder 结构（`components/<feature>/...`, `composables/use<Feature>.ts`）。

## 2) 应用 Vue 基础能力（必需）

这些是每个 Vue 任务都要掌握的基础能力。请结合 1.1 里的核心参考一起使用。

### 响应式

- 必读参考：[reactivity](reference/reactivity.md)
- 源状态尽量少（`ref` / `reactive`），能用 `computed` 派生的都尽量派生。
- 有副作用时使用 watcher。
- 避免在模板里重复计算昂贵逻辑。

### SFC 结构与模板安全

- 必读参考：[sfc](reference/sfc.md)
- SFC 的顺序保持为：`<script>` → `<template>` → `<style>`。
- 让 SFC 职责保持聚焦，过大的组件要拆分。
- 模板保持声明式，把分支和派生逻辑移到 script。
- 遵守 Vue 模板安全规则（`v-html`、列表渲染、条件渲染选择）。

### 保持组件聚焦

当组件有**多个清晰职责**时就应拆分，例如：数据编排 + UI，或者多个彼此独立的 UI 区块。

- 优先使用**更小的组件 + composable**，而不是一个“巨型组件”
- 把 **UI 区块** 拆成子组件（props 传入，events 向上）
- 把 **状态 / 副作用** 拆进 composable（`useXxx()`）

使用明确的拆分触发条件，只要满足以下任意一条就拆：

- 同时承担编排 / 状态和多个大段展示型模板。
- 有 3 个或更多独立 UI 区块（例如：表单、筛选、列表、footer/status）。
- 某个模板块是重复的，或者很适合复用（item row、card、list entry）。

入口 / 根组件和路由视图规则：

- 让入口 / 根组件和路由视图组件保持薄层：只负责应用壳、布局、provider 连接和功能组合。
- 如果功能内部已经有独立子部分，就不要把完整实现塞进入口 / 视图组件。
- 对 CRUD / 列表类功能（todo、table、catalog、inbox），至少拆成：
  - 功能容器组件
  - 输入 / 表单组件
  - 列表（和 / 或 item）组件
  - footer / actions / filter / status 组件
- 只有非常小的临时 demo 才允许单文件实现；如果这么做，要明确说明为什么拆分没有必要。

### 数据流

- 必读参考：[component-data-flow](reference/component-data-flow.md)
- 以 props down、events up 作为主要模型。
- 只有真正的双向组件契约才使用 `v-model`。
- 只有深层依赖或共享上下文时才用 provide / inject。
- 用 `defineProps`、`defineEmits` 和 `InjectionKey` 把契约写明确、写成类型。

### Composable

- 必读参考：[composables](reference/composables.md)
- 当逻辑可复用、有状态，或者副作用较重时，把它提取到 composable。
- 保持 composable API 小、类型清晰、行为可预测。
- 把功能逻辑和展示组件拆开。

## 3) 只有在需求需要时才考虑可选能力

### 3.1 标准可选能力

默认不要加。只有需求出现时才加载对应参考。

- Slot：父组件需要控制子组件内容 / 布局 → [component-slots](reference/component-slots.md)
- Fallthrough attributes：包装组件 / 基础组件需要安全转发 attrs / events → [component-fallthrough-attrs](reference/component-fallthrough-attrs.md)
- 内置组件 `<KeepAlive>`：用于有状态视图缓存 → [component-keep-alive](reference/component-keep-alive.md)
- 内置组件 `<Teleport>`：用于弹层 / portal → [component-teleport](reference/component-teleport.md)
- 内置组件 `<Suspense>`：用于异步子树的 fallback 边界 → [component-suspense](reference/component-suspense.md)
- 动画相关能力：选择最简单、最符合需求的实现方式。
  - `<Transition>`：进入 / 离开过渡 → [transition](reference/component-transition.md)
  - `<TransitionGroup>`：列表项动画变更 → [transition-group](reference/component-transition-group.md)
  - 基于 class 的动画：用于非进入 / 离开类效果 → [animation-class-based-technique](reference/animation-class-based-technique.md)
  - 基于状态驱动的动画：用于由用户输入驱动的动画 → [animation-state-driven-technique](reference/animation-state-driven-technique.md)

### 3.2 较少见的可选能力

只有在明确存在产品需求或技术需求时才使用。

- Directive：行为强依赖 DOM，不适合 composable / 组件表达时使用 → [directives](reference/directives.md)
- Async component：重型或低频 UI 应懒加载 → [component-async](reference/component-async.md)
- Render function：只有模板无法表达需求时才使用 → [render-functions](reference/render-functions.md)
- Plugin：需要全局安装行为时使用 → [plugins](reference/plugins.md)
- State management：当应用级共享状态跨越功能边界时使用 → [state-management](reference/state-management.md)

## 4) 先把行为做对，再做性能优化

性能优化是功能正确之后的第二阶段。不要在核心行为还没实现和验证时就开始优化。

- 大列表渲染成为瓶颈 → [perf-virtualize-large-lists](reference/perf-virtualize-large-lists.md)
- 静态子树被不必要地重渲染 → [perf-v-once-v-memo-directives](reference/perf-v-once-v-memo-directives.md)
- 热路径列表中出现过度抽象 → [perf-avoid-component-abstraction-in-lists](reference/perf-avoid-component-abstraction-in-lists.md)
- 过于频繁触发昂贵更新 → [updated-hook-performance](reference/updated-hook-performance.md)

## 5) 完成前的最终自检

- 核心行为正确，并且满足需求。
- 已阅读并应用所有必读参考。
- 响应式模型尽量简单、可预测。
- SFC 结构和模板规则都遵守了。
- 组件保持聚焦且拆分合理。
- 入口 / 根 / 路由视图组件仍然是组合层，除非是明确的小 demo 例外。
- 组件拆分决策是明确且站得住脚的（职责边界清晰）。
- 数据流契约清晰且有类型。
- 需要复用或复杂性足够高时才使用 composable。
- 如适用，已把状态 / 副作用移到 composable 中。
- 只有需求要求时才启用可选能力。
- 性能优化只在功能完成后才做。
