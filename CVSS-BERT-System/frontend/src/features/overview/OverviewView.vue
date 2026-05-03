<template>
  <section class="overview">
    <article class="surface-card hero-card">
      <div>
        <p class="hero-card__eyebrow">System Overview</p>
        <h3>漏洞风险运营台</h3>
        <p>对齐新模型层，统一展示 FULL 三任务与 LoRA 八向量方案的运行状态与评分。</p>
      </div>
      <div class="hero-card__status">
        <span>API 状态</span>
        <strong :class="healthStatusClass">{{ healthStatusText }}</strong>
      </div>
    </article>

    <div class="kpi-grid">
      <article class="surface-card kpi-item">
        <span>默认训练方案</span>
        <strong>{{ defaultTrainingMethod }}</strong>
      </article>
      <article class="surface-card kpi-item">
        <span>可用方案数</span>
        <strong>{{ enabledSchemeCount }}</strong>
      </article>
      <article class="surface-card kpi-item">
        <span>评分快照</span>
        <strong>{{ scoreSnapshotText }}</strong>
      </article>
      <article class="surface-card kpi-item">
        <span>历史样本窗口</span>
        <strong>{{ historySampleSize }}</strong>
      </article>
    </div>

    <article class="surface-card model-layer-board">
      <header class="panel-head">
        <h4>模型层信息</h4>
        <span>双方案运行状态</span>
      </header>
      <div class="layer-grid">
        <article>
          <strong>FULL 全量三任务</strong>
          <p>用于 CWE、严重性与分数头预测，评分按最新评估结果自动汇总。</p>
        </article>
        <article>
          <strong>LoRA 八向量</strong>
          <p>用于 CVSS v3.* 八向量预测，主指标使用 macro-f1 作为方案评分。</p>
        </article>
      </div>
    </article>

    <article class="surface-card split-board">
      <header class="panel-head">
        <h4>数据划分方法说明</h4>
        <span>训练集 / 验证集 / 测试集</span>
      </header>
      <div class="split-method-grid">
        <article class="split-method-card" v-for="item in splitMethodRows" :key="item.scheme">
          <strong>{{ item.title }}</strong>
          <p class="split-method-card__meta">目标比例：{{ item.ratio }}</p>
          <p class="split-method-card__method">{{ item.method }}</p>
          <ul class="split-reasons">
            <li v-for="reason in item.reasons" :key="reason">{{ reason }}</li>
          </ul>
        </article>
      </div>
    </article>

    <article class="surface-card module-board">
      <header class="panel-head">
        <h4>模块入口</h4>
        <span>训练 -> 评分 -> 预测 -> 历史</span>
      </header>
      <div class="module-board__list">
        <RouterLink v-for="item in appNavItems" :key="item.key" :to="item.path" class="module-link">
          <strong>{{ item.label }}</strong>
          <p>{{ item.description }}</p>
        </RouterLink>
      </div>
    </article>

    <section class="visual-board">
      <article class="surface-card visual-card">
        <header class="panel-head">
          <h4>双方案评分总览</h4>
          <span>Selection Score / Overall Accuracy</span>
        </header>
        <div ref="scoreChartRef" class="chart"></div>
      </article>

      <article class="surface-card visual-card">
        <header class="panel-head">
          <h4>近期严重度分布</h4>
          <span>最近 {{ historySampleSize }} 条预测记录</span>
        </header>
        <div ref="severityChartRef" class="chart"></div>
      </article>
    </section>

    <article class="surface-card explanation-board">
      <header class="panel-head">
        <h4>页面说明</h4>
      </header>
      <div class="explanation-list">
        <article class="explanation-item" v-for="item in explanationRows" :key="item.title">
          <strong>{{ item.title }}</strong>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </article>

    <el-alert v-if="errorMessage" type="warning" :closable="false" show-icon :title="errorMessage" />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { appNavItems } from '../../app/navigation'
import { api } from '../../api/client'
import { getHistory, getProfiles, type HistoryRow } from '../../api/cvss'
import { getProfileScores, type ProfileScoreItem } from '../../api/profileScores'
import { normalizeSeverity } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'
import { readOverviewCache, writeOverviewCache } from './overviewCache'

type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN'
type ExplanationRow = { title: string; description: string }
type SplitMethodRow = {
  scheme: 'full' | 'lora'
  title: string
  ratio: string
  method: string
  reasons: string[]
}

const apiHealthy = shallowRef(false)
const defaultTrainingMethod = shallowRef('N/A')
const enabledSchemeCount = shallowRef(0)
const errorMessage = shallowRef<string | null>(null)
const recentRows = ref<HistoryRow[]>([])
const scoreItems = ref<ProfileScoreItem[]>([])
const historySampleSize = 100

const scoreChart = useEChart()
const severityChart = useEChart()
const scoreChartRef = scoreChart.chartRef
const severityChartRef = severityChart.chartRef

const splitMethodRows: SplitMethodRow[] = [
  {
    scheme: 'full',
    title: 'FULL 全量三任务',
    ratio: '80% / 10% / 10%',
    method: '分层比例划分（按严重性与关键向量维度分层，固定随机种子）。',
    reasons: [
      '保持训练、验证、测试在主要标签分布上的一致性，降低抽样偏差。',
      '验证集与测试集与训练集同分布，便于稳定比较模型结构与超参数改动的真实增益。',
      '固定随机种子可提升实验可复现性，满足科研评估规范。'
    ]
  },
  {
    scheme: 'lora',
    title: 'LoRA 八向量',
    ratio: '80% / 10% / 10%（目标比例）',
    method: '时间分层划分（按发布时间先后切分），未知时间样本使用分层比例回退。',
    reasons: [
      '时间切分更接近真实部署场景，可评估模型对未来漏洞样本的前向泛化能力。',
      '避免随机切分造成时间信息泄漏，降低对测试性能的乐观偏差。',
      '对缺失时间字段样本采用分层回退，可兼顾数据利用率与类别均衡性。'
    ]
  }
]

const healthStatusText = computed(() => (apiHealthy.value ? 'Online' : 'Offline'))
const healthStatusClass = computed(() => (apiHealthy.value ? 'ok' : 'down'))

const sortedScoreItems = computed(() => {
  const rank: Record<string, number> = { full: 0, lora: 1 }
  return [...scoreItems.value].sort((left, right) => (rank[left.scheme] ?? 99) - (rank[right.scheme] ?? 99))
})

const scoreSnapshotText = computed(() => {
  if (!sortedScoreItems.value.length) {
    return '暂无'
  }
  const parts = sortedScoreItems.value.map((item) => {
    const score = item.evaluation?.valid_selection_score
    if (typeof score === 'number') {
      return `${item.scheme.toUpperCase()} ${score.toFixed(4)}`
    }
    return `${item.scheme.toUpperCase()} -`
  })
  return parts.join(' | ')
})

const severityStats = computed(() => {
  const counts: Record<SeverityLevel, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0 }
  for (const row of recentRows.value) {
    counts[normalizeSeverity(row.severity_level)] += 1
  }
  return (Object.keys(counts) as SeverityLevel[])
    .map((level) => ({ level, count: counts[level] }))
    .filter((item) => item.count > 0)
})

const explanationRows: ExplanationRow[] = [
  {
    title: '数据口径',
    description: '总览页评分来自后端评分接口，按 FULL 与 LoRA 两套方案分别读取。'
  },
  {
    title: '指标口径',
    description: 'LoRA 主指标使用 overall.macro_f1；FULL 展示多任务与整体精度指标。'
  },
  {
    title: '运维口径',
    description: '健康状态、评分与历史记录均来自后端实时接口，不依赖静态数据。'
  }
]

function formatSchemeName(scheme: string) {
  if (scheme === 'full') return 'FULL'
  if (scheme === 'lora') return 'LoRA'
  return scheme.toUpperCase()
}

function renderScoreChart() {
  if (!sortedScoreItems.value.length) {
    scoreChart.clear()
    return
  }
  const labels = sortedScoreItems.value.map((item) => formatSchemeName(item.scheme))
  const selectionData = sortedScoreItems.value.map((item) => {
    const value = item.evaluation?.valid_selection_score
    return typeof value === 'number' ? value : null
  })
  const accuracyData = sortedScoreItems.value.map((item) => {
    const value = item.evaluation?.valid_total_accuracy
    return typeof value === 'number' ? value : null
  })

  scoreChart.setOptions({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0 },
    grid: { left: 18, right: 18, top: 28, bottom: 16, containLabel: true },
    xAxis: { type: 'category', data: labels },
    yAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: { formatter: (value: number) => value.toFixed(2) },
      splitLine: { lineStyle: { color: 'rgba(63, 103, 130, 0.14)' } }
    },
    series: [
      { name: 'Selection Score', type: 'bar', barMaxWidth: 26, data: selectionData, itemStyle: { color: '#1e88d2' } },
      { name: 'Overall Accuracy', type: 'bar', barMaxWidth: 26, data: accuracyData, itemStyle: { color: '#58b6e8' } }
    ]
  })
}

function renderSeverityChart() {
  severityChart.setOptions({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, left: 'center' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '45%'],
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { formatter: '{b}: {d}%' },
        data: severityStats.value.map((item) => ({ name: item.level, value: item.count }))
      }
    ]
  })
}

async function bootstrap() {
  errorMessage.value = null
  const cached = readOverviewCache()
  if (cached) {
    apiHealthy.value = cached.apiHealthy
    defaultTrainingMethod.value = cached.defaultTrainingMethod
    enabledSchemeCount.value = cached.enabledSchemeCount
    scoreItems.value = cached.scoreItems
    recentRows.value = cached.recentRows
    await nextTick()
    renderScoreChart()
    renderSeverityChart()
    return
  }

  try {
    const [healthRes, profileRes, scoreRes, historyRes] = await Promise.all([
      api.get('/api/health'),
      getProfiles(),
      getProfileScores(),
      getHistory(historySampleSize)
    ])

    apiHealthy.value = healthRes.data?.status === 'ok'
    defaultTrainingMethod.value = (profileRes.default_training_method || 'N/A').toUpperCase()
    enabledSchemeCount.value = profileRes.items.length
    scoreItems.value = scoreRes.items
    recentRows.value = historyRes
    writeOverviewCache({
      apiHealthy: apiHealthy.value,
      defaultTrainingMethod: defaultTrainingMethod.value,
      enabledSchemeCount: enabledSchemeCount.value,
      scoreItems: scoreItems.value,
      recentRows: recentRows.value
    })

    await nextTick()
    renderScoreChart()
    renderSeverityChart()
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '系统接口不可用。'
    apiHealthy.value = false
  }
}

onMounted(() => {
  void bootstrap()
})

watch(sortedScoreItems, () => renderScoreChart(), { deep: true })
watch(severityStats, () => renderSeverityChart(), { deep: true })
</script>

<style scoped>
.overview {
  display: grid;
  gap: 14px;
}

.hero-card {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 20px;
}

.hero-card__eyebrow {
  margin: 0 0 8px;
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-card h3 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(20px, 3vw, 28px);
}

.hero-card p {
  margin: 8px 0 0;
  color: var(--text-main);
}

.hero-card__status {
  display: grid;
  gap: 6px;
  justify-items: end;
  align-content: start;
}

.hero-card__status span {
  font-size: 12px;
  color: var(--text-muted);
}

.hero-card__status strong {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
}

.hero-card__status strong.ok {
  color: #0f6d4f;
  background: rgba(8, 127, 91, 0.14);
}

.hero-card__status strong.down {
  color: #8c291f;
  background: rgba(191, 44, 30, 0.14);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.kpi-item {
  padding: 16px;
  display: grid;
  gap: 8px;
}

.kpi-item span {
  color: var(--text-muted);
  font-size: 12px;
}

.kpi-item strong {
  color: var(--text-strong);
  font-size: 18px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.panel-head h4 {
  margin: 0;
  color: var(--text-strong);
}

.panel-head span {
  color: var(--text-muted);
  font-size: 12px;
}

.model-layer-board,
.split-board {
  padding: 16px;
  display: grid;
  gap: 12px;
}

.layer-grid,
.split-method-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.layer-grid article,
.split-method-card {
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.74);
}

.layer-grid strong,
.split-method-card strong {
  color: var(--text-strong);
}

.layer-grid p,
.split-method-card p {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.split-method-card__meta {
  margin: 6px 0 0;
  color: var(--text-main);
  font-weight: 600;
}

.split-method-card__method {
  margin: 4px 0 0;
}

.split-reasons {
  margin: 8px 0 0;
  padding-left: 16px;
  color: var(--text-main);
  display: grid;
  gap: 4px;
  font-size: 12px;
}

.module-board,
.visual-card,
.explanation-board {
  padding: 16px;
}

.module-board__list {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.module-link {
  display: grid;
  gap: 5px;
  text-decoration: none;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease;
}

.module-link strong {
  color: var(--text-strong);
  font-size: 14px;
}

.module-link p {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.module-link:hover {
  transform: translateY(-2px);
  border-color: rgba(30, 136, 210, 0.45);
}

.visual-board {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.chart {
  width: 100%;
  height: 320px;
}

.explanation-list {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.explanation-item {
  display: grid;
  gap: 6px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
}

.explanation-item strong {
  color: var(--text-strong);
}

.explanation-item p {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 1200px) {
  .kpi-grid,
  .layer-grid,
  .split-method-grid,
  .visual-board,
  .explanation-list {
    grid-template-columns: 1fr;
  }

  .module-board__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .hero-card {
    flex-direction: column;
  }

  .hero-card__status {
    justify-items: start;
  }

  .module-board__list {
    grid-template-columns: 1fr;
  }
}
</style>
