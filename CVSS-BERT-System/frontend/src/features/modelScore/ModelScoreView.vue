<template>
  <section class="score-page">
    <article class="surface-card score-summary">
      <header class="panel-head">
        <h3>模型评分概览</h3>
        <el-button size="small" :loading="loading" @click="loadScores">刷新</el-button>
      </header>

      <el-alert
        v-if="errorMessage"
        type="error"
        :closable="false"
        show-icon
        :title="errorMessage"
      />

      <el-skeleton v-else-if="loading" :rows="6" animated />

      <template v-else-if="loraItem">
        <div class="chip-row">
          <el-tag type="success" effect="light">方案 {{ loraItem.scheme.toUpperCase() }}</el-tag>
          <el-tag type="info" effect="light">{{ loraItem.status }}</el-tag>
          <el-tag :type="loraItem.training_history_available ? 'success' : 'warning'" effect="light">
            历史 {{ loraItem.training_history_available ? '可用' : '缺失' }}
          </el-tag>
        </div>

        <div class="metric-grid">
          <article class="metric-item" v-for="item in keyMetrics" :key="item.key">
            <span>{{ item.label }}</span>
            <strong>{{ formatMetric(loraItem.evaluation[item.key]) }}</strong>
          </article>
        </div>

        <p class="summary-text">{{ loraItem.summary }}</p>

        <div class="metric-explanation" v-if="metricExplainRows.length">
          <article class="metric-explanation__item" v-for="row in metricExplainRows" :key="row.key">
            <strong>{{ row.label }}</strong>
            <p>{{ row.description }}</p>
          </article>
        </div>
      </template>

      <el-empty v-else description="暂无评分数据" :image-size="72" />
    </article>

    <article class="surface-card score-visual" v-if="loraItem">
      <header class="panel-head">
        <h3>评分可视化</h3>
        <span class="panel-tip">饼图 / 柱图 / 趋势图</span>
      </header>

      <div class="visual-grid">
        <article class="visual-card">
          <h4>关键指标构成</h4>
          <div ref="metricPieRef" class="chart"></div>
        </article>

        <article class="visual-card">
          <h4>组件最佳准确率</h4>
          <div ref="componentBarRef" class="chart"></div>
        </article>

        <article class="visual-card visual-card--wide">
          <h4>轮次趋势（valid_total_accuracy）</h4>
          <div ref="epochLineRef" class="chart chart--wide"></div>
        </article>
      </div>
    </article>

    <article class="surface-card score-detail" v-if="loraItem">
      <header class="panel-head">
        <h3>组件表现</h3>
        <span class="panel-tip">按 best_valid_total_accuracy 对齐</span>
      </header>

      <div class="component-list">
        <article class="component-item" v-for="row in componentRows" :key="row.component">
          <div class="component-item__meta">
            <strong>{{ row.title }}</strong>
            <span>Best Epoch {{ row.bestEpoch }}</span>
          </div>
          <div class="component-item__bar">
            <div class="component-item__bar-value" :style="{ width: row.width }"></div>
          </div>
          <span class="component-item__score">{{ row.score }}</span>
        </article>
      </div>

      <el-table :data="loraItem.component_scores" size="small" border>
        <el-table-column prop="component" label="组件" min-width="120" />
        <el-table-column prop="best_epoch" label="最佳轮次" width="100" />
        <el-table-column label="最佳准确率" min-width="120">
          <template #default="scope">{{ formatMetric(scope.row.best_valid_total_accuracy) }}</template>
        </el-table-column>
        <el-table-column label="最佳 CWE F1" min-width="120">
          <template #default="scope">{{ formatMetric(scope.row.best_cwe_macro_f1) }}</template>
        </el-table-column>
        <el-table-column label="末轮准确率" min-width="120">
          <template #default="scope">{{ formatMetric(scope.row.last_valid_total_accuracy) }}</template>
        </el-table-column>
      </el-table>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { getProfileScores, type ProfileScoreItem } from '../../api/profileScores'
import { formatMetric } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'

type MetricKey = {
  key: string
  label: string
}

type ComponentBarRow = {
  component: string
  title: string
  bestEpoch: string
  width: string
  rawScore: number
  score: string
}

const loading = shallowRef(false)
const errorMessage = shallowRef<string | null>(null)
const scoreItems = ref<ProfileScoreItem[]>([])
const metricExplanations = ref<Record<string, string>>({})

const metricPieChart = useEChart()
const componentBarChart = useEChart()
const epochLineChart = useEChart()

const metricPieRef = metricPieChart.chartRef
const componentBarRef = componentBarChart.chartRef
const epochLineRef = epochLineChart.chartRef

const keyMetrics: MetricKey[] = [
  { key: 'valid_total_accuracy', label: '综合准确率' },
  { key: 'cwe_macro_f1', label: 'CWE 宏 F1' },
  { key: 'valid_loss', label: '验证损失' }
]

const loraItem = computed(() => scoreItems.value.find((item) => item.scheme === 'lora') || null)

const metricLabelMap: Record<string, string> = {
  valid_total_accuracy: '综合准确率',
  valid_loss: '验证损失',
  cwe_accuracy: 'CWE 准确率',
  cwe_macro_f1: 'CWE 宏平均 F1',
  av_accuracy: 'AV 准确率',
  ac_accuracy: 'AC 准确率',
  pr_accuracy: 'PR 准确率',
  ui_accuracy: 'UI 准确率',
  s_accuracy: 'S 准确率',
  c_accuracy: 'C 准确率',
  i_accuracy: 'I 准确率',
  a_accuracy: 'A 准确率'
}

const metricExplainRows = computed(() => {
  return Object.entries(metricExplanations.value)
    .slice(0, 8)
    .map(([key, description]) => ({
      key,
      label: metricLabelMap[key] || key,
      description
    }))
})

const componentRows = computed<ComponentBarRow[]>(() => {
  const list = loraItem.value?.component_scores || []
  const maxValue = Math.max(0.0001, ...list.map((item) => item.best_valid_total_accuracy || 0))

  return list.map((item) => {
    const score = item.best_valid_total_accuracy || 0
    const percent = Math.max(8, (score / maxValue) * 100)

    return {
      component: item.component,
      title: item.component,
      bestEpoch: item.best_epoch ? String(item.best_epoch) : '-',
      width: `${percent.toFixed(2)}%`,
      rawScore: score,
      score: formatMetric(score)
    }
  })
})

function renderMetricPie() {
  if (!loraItem.value) {
    return
  }

  const validAccuracy = Number(loraItem.value.evaluation.valid_total_accuracy || 0)
  const cweF1 = Number(loraItem.value.evaluation.cwe_macro_f1 || 0)
  const validLoss = Number(loraItem.value.evaluation.valid_loss || 0)
  const lossQuality = Math.max(0, 1 - Math.min(1, validLoss))

  metricPieChart.setOptions({
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      bottom: 0,
      left: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['42%', '72%'],
        center: ['50%', '45%'],
        label: {
          formatter: '{b}: {d}%'
        },
        data: [
          { name: '综合准确率', value: Number((validAccuracy * 100).toFixed(2)) },
          { name: 'CWE 宏 F1', value: Number((cweF1 * 100).toFixed(2)) },
          { name: 'Loss 质量分', value: Number((lossQuality * 100).toFixed(2)) }
        ]
      }
    ]
  })
}

function renderComponentBar() {
  if (!componentRows.value.length) {
    return
  }

  componentBarChart.setOptions({
    grid: {
      left: 18,
      right: 14,
      top: 20,
      bottom: 26,
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'category',
      data: componentRows.value.map((item) => item.title)
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: {
        formatter: (value: number) => value.toFixed(2)
      }
    },
    series: [
      {
        type: 'bar',
        data: componentRows.value.map((item) => item.rawScore),
        barWidth: 22,
        itemStyle: {
          color: '#1a8ad0',
          borderRadius: [10, 10, 0, 0]
        }
      }
    ]
  })
}

function renderEpochLine() {
  if (!loraItem.value) {
    return
  }

  const components = loraItem.value.component_scores || []
  const allEpochs = Array.from(
    new Set(
      components.flatMap((item) => item.epochs.map((epoch) => epoch.epoch))
    )
  ).sort((a, b) => a - b)

  if (!allEpochs.length) {
    return
  }

  epochLineChart.setOptions({
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      top: 0
    },
    grid: {
      left: 18,
      right: 20,
      top: 36,
      bottom: 16,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: allEpochs.map((epoch) => String(epoch))
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: {
        formatter: (value: number) => value.toFixed(2)
      }
    },
    series: components.map((item) => ({
      name: item.component,
      type: 'line',
      smooth: true,
      symbolSize: 6,
      data: allEpochs.map((epoch) => {
        const matched = item.epochs.find((entry) => entry.epoch === epoch)
        return matched?.valid_total_accuracy ?? null
      })
    }))
  })
}

async function renderCharts() {
  await nextTick()
  renderMetricPie()
  renderComponentBar()
  renderEpochLine()
}

async function loadScores() {
  loading.value = true
  errorMessage.value = null

  try {
    const response = await getProfileScores()
    scoreItems.value = response.items
    metricExplanations.value = response.metric_explanations || {}
    await renderCharts()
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
}

onMounted(() => {
  void loadScores()
})

watch(
  loraItem,
  () => {
    void renderCharts()
  },
  { deep: true }
)
</script>

<style scoped>
.score-page {
  display: grid;
  gap: 12px;
}

.score-summary,
.score-visual,
.score-detail {
  padding: 16px;
  display: grid;
  gap: 12px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.panel-head h3 {
  margin: 0;
  color: var(--text-strong);
  font-size: 18px;
}

.panel-tip {
  color: var(--text-muted);
  font-size: 12px;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.metric-item {
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.8);
  display: grid;
  gap: 4px;
}

.metric-item span {
  color: var(--text-muted);
  font-size: 12px;
}

.metric-item strong {
  color: var(--text-strong);
  font-size: 16px;
}

.summary-text {
  margin: 0;
  color: var(--text-main);
  font-size: 13px;
}

.metric-explanation {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.metric-explanation__item {
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.metric-explanation__item strong {
  color: var(--text-strong);
  font-size: 13px;
}

.metric-explanation__item p {
  margin: 6px 0 0;
  color: var(--text-main);
  font-size: 12px;
  line-height: 1.5;
}

.visual-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.visual-card {
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.76);
  padding: 10px;
}

.visual-card--wide {
  grid-column: 1 / -1;
}

.visual-card h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 13px;
}

.chart {
  width: 100%;
  height: 250px;
}

.chart--wide {
  height: 290px;
}

.component-list {
  display: grid;
  gap: 8px;
}

.component-item {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr) 64px;
  gap: 8px;
  align-items: center;
}

.component-item__meta {
  display: grid;
}

.component-item__meta strong {
  color: var(--text-strong);
  font-size: 13px;
}

.component-item__meta span {
  color: var(--text-muted);
  font-size: 11px;
}

.component-item__bar {
  height: 10px;
  border-radius: 999px;
  background: rgba(42, 88, 122, 0.16);
  overflow: hidden;
}

.component-item__bar-value {
  height: 100%;
  background: linear-gradient(90deg, #1572b7, #26a6c8);
  border-radius: 999px;
}

.component-item__score {
  text-align: right;
  color: var(--text-strong);
  font-size: 12px;
}

@media (max-width: 1120px) {
  .visual-grid {
    grid-template-columns: 1fr;
  }

  .metric-explanation {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .metric-grid {
    grid-template-columns: 1fr;
  }

  .component-item {
    grid-template-columns: 1fr;
  }

  .component-item__score {
    text-align: left;
  }
}
</style>
