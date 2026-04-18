---
name: vue-debug-guides
description: "Vue 3 问题排查与错误处理，覆盖运行时错误、警告、异步失败和 SSR/hydration 问题。"
---

Vue 3 的调试与错误处理指南，适用于运行时问题、警告、异步失败和 hydration bug。开发最佳实践和常见坑请使用 `vue-best-practices`。

### 响应式
- 追踪意外的重复渲染和状态更新 → 见 [reactivity-debugging-hooks](reference/reactivity-debugging-hooks.md)
- 由于忘记写 `.value` 导致 ref 不更新 → 见 [ref-value-access](reference/ref-value-access.md)
- reactive 对象解构后状态停止更新 → 见 [reactive-destructuring](reference/reactive-destructuring.md)
- 数组、Map 或 Set 里的 ref 不自动解包 → 见 [refs-in-collections-need-value](reference/refs-in-collections-need-value.md)
- 嵌套 ref 在模板里显示成 `[object Object]` → 见 [template-ref-unwrapping-top-level](reference/template-ref-unwrapping-top-level.md)
- reactive 代理对象比较永远是 false → 见 [reactivity-proxy-identity-hazard](reference/reactivity-proxy-identity-hazard.md)
- 第三方实例被代理后行为异常 → 见 [reactivity-markraw-for-non-reactive](reference/reactivity-markraw-for-non-reactive.md)
- watcher 一 tick 里只触发一次，和预期不一致 → 见 [reactivity-same-tick-batching](reference/reactivity-same-tick-batching.md)

### Computed
- computed getter 里意外触发了 mutation 或请求 → 见 [computed-no-side-effects](reference/computed-no-side-effects.md)
- 修改 computed 值后变化又消失了 → 见 [computed-return-value-readonly](reference/computed-return-value-readonly.md)
- 条件逻辑后 computed 一直不更新 → 见 [computed-conditional-dependencies](reference/computed-conditional-dependencies.md)
- 排序或反转数组破坏了原始状态 → 见 [computed-array-mutation](reference/computed-array-mutation.md)
- 给 computed 传参失败 → 见 [computed-no-parameters](reference/computed-no-parameters.md)

### Watcher
- 异步操作把旧数据覆盖掉了 → 见 [watch-async-cleanup](reference/watch-async-cleanup.md)
- 在异步回调里创建 watcher → 见 [watch-async-creation-memory-leak](reference/watch-async-creation-memory-leak.md)
- reactive 对象属性永远不触发 watcher → 见 [watch-reactive-property-getter](reference/watch-reactive-property-getter.md)
- async watchEffect 在 await 后丢失依赖追踪 → 见 [watcheffect-async-dependency-tracking](reference/watcheffect-async-dependency-tracking.md)
- watcher 回调里读取到的 DOM 是旧的 → 见 [watch-flush-timing](reference/watch-flush-timing.md)
- 深度 watcher 的 old/new 值总是一样 → 见 [watch-deep-same-object-reference](reference/watch-deep-same-object-reference.md)
- watchEffect 比模板 ref 更新更早执行 → 见 [watcheffect-flush-post-for-refs](reference/watcheffect-flush-post-for-refs.md)

### 组件
- 子组件报 “component not found” → 见 [local-components-not-in-descendants](reference/local-components-not-in-descendants.md)
- 自定义组件上的 click 监听不触发 → 见 [click-events-on-components](reference/click-events-on-components.md)
- `script setup` 中父组件无法访问子组件 ref → 见 [component-ref-requires-defineexpose](reference/component-ref-requires-defineexpose.md)
- HTML 模板解析破坏了 Vue 组件语法 → 见 [in-dom-template-parsing-caveats](reference/in-dom-template-parsing-caveats.md)
- 命名冲突导致渲染了错误组件 → 见 [component-naming-conflicts](reference/component-naming-conflicts.md)
- 父级样式没有应用到多根节点组件 → 见 [multi-root-component-class-attrs](reference/multi-root-component-class-attrs.md)

### Props 与 Emits
- 在 defineProps 里引用变量导致报错 → 见 [prop-defineprops-scope-limitation](reference/prop-defineprops-scope-limitation.md)
- 组件发出了未声明事件引发警告 → 见 [declare-emits-for-documentation](reference/declare-emits-for-documentation.md)
- defineEmits 写在函数或条件里 → 见 [defineEmits-must-be-top-level](reference/defineEmits-must-be-top-level.md)
- defineEmits 同时用了类型参数和运行时参数 → 见 [defineEmits-no-runtime-and-type-mixed](reference/defineEmits-no-runtime-and-type-mixed.md)
- 原生事件监听点击不响应 → 见 [native-event-collision-with-emits](reference/native-event-collision-with-emits.md)
- 点击一次却触发了两次组件事件 → 见 [undeclared-emits-double-firing](reference/undeclared-emits-double-firing.md)

### 模板
- 模板表达式里写语句导致编译报错 → 见 [template-expressions-restrictions](reference/template-expressions-restrictions.md)
- 出现 “Cannot read property of undefined” 运行时错误 → 见 [v-if-null-check-order](reference/v-if-null-check-order.md)
- 动态指令参数不生效 → 见 [dynamic-argument-constraints](reference/dynamic-argument-constraints.md)
- `v-else` 元素总是无条件渲染 → 见 [v-else-must-follow-v-if](reference/v-else-must-follow-v-if.md)
- `v-if` 和 `v-for` 混用造成优先级问题和迁移问题 → 见 [no-v-if-with-v-for](reference/no-v-if-with-v-for.md)
- 在模板函数里做状态 mutation 导致不可预测的重渲染 → 见 [template-functions-no-side-effects](reference/template-functions-no-side-effects.md)
- 循环中的子组件拿到 undefined 数据 → 见 [v-for-component-props](reference/v-for-component-props.md)
- 数组排序/反转后顺序异常 → 见 [v-for-computed-reverse-sort](reference/v-for-computed-reverse-sort.md)
- 列表项丢失或状态错位 → 见 [v-for-key-attribute](reference/v-for-key-attribute.md)
- 范围迭代出现偏移一位 → 见 [v-for-range-starts-at-one](reference/v-for-range-starts-at-one.md)
- `v-show` 或 `v-else` 在 template 元素上不工作 → 见 [v-show-template-limitation](reference/v-show-template-limitation.md)

### Template Ref
- 元素被条件隐藏后 ref 变成 null → 见 [template-ref-null-with-v-if](reference/template-ref-null-with-v-if.md)
- 循环里的 ref 数组索引和数据数组不一致 → 见 [template-ref-v-for-order](reference/template-ref-v-for-order.md)
- 重构 template ref 名称后代码静默失效 → 见 [use-template-ref-vue35](reference/use-template-ref-vue35.md)

### 表单与 v-model
- 使用 v-model 时初始值没显示 → 见 [v-model-ignores-html-attributes](reference/v-model-ignores-html-attributes.md)
- textarea 内容变化没更新到 ref → 见 [textarea-no-interpolation](reference/textarea-no-interpolation.md)
- iOS 用户无法选择下拉框第一个选项 → 见 [select-initial-value-ios-bug](reference/select-initial-value-ios-bug.md)
- 父子组件的值不一致 → 见 [define-model-default-value-sync](reference/define-model-default-value-sync.md)
- 对象属性变化没有同步给父组件 → 见 [definemodel-object-mutation-no-emit](reference/definemodel-object-mutation-no-emit.md)
- 中英文输入法下实时搜索 / 校验异常 → 见 [v-model-ime-composition](reference/v-model-ime-composition.md)
- number 输入返回空字符串而不是 0 → 见 [v-model-number-modifier-behavior](reference/v-model-number-modifier-behavior.md)
- 自定义 checkbox 值没有提交到表单 → 见 [checkbox-true-false-value-form-submission](reference/checkbox-true-false-value-form-submission.md)

### 事件与修饰符
- 多个事件修饰符串联后结果异常 → 见 [event-modifier-order-matters](reference/event-modifier-order-matters.md)
- 组合键和系统修饰键没有触发快捷键 → 见 [keyup-modifier-timing](reference/keyup-modifier-timing.md)
- 快捷键被错误的组合键触发 → 见 [exact-modifier-for-precise-shortcuts](reference/exact-modifier-for-precise-shortcuts.md)
- passive 和 prevent 同时使用破坏了事件行为 → 见 [no-passive-with-prevent](reference/no-passive-with-prevent.md)

### 生命周期
- 未移除事件监听导致内存泄漏 → 见 [cleanup-side-effects](reference/cleanup-side-effects.md)
- 组件挂载前访问 DOM 失败 → 见 [lifecycle-dom-access-timing](reference/lifecycle-dom-access-timing.md)
- 状态变化后读取到的 DOM 还是旧值 → 见 [dom-update-timing-nexttick](reference/dom-update-timing-nexttick.md)
- SSR 渲染结果和客户端 hydration 不一致 → 见 [lifecycle-ssr-awareness](reference/lifecycle-ssr-awareness.md)
- 异步注册的生命周期钩子从不执行 → 见 [lifecycle-hooks-synchronous-registration](reference/lifecycle-hooks-synchronous-registration.md)

### Slot
- 在 slot 内容里访问子组件数据得到 undefined → 见 [slot-render-scope-parent-only](reference/slot-render-scope-parent-only.md)
- 混用具名 slot 和 scoped slot 导致编译错误 → 见 [slot-named-scoped-explicit-default](reference/slot-named-scoped-explicit-default.md)
- 在原生 HTML 元素上使用 v-slot 导致编译错误 → 见 [slot-v-slot-on-components-or-templates-only](reference/slot-v-slot-on-components-or-templates-only.md)
- 由于默认 slot 的隐式行为导致内容位置异常 → 见 [slot-implicit-default-content](reference/slot-implicit-default-content.md)
- scoped slot props 缺少预期的 name 属性 → 见 [slot-name-reserved-prop](reference/slot-name-reserved-prop.md)
- 包装组件破坏了子组件的 slot 功能 → 见 [slot-forwarding-to-child-components](reference/slot-forwarding-to-child-components.md)

### Provide / Inject
- 在异步操作之后再 provide 会静默失败 → 见 [provide-inject-synchronous-setup](reference/provide-inject-synchronous-setup.md)
- 追踪 provide 的值到底来自哪里 → 见 [provide-inject-debugging-challenges](reference/provide-inject-debugging-challenges.md)
- provider 变化后 inject 值却不更新 → 见 [provide-inject-reactivity-not-automatic](reference/provide-inject-reactivity-not-automatic.md)
- 多个组件共用了同一个默认对象 → 见 [provide-inject-default-value-factory](reference/provide-inject-default-value-factory.md)

### Attrs
- 内部监听和透传监听都执行了 → 见 [attrs-event-listener-merging](reference/attrs-event-listener-merging.md)
- 显式属性被透传值覆盖 → 见 [fallthrough-attrs-overwrite-vue3](reference/fallthrough-attrs-overwrite-vue3.md)
- 包装组件把属性应用到了错误元素上 → 见 [inheritattrs-false-for-wrapper-components](reference/inheritattrs-false-for-wrapper-components.md)

### Composable
- 在 setup 之外或异步环境调用 composable → 见 [composable-call-location-restrictions](reference/composable-call-location-restrictions.md)
- composable 的响应式依赖在输入变化后不更新 → 见 [composable-tovalue-inside-watcheffect](reference/composable-tovalue-inside-watcheffect.md)
- composable 意外修改了外部状态 → 见 [composable-avoid-hidden-side-effects](reference/composable-avoid-hidden-side-effects.md)
- 解构 composable 返回值导致响应式失效 → 见 [composable-naming-return-pattern](reference/composable-naming-return-pattern.md)

### Composition API
- 异步操作后生命周期钩子静默失效 → 见 [composition-api-script-setup-async-context](reference/composition-api-script-setup-async-context.md)
- 父组件 ref 无法访问暴露的属性 → 见 [define-expose-before-await](reference/define-expose-before-await.md)
- 用函数式编程思维使用 Composition API 导致行为错误 → 见 [composition-api-not-functional-programming](reference/composition-api-not-functional-programming.md)
- 用 React Hook 的思维方式理解 Composition API 容易出错 → 见 [composition-api-vs-react-hooks-differences](reference/composition-api-vs-react-hooks-differences.md)

### 动画
- 复用 DOM 节点后动画没有触发 → 见 [animation-key-for-rerender](reference/animation-key-for-rerender.md)
- TransitionGroup 在大量更新下感觉卡顿 → 见 [animation-transitiongroup-performance](reference/animation-transitiongroup-performance.md)

### TypeScript
- 可变 props 默认值在组件实例之间泄漏状态 → 见 [ts-withdefaults-mutable-factory-function](reference/ts-withdefaults-mutable-factory-function.md)
- reactive() 的泛型写法导致 ref 解包不匹配 → 见 [ts-reactive-no-generic-argument](reference/ts-reactive-no-generic-argument.md)
- 组件挂载前或 v-if 卸载后访问 template ref 报空值错误 → 见 [ts-template-ref-null-handling](reference/ts-template-ref-null-handling.md)
- 可选 boolean props 变成 false 而不是 undefined → 见 [ts-defineprops-boolean-default-false](reference/ts-defineprops-boolean-default-false.md)
- 引入的 defineProps 类型因为复杂引用无法解析 → 见 [ts-defineprops-imported-types-limitations](reference/ts-defineprops-imported-types-limitations.md)
- 没有类型的 DOM 事件处理函数在 strict TypeScript 下失败 → 见 [ts-event-handler-explicit-typing](reference/ts-event-handler-explicit-typing.md)
- 动态组件 ref 触发响应式组件警告 → 见 [ts-shallowref-for-dynamic-components](reference/ts-shallowref-for-dynamic-components.md)
- 联合类型模板表达式不做收窄就会报类型检查错误 → 见 [ts-template-type-casting](reference/ts-template-type-casting.md)

### 异步组件
- 路由组件把 defineAsyncComponent 用错了 → 见 [async-component-vue-router](reference/async-component-vue-router.md)
- 加载组件时发生网络失败或超时 → 见 [async-component-error-handling](reference/async-component-error-handling.md)
- 组件重新激活后 template ref 变成 undefined → 见 [async-component-keepalive-ref-issue](reference/async-component-keepalive-ref-issue.md)

### Render Function
- 状态变化后 render function 输出还是静态的 → 见 [rendering-render-function-return-from-setup](reference/rendering-render-function-return-from-setup.md)
- 复用的 vnode 实例渲染异常 → 见 [render-function-vnodes-must-be-unique](reference/render-function-vnodes-must-be-unique.md)
- 字符串组件名被当成 HTML 元素渲染 → 见 [rendering-resolve-component-for-string-names](reference/rendering-resolve-component-for-string-names.md)
- 访问 vnode 内部属性在 Vue 更新后出问题 → 见 [render-function-avoid-internal-vnode-properties](reference/render-function-avoid-internal-vnode-properties.md)
- Vue 2 的 render function 写法在 Vue 3 中崩溃 → 见 [rendering-render-function-h-import-vue3](reference/rendering-render-function-h-import-vue3.md)
- `h()` 里 slot 内容没有渲染出来 → 见 [rendering-render-function-slots-as-functions](reference/rendering-render-function-slots-as-functions.md)

### KeepAlive
- 嵌套路由下子组件被挂载两次 → 见 [keepalive-router-nested-double-mount](reference/keepalive-router-nested-double-mount.md)
- KeepAlive 和 Transition 组合后内存持续增长 → 见 [keepalive-transition-memory-leak](reference/keepalive-transition-memory-leak.md)

### Transition
- JavaScript transition hooks 没有 done callback 就卡住 → 见 [transition-js-hooks-done-callback](reference/transition-js-hooks-done-callback.md)
- 行内元素上的 move 动画失败 → 见 [transition-group-flip-inline-elements](reference/transition-group-flip-inline-elements.md)
- 列表项不是平滑动画，而是直接跳动 → 见 [transition-group-move-animation-position-absolute](reference/transition-group-move-animation-position-absolute.md)
- Vue 2 到 Vue 3 的 TransitionGroup 包装层变化破坏布局 → 见 [transition-group-no-default-wrapper-vue3](reference/transition-group-no-default-wrapper-vue3.md)
- 嵌套过渡在结束前就被截断 → 见 [transition-nested-duration](reference/transition-nested-duration.md)
- 可复用的 transition 包装器里 scoped 样式失效 → 见 [transition-reusable-scoped-style](reference/transition-reusable-scoped-style.md)
- RouterView 过渡在首次渲染时意外触发动画 → 见 [transition-router-view-appear](reference/transition-router-view-appear.md)
- CSS transition 和 animation 混用导致时序问题 → 见 [transition-type-when-mixed](reference/transition-type-when-mixed.md)
- 快速切换过渡时遗漏了清理钩子 → 见 [transition-unmount-hook-timing](reference/transition-unmount-hook-timing.md)

### Teleport
- Teleport 的目标元素在 DOM 中找不到 → 见 [teleport-target-must-exist](reference/teleport-target-must-exist.md)
- 被 teleport 的内容破坏了 SSR hydration → 见 [teleport-ssr-hydration](reference/teleport-ssr-hydration.md)
- scoped 样式没有应用到 teleport 内容上 → 见 [teleport-scoped-styles-limitation](reference/teleport-scoped-styles-limitation.md)

### Suspense
- 需要处理 Suspense 组件里的异步错误 → 见 [suspense-no-builtin-error-handling](reference/suspense-no-builtin-error-handling.md)
- 在服务端渲染中使用 Suspense → 见 [suspense-ssr-hydration-issues](reference/suspense-ssr-hydration-issues.md)
- 在 Suspense 下异步组件的 loading / error UI 被忽略 → 见 [async-component-suspense-control](reference/async-component-suspense-control.md)

### SSR
- 服务端和客户端渲染出来的 HTML 不一致 → 见 [ssr-hydration-mismatch-causes](reference/ssr-hydration-mismatch-causes.md)
- 共享单例 store 导致请求之间用户状态泄漏 → 见 [state-ssr-cross-request-pollution](reference/state-ssr-cross-request-pollution.md)
- 仅浏览器可用的 API 在通用代码路径里让服务端渲染崩溃 → 见 [ssr-platform-specific-apis](reference/ssr-platform-specific-apis.md)

### 性能
- 父组件传入不稳定 props，导致列表子项不必要重渲染 → 见 [perf-props-stability-update-optimization](reference/perf-props-stability-update-optimization.md)
- 即使值等价，computed 对象仍反复触发 effect → 见 [perf-computed-object-stability](reference/perf-computed-object-stability.md)

### SFC（单文件组件）
- 想在组件 script 块里使用命名导出 → 见 [sfc-named-exports-forbidden](reference/sfc-named-exports-forbidden.md)
- 修改后模板里的变量不更新 → 见 [sfc-script-setup-reactivity](reference/sfc-script-setup-reactivity.md)
- scoped 样式没有应用到子组件元素 → 见 [sfc-scoped-css-child-component-styling](reference/sfc-scoped-css-child-component-styling.md)
- scoped 样式没有应用到动态 v-html 内容 → 见 [sfc-scoped-css-dynamic-content](reference/sfc-scoped-css-dynamic-content.md)
- scoped 样式没有应用到 slot 内容 → 见 [sfc-scoped-css-slot-content](reference/sfc-scoped-css-slot-content.md)
- 动态构建的 Tailwind class 丢失 → 见 [tailwind-dynamic-class-generation](reference/tailwind-dynamic-class-generation.md)
- 递归组件因为名字冲突而不渲染 → 见 [self-referencing-component-name](reference/self-referencing-component-name.md)

### 插件
- 调试全局属性为什么会导致命名冲突 → 见 [plugin-global-properties-sparingly](reference/plugin-global-properties-sparingly.md)
- 插件不生效，或 inject 返回 undefined → 见 [plugin-install-before-mount](reference/plugin-install-before-mount.md)
- 基于 setup 的组件里看不到插件全局属性 → 见 [plugin-prefer-provide-inject-over-global-properties](reference/plugin-prefer-provide-inject-over-global-properties.md)
- 插件类型增强写错，导致 ComponentCustomProperties 类型崩掉 → 见 [plugin-typescript-type-augmentation](reference/plugin-typescript-type-augmentation.md)

### 应用配置
- mount 之后再调用 app 配置方法不生效 → 见 [configure-app-before-mount](reference/configure-app-before-mount.md)
- 因为 mount() 返回的是组件实例，导致链式调用 app 配置失败 → 见 [mount-return-value](reference/mount-return-value.md)
- 在 Vite 中用 require.context 做组件自动注册失败 → 见 [dynamic-component-registration-vite](reference/dynamic-component-registration-vite.md)
