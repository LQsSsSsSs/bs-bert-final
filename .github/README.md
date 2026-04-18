# vue-skills

面向 Vue 3 开发的技能集合。

> 🚧 **实验性 / 社区项目**
>
> 这个仓库是为 AI 代理创建专用技能的早期实验，目标是提升 Vue 3 开发质量。内容来自真实问题，但可能仍存在遗漏；欢迎反馈。如果后续价值稳定，我计划推动把这个项目纳入 Vue 组织下。

## 安装

```bash
npx skills add vuejs-ai/skills
```

### Claude Code Marketplace

Claude Code 用户也可以通过 marketplace 安装：

```bash
# 添加 marketplace
/plugin marketplace add vuejs-ai/skills

# 一次安装全部 skill
/plugin install vue-skills-bundle@vue-skills

# 安装单个 skill
/plugin install vue-best-practices@vue-skills

# 安装多个 skill
/plugin install vue-best-practices@vue-skills vue-router-best-practices@vue-skills
```

## 使用方式

为了获得最稳定的效果，建议在提示词前加上 `use vue skill`：

```
Use vue skill, <你的问题>
```

这样可以更明确地触发对应 skill。若不加前缀，是否命中 skill 会更依赖提示词和 skill 描述的匹配程度。

## 可用 Skill

| Skill | 适用场景 | 说明 |
|-------|----------|------|
| **vue-best-practices** | Vue 3 + Composition API + TypeScript | 最佳实践、常见坑、SSR 指引、性能优化 |
| **vue-options-api-best-practices** | Options API（`data()`、`methods`） | `this` 语义、生命周期、TypeScript 处理 |
| **vue-router-best-practices** | Vue Router 4 | 路由守卫、路由参数、路由组件生命周期 |
| **vue-pinia-best-practices** | Pinia 状态管理 | Store 初始化、响应式、状态组织 |
| **vue-testing-best-practices** | 组件测试或 E2E 测试 | Vitest、Vue Test Utils、Playwright |
| **vue-jsx-best-practices** | Vue 中使用 JSX | 与 React JSX 的语法差异 |
| **vue-debug-guides** | Vue 3 问题排查 | 运行时错误、警告、异步错误、hydration 问题 |
| **create-adaptable-composable** | 创建可复用 composable | `MaybeRef` / `MaybeRefOrGetter` 输入模式 |

## 示例

### vue-best-practices

#### Demo - Todo 应用

提示词：

```
create a todo app
```

🔎 可查看完整示例：[输出结果](https://github.com/vuejs-ai/skills/tree/dev/demo/todo-app)

#### 使用 skill 后的变化

- 代码更易读：[示例代码](https://github.com/vuejs-ai/skills/tree/dev/demo/todo-app/with-skills/App.vue)
- 组件拆分更清晰：[components](https://github.com/vuejs-ai/skills/tree/dev/demo/todo-app/with-skills/components)
- 状态抽到 composable：[useTodos.ts](https://github.com/vuejs-ai/skills/tree/dev/demo/todo-app/with-skills/composables/useTodos.ts)
- 原始响应式数据使用 `shallowRef`（见 [Reactivity](skills/vue-best-practices/references/reactivity.md)）

### create-adaptable-composable

该 skill 源自 [`serkodev/vue-skills`](https://github.com/serkodev/vue-skills/tree/main) 中的 `create-agnostic-composable`。

#### Demo - useHidden

提示词：

```
create a reusable composable for controlling hidden for a element
```

🔎 可查看完整示例：[输出结果](https://github.com/vuejs-ai/skills/tree/dev/demo/hidden-composable)

#### 使用 skill 后的变化

- 为输入参数使用 `MaybeRef` 和 `MaybeRefOrGetter`，提升响应式灵活性。

```ts
export interface UseHiddenOptions {
  hidden?: MaybeRef<boolean>
  initialHidden?: MaybeRefOrGetter<boolean>
  syncAria?: boolean
}

export function useHidden(
  target?: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: UseHiddenOptions = {},
)
```

## 方法论

### Skill 类型

Skill 分成两类：

- **Capability**：没有这个 skill，AI 很可能无法可靠解决问题。常见于版本特性、未文档化行为、近期新增能力或训练数据之外的边界情况。
- **Efficiency**：AI 也许能解决，但效果不稳定。用于提供更优的模式、最佳实践和一致的解决方式。

### 验证方式

每条 skill 规则都通过自动化 eval 验证：

1. **Baseline**：不安装 skill 运行
2. **With-skill**：安装 skill 后运行

只有当 skill 能让模型解决“没有 skill 时无法解决”的问题时，这条规则才会保留。

| Baseline | With Skill | 处理结果 |
|----------|------------|----------|
| Fail | Pass | 保留 |
| Pass | Pass | 视为可移除 |

## 贡献

开发在 `dev` 分支进行，`main` 分支只用于已发布 skill。

1. 从 `dev` 新建功能分支
2. 向 `dev` 提交 PR
3. 审核通过后合并回 `dev`
4. 维护者通过 GitHub Action 将 `dev` 同步到 `main`

## 相关项目

- [antfu/skills](https://github.com/antfu/skills) - Anthony Fu 的 Vue / Vite / Nuxt 代理技能集合
- [vueuse/vueuse-skills](https://github.com/vueuse/vueuse-skills) - VueUse 开发相关技能
- [onmax/nuxt-skills](https://github.com/onmax/nuxt-skills) - Nuxt 开发相关技能

## 许可证

MIT
