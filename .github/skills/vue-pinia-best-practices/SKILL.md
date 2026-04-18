---
name: vue-pinia-best-practices
description: "Pinia store、状态管理模式、store 初始化与响应式最佳实践。"
version: 1.0.0
license: MIT
author: github.com/vuejs-ai
---

Pinia 最佳实践、常见坑和状态管理模式。

### Store 初始化
- 启动时报错 “getActivePinia was called” → 见 [pinia-no-active-pinia-error](reference/pinia-no-active-pinia-error.md)
- Setup store 在 DevTools 或 SSR 中缺少状态 → 见 [pinia-setup-store-return-all-state](reference/pinia-setup-store-return-all-state.md)

### 响应式
- 对 store 解构后 UI 不再响应式更新 → 见 [pinia-store-destructuring-breaks-reactivity](reference/pinia-store-destructuring-breaks-reactivity.md)
- 在模板里调用 store 方法时丢失上下文 → 见 [store-method-binding-parentheses](reference/store-method-binding-parentheses.md)

### 状态模式
- 筛选条件在刷新后重置，或者无法共享 → 见 [state-url-for-ephemeral-filters](reference/state-url-for-ephemeral-filters.md)
- 生产应用缺少 DevTools 或约定，导致状态混乱 → 见 [state-use-pinia-for-large-apps](reference/state-use-pinia-for-large-apps.md)
