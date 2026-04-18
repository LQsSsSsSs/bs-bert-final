---
name: vue-options-api-best-practices
description: "Vue 3 Options API 风格最佳实践，覆盖 data()、methods、this 语义和常见陷阱。"
version: 2.0.0
license: MIT
author: github.com/vuejs-ai
---

Vue.js Options API 最佳实践、TypeScript 集成和常见坑。

### TypeScript
- 需要让组件属性拥有 TypeScript 推导 → 见 [ts-options-api-use-definecomponent](reference/ts-options-api-use-definecomponent.md)
- 需要为 Options API 的 `this` 上下文启用类型安全 → 见 [ts-strict-mode-options-api](reference/ts-strict-mode-options-api.md)
- 在旧版 TypeScript 中使用 prop validator → 见 [ts-options-api-arrow-functions-validators](reference/ts-options-api-arrow-functions-validators.md)
- 事件处理函数参数需要正确类型 → 见 [ts-options-api-type-event-handlers](reference/ts-options-api-type-event-handlers.md)
- 需要用 interface 为对象或数组 props 标注类型 → 见 [ts-options-api-proptype-complex-types](reference/ts-options-api-proptype-complex-types.md)
- 注入属性完全缺少 TypeScript 类型 → 见 [ts-options-api-provide-inject-limitations](reference/ts-options-api-provide-inject-limitations.md)
- 复杂 computed 需要更清晰的类型文档 → 见 [ts-options-api-computed-return-types](reference/ts-options-api-computed-return-types.md)

### Methods 与生命周期
- methods 没有绑定到组件实例上下文 → 见 [no-arrow-functions-in-methods](reference/no-arrow-functions-in-methods.md)
- 生命周期钩子丢失组件数据访问 → 见 [no-arrow-functions-in-lifecycle-hooks](reference/no-arrow-functions-in-lifecycle-hooks.md)
- 防抖函数在多个组件实例之间共享状态 → 见 [stateful-methods-lifecycle](reference/stateful-methods-lifecycle.md)
