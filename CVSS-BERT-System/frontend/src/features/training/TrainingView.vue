<template>
  <section class="training-page">
    <article class="surface-card panel dataset-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Step 1</span>
          <h3>数据处理</h3>
        </div>
        <el-button size="small" :loading="processingDatasets" @click="processDatasets">生成 CSV</el-button>
      </header>

      <div class="dataset-summary">
        <span>当前 CSV</span>
        <strong>{{ currentCsvPath ? shortPath(currentCsvPath) : '未生成' }}</strong>
      </div>

      <el-checkbox-group v-model="selectedDatasetFiles" class="dataset-checks">
        <el-checkbox v-for="item in zipDatasets" :key="item.name" :label="item.name">
          {{ item.name }}
        </el-checkbox>
      </el-checkbox-group>

      <div class="dataset-actions">
        <el-button text @click="selectAllDatasets">全选</el-button>
        <el-button text @click="clearAllDatasets">清空</el-button>
      </div>

      <div class="dataset-list" v-if="csvDatasets.length">
        <article class="dataset-item" v-for="item in csvDatasets" :key="item.path">
          <strong>{{ item.name }}</strong>
          <span>{{ item.size_mb }} MB</span>
        </article>
      </div>
      <el-empty v-else description="暂无 CSV" :image-size="60" />
    </article>

    <article class="surface-card panel config-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Step 2</span>
          <h3>LoRA 训练参数调整</h3>
        </div>
        <div class="panel-actions">
          <el-button size="small" :loading="savingConfig" @click="saveConfig">保存</el-button>
          <el-button size="small" :disabled="loadingConfig" @click="reloadConfig">重载</el-button>
        </div>
      </header>

      <el-alert
        v-if="errorMessage"
        type="error"
        :closable="false"
        show-icon
        :title="errorMessage"
      />

      <el-input
        v-model="yamlText"
        class="yaml-editor"
        type="textarea"
        :rows="22"
        resize="vertical"
        :disabled="loadingConfig"
      />
    </article>

    <article class="surface-card panel progress-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Step 3</span>
          <h3>训练任务执行</h3>
        </div>
        <el-tag :type="trainingRunning ? 'warning' : 'info'">{{ jobStatusText }}</el-tag>
      </header>

      <div class="job-grid">
        <article>
          <span>当前阶段</span>
          <strong>{{ activeJob?.stage_label || '待启动' }}</strong>
        </article>
        <article>
          <span>总进度</span>
          <strong>{{ progressPercent }}%</strong>
        </article>
        <article>
          <span>步骤进度</span>
          <strong>{{ stepProgressText }}</strong>
        </article>
        <article>
          <span>轮次进度</span>
          <strong>{{ epochProgressText }}</strong>
        </article>
        <article>
          <span>训练耗时</span>
          <strong>{{ elapsedText }}</strong>
        </article>
        <article>
          <span>训练速度</span>
          <strong>{{ speedText }}</strong>
        </article>
      </div>

      <el-progress :percentage="progressPercent" :status="progressStatus" :stroke-width="12" />

      <div class="job-stage-flow">
        <article
          v-for="(item, index) in stageRows"
          :key="item.key"
          :class="['job-stage-flow__item', `job-stage-flow__item--${item.status}`]"
        >
          <div class="job-stage-flow__axis">
            <span class="job-stage-flow__dot">
              <span v-if="item.status === 'done'" class="job-stage-flow__check">✓</span>
            </span>
            <span v-if="index < stageRows.length - 1" class="job-stage-flow__line"></span>
          </div>

          <div class="job-stage-flow__content">
            <div class="job-stage-flow__content-head">
              <strong>{{ item.label }}</strong>
              <el-tag size="small" effect="light" :type="stageStatusTagType(item.status)">
                {{ stageStatusLabel(item.status) }}
              </el-tag>
            </div>
            <span>{{ item.hint }}</span>
          </div>
        </article>
      </div>

      <p class="job-message">{{ activeJob?.message || '准备启动训练任务。' }}</p>

      <div class="job-extra-grid">
        <article class="job-extra-card">
          <span>最新 Loss</span>
          <strong>{{ latestLossText }}</strong>
        </article>
        <article class="job-extra-card">
          <span>最佳分数</span>
          <strong>{{ bestScoreText }}</strong>
        </article>
        <article class="job-extra-card">
          <span>开始时间</span>
          <strong>{{ startedAtText }}</strong>
        </article>
        <article class="job-extra-card">
          <span>结束时间</span>
          <strong>{{ finishedAtText }}</strong>
        </article>
      </div>

      <div class="job-metrics" v-if="metricRows.length">
        <h4>训练指标</h4>
        <div class="job-metrics__grid">
          <article v-for="item in metricRows" :key="item.key" class="job-metrics__item">
            <span>{{ item.key }}</span>
            <strong>{{ item.value }}</strong>
          </article>
        </div>
      </div>

      <div class="job-paths" v-if="activeJob">
        <article>
          <span>数据路径</span>
          <strong>{{ shortPath(activeJob.data_path) }}</strong>
        </article>
        <article>
          <span>配置路径</span>
          <strong>{{ shortPath(activeJob.config_path) }}</strong>
        </article>
        <article>
          <span>模型产物目录</span>
          <strong>{{ shortPath(activeJob.profile_dir) }}</strong>
        </article>
      </div>

      <div class="job-actions">
        <el-button v-if="trainingRunning" type="danger" :loading="activeJob?.status === 'stopping'" @click="stopJob">
          终止
        </el-button>
        <el-button v-else type="primary" :disabled="!canStartJob" @click="startJob">开始训练</el-button>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import {
  getCurrentTrainingJob,
  getTrainingDatasets,
  getTrainingScheme,
  processTrainingDatasets,
  saveTrainingScheme,
  startTrainingJob,
  stopTrainingJob,
  type TrainingDatasetItem,
  type TrainingJobStatusResponse
} from '../../api/training'
import { shortPath } from '../../shared/utils/format'

const scheme = 'lora'
const yamlText = shallowRef('')
const loadingConfig = shallowRef(false)
const savingConfig = shallowRef(false)
const processingDatasets = shallowRef(false)
const datasets = ref<TrainingDatasetItem[]>([])
const selectedDatasetFiles = ref<string[]>([])
const currentCsvPath = shallowRef<string | null>(null)
const errorMessage = shallowRef<string | null>(null)
const activeJob = ref<TrainingJobStatusResponse | null>(null)
const trainingRunning = shallowRef(false)
let pollTimer: number | null = null

const zipDatasets = computed(() => datasets.value.filter((item) => item.kind === 'zip'))
const csvDatasets = computed(() => datasets.value.filter((item) => item.kind === 'csv'))

const canStartJob = computed(() => selectedDatasetFiles.value.length > 0 || Boolean(currentCsvPath.value))

const stageFlow = [
  { key: 'prepare', label: '数据准备', hint: '校验数据并准备运行目录' },
  { key: 'load_config', label: '配置加载', hint: '读取 LoRA 训练配置' },
  { key: 'split_data', label: '数据切分', hint: '构造训练与验证集' },
  { key: 'initialize', label: '模型初始化', hint: '初始化模型、优化器与调度器' },
  { key: 'train', label: '模型训练', hint: '执行多轮训练并记录指标' },
  { key: 'evaluate', label: '模型评估', hint: '评估验证集表现' },
  { key: 'complete', label: '训练完成', hint: '保存最佳模型与产物信息' }
] as const

const progressPercent = computed(() => {
  if (!activeJob.value) {
    return 0
  }

  if (activeJob.value.total_steps > 0) {
    return Math.max(0, Math.min(100, Math.round((activeJob.value.current_step / activeJob.value.total_steps) * 100)))
  }

  return Math.max(0, Math.min(100, Math.round((activeJob.value.progress || 0) * 100)))
})

const progressStatus = computed(() => {
  if (!activeJob.value) {
    return undefined
  }
  if (activeJob.value.status === 'failed') {
    return 'exception'
  }
  if (activeJob.value.status === 'completed') {
    return 'success'
  }
  if (activeJob.value.status === 'stopping') {
    return 'warning'
  }
  return undefined
})

const jobStatusText = computed(() => {
  if (!activeJob.value) {
    return 'Idle'
  }
  if (activeJob.value.status === 'running') {
    return 'Running'
  }
  if (activeJob.value.status === 'stopping') {
    return 'Stopping'
  }
  if (activeJob.value.status === 'completed') {
    return 'Completed'
  }
  if (activeJob.value.status === 'failed') {
    return 'Failed'
  }
  return activeJob.value.status
})

const stageIndex = computed(() => {
  const current = activeJob.value?.stage || ''
  const foundIndex = stageFlow.findIndex((item) => item.key === current)
  if (foundIndex >= 0) {
    return foundIndex
  }

  if (current === 'stopping') {
    return stageFlow.findIndex((item) => item.key === 'train')
  }

  if (current === 'stopped' || current === 'error') {
    return 0
  }

  return -1
})

const stageRows = computed(() => {
  return stageFlow.map((item, index) => {
    const status = stageIndex.value > index
      ? 'done'
      : stageIndex.value === index
        ? 'current'
        : 'pending'

    return {
      ...item,
      status
    }
  })
})

function stageStatusLabel(status: string) {
  if (status === 'done') {
    return '已完成'
  }
  if (status === 'current') {
    return '进行中'
  }
  return '待执行'
}

function stageStatusTagType(status: string): 'success' | 'primary' | 'info' {
  if (status === 'done') {
    return 'success'
  }
  if (status === 'current') {
    return 'primary'
  }
  return 'info'
}

const stepProgressText = computed(() => {
  if (!activeJob.value) {
    return '0/0'
  }
  return `${activeJob.value.current_step}/${activeJob.value.total_steps}`
})

const epochProgressText = computed(() => {
  if (!activeJob.value) {
    return '0/0'
  }
  return `${activeJob.value.current_epoch}/${activeJob.value.total_epochs}`
})

const elapsedText = computed(() => formatDuration(activeJob.value?.elapsed_seconds))

const speedText = computed(() => {
  if (!activeJob.value) {
    return '-'
  }

  const stepSpeed = activeJob.value.speed_steps_per_second
  const epochSpeed = activeJob.value.speed_epochs_per_second

  if (typeof stepSpeed === 'number' && stepSpeed > 0) {
    return `${stepSpeed.toFixed(2)} step/s`
  }

  if (typeof epochSpeed === 'number' && epochSpeed > 0) {
    return `${epochSpeed.toFixed(2)} epoch/s`
  }

  return '-'
})

const latestLossText = computed(() => {
  const value = activeJob.value?.latest_loss
  if (typeof value === 'number') {
    return value.toFixed(6)
  }
  return '-'
})

const bestScoreText = computed(() => {
  const value = activeJob.value?.best_score
  if (typeof value === 'number') {
    return value.toFixed(6)
  }
  return '-'
})

const startedAtText = computed(() => formatDateTime(activeJob.value?.started_at))
const finishedAtText = computed(() => formatDateTime(activeJob.value?.finished_at))

const metricRows = computed(() => {
  const metrics = activeJob.value?.metrics || {}
  return Object.entries(metrics)
    .filter(([, value]) => ['number', 'string', 'boolean'].includes(typeof value))
    .slice(0, 8)
    .map(([key, value]) => ({
      key,
      value: String(value)
    }))
})

function formatDuration(rawSeconds?: number | null) {
  if (typeof rawSeconds !== 'number' || Number.isNaN(rawSeconds) || rawSeconds < 0) {
    return '00:00:00'
  }

  const total = Math.floor(rawSeconds)
  const hour = Math.floor(total / 3600)
  const minute = Math.floor((total % 3600) / 60)
  const second = total % 60
  return [hour, minute, second].map((item) => String(item).padStart(2, '0')).join(':')
}

function formatDateTime(raw?: string | null) {
  if (!raw) {
    return '-'
  }

  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }

  return date.toLocaleString('zh-CN', { hour12: false })
}

function syncSelectedDatasets() {
  selectedDatasetFiles.value = zipDatasets.value.filter((item) => item.selected).map((item) => item.name)
}

function selectAllDatasets() {
  selectedDatasetFiles.value = zipDatasets.value.map((item) => item.name)
}

function clearAllDatasets() {
  selectedDatasetFiles.value = []
}

async function loadConfig() {
  loadingConfig.value = true
  errorMessage.value = null

  try {
    const response = await getTrainingScheme(scheme)
    yamlText.value = response.yaml_text
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '读取训练配置失败。'
  } finally {
    loadingConfig.value = false
  }
}

async function loadDatasets() {
  try {
    const response = await getTrainingDatasets()
    datasets.value = response.items
    currentCsvPath.value = response.current_csv_path
    syncSelectedDatasets()
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '读取训练数据失败。'
  }
}

async function loadCurrentJob() {
  try {
    const response = await getCurrentTrainingJob()
    activeJob.value = response
    trainingRunning.value = Boolean(response && ['pending', 'running', 'stopping'].includes(response.status))

    if (!trainingRunning.value && pollTimer) {
      window.clearInterval(pollTimer)
      pollTimer = null
    }
  } catch {
    trainingRunning.value = false
  }
}

async function processDatasets() {
  if (!selectedDatasetFiles.value.length) {
    errorMessage.value = '请先选择至少一个 zip 数据集。'
    return
  }

  processingDatasets.value = true
  errorMessage.value = null

  try {
    const response = await processTrainingDatasets({ dataset_files: selectedDatasetFiles.value })
    datasets.value = response.items
    currentCsvPath.value = response.current_csv_path
    syncSelectedDatasets()
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '生成 CSV 失败。'
  } finally {
    processingDatasets.value = false
  }
}

async function saveConfig() {
  savingConfig.value = true
  errorMessage.value = null

  try {
    const response = await saveTrainingScheme(scheme, yamlText.value)
    yamlText.value = response.yaml_text
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '保存训练配置失败。'
  } finally {
    savingConfig.value = false
  }
}

async function reloadConfig() {
  await loadConfig()
}

async function startJob() {
  if (!canStartJob.value) {
    errorMessage.value = '请选择数据集或先生成 CSV。'
    return
  }

  errorMessage.value = null

  try {
    const response = await startTrainingJob({
      scheme,
      dataset_files: selectedDatasetFiles.value
    })

    trainingRunning.value = true
    activeJob.value = {
      job_id: response.job_id,
      scheme,
      dataset_files: selectedDatasetFiles.value,
      status: 'running',
      stage: 'prepare',
      stage_label: '准备中',
      progress: 0,
      current_step: 0,
      total_steps: 0,
      current_epoch: 0,
      total_epochs: 0,
      latest_loss: null,
      best_score: null,
      message: response.message,
      error: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      started_at: new Date().toISOString(),
      finished_at: null,
      elapsed_seconds: 0,
      speed_steps_per_second: null,
      speed_epochs_per_second: null,
      profile_dir: null,
      config_path: null,
      data_path: null,
      metrics: {}
    }

    if (pollTimer) {
      window.clearInterval(pollTimer)
    }
    pollTimer = window.setInterval(() => {
      void loadCurrentJob()
    }, 2000)
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '启动训练失败。'
  }
}

async function stopJob() {
  if (!activeJob.value?.job_id) {
    return
  }

  try {
    const response = await stopTrainingJob(activeJob.value.job_id)
    activeJob.value = response
    trainingRunning.value = ['pending', 'running', 'stopping'].includes(response.status)
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '终止训练失败。'
  }
}

onMounted(async () => {
  await Promise.all([loadConfig(), loadDatasets(), loadCurrentJob()])
})

onUnmounted(() => {
  if (pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
})
</script>

<style scoped>
.training-page {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.panel {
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

.panel-head__title {
  display: grid;
  gap: 2px;
}

.panel-head__title span {
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.panel-actions {
  display: flex;
  gap: 8px;
}

.yaml-editor {
  min-height: 420px;
}

.dataset-summary {
  display: grid;
  gap: 4px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
}

.dataset-summary span {
  color: var(--text-muted);
  font-size: 12px;
}

.dataset-summary strong {
  color: var(--text-strong);
  font-size: 13px;
}

.dataset-checks {
  display: grid;
  gap: 8px;
  max-height: 184px;
  overflow: auto;
  padding-right: 6px;
}

.dataset-actions {
  display: flex;
  gap: 8px;
}

.dataset-list {
  display: grid;
  gap: 8px;
}

.dataset-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.75);
}

.dataset-item strong {
  color: var(--text-strong);
  font-size: 13px;
}

.dataset-item span {
  color: var(--text-muted);
  font-size: 12px;
}

.job-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.job-grid article {
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  display: grid;
  gap: 4px;
}

.job-grid span {
  color: var(--text-muted);
  font-size: 11px;
}

.job-grid strong {
  color: var(--text-strong);
  font-size: 14px;
}

.job-message {
  margin: 0;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
  color: var(--text-main);
  font-size: 13px;
}

.job-stage-flow {
  display: grid;
  gap: 8px;
}

.job-stage-flow__item {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}

.job-stage-flow__axis {
  display: grid;
  justify-items: center;
  gap: 4px;
}

.job-stage-flow__dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid rgba(92, 122, 144, 0.5);
  background: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
}

.job-stage-flow__line {
  width: 2px;
  min-height: 34px;
  border-radius: 999px;
  background: rgba(92, 122, 144, 0.35);
}

.job-stage-flow__check {
  line-height: 1;
}

.job-stage-flow__content {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.72);
  display: grid;
  gap: 6px;
}

.job-stage-flow__content-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.job-stage-flow__content strong {
  color: var(--text-strong);
  font-size: 12px;
}

.job-stage-flow__content span {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.45;
}

.job-stage-flow__item--done {
}

.job-stage-flow__item--done .job-stage-flow__dot {
  border-color: rgba(11, 132, 99, 0.85);
  background: rgba(11, 132, 99, 0.9);
}

.job-stage-flow__item--done .job-stage-flow__line {
  background: rgba(11, 132, 99, 0.38);
}

.job-stage-flow__item--done .job-stage-flow__content {
  border-color: rgba(11, 132, 99, 0.35);
  background: rgba(11, 132, 99, 0.08);
}

.job-stage-flow__item--current {
}

.job-stage-flow__item--current .job-stage-flow__dot {
  border-color: rgba(29, 129, 191, 0.88);
  box-shadow: 0 0 0 4px rgba(29, 129, 191, 0.16);
}

.job-stage-flow__item--current .job-stage-flow__content {
  border-color: rgba(29, 129, 191, 0.42);
  background: rgba(29, 129, 191, 0.12);
}

.job-extra-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.job-extra-card {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
  padding: 10px;
  display: grid;
  gap: 4px;
}

.job-extra-card span {
  color: var(--text-muted);
  font-size: 11px;
}

.job-extra-card strong {
  color: var(--text-strong);
  font-size: 13px;
}

.job-metrics {
  display: grid;
  gap: 8px;
}

.job-metrics h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 14px;
}

.job-metrics__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.job-metrics__item {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
  padding: 8px;
  display: grid;
  gap: 2px;
}

.job-metrics__item span {
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.4;
  word-break: break-word;
}

.job-metrics__item strong {
  color: var(--text-strong);
  font-size: 12px;
  word-break: break-word;
}

.job-paths {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.job-paths article {
  border-radius: 10px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.72);
  padding: 8px;
  display: grid;
  gap: 4px;
}

.job-paths span {
  color: var(--text-muted);
  font-size: 11px;
}

.job-paths strong {
  color: var(--text-strong);
  font-size: 12px;
  line-height: 1.5;
}

.job-actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 760px) {
  .job-grid {
    grid-template-columns: 1fr;
  }

  .job-stage-flow {
    gap: 10px;
  }

  .job-extra-grid {
    grid-template-columns: 1fr;
  }

  .job-metrics__grid {
    grid-template-columns: 1fr;
  }

  .job-paths {
    grid-template-columns: 1fr;
  }
}
</style>
