# Vue Skills 开发指南

## 分支策略

> **重要：不要直接在 `main` 分支上开发！**
>
> - `main` 是**发布分支**，只放已发布的 skill
> - `dev` 是**开发分支**，所有工作都在这里进行
> - 使用 “Sync to Main” GitHub Action 将 `dev` 的改动发布到 `main`

| 分支 | 用途 | 是否允许直接提交 |
|------|------|------------------|
| `main` | 发布（`npx skills add vuejs-ai/skills`） | 不允许 |
| `dev` | 开发、测试、实验 | 仅通过 PR |

## 开发流程

完成任一任务后，运行：

```bash
pnpm typecheck
```

这样可以在提交前确认 TypeScript 类型没有问题。

## Skill 范围

| Skill | 范围 |
|-------|------|
| **vue-best-practices** | Vue 3 + Composition API、`<script setup lang="ts">`、TypeScript、SSR；也包含模板不够用时的 render function 场景。 |
| **vue-options-api-best-practices** | Vue 3 Options API 风格（`data()`、`methods`、`this` 语义）。 |
| **vue-jsx-best-practices** | Vue 中的 JSX 语法，例如 `class` 与 `className` 的差异、JSX 插件配置。 |
| **vue-testing-best-practices** | 使用 Vitest、Vue Test Utils 和 Playwright 做测试。 |
| **vue-router-best-practices** | Vue Router 4 的路由守卫、路由参数和组件生命周期联动。 |
| **vue-pinia-best-practices** | Pinia store、状态管理模式、store 初始化与响应式。 |
| **vue-debug-guides** | Vue 3 的问题排查：运行时错误、警告、异步错误处理、SSR hydration 问题。 |
| **create-adaptable-composable** | 使用 `MaybeRef` / `MaybeRefOrGetter` 输入模式创建可复用 composable。 |

## 常见坑与最佳实践

- **只写 Vue 相关内容：** 参考文件必须聚焦 Vue 模式和常见坑，而不是泛 Web / JS 知识。
- **不要写边角案例：** 避免冷门场景、工具特定细节和显而易见的常识。
- **结构要统一：** 每个参考文件都应包含标题、影响级别、任务清单，以及错误 / 正确示例。
- **SKILL.md 面向编码代理：** 遵循官方最佳实践，保持简洁，默认假设代理足够聪明，只补充它不知道的内容，不要硬塞历史背景。采用渐进披露，SKILL.md 只做总览，具体内容放到参考文件里。

## 有效 Skill 检查清单

发布前请确认：

### 核心质量
- [ ] 描述足够具体，并包含关键术语
- [ ] 描述同时包含“做什么”和“什么时候用”
- [ ] SKILL.md 正文少于 500 行
- [ ] 额外细节放在独立文件里
- [ ] 没有时间敏感信息（或已放到“旧模式”部分）
- [ ] 全文术语保持一致
- [ ] 示例具体而不是抽象
- [ ] 文件引用只保留一层深度
- [ ] 合理使用渐进披露
- [ ] 工作流步骤清晰

### 代码与脚本
- [ ] 脚本能解决问题，而不是把问题推给 Claude
- [ ] 错误处理明确且有帮助
- [ ] 不使用“魔法常量”（所有值都有依据）
- [ ] 指令中列出了所需依赖，并验证可用
- [ ] 脚本有清晰文档
- [ ] 不使用 Windows 风格路径（统一用正斜杠）
- [ ] 关键操作有验证步骤
- [ ] 质量关键任务带有反馈闭环

## Skill 评估

### 基于评估的开发

遵循 Anthropic 的最佳实践：

1. **先做评估** - 在写大量文档之前先创建 eval
2. **建立基线** - 不加载 skill 运行，记录失败点
3. **加载 skill 再测** - 在 skill 生效后运行，比较提升
4. **持续迭代** - 根据评估结果优化 skill

### Eval 结构

每个参考文件都需要 3 个 scenario 评估：

```
evals/suites/skills/vue-best-practices/
├── computed-vs-methods/           # 参考名
│   ├── scenario-1/                # 第 1 个 eval
│   │   ├── eval.json
│   │   ├── eval.ts
│   │   ├── results.json           # 记录运行结果
│   │   └── src/...
│   ├── scenario-2/                # 第 2 个 eval
│   └── scenario-3/                # 第 3 个 eval
```

每个 scenario 都是独立的 Vue 项目：

```
evals/suites/skills/vue-best-practices/computed-vs-methods/scenario-1/
├── eval.json           # 评估配置，包含 query 和 expected_behavior
├── eval.ts             # Vitest 断言（生成时对代理隐藏）
├── results.json        # 按模型记录运行结果
├── package.json        # 自包含 Vue 项目
├── vite.config.ts
├── tsconfig.json
├── index.html
├── eslint.config.js
└── src/
    ├── main.ts
    ├── App.vue
    ├── vite-env.d.ts
    └── components/
        └── ProductList.vue   # 空的占位组件
```

**关键文件：**
- `eval.json` - 评估配置，包含 query、skills 和 expected_behavior
- `eval.ts` - 验证生成代码的 Vitest 测试（生成时对代理隐藏）
- `results.json` - 自动记录每个模型的运行结果
- `package.json` - 每个评估目录都是自包含的依赖环境

**eval.json 示例：**
```json
{
  "skills": ["vue-best-practices"],
  "query": "Create a Vue component that displays a filtered list...",
  "files": ["src/components/ProductList.vue"],
  "expected_behavior": [
    "Uses computed property for filtered list, not a method",
    "Does not call filtering function in template"
  ]
}
```

### Eval 阶段

每个 eval 都会经过 4 个阶段，用于衡量 skill 的效果：

| 阶段 | Prompt | 配置 |
|------|--------|------|
| `baseline` | `[原始 prompt]` | 不安装 skill |
| `with-skill` | `[原始 prompt]` | 已安装 skill |
| `with-skill-prompt` | `use vue-best-practices skill, [原始 prompt]` | 已安装 skill |
| `with-agents-md` | `[原始 prompt]` | 将 skill 内容嵌入项目 AGENTS.md |

### 结果记录

结果存放在每个 eval 目录里的 `results.json`。每个模型只保留最新一次结果。带指定阶段的单独运行不会记录。

**results.json 示例：**
```json
{
  "haiku": {
    "timestamp": "2025-01-29T14:32:05Z",
    "tiers": {
      "baseline": { "passed": true, "duration": 45000 },
      "with-skill": { "passed": true, "duration": 52000 },
      "with-skill-prompt": { "passed": true, "duration": 48000 },
      "with-agents-md": { "passed": true, "duration": 41000 }
    }
  },
  "sonnet": {
    "timestamp": "2025-01-29T15:10:22Z",
    "tiers": {
      "baseline": { "passed": false, "duration": 38000 },
      "with-skill": { "passed": true, "duration": 55000 },
      "with-skill-prompt": { "passed": true, "duration": 51000 },
      "with-agents-md": { "passed": true, "duration": 47000 }
    }
  }
}
```

**字段说明：**
- 模型键：`haiku`、`sonnet`、`opus`（缺失表示尚未运行）
- `timestamp`：ISO 8601 格式，精确到秒
- `duration`：两次运行的总耗时，单位毫秒
- `passed`：`true` 表示两次都通过，`false` 表示第 1 次或第 2 次失败（快速失败）

**运行逻辑（2 次运行，快速失败）：**
1. 第 1 次运行失败 → 立即停止，记录 `passed: false`
2. 第 1 次运行成功 → 继续第 2 次
3. 第 2 次运行失败 → 记录 `passed: false`
4. 第 2 次运行成功 → 记录 `passed: true`

新的运行会覆盖该模型之前的结果。

### eval.ts 的写法

测试通过**读取文件内容并做模式匹配**来验证生成代码：

```typescript
import { expect, test } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

test("Uses computed property for filtering", () => {
  const content = readFileSync(
    join(process.cwd(), "src/components/Example.vue"),
    "utf-8"
  );

  // 应该存在的模式
  expect(content).toMatch(/const\s+\w+\s*=\s*computed\s*\(/);

  // 不应该存在的模式
  expect(content).not.toMatch(/v-for="[^"]*\s+in\s+\w+\(\)"/);
});
```

### Eval 编写原则

1. **项目必须自包含** - 每个 suite 都要包含构建所需的全部文件
2. **输入 stub 要干净** - 不要留注释、提示、TODO 或任何解题暗示，任务说明只能来自 query
3. **测试读取文件内容** - 用 `readFileSync()` 获取生成结果
4. **使用正则增强弹性** - 匹配模式，不要死盯字符串
5. **只测试关键点** - 聚焦真正重要的模式
6. **二元评分** - build + eval.ts 测试 = Pass / Fail
7. **多模型测试** - 测试 Haiku、Sonnet、Opus

### 运行 eval

```bash
# 完整运行 - 4 个阶段（如果目标模型已有结果会跳过）
pnpm eval computed-vs-methods

# 即使已有结果也强制重跑
pnpm eval computed-vs-methods --force

# 运行所有缺失的 eval
pnpm eval --all

# 重新运行全部
pnpm eval --all --force

# 指定模型（haiku、sonnet、opus）
pnpm eval computed-vs-methods --model haiku

# 单阶段运行（用于调试，不会记录到 results.json）
pnpm eval computed-vs-methods --tier baseline
pnpm eval computed-vs-methods --tier with-skill
pnpm eval computed-vs-methods --tier with-skill-prompt
pnpm eval computed-vs-methods --tier with-agents-md

# 仅校验 fixture，不调用 LLM
pnpm eval computed-vs-methods --dry

# 输出更详细日志（保留临时目录）
pnpm eval computed-vs-methods --verbose

# 类型检查 eval 工具库
pnpm --filter @vue-skills/evals typecheck
```

**跳过逻辑：**
- 如果 `results.json` 已有该模型结果 → 跳过（除非加 `--force`）
- 只有完整运行（4 个阶段）才会记录结果
- 带 `--tier` 的单阶段运行只用于调试，不计入记录

### Runner 工作方式

1. 将 eval suite 复制到临时目录（不包含 eval.ts 和 eval.json）
2. 安装 skill（除非是 `--baseline`）
3. 读取 eval.json 中的 query，并使用安全工具权限运行 Claude Code
4. 把 eval.ts 复制回临时目录
5. 执行 `pnpm install` 和 `pnpm run build`
6. 执行 `vitest run eval.ts`
7. 根据 build 和测试结果输出通过 / 失败

### 可用 eval

| Eval | Skill | 测试点 |
|------|-------|--------|
| `computed-vs-methods` | vue-best-practices | 使用 computed() 处理派生数据 |
| `no-v-if-with-v-for` | vue-best-practices | 分离 v-if 和 v-for |
| `v-for-key-attribute` | vue-best-practices | 使用唯一 :key |
| `testing-vitest` | vue-testing-best-practices | 使用 Vitest + Vue Test Utils |
| `testing-async-flushpromises` | vue-testing-best-practices | 异步场景使用 flushPromises |
| `router-param-change` | vue-router-best-practices | 监听 route params |
| `pinia-store-destructuring` | vue-pinia-best-practices | 使用 storeToRefs |
| `no-arrow-functions-methods` | vue-options-api-best-practices | 使用普通函数语法 |
| `jsx-vue-vs-react` | vue-jsx-best-practices | 使用 class 而不是 className |
| `create-composable` | vue-best-practices | 创建可复用 composable |

### 完整评估矩阵

每个参考文件都需要：

3 个 eval × 4 个阶段 × 3 个模型 × 2 次运行 = 72 次运行（快速失败）

单个参考的示例：
- 3 个 eval（scenario-1、scenario-2、scenario-3）
- × 4 个阶段（baseline、with-skill、with-skill-prompt、with-agents-md）
- × 3 个模型（haiku、sonnet、opus）
- × 2 次运行（两次都必须通过，首次失败即停止）

每个模型只保留最新结果。使用 `--force` 可重新生成。

### 验证清单

在认为 skill 验证完成前，请确认：

- [ ] 每个参考文件有 3 个 eval
- [ ] 每个 eval 都有 3 个模型的结果（haiku、sonnet、opus）
- [ ] 每个模型都覆盖 4 个阶段（baseline、with-skill、with-skill-prompt、with-agents-md）
- [ ] 结果相较基线有提升
