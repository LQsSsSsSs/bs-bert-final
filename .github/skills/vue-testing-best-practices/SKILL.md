---
name: vue-testing-best-practices
version: 1.0.0
license: MIT
author: github.com/vuejs-ai
description: "用于 Vue.js 测试，覆盖 Vitest、Vue Test Utils、组件测试、Mock、测试模式和 Playwright E2E。"
---

Vue.js 测试最佳实践、模式和常见坑。

### 测试
- 为 Vue 3 项目搭建测试基础设施 → 见 [testing-vitest-recommended-for-vue](reference/testing-vitest-recommended-for-vue.md)
- 重构组件内部实现时测试总是跟着坏 → 见 [testing-component-blackbox-approach](reference/testing-component-blackbox-approach.md)
- 测试因为竞态条件而间歇性失败 → 见 [testing-async-await-flushpromises](reference/testing-async-await-flushpromises.md)
- 使用生命周期钩子或 inject 的 composable 不好测 → 见 [testing-composables-helper-wrapper](reference/testing-composables-helper-wrapper.md)
- 测试中出现 “injection Symbol(pinia) not found” → 见 [testing-pinia-store-setup](reference/testing-pinia-store-setup.md)
- 带 async setup 的组件在测试里不渲染 → 见 [testing-suspense-async-components](reference/testing-suspense-async-components.md)
- 明明功能坏了，快照测试却一直通过 → 见 [testing-no-snapshot-only](reference/testing-no-snapshot-only.md)
- 为 Vue 应用选择端到端测试框架 → 见 [testing-e2e-playwright-recommended](reference/testing-e2e-playwright-recommended.md)
- 测试需要验证计算后的样式或真实 DOM 事件 → 见 [testing-browser-vs-node-runners](reference/testing-browser-vs-node-runners.md)
- 测试 defineAsyncComponent 创建的组件失败 → 见 [async-component-testing](reference/async-component-testing.md)
- Teleport 的弹窗内容在 wrapper 查询里找不到 → 见 [teleport-testing-complexity](reference/teleport-testing-complexity.md)

## 参考

- [Vue.js Testing Guide](https://vuejs.org/guide/scaling-up/testing)
- [Vue Test Utils](https://test-utils.vuejs.org/)
- [Vitest 文档](https://vitest.dev/)
- [Playwright 文档](https://playwright.dev/)
