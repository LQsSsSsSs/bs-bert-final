<template>
  <section class="score-dashboard">
    <article class="surface-card hero-card">
      <div class="hero-head">
        <div class="hero-copy">
          <p class="hero-copy__eyebrow">Model Score</p>
          <h3>模型评分对比看板</h3>
          <p class="hero-copy__lede">FULL 全量三任务与 LoRA 八向量方案同屏展示，统一比较评分、误差与训练轨迹。</p>
        </div>
        <el-button size="small" :loading="loading" @click="loadScores">刷新</el-button>
      </div>

      <el-alert v-if="errorMessage" type="error" :closable="false" show-icon :title="errorMessage" />
      <el-skeleton v-else-if="loading" :rows="5" animated />

      <template v-else-if="overviewRows.length">
        <div class="scheme-overview">
          <article v-for="row in overviewRows" :key="row.scheme" class="scheme-card">
            <header>
              <strong>{{ row.title }}</strong>
              <el-tag size="small" effect="light">{{ row.scheme.toUpperCase() }}</el-tag>
            </header>
            <p>{{ row.summary }}</p>
            <div class="scheme-metrics">
              <article>
                <span>选优分数</span>
                <strong>{{ row.selectionText }}</strong>
              </article>
              <article>
                <span>综合准确率</span>
                <strong>{{ row.accuracyText }}</strong>
              </article>
              <article>
                <span>训练轮次</span>
                <strong>{{ row.epochText }}</strong>
              </article>
              <article>
                <span>{{ row.extraLabel }}</span>
                <strong>{{ row.extraText }}</strong>
              </article>
            </div>
          </article>
        </div>
      </template>
      <el-empty v-else description="暂无评分数据" :image-size="72" />
    </article>

    <section class="academic-grid" v-if="academicMetricTables.length">
      <article class="surface-card metric-card" v-for="table in academicMetricTables" :key="table.scheme">
      <header class="panel-head">
        <div>
          <h3>{{ table.title }} 学术指标展示</h3>
          <p>该表仅展示当前方案指标，不做跨方案差值计算。</p>
        </div>
      </header>

      <el-table :data="table.rows" class="score-table" border stripe size="small" table-layout="fixed">
        <el-table-column prop="label" label="指标" min-width="170" />
        <el-table-column prop="direction" label="方向" width="100" />
        <el-table-column label="数值" min-width="120">
          <template #default="scope">{{ scope.row.valueText }}</template>
        </el-table-column>
      </el-table>
      </article>
    </section>

    <section class="score-grid">
      <article class="surface-card chart-card">
        <header class="panel-head panel-head--compact">
          <div>
            <h3>关键指标对比图</h3>
            <p>同一指标下比较两种方案。纵轴为评分值（0-1），数值越高越好。</p>
          </div>
        </header>
        <div class="chart-wrap chart-wrap--bar">
          <div ref="comparisonChartRef" class="chart chart--bar"></div>
        </div>
      </article>

      <article class="surface-card chart-card">
        <header class="panel-head panel-head--compact">
          <div>
            <h3>训练轨迹分方案展示</h3>
            <p>FULL 与 LoRA 分开绘制，避免曲线重叠影响可读性。</p>
          </div>
        </header>
        <div class="trend-grid">
          <div class="chart-wrap chart-wrap--line">
            <div class="trend-head">{{ formatSchemeName('full') }}</div>
            <div ref="fullTrendChartRef" class="chart chart--line"></div>
          </div>
          <div class="chart-wrap chart-wrap--line">
            <div class="trend-head">{{ formatSchemeName('lora') }}</div>
            <div ref="loraTrendChartRef" class="chart chart--line"></div>
          </div>
        </div>
      </article>
    </section>

    <article class="surface-card explain-card">
      <header class="panel-head panel-head--compact">
        <div>
          <h3>图表说明</h3>
        </div>
      </header>
      <p>1. 关键指标对比图：用于横向比较两个方案在主评分指标上的绝对水平。</p>
      <p>2. 训练轨迹图：用于纵向比较两个方案在训练轮次上的稳定性与收敛速度。</p>
      <p>3. CVSS MAE / RMSE：为回归误差指标，值越小越好；其余分类指标值越大越好。</p>
    </article>

    <section class="table-grid" v-if="schemeTables.length">
      <article class="surface-card detail-card" v-for="table in schemeTables" :key="table.scheme">
        <header class="panel-head panel-head--compact">
          <div>
            <h3>{{ table.title }} 轮次明细</h3>
            <p>{{ table.summary }}</p>
          </div>
        </header>

        <el-table :data="table.rows" class="score-table" border stripe size="small" table-layout="fixed" :row-class-name="getEpochRowClassName">
          <el-table-column label="轮次" width="120">
            <template #default="scope">
              <div class="epoch-cell">
                <el-tag size="small" effect="light">E{{ scope.row.epoch }}</el-tag>
                <el-tag v-if="scope.row.isBest" type="success" size="small">峰值</el-tag>
                <el-tag v-else-if="scope.row.isLatest" type="info" size="small">末轮</el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="选优分数" min-width="120">
            <template #default="scope">{{ formatMetric(scope.row.valid_selection_score ?? scope.row.valid_total_accuracy, 4) }}</template>
          </el-table-column>
          <el-table-column label="综合准确率" min-width="120">
            <template #default="scope">{{ formatMetric(scope.row.valid_total_accuracy, 4) }}</template>
          </el-table-column>
          <el-table-column label="CWE 准确率" min-width="110">
            <template #default="scope">{{ formatMetric(scope.row.cwe_accuracy, 4) }}</template>
          </el-table-column>
          <el-table-column label="训练损失" min-width="110">
            <template #default="scope"><span class="muted-metric">{{ formatMetric(scope.row.train_loss, 4) }}</span></template>
          </el-table-column>
        </el-table>
      </article>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { getProfileScores, type ProfileEpochScore, type ProfileScoreItem } from '../../api/profileScores'
import { formatMetric } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'

type OverviewRow = {
  scheme: string
  title: string
  summary: string
  selectionText: string
  accuracyText: string
  epochText: string
  extraLabel: string
  extraText: string
}

type AcademicMetricRow = {
  key: string
  label: string
  direction: string
  valueText: string
}

type AcademicMetricTable = {
  scheme: string
  title: string
  rows: AcademicMetricRow[]
}

type TableRow = {
  scheme: string
  title: string
  summary: string
  rows: Array<ProfileEpochScore & { isBest: boolean; isLatest: boolean }>
}

const loading = shallowRef(false)
const errorMessage = shallowRef<string | null>(null)
const scoreItems = ref<ProfileScoreItem[]>([])

const comparisonChart = useEChart()
const fullTrendChart = useEChart()
const loraTrendChart = useEChart()
const comparisonChartRef = comparisonChart.chartRef
const fullTrendChartRef = fullTrendChart.chartRef
const loraTrendChartRef = loraTrendChart.chartRef

const sortedScoreItems = computed(() => {
  const rank: Record<string, number> = { full: 0, lora: 1 }
  return [...scoreItems.value].sort((left, right) => {
    const leftRank = rank[left.scheme] ?? 99
    const rightRank = rank[right.scheme] ?? 99
    if (leftRank !== rightRank) {
      return leftRank - rightRank
    }
    return left.scheme.localeCompare(right.scheme)
  })
})

const fullItem = computed(() => sortedScoreItems.value.find((item) => item.scheme === 'full') || null)
const loraItem = computed(() => sortedScoreItems.value.find((item) => item.scheme === 'lora') || null)

const overviewRows = computed<OverviewRow[]>(() =>
  sortedScoreItems.value.map((item) => {
    const selection = metricValue(item, 'valid_selection_score')
    const accuracy = metricValue(item, 'valid_total_accuracy')
    const epochCount = epochRows(item).length
    const cvssRmse = metricValue(item, 'cvss_rmse')
    const overallMacroF1 = metricValue(item, 'valid_selection_score')
    const isLora = item.scheme === 'lora'
    const extraLabel = isLora ? 'Overall Macro-F1' : 'CVSS RMSE'
    const extraValue = isLora ? overallMacroF1 : cvssRmse
    return {
      scheme: item.scheme,
      title: formatSchemeName(item.scheme),
      summary: item.summary,
      selectionText: formatMetric(selection, 4),
      accuracyText: formatMetric(accuracy, 4),
      epochText: `${epochCount}`,
      extraLabel,
      extraText: Number.isFinite(extraValue) ? formatMetric(extraValue, 4) : '-',
    }
  })
)

const academicMetricTables = computed<AcademicMetricTable[]>(() => {
  const metrics = [
    { key: 'valid_selection_score', label: 'Selection Score', direction: '高优', precision: 4 },
    { key: 'valid_total_accuracy', label: 'Overall Accuracy', direction: '高优', precision: 4 },
    { key: 'cwe_accuracy', label: 'CWE Accuracy', direction: '高优', precision: 4 },
    { key: 'cwe_macro_f1', label: 'CWE Macro-F1', direction: '高优', precision: 4 },
    { key: 'cwe_weighted_f1', label: 'CWE Weighted-F1', direction: '高优', precision: 4 },
    { key: 'severity_accuracy', label: 'Severity Accuracy', direction: '高优', precision: 4 },
    { key: 'severity_macro_f1', label: 'Severity Macro-F1', direction: '高优', precision: 4 },
    { key: 'severity_weighted_f1', label: 'Severity Weighted-F1', direction: '高优', precision: 4 },
    { key: 'cvss_mae', label: 'CVSS MAE', direction: '低优', precision: 4 },
    { key: 'cvss_rmse', label: 'CVSS RMSE', direction: '低优', precision: 4 },
    { key: 'av_accuracy', label: 'AV Accuracy', direction: '高优', precision: 4 },
    { key: 'ac_accuracy', label: 'AC Accuracy', direction: '高优', precision: 4 },
    { key: 'pr_accuracy', label: 'PR Accuracy', direction: '高优', precision: 4 },
    { key: 'ui_accuracy', label: 'UI Accuracy', direction: '高优', precision: 4 },
    { key: 's_accuracy', label: 'S Accuracy', direction: '高优', precision: 4 },
    { key: 'c_accuracy', label: 'C Accuracy', direction: '高优', precision: 4 },
    { key: 'i_accuracy', label: 'I Accuracy', direction: '高优', precision: 4 },
    { key: 'a_accuracy', label: 'A Accuracy', direction: '高优', precision: 4 },
  ]

  return sortedScoreItems.value.map((item) => {
    const rows = metrics
      .map((metric) => {
        const value = metricValue(item, metric.key)
        return {
          key: metric.key,
          label: metric.label,
          direction: metric.direction,
          valueText: Number.isFinite(value) ? formatMetric(value, metric.precision) : '-',
        }
      })
      .filter((row) => row.valueText !== '-')

    return {
      scheme: item.scheme,
      title: formatSchemeName(item.scheme),
      rows,
    }
  })
})

const schemeTables = computed<TableRow[]>(() =>
  sortedScoreItems.value.map((item) => {
    const rows = epochRows(item)
    const bestEpoch = bestEpochOf(rows)?.epoch ?? null
    const latestEpoch = latestEpochOf(rows)?.epoch ?? null
    const enhanced = rows.map((row) => ({
      ...row,
      isBest: row.epoch === bestEpoch,
      isLatest: row.epoch === latestEpoch,
    }))
    return {
      scheme: item.scheme,
      title: formatSchemeName(item.scheme),
      summary: tableSummary(rows),
      rows: enhanced,
    }
  })
)

function metricValue(item: ProfileScoreItem | null | undefined, key: string) {
  const raw = item?.evaluation?.[key]
  return typeof raw === 'number' ? raw : Number.NaN
}

function epochRows(item: ProfileScoreItem | null | undefined): ProfileEpochScore[] {
  const rows = item?.training_epochs?.length ? item.training_epochs : (item?.component_scores?.[0]?.epochs || [])
  return [...rows].sort((left, right) => left.epoch - right.epoch)
}

function bestEpochOf(rows: ProfileEpochScore[]) {
  if (!rows.length) {
    return null
  }
  return rows.reduce((best, current) =>
    selectionValue(current) > selectionValue(best) ? current : best
  )
}

function latestEpochOf(rows: ProfileEpochScore[]) {
  if (!rows.length) {
    return null
  }
  return rows[rows.length - 1] || null
}

function selectionValue(row: ProfileEpochScore | null | undefined) {
  return Number(row?.valid_selection_score ?? row?.valid_total_accuracy ?? Number.NaN)
}

function tableSummary(rows: ProfileEpochScore[]) {
  if (!rows.length) {
    return '暂无轮次明细'
  }
  const best = bestEpochOf(rows)
  const latest = latestEpochOf(rows)
  const bestText = best ? `峰值 E${best.epoch}` : '无峰值'
  const latestText = latest ? `末轮 E${latest.epoch}` : '无末轮'
  return `共 ${rows.length} 轮 · ${bestText} · ${latestText}`
}

function formatSchemeName(scheme: string) {
  if (scheme === 'full') {
    return 'FULL 全量三任务'
  }
  if (scheme === 'lora') {
    return 'LoRA 八向量'
  }
  return scheme.toUpperCase()
}

function getEpochRowClassName({ row }: { row: { isBest?: boolean; isLatest?: boolean } }) {
  if (row.isBest) {
    return 'best-row'
  }
  if (row.isLatest) {
    return 'latest-row'
  }
  return ''
}

function renderComparisonChart() {
  if (!overviewRows.value.length) {
    comparisonChart.clear()
    return
  }

  const metricDefs = [
    { label: 'Selection', key: 'valid_selection_score' },
    { label: 'Overall Acc', key: 'valid_total_accuracy' },
    { label: 'CWE Macro-F1', key: 'cwe_macro_f1' },
    { label: 'Severity Macro-F1', key: 'severity_macro_f1' },
    { label: 'AV Acc', key: 'av_accuracy' },
    { label: 'PR Acc', key: 'pr_accuracy' },
  ]

  comparisonChart.setOptions({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0, type: 'scroll' },
    grid: { left: 16, right: 16, top: 28, bottom: 16, containLabel: true },
    xAxis: { type: 'category', data: metricDefs.map((item) => item.label) },
    yAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: { formatter: (value: number) => value.toFixed(2) },
    },
    series: sortedScoreItems.value.map((item, index) => ({
      name: formatSchemeName(item.scheme),
      type: 'bar',
      barMaxWidth: 28,
      itemStyle: {
        color: index === 0 ? '#1f7dc2' : '#57b6e6',
      },
      data: metricDefs.map((metric) => {
        const value = metricValue(item, metric.key)
        return Number.isFinite(value) ? value : null
      }),
    })),
  })
}

function renderSingleTrendChart(item: ProfileScoreItem | null, chart: ReturnType<typeof useEChart>) {
  if (!item) {
    chart.clear()
    return
  }

  const rows = epochRows(item)
  const epochs = rows.map((row) => row.epoch)
  if (!epochs.length) {
    chart.clear()
    return
  }

  const primaryColor = item.scheme === 'full' ? '#1f7dc2' : '#57b6e6'
  const secondaryColor = item.scheme === 'full' ? '#2d9fd6' : '#89c8ec'

  chart.setOptions({
    tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
    legend: { top: 0, type: 'scroll' },
    grid: { left: 16, right: 16, top: 28, bottom: 16, containLabel: true },
    xAxis: { type: 'category', data: epochs.map((epoch) => `E${epoch}`) },
    yAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: { formatter: (value: number) => value.toFixed(2) },
    },
    series: [
      {
        name: 'Selection',
        type: 'line',
        smooth: true,
        symbolSize: 6,
        lineStyle: { width: 3, color: primaryColor },
        data: rows.map((row) => {
          const score = selectionValue(row)
          return Number.isFinite(score) ? score : null
        }),
      },
      {
        name: 'Accuracy',
        type: 'line',
        smooth: true,
        symbolSize: 6,
        lineStyle: { width: 2, type: 'dashed', color: secondaryColor },
        data: rows.map((row) => {
          const score = Number(row.valid_total_accuracy ?? Number.NaN)
          return Number.isFinite(score) ? score : null
        }),
      },
    ],
  })
}

function renderTrendCharts() {
  renderSingleTrendChart(fullItem.value, fullTrendChart)
  renderSingleTrendChart(loraItem.value, loraTrendChart)
}

async function renderCharts() {
  await nextTick()
  renderComparisonChart()
  renderTrendCharts()
}

async function loadScores() {
  loading.value = true
  errorMessage.value = null
  try {
    const response = await getProfileScores()
    scoreItems.value = response.items
  } catch (error: unknown) {
    if (typeof error === 'object' && error && 'response' in error) {
      const response = (error as { response?: { data?: { detail?: string } } }).response
      errorMessage.value = response?.data?.detail || '读取评分失败。'
    } else {
      errorMessage.value = error instanceof Error ? error.message : '读取评分失败。'
    }
  } finally {
    loading.value = false
  }

  if (!errorMessage.value) {
    await renderCharts()
  }
}

onMounted(() => {
  void loadScores()
})

watch(
  [loading, sortedScoreItems, academicMetricTables],
  () => {
    if (loading.value) {
      return
    }
    void renderCharts()
  },
  { deep: true },
)
</script>

<style scoped>
.score-dashboard {
  display: grid;
  gap: 14px;
}

.hero-card,
.metric-card,
.chart-card,
.detail-card,
.explain-card {
  padding: 16px;
  display: grid;
  gap: 12px;
  border-radius: 16px;
  overflow: hidden;
}

.hero-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.hero-copy {
  display: grid;
  gap: 8px;
}

.hero-copy__eyebrow {
  margin: 0;
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-copy h3 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(22px, 3vw, 30px);
}

.hero-copy__lede {
  margin: 0;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.7;
}

.scheme-overview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.scheme-card {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
}

.scheme-card header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.scheme-card p {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.5;
}

.scheme-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.scheme-metrics article {
  display: grid;
  gap: 3px;
  border-radius: 10px;
  padding: 8px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.75);
}

.scheme-metrics span {
  color: var(--text-muted);
  font-size: 11px;
}

.scheme-metrics strong {
  color: var(--text-strong);
  font-size: 15px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.panel-head--compact {
  align-items: center;
}

.panel-head h3 {
  margin: 0;
  color: var(--text-strong);
  font-size: 18px;
}

.panel-head p {
  margin: 5px 0 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.academic-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.score-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.trend-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.table-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.chart-wrap {
  border-radius: 14px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.66);
  overflow: hidden;
}

.trend-head {
  padding: 8px 12px;
  font-size: 12px;
  color: var(--text-muted);
  border-bottom: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.82);
}

.chart {
  width: 100%;
  height: 320px;
}

.chart--line {
  height: 320px;
}

.chart--bar {
  height: 320px;
}

.score-table {
  --el-table-border-color: rgba(54, 85, 108, 0.12);
  --el-table-header-bg-color: rgba(23, 127, 191, 0.08);
  --el-table-header-text-color: var(--text-strong);
  --el-table-row-hover-bg-color: rgba(23, 127, 191, 0.05);
}

.score-table :deep(.el-table__inner-wrapper) {
  border-radius: 14px;
  overflow: hidden;
}

.score-table :deep(.el-table) {
  border-radius: 14px;
  overflow: hidden;
}

.score-table :deep(.el-table__header th) {
  font-weight: 600;
}

.score-table :deep(.best-row) {
  background: rgba(23, 127, 191, 0.06);
}

.score-table :deep(.latest-row) {
  box-shadow: inset 3px 0 0 rgba(46, 160, 212, 0.6);
}

.epoch-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.muted-metric {
  color: var(--text-muted);
}

.explain-card p {
  margin: 0;
  color: var(--text-main);
  line-height: 1.7;
  font-size: 13px;
}

@media (max-width: 1200px) {
  .academic-grid,
  .scheme-overview,
  .score-grid,
  .table-grid,
  .trend-grid {
    grid-template-columns: 1fr;
  }

  .scheme-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .hero-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .scheme-metrics {
    grid-template-columns: 1fr;
  }

  .chart {
    height: 300px;
  }
}
</style>
