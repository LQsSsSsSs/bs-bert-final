<template>
  <section class="predict-page">
    <article class="surface-card predict-input">
      <header class="panel-head">
        <h3>漏洞文本预测</h3>
        <el-tag type="info" effect="light">LoRA</el-tag>
      </header>

      <el-form label-position="top" @submit.prevent>
        <el-form-item label="漏洞描述">
          <el-input
            v-model="description"
            type="textarea"
            :rows="9"
            maxlength="4000"
            show-word-limit
            placeholder="输入 CVE 描述或漏洞报告内容"
          />
        </el-form-item>

        <div class="actions">
          <el-button type="primary" :loading="loading" @click="submitPredict">开始分析</el-button>
          <el-button v-if="loading" type="danger" @click="stopPredict">停止</el-button>
          <el-button :disabled="loading" @click="clearResult">清空</el-button>
        </div>
      </el-form>

      <el-alert
        v-if="errorMessage"
        type="error"
        :closable="false"
        show-icon
        :title="errorMessage"
      />
    </article>

    <article class="surface-card predict-result">
      <header class="panel-head">
        <h3>推理结果</h3>
        <el-tag v-if="result" :type="severityTagType(result.severity)">{{ normalizeSeverity(result.severity) }}</el-tag>
      </header>

      <div v-if="!result" class="result-empty">提交文本后展示 CVSS 与 CWE 推理结果。</div>

      <div v-else class="result-body">
        <div class="result-kpi">
          <article class="kpi-box">
            <span>Base Score</span>
            <strong>{{ formatMetric(result.base_score, 2) }}</strong>
          </article>
          <article class="kpi-box">
            <span>Vector</span>
            <strong class="small">{{ result.vector }}</strong>
          </article>
          <article class="kpi-box">
            <span>Model Profile</span>
            <strong class="small">{{ result.model_profile || 'lora' }}</strong>
          </article>
        </div>

        <section class="result-block" v-if="cvssRows.length">
          <header>
            <h4>CVSS 八指标置信度雷达图</h4>
          </header>
          <div ref="radarChartRef" class="radar-chart"></div>
        </section>

        <section class="result-block" v-if="topCweRows.length">
          <header>
            <h4>CWE Top 候选</h4>
          </header>
          <el-table :data="topCweRows" size="small" border>
            <el-table-column prop="id" label="CWE" min-width="180" />
            <el-table-column prop="confidence" label="置信度" width="120" />
          </el-table>
        </section>

        <section class="result-block" v-if="cvssRows.length">
          <header>
            <h4>CVSS 子任务详细说明</h4>
          </header>
          <el-table :data="cvssRows" size="small" border>
            <el-table-column prop="title" label="指标" min-width="180" />
            <el-table-column prop="meaning" label="含义" min-width="320" />
            <el-table-column prop="label" label="预测值" min-width="120" />
            <el-table-column prop="confidence" label="置信度" width="120" />
          </el-table>
        </section>

        <section class="result-block" v-if="cweDetailRows.length">
          <header>
            <h4>最相似 CWE 官方描述</h4>
          </header>

          <div class="cwe-grid">
            <article class="cwe-card" v-for="row in cweDetailRows" :key="row.id">
              <div class="cwe-card__head">
                <strong>{{ row.id }}</strong>
                <el-tag type="warning" effect="light">{{ row.confidence }}</el-tag>
              </div>

              <h5>{{ row.title || '未返回官方标题' }}</h5>
              <p>{{ row.description || '当前候选未返回官方描述，建议在后端补齐 CWE 元数据。' }}</p>

              <a v-if="row.url" :href="row.url" target="_blank" rel="noreferrer">{{ row.url }}</a>
            </article>
          </div>
        </section>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { predict, stopPrediction, type PredictionResponse } from '../../api/cvss'
import { formatMetric, normalizeSeverity, severityTagType, toPercent } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'

type CvssRow = {
  metric: string
  title: string
  meaning: string
  label: string
  rawConfidence: number
  confidence: string
}

type CweRow = {
  id: string
  confidence: string
  raw: number
}

type CweDetailRow = {
  id: string
  confidence: string
  title: string | null
  description: string | null
  url: string | null
}

type CvssMetricDefinition = {
  title: string
  meaning: string
}

const cvssMetricOrder = [
  'cvssV3_attackVector',
  'cvssV3_attackComplexity',
  'cvssV3_privilegesRequired',
  'cvssV3_userInteraction',
  'cvssV3_scope',
  'cvssV3_confidentialityImpact',
  'cvssV3_integrityImpact',
  'cvssV3_availabilityImpact'
] as const

const cvssMetricDefinitionMap: Record<string, CvssMetricDefinition> = {
  cvssV3_attackVector: {
    title: 'AV 攻击向量',
    meaning: '漏洞可被触达的位置，网络可达通常风险更高。'
  },
  cvssV3_attackComplexity: {
    title: 'AC 攻击复杂度',
    meaning: '利用漏洞所需前置条件复杂度，越低越容易被利用。'
  },
  cvssV3_privilegesRequired: {
    title: 'PR 所需权限',
    meaning: '攻击前是否需要高权限，权限越低通常风险越高。'
  },
  cvssV3_userInteraction: {
    title: 'UI 用户交互',
    meaning: '攻击是否依赖用户配合，无需交互一般风险更高。'
  },
  cvssV3_scope: {
    title: 'S 作用域',
    meaning: '漏洞影响是否跨越原有安全边界。'
  },
  cvssV3_confidentialityImpact: {
    title: 'C 机密性影响',
    meaning: '漏洞对信息保密性的影响程度。'
  },
  cvssV3_integrityImpact: {
    title: 'I 完整性影响',
    meaning: '漏洞对数据篡改风险的影响程度。'
  },
  cvssV3_availabilityImpact: {
    title: 'A 可用性影响',
    meaning: '漏洞对服务可用性和中断风险的影响程度。'
  }
}

const description = shallowRef('')
const loading = shallowRef(false)
const errorMessage = shallowRef<string | null>(null)
const result = ref<PredictionResponse | null>(null)
const activeAnalysisId = shallowRef('')
let pendingController: AbortController | null = null

const radarChart = useEChart()
const radarChartRef = radarChart.chartRef

const cvssRows = computed<CvssRow[]>(() => {
  const raw = result.value?.details || {}

  return cvssMetricOrder
    .map((metric) => {
      const payload = raw[metric]
      const def = cvssMetricDefinitionMap[metric]

    const detail = typeof payload === 'object' && payload !== null
      ? payload as Record<string, unknown>
      : {}

    const label = typeof detail.label === 'string' ? detail.label : '-'
      const rawConfidence = typeof detail.confidence === 'number' ? detail.confidence : 0
      const confidence = typeof detail.confidence === 'number' ? toPercent(detail.confidence, 1) : 'N/A'

      return {
        metric,
        title: def?.title || metric,
        meaning: def?.meaning || '无补充说明。',
        label,
        rawConfidence,
        confidence
      }
    })
    .filter((row) => row.label !== '-' || row.rawConfidence > 0)
})

const topCweRows = computed<CweRow[]>(() => {
  const list = result.value?.cwe_top3 || []
  return list
    .map((item) => ({
      id: item.label,
      confidence: toPercent(item.confidence, 1),
      raw: item.confidence
    }))
    .sort((a, b) => b.raw - a.raw)
})

const cweDetailRows = computed<CweDetailRow[]>(() => {
  const topList = result.value?.cwe_top3 || []
  const top1 = result.value?.cwe || null

  return topList.map((item) => {
    const info = item.info || (top1?.label === item.label ? top1.info : null)
    return {
      id: item.label,
      confidence: toPercent(item.confidence, 1),
      title: info?.zh_title || info?.title || null,
      description: info?.description || null,
      url: info?.url || null
    }
  })
})

function renderRadarChart() {
  if (!cvssRows.value.length) {
    return
  }

  radarChart.setOptions({
    tooltip: {
      trigger: 'item'
    },
    radar: {
      radius: '62%',
      indicator: cvssRows.value.map((row) => ({
        name: row.title,
        max: 100
      })),
      splitNumber: 4,
      splitLine: {
        lineStyle: {
          color: 'rgba(33, 94, 131, 0.2)'
        }
      },
      splitArea: {
        areaStyle: {
          color: ['rgba(12, 117, 168, 0.04)', 'rgba(12, 117, 168, 0.09)']
        }
      }
    },
    series: [
      {
        type: 'radar',
        areaStyle: {
          color: 'rgba(24, 136, 210, 0.24)'
        },
        lineStyle: {
          color: '#1a8ad0',
          width: 2
        },
        data: [
          {
            value: cvssRows.value.map((row) => Number((row.rawConfidence * 100).toFixed(2))),
            name: '置信度'
          }
        ]
      }
    ]
  })
}

async function refreshCharts() {
  await nextTick()
  renderRadarChart()
}

function buildAnalysisId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `analysis-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function clearResult() {
  description.value = ''
  result.value = null
  errorMessage.value = null
}

async function submitPredict() {
  if (!description.value.trim()) {
    errorMessage.value = '请先输入漏洞描述。'
    return
  }

  loading.value = true
  errorMessage.value = null

  pendingController?.abort()
  pendingController = new AbortController()
  activeAnalysisId.value = buildAnalysisId()

  try {
    result.value = await predict(
      {
        description: description.value,
        training_method: 'lora',
        analysis_id: activeAnalysisId.value
      },
      {
        signal: pendingController.signal
      }
    )
    await refreshCharts()
  } catch (error: unknown) {
    if (error instanceof Error && (error as { name?: string }).name === 'CanceledError') {
      errorMessage.value = '分析已停止。'
    } else if (typeof error === 'object' && error && 'response' in error) {
      const response = (error as { response?: { data?: { detail?: string } } }).response
      errorMessage.value = response?.data?.detail || '请求失败。'
    } else {
      errorMessage.value = error instanceof Error ? error.message : '请求失败。'
    }
  } finally {
    loading.value = false
    pendingController = null
    activeAnalysisId.value = ''
  }
}

async function stopPredict() {
  if (!pendingController) {
    return
  }

  const pendingId = activeAnalysisId.value
  if (pendingId) {
    try {
      await stopPrediction(pendingId)
    } catch {
      // The backend might have already completed the request.
    }
  }

  pendingController.abort()
}

watch(
  cvssRows,
  () => {
    void refreshCharts()
  },
  { deep: true }
)
</script>

<style scoped>
.predict-page {
  display: grid;
  grid-template-columns: 1.02fr 1.28fr;
  gap: 12px;
}

.predict-input,
.predict-result {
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

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.result-empty {
  border: 1px dashed var(--line-soft);
  border-radius: 12px;
  padding: 22px;
  color: var(--text-muted);
}

.result-body {
  display: grid;
  gap: 12px;
}

.result-kpi {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.kpi-box {
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.8);
  padding: 10px 12px;
  display: grid;
  gap: 4px;
}

.kpi-box span {
  color: var(--text-muted);
  font-size: 12px;
}

.kpi-box strong {
  color: var(--text-strong);
  font-size: 20px;
  line-height: 1.1;
}

.kpi-box strong.small {
  font-size: 12px;
  line-height: 1.5;
}

.result-block {
  display: grid;
  gap: 8px;
}

.result-block h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 14px;
}

.radar-chart {
  width: 100%;
  height: 320px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.8);
}

.cwe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.cwe-card {
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.8);
  padding: 10px;
  display: grid;
  gap: 8px;
}

.cwe-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.cwe-card strong {
  color: var(--text-strong);
  font-size: 13px;
}

.cwe-card h5 {
  margin: 0;
  color: var(--text-strong);
  font-size: 13px;
}

.cwe-card p {
  margin: 0;
  color: var(--text-main);
  font-size: 12px;
  line-height: 1.5;
}

.cwe-card a {
  color: #1a74b4;
  font-size: 12px;
  text-decoration: none;
  word-break: break-all;
}

.cwe-card a:hover {
  text-decoration: underline;
}

@media (max-width: 1100px) {
  .predict-page {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .result-kpi {
    grid-template-columns: 1fr;
  }

  .cwe-grid {
    grid-template-columns: 1fr;
  }
}
</style>
