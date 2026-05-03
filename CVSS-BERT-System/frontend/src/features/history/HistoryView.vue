<template>
  <section class="history-page">
    <article class="surface-card history-summary">
      <header class="panel-head">
        <h3>历史统计</h3>
        <div class="toolbar">
          <el-input-number v-model="pageSize" :min="5" :max="200" :step="5" size="small" @change="onPageSizeInputChange" />
          <el-button size="small" :loading="loading" @click="loadHistory">刷新</el-button>
        </div>
      </header>

      <el-alert
        v-if="errorMessage"
        type="error"
        :closable="false"
        show-icon
        :title="errorMessage"
      />

      <div v-else class="severity-grid">
        <article v-for="item in severityStats" :key="item.level" class="severity-item">
          <div class="severity-item__meta">
            <el-tag :type="severityTagType(item.level)">{{ item.level }}</el-tag>
            <span>{{ item.count }} 条</span>
          </div>
          <div class="severity-item__bar">
            <div class="severity-item__value" :style="{ width: item.percent }"></div>
          </div>
          <strong>{{ item.percent }}</strong>
        </article>
      </div>

      <div class="visual-grid" v-if="rows.length">
        <article class="visual-card">
          <h4>严重度占比饼图</h4>
          <div ref="severityPieRef" class="chart"></div>
        </article>

        <article class="visual-card">
          <h4>严重度时间趋势</h4>
          <div ref="severityTrendRef" class="chart"></div>
        </article>

        <article class="visual-card visual-card--wide">
          <h4>Top 漏洞类型分布</h4>
          <div ref="cweTopRef" class="chart chart--wide"></div>
        </article>
      </div>
    </article>

    <article class="surface-card history-table-card">
      <header class="panel-head">
        <h3>历史明细</h3>
        <span class="panel-tip">默认展示核心字段，点击查看可见审计字段</span>
      </header>

      <el-table :data="rows" border stripe size="small" table-layout="fixed">
        <el-table-column prop="query_time" label="时间" width="180">
          <template #default="scope">{{ formatDateTime(scope.row.query_time) }}</template>
        </el-table-column>
        <el-table-column prop="severity_level" label="严重度" width="110">
          <template #default="scope">
            <el-tag :type="severityTagType(scope.row.severity_level)">{{ normalizeSeverity(scope.row.severity_level) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="predicted_vuln_type" label="CWE标签" min-width="160" />
        <el-table-column prop="cwe_title" label="CWE名称" min-width="260" />
        <el-table-column prop="source_ip" label="来源" width="140" />
        <el-table-column prop="input_description" label="输入文本" min-width="420" show-overflow-tooltip />
        <el-table-column label="详情" width="90" fixed="right">
          <template #default="scope">
            <el-button size="small" text @click="openDetail(scope.row.id)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-row">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[10, 20, 30, 50, 100, 200]"
          :total="total"
          @change="loadHistory"
        />
      </div>

      <el-drawer
        v-model="detailVisible"
        title="历史记录详情"
        :size="520"
        destroy-on-close
        append-to-body
        class="history-detail-drawer"
      >
        <div class="detail-scroll-panel">
          <el-skeleton v-if="detailLoading" :rows="10" animated />
          <el-alert
            v-else-if="detailErrorMessage"
            type="error"
            :closable="false"
            show-icon
            :title="detailErrorMessage"
          />
          <el-descriptions v-else-if="detailRow" :column="1" border size="small">
            <el-descriptions-item label="时间">{{ formatDateTime(detailRow.query_time) }}</el-descriptions-item>
            <el-descriptions-item label="严重度">{{ normalizeSeverity(detailRow.severity_level) }}</el-descriptions-item>
            <el-descriptions-item label="CWE标签">{{ detailRow.predicted_vuln_type || '-' }}</el-descriptions-item>
            <el-descriptions-item label="CWE名称">{{ detailRow.cwe_title || '-' }}</el-descriptions-item>
            <el-descriptions-item label="分析模式">{{ detailRow.analysis_mode || '-' }}</el-descriptions-item>
            <el-descriptions-item label="训练方案">{{ detailRow.training_method || '-' }}</el-descriptions-item>
            <el-descriptions-item label="模型名称">{{ detailRow.model_name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="模型版本">{{ detailRow.model_version || '-' }}</el-descriptions-item>
            <el-descriptions-item label="模型配置">{{ detailRow.model_profile || '-' }}</el-descriptions-item>
            <el-descriptions-item label="CWE 描述">{{ detailRow.cwe_description || '-' }}</el-descriptions-item>
            <el-descriptions-item label="CWE 参考链接">{{ detailRow.cwe_url || '-' }}</el-descriptions-item>
            <el-descriptions-item label="来源 IP">{{ detailRow.source_ip }}</el-descriptions-item>
            <el-descriptions-item label="输入描述">{{ detailRow.input_description }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </el-drawer>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { getHistoryDetail, getHistoryPage, type HistoryDetailRow, type HistorySummaryRow } from '../../api/cvss'
import { formatDateTime, normalizeSeverity, severityTagType } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'

type SeverityRow = {
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN'
  count: number
  percent: string
}

const page = shallowRef(1)
const pageSize = shallowRef(30)
const total = shallowRef(0)
const loading = shallowRef(false)
const errorMessage = shallowRef<string | null>(null)
const rows = ref<HistorySummaryRow[]>([])
const detailVisible = shallowRef(false)
const detailLoading = shallowRef(false)
const detailRow = shallowRef<HistoryDetailRow | null>(null)
const detailErrorMessage = shallowRef<string | null>(null)

const severityPieChart = useEChart()
const severityTrendChart = useEChart()
const cweTopChart = useEChart()

const severityPieRef = severityPieChart.chartRef
const severityTrendRef = severityTrendChart.chartRef
const cweTopRef = cweTopChart.chartRef

const severityStats = computed<SeverityRow[]>(() => {
  const total = rows.value.length
  const levels: SeverityRow['level'][] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN']

  const countMap = rows.value.reduce<Record<SeverityRow['level'], number>>(
    (accumulator, row) => {
      const level = normalizeSeverity(row.severity_level)
      accumulator[level] += 1
      return accumulator
    },
    {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
      UNKNOWN: 0
    }
  )

  return levels
    .map((level) => {
      const count = countMap[level]
      const percentNum = total > 0 ? (count / total) * 100 : 0
      return {
        level,
        count,
        percent: `${percentNum.toFixed(1)}%`
      }
    })
    .filter((row) => row.count > 0 || total === 0)
})

const trendRows = computed(() => {
  return [...rows.value]
    .sort((a, b) => new Date(a.query_time).getTime() - new Date(b.query_time).getTime())
    .slice(-40)
})

const topCweRows = computed(() => {
  const countMap = new Map<string, number>()

  for (const row of rows.value) {
    const key = row.predicted_vuln_type || 'UNKNOWN'
    countMap.set(key, (countMap.get(key) || 0) + 1)
  }

  return [...countMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
})

function severityToScore(level: string | null | undefined) {
  const normalized = normalizeSeverity(level)
  if (normalized === 'CRITICAL') {
    return 4
  }
  if (normalized === 'HIGH') {
    return 3
  }
  if (normalized === 'MEDIUM') {
    return 2
  }
  if (normalized === 'LOW') {
    return 1
  }
  return 0
}

function renderSeverityPie() {
  if (!severityStats.value.length) {
    return
  }

  severityPieChart.setOptions({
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
        radius: ['38%', '68%'],
        center: ['50%', '45%'],
        data: severityStats.value.map((item) => ({
          name: item.level,
          value: item.count
        }))
      }
    ]
  })
}

function renderSeverityTrend() {
  if (!trendRows.value.length) {
    return
  }

  severityTrendChart.setOptions({
    tooltip: {
      trigger: 'axis'
    },
    grid: {
      left: 18,
      right: 16,
      top: 24,
      bottom: 22,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: trendRows.value.map((row) => formatDateTime(row.query_time).slice(11, 16))
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 4,
      axisLabel: {
        formatter: (value: number) => value.toString()
      }
    },
    series: [
      {
        type: 'line',
        smooth: true,
        symbolSize: 7,
        lineStyle: {
          width: 3,
          color: '#1c86cc'
        },
        areaStyle: {
          color: 'rgba(28, 134, 204, 0.18)'
        },
        data: trendRows.value.map((row) => severityToScore(row.severity_level))
      }
    ]
  })
}

function renderTopCweBar() {
  if (!topCweRows.value.length) {
    return
  }

  cweTopChart.setOptions({
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: 22,
      right: 18,
      top: 18,
      bottom: 10,
      containLabel: true
    },
    xAxis: {
      type: 'value'
    },
    yAxis: {
      type: 'category',
      data: topCweRows.value.map((item) => item.name)
    },
    series: [
      {
        type: 'bar',
        data: topCweRows.value.map((item) => item.count),
        barWidth: 16,
        itemStyle: {
          color: '#2096d6',
          borderRadius: [0, 999, 999, 0]
        },
        label: {
          show: true,
          position: 'right'
        }
      }
    ]
  })
}

async function renderCharts() {
  await nextTick()
  renderSeverityPie()
  renderSeverityTrend()
  renderTopCweBar()
}

async function loadHistory() {
  loading.value = true
  errorMessage.value = null

  try {
    const payload = await getHistoryPage(page.value, pageSize.value)
    rows.value = payload.items
    total.value = payload.total
    await renderCharts()
  } catch (error: unknown) {
    if (typeof error === 'object' && error && 'response' in error) {
      const response = (error as { response?: { data?: { detail?: string } } }).response
      errorMessage.value = response?.data?.detail || '读取历史失败。'
    } else {
      errorMessage.value = error instanceof Error ? error.message : '读取历史失败。'
    }
  } finally {
    loading.value = false
  }
}

function onPageSizeInputChange() {
  page.value = 1
  void loadHistory()
}

async function openDetail(logId: number) {
  detailVisible.value = true
  detailLoading.value = true
  detailRow.value = null
  detailErrorMessage.value = null

  try {
    detailRow.value = await getHistoryDetail(logId)
  } catch (error: unknown) {
    if (typeof error === 'object' && error && 'response' in error) {
      const response = (error as { response?: { data?: { detail?: string } } }).response
      detailErrorMessage.value = response?.data?.detail || '读取详情失败。'
    } else {
      detailErrorMessage.value = error instanceof Error ? error.message : '读取详情失败。'
    }
  } finally {
    detailLoading.value = false
  }
}

onMounted(() => {
  void loadHistory()
})

watch(
  rows,
  () => {
    void renderCharts()
  },
  { deep: true }
)
</script>

<style scoped>
.history-page {
  display: grid;
  gap: 12px;
}

.history-summary,
.history-table-card {
  display: grid;
  gap: 12px;
  padding: 16px;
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

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.severity-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.severity-item {
  display: grid;
  gap: 6px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
}

.severity-item__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.severity-item__meta span {
  color: var(--text-muted);
  font-size: 12px;
}

.severity-item__bar {
  position: relative;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(40, 86, 117, 0.16);
}

.severity-item__value {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(90deg, #1278c0, #2fb5cb);
}

.severity-item strong {
  color: var(--text-strong);
  font-size: 12px;
}

.visual-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.visual-card {
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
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
  height: 300px;
}

.pagination-row {
  display: flex;
  justify-content: flex-end;
}

.detail-scroll-panel {
  height: calc(100vh - 92px);
  overflow-y: auto;
  padding-right: 4px;
}

:deep(.history-detail-drawer .el-drawer__body) {
  padding: 12px 16px 16px;
  overflow: hidden;
}

@media (max-width: 1100px) {
  .severity-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .visual-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .panel-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .severity-grid {
    grid-template-columns: 1fr;
  }
}
</style>
