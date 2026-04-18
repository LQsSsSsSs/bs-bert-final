---
name: vue-router-best-practices
description: "Vue Router 4 的模式、导航守卫、路由参数和路由组件生命周期联动。"
version: 1.0.0
license: MIT
author: github.com/vuejs-ai
---

Vue Router 最佳实践、常见坑和导航模式。

### 导航守卫
- 在同一路由但参数不同之间切换 → 见 [router-beforeenter-no-param-trigger](reference/router-beforeenter-no-param-trigger.md)
- 在 beforeRouteEnter 中访问组件实例 → 见 [router-beforerouteenter-no-this](reference/router-beforerouteenter-no-this.md)
- 导航守卫里发起 API 调用却没有等待 → 见 [router-guard-async-await-pattern](reference/router-guard-async-await-pattern.md)
- 用户陷入无限重定向循环 → 见 [router-navigation-guard-infinite-loop](reference/router-navigation-guard-infinite-loop.md)
- 导航守卫还在使用已废弃的 next() → 见 [router-navigation-guard-next-deprecated](reference/router-navigation-guard-next-deprecated.md)

### 路由生命周期
- 在同一路由切换时拿到陈旧数据 → 见 [router-param-change-no-lifecycle](reference/router-param-change-no-lifecycle.md)
- 组件卸载后事件监听仍然存在 → 见 [router-simple-routing-cleanup](reference/router-simple-routing-cleanup.md)

### 初始化
- 构建生产级单页应用 → 见 [router-use-vue-router-for-production](reference/router-use-vue-router-for-production.md)
