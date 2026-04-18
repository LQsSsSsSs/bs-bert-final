---
name: create-adaptable-composable
description: "创建可复用、可适配的 Vue composable，支持普通值、ref 或 getter 作为输入。"
license: MIT
metadata:
  author: github.com/vuejs-ai
  version: "17.0.0"
compatibility: Requires Vue 3 (or above) or Nuxt 3 (or above) project
---

# 创建可适配的 Composable

这类 composable 适合做成库级能力：既能接收响应式输入，也能接收普通值，让调用方在不同上下文里都能稳定使用。

设计可适配 composable 时，建议按下面的顺序思考：
1. 先确认 composable 的目标、API 设计和输入输出。
2. 找出哪些输入需要具备响应式能力（`MaybeRef` / `MaybeRefOrGetter`）。
3. 在响应式副作用里使用 `toValue()` 或 `toRef()` 统一归一化输入。
4. 用 Vue 的响应式 API 实现核心逻辑。

## 核心类型概念

### 类型工具

```ts
/**
 * 值或可写 ref（value / ref / shallowRef / 可写 computed）
 */
export type MaybeRef<T = any> = T | Ref<T> | ShallowRef<T> | WritableComputedRef<T>;

/**
 * MaybeRef<T> + ComputedRef<T> + () => T
 */
export type MaybeRefOrGetter<T = any> = MaybeRef<T> | ComputedRef<T> | (() => T);
```

### 规则

- 只读、适合 computed 的输入：使用 `MaybeRefOrGetter`
- 需要可写 / 双向输入：使用 `MaybeRef`
- 参数本身可能是函数值（回调、谓词、比较器）时，不要用 `MaybeRefOrGetter`，否则可能被误当成 getter 调用
- DOM / Element 目标：如果希望目标也能派生或计算，使用 `MaybeRefOrGetter`

当使用 `MaybeRefOrGetter` 或 `MaybeRef` 时：
- 需要响应式源时，用 `toRef()`
- 需要读取归一化值时，用 `toValue()`

### 示例

可适配的 `useDocumentTitle`：只读标题参数

```ts
import { watch, toRef } from 'vue'
import type { MaybeRefOrGetter } from 'vue'

export function useDocumentTitle(title: MaybeRefOrGetter<string>) {
  watch(toRef(title), (t) => {
    document.title = t
  }, { immediate: true })
}
```

可适配的 `useCounter`：双向可写计数参数

```ts
import { toRef } from 'vue'
import type { MaybeRef } from 'vue'

function useCounter(count: MaybeRef<number>) {
  const countRef = toRef(count)

  function add() {
    countRef.value++
  }

  return { add }
}
```
