<template>
  <section class="score-dashboard">
    <article class="surface-card hero-card">
      <div class="hero-head">
        <div class="hero-copy">
          <p class="hero-copy__eyebrow">Model Score</p>
          <h3>模型评分仪表盘</h3>
          <p class="hero-copy__lede">聚焦选优分数、CWE 准确率与训练轨迹，保持首屏信息简洁。</p>

          <div class="hero-tags">
            <el-tag type="success" effect="light">选优</el-tag>
            <el-tag type="info" effect="light">稳定</el-tag>
            <el-tag effect="light">轮次</el-tag>
          </div>
        </div>

        <el-button size="small" :loading="loading" @click="loadScores">刷新</el-button>
      </div>

      <el-alert v-if="errorMessage" type="error" :closable="false" show-icon :title="errorMessage" />

      <el-skeleton v-else-if="loading" :rows="5" animated />

      <template v-else-if="loraItem">
        <div class="hero-summary-grid">
          <article v-for="item in heroMetricRows" :key="item.key" class="hero-metric">
            <span>{{ item.label }}</span>
            <strong>{{ item.valueText }}</strong>
          </article>
        </div>

        <div class="hero-dashboard">
          <div class="hero-focus surface-card">
            <header class="panel-head panel-head--compact">
              <div>
                <h3>评分快照</h3>
                <p>{{ snapshotSummaryText }}</p>
              </div>
            </header>

            <div class="chart-wrap chart-wrap--snapshot">
              <div ref="snapshotChartRef" class="chart chart--snapshot"></div>
              <p class="snapshot-foot">{{ snapshotSummaryText }}</p>
            </div>
          </div>

          <div class="snapshot-grid snapshot-grid--stacked">
            <article v-for="item in snapshotMetricRows" :key="item.key" class="snapshot-item">
              <span>{{ item.label }}</span>
              <strong>{{ item.valueText }}</strong>
              <small>{{ item.note }}</small>
            </article>
          </div>
        </div>
      </template>

      <el-empty v-else description="暂无评分数据" :image-size="72" />
    </article>

    <section class="score-grid" v-if="loraItem">
      <article class="surface-card chart-card">
        <header class="panel-head panel-head--compact">
          <div>
            <h3>训练轨迹</h3>
            <p>{{ trainingHistoryHint }}</p>
          </div>
        </header>

        <template v-if="hasEpochTrend">
          <div class="chart-wrap chart-wrap--line">
            <div ref="historyChartRef" class="chart chart--line"></div>
          </div>
        </template>

        <el-empty v-else description="当前训练历史没有轮次数据" :image-size="64" />
      </article>

      <article class="surface-card detail-card">
        <header class="panel-head panel-head--compact">
          <div>
            <h3>轮次明细</h3>
            <p>{{ tableSummaryText }}</p>
          </div>
        </header>

        <el-table
          v-if="trainingEpochTableRows.length"
          :data="trainingEpochTableRows"
          class="score-table"
          border
          stripe
          :row-class-name="getEpochRowClassName"
          size="small"
          table-layout="fixed"
        >
          <el-table-column label="轮次" width="120">
            <template #default="scope">
              <div class="epoch-cell">
                <el-tag size="small" effect="light">E{{ scope.row.epoch }}</el-tag>
                <el-tag v-if="scope.row.isBest" type="success" size="small">峰值</el-tag>
                <el-tag v-else-if="scope.row.isLatest" type="info" size="small">末轮</el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="选优分数" min-width="130">
            <template #default="scope">{{ formatMetric(scope.row.valid_selection_score ?? scope.row.valid_total_accuracy, 4) }}</template>
          </el-table-column>
          <el-table-column label="综合准确率" min-width="130">
            <template #default="scope">{{ formatMetric(scope.row.valid_total_accuracy, 4) }}</template>
          </el-table-column>
          <el-table-column label="CVSS 平均准确率" min-width="150">
            <template #default="scope">{{ formatMetric(scope.row.valid_cvss_accuracy_mean, 4) }}</template>
          </el-table-column>
          <el-table-column label="CWE 准确率" min-width="130">
            <template #default="scope">{{ formatMetric(scope.row.cwe_accuracy, 4) }}</template>
          </el-table-column>
          <el-table-column label="验证损失" min-width="120">
            <template #default="scope"><span class="muted-metric">{{ formatMetric(scope.row.valid_loss, 4) }}</span></template>
          </el-table-column>
        </el-table>

        <el-empty v-else description="暂无轮次明细" :image-size="64" />
      </article>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { getProfileScores, type ProfileScoreItem } from '../../api/profileScores'
import { formatMetric } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'

type HeroMetricRow = {
  key: string
  label: string
  valueText: string
}

const loading = shallowRef(false)
const errorMessage = shallowRef<string | null>(null)
const scoreItems = ref<ProfileScoreItem[]>([])

const snapshotChart = useEChart()
const historyChart = useEChart()

const snapshotChartRef = snapshotChart.chartRef
const historyChartRef = historyChart.chartRef

const loraItem = computed(() => scoreItems.value.find((item) => item.scheme === 'lora') || null)

const metricRows = computed(() => {
  const evaluation = loraItem.value?.evaluation || {}
  const rows = [
    { key: 'valid_selection_score', label: '选优分数', priority: 0 },
    { key: 'valid_total_accuracy', label: '综合准确率', priority: 1 },
    { key: 'valid_cvss_accuracy_mean', label: 'CVSS 平均准确率', priority: 2 },
    { key: 'cwe_accuracy', label: 'CWE 准确率', priority: 3 },
    { key: 'ui_accuracy', label: 'UI 准确率', priority: 4 },
    { key: 'ac_accuracy', label: 'AC 准确率', priority: 5 },
    { key: 'av_accuracy', label: 'AV 准确率', priority: 6 },
    { key: 'a_accuracy', label: 'A 准确率', priority: 7 },
    { key: 'c_accuracy', label: 'C 准确率', priority: 8 },
    { key: 'i_accuracy', label: 'I 准确率', priority: 9 },
    { key: 'pr_accuracy', label: 'PR 准确率', priority: 10 }
  ]

  return rows
    .map((item) => {
      const rawValue = evaluation[item.key]
      const value = typeof rawValue === 'number' ? rawValue : Number.NaN
      return {
        ...item,
        value,
        valueText: formatMetric(value)
      }
    })
    .filter((item) => Number.isFinite(item.value))
})

const heroMetricRows = computed(() => {
  const selection = metricRows.value.find((item) => item.key === 'valid_selection_score')
  const total = metricRows.value.find((item) => item.key === 'valid_total_accuracy')
  const cvssMean = metricRows.value.find((item) => item.key === 'valid_cvss_accuracy_mean')
  const cweAccuracy = metricRows.value.find((item) => item.key === 'cwe_accuracy')
  const supporting = [...metricRows.value]
    .filter((item) => !['valid_selection_score', 'valid_total_accuracy', 'valid_cvss_accuracy_mean', 'cwe_accuracy'].includes(item.key))
    .sort((left, right) => right.value - left.value || left.priority - right.priority)[0]

  const rows: HeroMetricRow[] = []
  for (const item of [selection, total, cvssMean, cweAccuracy || supporting]) {
    if (item) {
      rows.push({ key: item.key, label: item.label, valueText: item.valueText })
    }
  }
  return rows
})

const trainingEpochRows = computed(() => {
  const trainingEpochs = loraItem.value?.training_epochs?.length
    ? loraItem.value.training_epochs
    : loraItem.value?.component_scores?.[0]?.epochs || []

  return [...trainingEpochs].sort((left, right) => left.epoch - right.epoch)
})

const trainingEpochTableRows = computed(() => {
  const bestEpoch = bestEpochRow.value?.epoch ?? null
  const latestEpoch = latestEpochRow.value?.epoch ?? null

  return trainingEpochRows.value.map((item) => ({
    ...item,
    isBest: item.epoch === bestEpoch,
    isLatest: item.epoch === latestEpoch
  }))
})

function getEpochRowClassName({ row }: { row: { isBest?: boolean; isLatest?: boolean } }) {
  if (row.isBest) {
    return 'best-row'
  }
  if (row.isLatest) {
    return 'latest-row'
  }
  return ''
}

const selectedScore = computed(() =>
  getSelectionScore(loraItem.value?.evaluation?.valid_selection_score, loraItem.value?.evaluation?.valid_total_accuracy)
)
const totalAccuracy = computed(() => Number(loraItem.value?.evaluation?.valid_total_accuracy ?? 0))
const cvssMeanAccuracy = computed(() => Number(loraItem.value?.evaluation?.valid_cvss_accuracy_mean ?? 0))

const bestEpochRow = computed(() => {
  if (!trainingEpochRows.value.length) {
    return null
  }

  return trainingEpochRows.value.reduce((best, current) => {
    return getSelectionScore(current.valid_selection_score, current.valid_total_accuracy) > getSelectionScore(best.valid_selection_score, best.valid_total_accuracy)
      ? current
      : best
  })
})

const latestEpochRow = computed(() => {
  if (!trainingEpochRows.value.length) {
    return null
  }

  return trainingEpochRows.value[trainingEpochRows.value.length - 1] || null
})

const snapshotMetricRows = computed(() => {
  const latestScore = getSelectionScore(latestEpochRow.value?.valid_selection_score, latestEpochRow.value?.valid_total_accuracy)
  const scoreGap = Math.max(0, selectedScore.value - latestScore)
  const bestScore = bestEpochRow.value
    ? getSelectionScore(bestEpochRow.value.valid_selection_score, bestEpochRow.value.valid_total_accuracy)
    : 0
  const epochCount = trainingEpochRows.value.length

  return [
    {
      key: 'latest',
      label: '末轮分数',
      valueText: formatMetric(latestScore, 4),
      note: latestEpochRow.value ? `E${latestEpochRow.value.epoch}` : '暂无末轮'
    },
    {
      key: 'gap',
      label: '稳定波动',
      valueText: formatMetric(scoreGap, 4),
      note: '峰值与末轮差值'
    },
    {
      key: 'best-epoch',
      label: '最佳轮次',
      valueText: bestEpochRow.value ? `E${bestEpochRow.value.epoch}` : '-',
      note: bestEpochRow.value ? formatMetric(bestScore, 4) : '无峰值'
    },
    {
      key: 'epochs',
      label: '训练轮次',
      valueText: `${epochCount} 轮`,
      note: latestEpochRow.value ? `末轮 E${latestEpochRow.value.epoch}` : '暂无轮次'
    }
  ]
})

const tableSummaryText = computed(() => {
  const total = trainingEpochRows.value.length
  if (!total) {
    return '暂无轮次明细'
  }

  const bestText = bestEpochRow.value ? `峰值 E${bestEpochRow.value.epoch}` : '无峰值'
  const latestText = latestEpochRow.value ? `末轮 E${latestEpochRow.value.epoch}` : '无末轮'
  return `共 ${total} 轮 · ${bestText} · ${latestText}`
})

const snapshotSummaryText = computed(() => {
  if (!trainingEpochRows.value.length) {
    return '暂无训练轮次'
  }

  const latestScore = getSelectionScore(latestEpochRow.value?.valid_selection_score, latestEpochRow.value?.valid_total_accuracy)
  const gap = Math.max(0, selectedScore.value - latestScore)
  return `峰值 ${formatMetric(selectedScore.value, 4)} · 末轮 ${formatMetric(latestScore, 4)} · 波动 ${formatMetric(gap, 4)}`
})

const trainingHistoryHint = computed(() => {
  if (!loraItem.value) {
    return '暂无数据'
  }
  if (loraItem.value.training_history_available) {
    return loraItem.value.training_history_summary || '已加载训练轮次'
  }
  return '仅保留摘要'
})

const hasEpochTrend = computed(() => {
  return trainingEpochRows.value.length > 0
})

function getSelectionScore(selectionScore?: number | null, totalScore?: number | null) {
  return Number(selectionScore ?? totalScore ?? 0)
}

function renderSnapshotChart() {
  if (!loraItem.value) {
    snapshotChart.clear()
    return
  }

  snapshotChart.setOptions({
    tooltip: {
      trigger: 'item'
    },
    series: [
      {
        type: 'gauge',
        min: 0,
        max: 100,
        startAngle: 210,
        endAngle: -30,
        radius: '92%',
        progress: {
          show: true,
          width: 16
        },
        axisLine: {
          lineStyle: {
            width: 16,
            color: [
              [0.6, 'rgba(206, 72, 47, 0.55)'],
              [0.8, 'rgba(245, 160, 65, 0.65)'],
              [1, 'rgba(30, 136, 210, 0.75)']
            ]
          }
        },
        axisTick: {
          show: false
        },
        splitLine: {
          length: 14,
          lineStyle: {
            color: 'rgba(54, 85, 108, 0.2)'
          }
        },
        axisLabel: {
          color: 'rgba(91, 118, 137, 0.8)',
          distance: 6,
          formatter: (value: number) => `${value}`
        },
        pointer: {
          show: false
        },
        title: {
          fontSize: 13,
          color: 'rgba(91, 118, 137, 0.9)',
          offsetCenter: [0, '58%']
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '22%'],
          formatter: (value: number) => `${value.toFixed(1)}%`,
          color: '#0f1f2d',
          fontSize: 30,
          fontWeight: 700
        },
        data: [
          {
            value: Number((selectedScore.value * 100).toFixed(2)),
            name: '选优分数'
          }
        ]
      }
    ]
  })
}

function renderHistoryChart() {
  if (!trainingEpochRows.value.length) {
    historyChart.clear()
    return
  }

  historyChart.setOptions({
    grid: {
      left: 18,
      right: 18,
      top: 16,
      bottom: 18,
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line' }
    },
    legend: {
      top: 0,
      type: 'scroll'
    },
    xAxis: {
      type: 'category',
      data: trainingEpochRows.value.map((item) => String(item.epoch)),
      axisLabel: {
        margin: 10
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(54, 85, 108, 0.12)'
        }
      }
    },
    yAxis: [
      {
        type: 'value',
        min: 0,
        max: 1,
        axisLabel: {
          formatter: (value: number) => value.toFixed(2)
        },
        splitLine: {
          lineStyle: {
            color: 'rgba(54, 85, 108, 0.12)'
          }
        }
      },
      {
        type: 'value',
        min: 0,
        axisLabel: {
          formatter: (value: number) => formatMetric(value, 2)
        },
        splitLine: {
          show: false
        }
      }
    ],
    series: [
      {
        name: '选优分数',
        type: 'line',
        smooth: true,
        symbolSize: 6,
        data: trainingEpochRows.value.map((item) => item.valid_selection_score ?? null),
        itemStyle: {
          color: '#177fbf'
        },
        lineStyle: {
          width: 3
        },
        areaStyle: {
          color: 'rgba(23, 127, 191, 0.1)'
        }
      },
      {
        name: '综合准确率',
        type: 'line',
        smooth: true,
        symbolSize: 6,
        data: trainingEpochRows.value.map((item) => item.valid_total_accuracy ?? null),
        lineStyle: {
          width: 3,
          color: '#2ea0d4'
        }
      },
      {
        name: 'CVSS 平均准确率',
        type: 'line',
        smooth: true,
        symbolSize: 6,
        data: trainingEpochRows.value.map((item) => item.valid_cvss_accuracy_mean ?? null),
        lineStyle: {
          width: 3,
          color: '#57b6e6'
        }
      },
      {
        name: '训练损失',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbolSize: 6,
        data: trainingEpochRows.value.map((item) => item.train_loss ?? null),
        lineStyle: {
          width: 2,
          type: 'dashed',
          color: '#8b9fb1'
        }
      }
    ]
  })
}

async function renderCharts() {
  await nextTick()
  renderSnapshotChart()
  renderHistoryChart()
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
  [loading, snapshotMetricRows, trainingEpochRows],
  () => {
    if (loading.value || !loraItem.value) {
      return
    }
    void renderCharts()
  },
  { deep: true }
)
</script>

<style scoped>
.score-dashboard {
  display: grid;
  gap: 14px;
}

.hero-card {
  display: grid;
  gap: 16px;
  padding: 20px;
}

.hero-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.hero-copy {
  display: grid;
  gap: 10px;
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

.hero-copy p {
  margin: 0;
  color: var(--text-main);
  line-height: 1.7;
  max-width: 68ch;
}

.hero-copy__lede {
  max-width: 58ch;
  color: var(--text-muted);
  font-size: 13px;
}

.hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hero-metric {
  display: grid;
  gap: 5px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
}

.hero-metric span {
  color: var(--text-muted);
  font-size: 12px;
}

.hero-metric strong {
  color: var(--text-strong);
  font-size: 18px;
}

.hero-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.hero-dashboard {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(260px, 0.8fr);
  gap: 12px;
  align-items: stretch;
}

.hero-focus {
  padding: 16px;
  display: grid;
  gap: 12px;
}

.chart-card {
  padding: 16px;
  display: grid;
  gap: 12px;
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

.panel-tip {
  color: var(--text-muted);
  font-size: 12px;
  white-space: nowrap;
}

.chart-wrap {
  border-radius: 14px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.66);
}

.chart-wrap--line {
  min-height: 300px;
}

.chart-wrap--snapshot {
  min-height: 280px;
  display: grid;
  gap: 10px;
}

.snapshot-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(280px, 0.9fr);
  gap: 12px;
  align-items: stretch;
}

.snapshot-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.snapshot-grid--stacked {
  grid-template-columns: 1fr;
  align-content: start;
}

.snapshot-item {
  display: grid;
  gap: 5px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
}

.snapshot-item span {
  color: var(--text-muted);
  font-size: 12px;
}

.snapshot-item strong {
  color: var(--text-strong);
  font-size: 18px;
}

.snapshot-item small {
  color: var(--text-muted);
  font-size: 11px;
}

.snapshot-foot {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.chart {
  width: 100%;
  height: 340px;
}

.chart--line {
  height: 300px;
}

.chart--snapshot {
  height: 260px;
}

.score-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 14px;
}

.detail-card {
  padding: 16px;
  display: grid;
  gap: 12px;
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

.score-table :deep(.el-table__header th) {
  font-weight: 600;
}

.score-table :deep(.el-table__row td) {
  padding-top: 12px;
  padding-bottom: 12px;
}

.score-table :deep(.el-table__body tr:hover > td) {
  background-color: rgba(23, 127, 191, 0.05) !important;
}

.score-table :deep(.best-row) {
  background: rgba(23, 127, 191, 0.06);
}

.score-table :deep(.latest-row) {
  box-shadow: inset 3px 0 0 rgba(46, 160, 212, 0.6);
}

.detail-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.detail-item {
  display: grid;
  gap: 10px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
}

.detail-item__head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.detail-item__head strong {
  color: var(--text-strong);
  font-size: 13px;
}

.detail-item__head span {
  color: var(--text-muted);
  font-size: 12px;
}

.detail-item__bar {
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(54, 85, 108, 0.15);
}

.detail-item__bar-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #185e95, #2ea0d4);
}

.detail-item__meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-item__meta span {
  color: var(--text-muted);
  font-size: 12px;
}

@media (max-width: 1120px) {
  .hero-card {
    gap: 14px;
  }

  .hero-dashboard,
  .score-grid,
  .snapshot-layout,
  .detail-list {
    grid-template-columns: 1fr;
  }

  .hero-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .hero-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .hero-summary-grid {
    grid-template-columns: 1fr;
  }

  .snapshot-grid {
    grid-template-columns: 1fr;
  }

  .panel-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .panel-tip {
    white-space: normal;
  }

  .chart {
    height: 300px;
  }

  .chart-wrap--bar,
  .chart-wrap--line {
    min-height: 300px;
  }
}
</style>
