<template>
  <section class="training-page">
    <article class="surface-card panel config-panel">
      <header class="panel-head">
        <h3>训练配置</h3>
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

    <article class="surface-card panel dataset-panel">
      <header class="panel-head">
        <h3>训练数据</h3>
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

    <article class="surface-card panel progress-panel">
      <header class="panel-head">
        <h3>训练任务</h3>
        <el-tag :type="trainingRunning ? 'warning' : 'info'">{{ jobStatusText }}</el-tag>
      </header>

      <div class="job-grid">
        <article>
          <span>阶段</span>
          <strong>{{ activeJob?.stage_label || '待启动' }}</strong>
        </article>
        <article>
          <span>当前轮次</span>
          <strong>{{ activeJob?.current_epoch || 0 }}/{{ activeJob?.total_epochs || 0 }}</strong>
        </article>
        <article>
          <span>总进度</span>
          <strong>{{ progressPercent }}%</strong>
        </article>
      </div>

      <el-progress :percentage="progressPercent" :status="progressStatus" :stroke-width="12" />

      <p class="job-message">{{ activeJob?.message || '准备启动训练任务。' }}</p>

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
  grid-template-columns: minmax(0, 1.22fr) minmax(340px, 0.78fr);
  grid-template-rows: auto auto;
  gap: 12px;
}

.panel {
  display: grid;
  gap: 12px;
  padding: 16px;
}

.config-panel {
  grid-row: 1 / span 2;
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

.job-actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 1180px) {
  .training-page {
    grid-template-columns: 1fr;
  }

  .config-panel {
    grid-row: auto;
  }
}

@media (max-width: 760px) {
  .job-grid {
    grid-template-columns: 1fr;
  }
}
</style>
