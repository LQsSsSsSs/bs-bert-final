<template>
  <section class="predict-page">
    <article class="surface-card hero-panel">
      <div>
        <p class="hero-panel__eyebrow">Inference Workspace</p>
        <h2>漏洞描述智能推理</h2>
        <p>输入漏洞文本后，系统将输出 CVSS 向量、严重度、8 个指标解释及最相似 CWE 官方信息。</p>
      </div>

      <div class="hero-panel__status">
        <span>运行模式</span>
        <strong>LoRA 双基座</strong>
      </div>
    </article>

    <article class="surface-card input-panel">
      <header class="panel-head">
        <h3>漏洞描述输入</h3>
        <el-tag type="info" effect="light">必填</el-tag>
      </header>

      <el-form label-position="top" @submit.prevent>
        <el-form-item label="漏洞描述文本">
          <el-input
            v-model="description"
            type="textarea"
            :rows="6"
            maxlength="4000"
            show-word-limit
            placeholder="输入 CVE 描述、漏洞复现信息或审计结论（最多 4000 字）"
          />
        </el-form-item>

        <section class="format-suggest">
          <header class="format-suggest__head">
            <h4>文本格式建议</h4>
            <el-button text type="primary" @click="applyExampleTemplate">使用示例模板</el-button>
          </header>

          <div class="format-suggest__chips">
            <span class="chip">漏洞位置</span>
            <span class="chip">触发条件</span>
            <span class="chip">影响范围</span>
            <span class="chip">可利用方式</span>
          </div>

          <p class="format-suggest__hint">
            建议控制在 80 - 800 字，支持更完整的漏洞上下文
          </p>
        </section>

        <div class="actions">
          <el-button type="primary" :loading="loading" @click="submitPredict">{{ submitButtonText }}</el-button>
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

    <article class="surface-card result-panel">
      <header class="panel-head">
        <h3>分析结果</h3>
        <el-tag v-if="result" :type="severityTagType(result.severity)">{{ normalizeSeverity(result.severity) }}</el-tag>
      </header>

      <div v-if="!result" class="result-empty">
        <strong>暂无推理结果</strong>
        <p>提交漏洞描述后，将在此区域展示完整分析结果。</p>
      </div>

      <div v-else class="result-layout">
        <section class="surface-block summary-block">
          <div class="summary-kpi-grid">
            <article class="summary-kpi">
              <span>Base Score</span>
              <strong>{{ formatMetric(result.base_score, 2) }}</strong>
            </article>
            <article class="summary-kpi">
              <span>严重度</span>
              <strong>{{ normalizeSeverity(result.severity) }}</strong>
            </article>
            <article class="summary-kpi">
              <span>Top CWE</span>
              <strong>{{ primaryCwe?.id || 'N/A' }}</strong>
            </article>
            <article class="summary-kpi">
              <span>模型档案</span>
              <strong>{{ result.model_profile || 'lora' }}</strong>
            </article>
          </div>

          <div class="vector-box">
            <span>CVSS Vector</span>
            <strong>{{ result.vector }}</strong>
          </div>

          <p class="summary-text">{{ resultSummary }}</p>

          <div v-if="analysisSignals.length" class="analysis-grid">
            <article v-for="signal in analysisSignals" :key="signal.label" class="analysis-item">
              <span>{{ signal.label }}</span>
              <strong>{{ signal.value }}</strong>
              <p>{{ signal.hint }}</p>
            </article>
          </div>
        </section>

        <section class="surface-block visual-block" v-if="cvssRows.length">
          <article class="visual-card">
            <header>
              <h4>CVSS 8 指标置信度雷达图</h4>
            </header>
            <div ref="radarChartRef" class="chart"></div>
          </article>

          <article class="visual-card" v-if="topCweCandidates.length">
            <header>
              <h4>CWE 候选置信度柱状图</h4>
            </header>
            <div ref="cweBarChartRef" class="chart"></div>
          </article>
        </section>

        <section class="surface-block table-block" v-if="cvssRows.length">
          <header class="section-head">
            <h4>CVSS 指标明细</h4>
          </header>
          <el-table :data="cvssRows" size="small" border>
            <el-table-column prop="title" label="指标" min-width="180" />
            <el-table-column prop="meaning" label="含义" min-width="320" />
            <el-table-column prop="label" label="预测值" min-width="130" />
            <el-table-column prop="confidence" label="置信度" width="120" />
          </el-table>
        </section>

        <section class="surface-block cwe-block" v-if="topCweCandidates.length">
          <header class="section-head">
            <h4>CWE 官方信息与候选对比</h4>
          </header>

          <div class="cwe-grid">
            <article class="cwe-card" v-for="item in topCweCandidates" :key="item.id">
              <div class="cwe-card__head">
                <strong>{{ item.id }}</strong>
                <el-tag :type="item.isPrimary ? 'danger' : 'warning'" effect="light">{{ item.confidence }}</el-tag>
              </div>

              <h5>{{ item.title || '未返回官方标题' }}</h5>
              <p>{{ item.description || '当前候选未返回官方描述。' }}</p>

              <a v-if="item.url" :href="item.url" target="_blank" rel="noreferrer">{{ item.url }}</a>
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

type CvssMetricDefinition = {
  title: string
  meaning: string
}

type CvssRow = {
  key: string
  title: string
  meaning: string
  label: string
  confidenceRaw: number
  confidence: string
}

type CweCandidateRow = {
  id: string
  confidenceRaw: number
  confidence: string
  title: string | null
  description: string | null
  url: string | null
  isPrimary: boolean
}

type AnalysisSignal = {
  label: string
  value: string
  hint: string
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
    meaning: '攻击前所需权限等级，权限越低风险通常越高。'
  },
  cvssV3_userInteraction: {
    title: 'UI 用户交互',
    meaning: '是否需要用户参与利用，无需交互通常更危险。'
  },
  cvssV3_scope: {
    title: 'S 作用域',
    meaning: '漏洞影响是否跨越原有安全边界。'
  },
  cvssV3_confidentialityImpact: {
    title: 'C 机密性影响',
    meaning: '漏洞对数据保密性的影响程度。'
  },
  cvssV3_integrityImpact: {
    title: 'I 完整性影响',
    meaning: '漏洞对数据完整性与篡改风险的影响程度。'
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
const cweBarChart = useEChart()
const radarChartRef = radarChart.chartRef
const cweBarChartRef = cweBarChart.chartRef

const submitButtonText = computed(() => (loading.value ? '分析中...' : '开始分析'))

const cvssRows = computed<CvssRow[]>(() => {
  const details = result.value?.details || {}

  return cvssMetricOrder
    .map((metricKey) => {
      const payload = details[metricKey]
      const def = cvssMetricDefinitionMap[metricKey]
      const detail = typeof payload === 'object' && payload !== null ? payload as Record<string, unknown> : {}
      const label = typeof detail.label === 'string' ? detail.label : '-'
      const confidenceRaw = typeof detail.confidence === 'number' ? detail.confidence : 0

      return {
        key: metricKey,
        title: def?.title || metricKey,
        meaning: def?.meaning || '无说明。',
        label,
        confidenceRaw,
        confidence: typeof detail.confidence === 'number' ? toPercent(detail.confidence, 1) : 'N/A'
      }
    })
    .filter((item) => item.label !== '-' || item.confidenceRaw > 0)
})

const topCweCandidates = computed<CweCandidateRow[]>(() => {
  const map = new Map<string, CweCandidateRow>()
  const topPrimary = result.value?.cwe || null

  if (topPrimary?.label) {
    map.set(topPrimary.label, {
      id: topPrimary.label,
      confidenceRaw: Number(topPrimary.confidence || 0),
      confidence: toPercent(topPrimary.confidence, 1),
      title: topPrimary.info?.zh_title || topPrimary.info?.title || null,
      description: topPrimary.info?.description || null,
      url: topPrimary.info?.url || null,
      isPrimary: true
    })
  }

  for (const item of result.value?.cwe_top3 || []) {
    const existing = map.get(item.label)
    if (existing) {
      existing.confidenceRaw = Math.max(existing.confidenceRaw, Number(item.confidence || 0))
      existing.confidence = toPercent(existing.confidenceRaw, 1)
      if (!existing.title) {
        existing.title = item.info?.zh_title || item.info?.title || null
      }
      if (!existing.description) {
        existing.description = item.info?.description || null
      }
      if (!existing.url) {
        existing.url = item.info?.url || null
      }
      continue
    }

    map.set(item.label, {
      id: item.label,
      confidenceRaw: Number(item.confidence || 0),
      confidence: toPercent(item.confidence, 1),
      title: item.info?.zh_title || item.info?.title || null,
      description: item.info?.description || null,
      url: item.info?.url || null,
      isPrimary: false
    })
  }

  return [...map.values()].sort((a, b) => b.confidenceRaw - a.confidenceRaw)
})

const primaryCwe = computed(() => topCweCandidates.value.find((item) => item.isPrimary) || topCweCandidates.value[0] || null)

const resultSummary = computed(() => {
  if (!result.value) {
    return ''
  }
  const severity = normalizeSeverity(result.value.severity)
  const cwe = primaryCwe.value?.id || 'UNKNOWN'
  return `当前漏洞样本被判定为 ${severity} 风险等级，最相似 CWE 为 ${cwe}，建议结合 CVSS 子指标做进一步处置。`
})

const analysisSignals = computed<AnalysisSignal[]>(() => {
  const debug = result.value?.cwe_debug
  if (!debug || typeof debug !== 'object') {
    return []
  }

  const debugMap = debug as Record<string, unknown>
  const quality = typeof debugMap.text_quality === 'object' && debugMap.text_quality !== null
    ? debugMap.text_quality as Record<string, unknown>
    : {}
  const candidateInfo = typeof debugMap.candidates === 'object' && debugMap.candidates !== null
    ? debugMap.candidates as Record<string, unknown>
    : {}
  const reasons = Array.isArray(debugMap.low_text_quality_reasons)
    ? debugMap.low_text_quality_reasons.map((item) => String(item)).filter(Boolean)
    : []

  return [
    {
      label: '分析模式',
      value: String(debugMap.analysis_mode || 'profile-single'),
      hint: '直接读取训练产物进行推理'
    },
    {
      label: '接受分数',
      value: formatMetric(typeof debugMap.acceptance_score === 'number' ? debugMap.acceptance_score : null, 3),
      hint: '融合置信度、边际、检索和支持度'
    },
    {
      label: '文本长度',
      value: `${Math.round(Number(quality.text_length || 0))} 字符`,
      hint: '输入描述的原始长度'
    },
    {
      label: '词元数量',
      value: `${Math.round(Number(quality.token_count || 0))} 个`,
      hint: '参与语义判断的有效词元'
    },
    {
      label: '字母占比',
      value: toPercent(Number(quality.alpha_ratio || 0), 1),
      hint: '用于判断文本是否足够像自然语言'
    },
    {
      label: '候选数',
      value: `${Math.round(Number(candidateInfo.candidate_count || 0))} 个`,
      hint: '融合前的 CWE 候选规模'
    },
    {
      label: '质量提醒',
      value: reasons.length ? reasons.join(' / ') : '无',
      hint: '过短、噪声过高时会降低可信度'
    }
  ]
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
      radius: '66%',
      indicator: cvssRows.value.map((row) => ({ name: row.title, max: 100 })),
      splitNumber: 4,
      splitLine: {
        lineStyle: {
          color: 'rgba(41, 100, 131, 0.24)'
        }
      },
      splitArea: {
        areaStyle: {
          color: ['rgba(31, 124, 177, 0.04)', 'rgba(31, 124, 177, 0.09)']
        }
      }
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: cvssRows.value.map((row) => Number((row.confidenceRaw * 100).toFixed(2))),
            name: '置信度'
          }
        ],
        lineStyle: {
          width: 2,
          color: '#1f80c1'
        },
        areaStyle: {
          color: 'rgba(31, 124, 177, 0.26)'
        },
        symbolSize: 6
      }
    ]
  })
}

function renderCweBarChart() {
  if (!topCweCandidates.value.length) {
    return
  }

  const rows = topCweCandidates.value.slice(0, 8)

  cweBarChart.setOptions({
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: 18,
      right: 18,
      top: 24,
      bottom: 16,
      containLabel: true
    },
    xAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: {
        formatter: (value: number) => `${(value * 100).toFixed(0)}%`
      }
    },
    yAxis: {
      type: 'category',
      data: rows.map((item) => item.id)
    },
    series: [
      {
        type: 'bar',
        data: rows.map((item) => item.confidenceRaw),
        barWidth: 16,
        itemStyle: {
          borderRadius: [0, 999, 999, 0],
          color: '#2f9ed3'
        },
        label: {
          show: true,
          position: 'right',
          formatter: (params: any) => `${(Number(params?.value || 0) * 100).toFixed(1)}%`
        }
      }
    ]
  })
}

async function refreshCharts() {
  await nextTick()
  renderRadarChart()
  renderCweBarChart()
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

function applyExampleTemplate() {
  description.value = [
    '漏洞位置: 文件上传接口 /api/admin/upload',
    '触发条件: 未授权用户可构造恶意文件名参数，后端缺少路径规范化校验。',
    '影响范围: 可能造成任意文件覆盖并触发远程命令执行。',
    '可利用方式: 通过 ../ 绕过目录限制后写入脚本文件。'
  ].join('\n')
}

async function submitPredict() {
  if (!description.value.trim()) {
    errorMessage.value = '请先输入漏洞描述。'
    return
  }

  if (description.value.length > 500) {
    errorMessage.value = '漏洞描述最多输入 500 字。'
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
      // The backend may already have finished this request.
    }
  }

  pendingController.abort()
}

watch(
  [cvssRows, topCweCandidates],
  () => {
    void refreshCharts()
  },
  { deep: true }
)
</script>

<style scoped>
.predict-page {
  display: grid;
  gap: 14px;
}

.hero-panel {
  padding: 18px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  border: 1px solid var(--line-soft);
  background:
    radial-gradient(circle at 12% 0%, rgba(36, 137, 196, 0.16), transparent 62%),
    rgba(255, 255, 255, 0.84);
}

.hero-panel__eyebrow {
  margin: 0 0 6px;
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-panel h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(20px, 3.1vw, 28px);
}

.hero-panel p {
  margin: 8px 0 0;
  color: var(--text-main);
  font-size: 13px;
  line-height: 1.6;
  max-width: 76ch;
}

.hero-panel__status {
  display: grid;
  align-content: start;
  justify-items: end;
  gap: 6px;
}

.hero-panel__status span {
  color: var(--text-muted);
  font-size: 11px;
}

.hero-panel__status strong {
  border-radius: 999px;
  padding: 4px 10px;
  color: #1b6996;
  background: rgba(47, 158, 211, 0.15);
  font-size: 12px;
}

.input-panel,
.result-panel {
  padding: 18px;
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

.format-suggest {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
}

.format-suggest__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.format-suggest__head h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 14px;
}

.format-suggest__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  border-radius: 999px;
  border: 1px solid rgba(72, 126, 158, 0.35);
  background: rgba(47, 158, 211, 0.12);
  color: #1b6996;
  padding: 4px 10px;
  font-size: 12px;
}

.format-suggest__hint {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.result-empty {
  border: 1px dashed var(--line-soft);
  border-radius: 12px;
  padding: 22px;
  background: rgba(255, 255, 255, 0.68);
}

.result-empty strong {
  display: block;
  color: var(--text-strong);
  font-size: 14px;
}

.result-empty p {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 12px;
}

.result-layout {
  display: grid;
  gap: 12px;
}

.surface-block {
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.72);
  padding: 12px;
}

.summary-block {
  display: grid;
  gap: 10px;
}

.summary-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.summary-kpi {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.84);
  padding: 10px;
  display: grid;
  gap: 4px;
}

.summary-kpi span {
  color: var(--text-muted);
  font-size: 12px;
}

.summary-kpi strong {
  color: var(--text-strong);
  font-size: 15px;
  line-height: 1.4;
  word-break: break-word;
}

.vector-box {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(18, 97, 145, 0.08);
  padding: 10px;
  display: grid;
  gap: 4px;
}

.vector-box span {
  color: var(--text-muted);
  font-size: 12px;
}

.vector-box strong {
  color: var(--text-strong);
  font-size: 13px;
  line-height: 1.5;
  word-break: break-all;
}

.summary-text {
  margin: 0;
  color: var(--text-main);
  font-size: 13px;
  line-height: 1.6;
}

.analysis-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.analysis-item {
  display: grid;
  gap: 4px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.84);
}

.analysis-item span {
  color: var(--text-muted);
  font-size: 12px;
}

.analysis-item strong {
  color: var(--text-strong);
  font-size: 13px;
  line-height: 1.4;
  word-break: break-word;
}

.analysis-item p {
  margin: 0;
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.5;
}

.visual-block {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.visual-card {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.78);
  padding: 10px;
  display: grid;
  gap: 8px;
}

.visual-card h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 13px;
}

.chart {
  width: 100%;
  height: 290px;
}

.section-head h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 14px;
}

.cwe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.cwe-card {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.82);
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
  line-height: 1.55;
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

@media (max-width: 1080px) {
  .summary-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }


  .analysis-grid {
    grid-template-columns: 1fr;
  }
  .visual-block {
    grid-template-columns: 1fr;
  }

  .cwe-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .hero-panel {
    flex-direction: column;
  }

  .hero-panel__status {
    justify-items: start;
  }

  .format-suggest__head {
    flex-direction: column;
    align-items: flex-start;
  }

  .summary-kpi-grid {
    grid-template-columns: 1fr;
  }

  .cwe-grid {
    grid-template-columns: 1fr;
  }
}
</style>
