<template>
  <section class="training-page">
    <article class="surface-card panel scheme-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Scheme</span>
          <h3>训练方案选择</h3>
        </div>
        <el-select v-model="selectedScheme" size="small" style="width: 220px" @change="onSchemeChange">
          <el-option
            v-for="item in trainingSchemes"
            :key="item.name"
            :label="`${item.name.toUpperCase()} · ${schemeMeta[item.name]?.title || item.model_kind}`"
            :value="item.name"
          />
        </el-select>
      </header>

      <div class="scheme-note" v-if="currentMeta">
        <strong>{{ currentMeta.title }}</strong>
        <p>{{ currentMeta.note }}</p>
        <p class="scheme-note__path">工作目录: <code>{{ currentMeta.workDir }}</code></p>
      </div>
    </article>

    <article class="surface-card panel dataset-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Step 1</span>
          <h3>数据处理（{{ selectedScheme.toUpperCase() }}）</h3>
        </div>
        <el-button size="small" :loading="processingDatasets" @click="processDatasets">执行数据处理</el-button>
      </header>

      <div class="dataset-help" v-if="currentMeta">
        <h4>独立流程说明</h4>
        <ul>
          <li>仅处理目录：<code>{{ currentMeta.dataRawDir }}</code> 下数据。</li>
          <li>处理脚本：<code>{{ currentMeta.dataScript }}</code>。</li>
          <li>输出目录：<code>{{ currentMeta.dataProcessedDir }}</code>。</li>
        </ul>
      </div>

      <div class="dataset-source-info">
        <span>ZIP 数据集数量</span>
        <strong>{{ zipDatasets.length }}</strong>
      </div>

      <div class="dataset-list" v-if="csvDatasets.length">
        <article class="dataset-item" v-for="item in csvDatasets" :key="item.path">
          <strong>{{ item.name }}</strong>
          <span>{{ item.size_mb }} MB</span>
        </article>
      </div>
      <el-empty v-else description="暂无处理后 CSV" :image-size="60" />
    </article>

    <article class="surface-card panel config-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Step 2</span>
          <h3>YAML 配置（{{ selectedScheme.toUpperCase() }}）</h3>
        </div>
        <div class="panel-actions">
          <el-button size="small" :loading="savingConfig" @click="saveConfig">保存 YAML</el-button>
          <el-button size="small" :disabled="loadingConfig" @click="reloadConfig">重载 YAML</el-button>
        </div>
      </header>

      <p class="config-path" v-if="currentMeta">配置文件：<code>{{ currentMeta.configPath }}</code></p>

      <el-alert v-if="errorMessage" type="error" :closable="false" show-icon :title="errorMessage" />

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
          <h3>训练与评估（{{ selectedScheme.toUpperCase() }}）</h3>
        </div>
        <el-tag :type="trainingRunning ? 'warning' : 'info'">{{ jobStatusText }}</el-tag>
      </header>

      <div class="job-grid">
        <article>
          <span>当前动作</span>
          <strong>{{ activeJob?.action || '-' }}</strong>
        </article>
        <article>
          <span>当前阶段</span>
          <strong>{{ activeJob?.stage_label || '待启动' }}</strong>
        </article>
        <article>
          <span>总进度</span>
          <strong>{{ progressPercent }}%</strong>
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
      <p class="job-message">{{ activeJob?.message || '准备执行训练任务。' }}</p>

      <div class="job-actions">
        <el-button
          type="primary"
          :disabled="!canStartJob || trainingRunning"
          :loading="activeJob?.status === 'running' && activeJob?.action === 'train'"
          @click="startJob('train')"
        >
          开始训练
        </el-button>
        <el-button
          type="warning"
          :disabled="!canStartJob || trainingRunning"
          :loading="activeJob?.status === 'running' && activeJob?.action === 'evaluate'"
          @click="startJob('evaluate')"
        >
          开始评估
        </el-button>
        <el-button v-if="trainingRunning" type="danger" :loading="activeJob?.status === 'stopping'" @click="stopJob">
          终止
        </el-button>
      </div>

      <div class="command-hint" v-if="currentMeta">
        <h4>脚本执行命令（来自 README）</h4>
        <pre>{{ currentMeta.trainCmd }}
{{ currentMeta.evalCmd }}</pre>
      </div>
    </article>

    <article class="surface-card panel export-panel">
      <header class="panel-head">
        <div class="panel-head__title">
          <span>Step 4</span>
          <h3>保存模型（{{ selectedScheme.toUpperCase() }}）</h3>
        </div>
      </header>

      <div class="job-actions">
        <el-button
          type="success"
          :disabled="trainingRunning"
          :loading="activeJob?.status === 'running' && activeJob?.action === 'export'"
          @click="startJob('export')"
        >
          保存模型
        </el-button>
      </div>

      <div class="command-hint" v-if="currentMeta">
        <h4>保存命令（来自 README）</h4>
        <pre>{{ currentMeta.exportCmd }}</pre>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import {
  getCurrentTrainingJob,
  getTrainingDatasets,
  getTrainingSchemes,
  getTrainingScheme,
  processTrainingDatasets,
  saveTrainingScheme,
  startTrainingJob,
  stopTrainingJob,
  type TrainingDatasetItem,
  type TrainingJobStatusResponse,
  type TrainingSchemeSummary
} from '../../api/training'

const selectedScheme = shallowRef('full')
const trainingSchemes = ref<TrainingSchemeSummary[]>([])
const yamlText = shallowRef('')
const loadingConfig = shallowRef(false)
const savingConfig = shallowRef(false)
const processingDatasets = shallowRef(false)
const datasets = ref<TrainingDatasetItem[]>([])
const currentCsvPath = shallowRef<string | null>(null)
const errorMessage = shallowRef<string | null>(null)
const activeJob = ref<TrainingJobStatusResponse | null>(null)
const trainingRunning = shallowRef(false)
let pollTimer: number | null = null

type SchemeMeta = {
  title: string
  note: string
  workDir: string
  dataRawDir: string
  dataProcessedDir: string
  dataScript: string
  configPath: string
  trainCmd: string
  evalCmd: string
  exportCmd: string
}

const schemeMeta: Record<string, SchemeMeta> = {
  full: {
    title: '全量三任务微调',
    note: '该流程仅操作 FULL 目录及其配置/脚本，不与 LoRA 共用数据处理或训练入口。',
    workDir: 'CVSS-BERT-Models/bert-fullfinetune-train',
    dataRawDir: 'CVSS-BERT-Models/bert-fullfinetune-train/data/raw',
    dataProcessedDir: 'CVSS-BERT-Models/bert-fullfinetune-train/data/processed',
    dataScript: 'CVSS-BERT-Models/bert-fullfinetune-train/scripts/data/run_data_pipeline.ps1',
    configPath: 'CVSS-BERT-Models/bert-fullfinetune-train/training/configs/experiment_fullfinetune_base.yaml',
    trainCmd: 'powershell -ExecutionPolicy Bypass -File scripts/bert_base/train.ps1 -Config training/configs/experiment_fullfinetune_base.yaml -AutoLossWeights',
    evalCmd: 'powershell -ExecutionPolicy Bypass -File scripts/bert_base/eval.ps1 -Config training/configs/experiment_fullfinetune_base.yaml -AllowOverwrite',
    exportCmd:
      "$env:PYTHONPATH='training/src'\npython -m cvss_bert.training.export_saved_model --config training/configs/experiment_fullfinetune_base.yaml --output-dir training/outputs/saved_model/bert-base-uncased-new --allow-overwrite"
  },
  lora: {
    title: 'LoRA 八向量微调',
    note: '该流程仅操作 LoRA 目录及其配置/脚本；其基底模型来源于 FULL 融合后结果。',
    workDir: 'CVSS-BERT-Models/bert-lora-train',
    dataRawDir: 'CVSS-BERT-Models/bert-lora-train/data/raw',
    dataProcessedDir: 'CVSS-BERT-Models/bert-lora-train/data/processed',
    dataScript: 'CVSS-BERT-Models/bert-lora-train/scripts/data/run_data_pipeline.ps1',
    configPath: 'CVSS-BERT-Models/bert-lora-train/training/configs/experiment_lora_new.yaml',
    trainCmd: 'powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/train.ps1 -Config training/configs/experiment_lora_new.yaml -UseRecommendedLossWeights',
    evalCmd: 'powershell -ExecutionPolicy Bypass -File scripts/bert_new_lora/eval.ps1 -Config training/configs/experiment_lora_new.yaml -AllowOverwrite',
    exportCmd:
      "$env:PYTHONPATH='training/src'\npython -m cvss_bert.training.export_saved_model --config training/configs/experiment_lora_new.yaml --output-dir training/outputs/saved_model/bert-lora-cvss-model --allow-overwrite"
  }
}

const currentMeta = computed(() => schemeMeta[selectedScheme.value])
const zipDatasets = computed(() => datasets.value.filter((item) => item.kind === 'zip'))
const csvDatasets = computed(() => datasets.value.filter((item) => item.kind === 'csv'))
const canStartJob = computed(() => Boolean(currentCsvPath.value))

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

async function loadSchemes() {
  try {
    const response = await getTrainingSchemes()
    trainingSchemes.value = response.items || []
    const available = new Set(trainingSchemes.value.map((item) => item.name))
    if (!available.has(selectedScheme.value) && trainingSchemes.value.length > 0) {
      selectedScheme.value = trainingSchemes.value[0].name
    }
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '读取训练方案失败。'
  }
}

async function loadConfig() {
  loadingConfig.value = true
  errorMessage.value = null
  try {
    const response = await getTrainingScheme(selectedScheme.value)
    yamlText.value = response.yaml_text
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '读取训练配置失败。'
  } finally {
    loadingConfig.value = false
  }
}

async function loadDatasets() {
  try {
    const response = await getTrainingDatasets(selectedScheme.value)
    datasets.value = response.items
    currentCsvPath.value = response.current_csv_path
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

async function onSchemeChange() {
  await Promise.all([loadConfig(), loadDatasets(), loadCurrentJob()])
}

async function processDatasets() {
  processingDatasets.value = true
  errorMessage.value = null
  try {
    const response = await processTrainingDatasets({
      scheme: selectedScheme.value,
      dataset_files: []
    })
    datasets.value = response.items
    currentCsvPath.value = response.current_csv_path
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : '执行数据处理失败。'
  } finally {
    processingDatasets.value = false
  }
}

async function saveConfig() {
  savingConfig.value = true
  errorMessage.value = null
  try {
    const response = await saveTrainingScheme(selectedScheme.value, yamlText.value)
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

async function startJob(action: 'train' | 'evaluate' | 'export') {
  if ((action === 'train' || action === 'evaluate') && !canStartJob.value) {
    errorMessage.value = '请先完成当前方案的数据处理。'
    return
  }

  errorMessage.value = null

  try {
    const response = await startTrainingJob({
      scheme: selectedScheme.value,
      action,
      dataset_files: []
    })

    trainingRunning.value = true
    activeJob.value = {
      job_id: response.job_id,
      scheme: selectedScheme.value,
      action,
      dataset_files: [],
      status: 'running',
      stage: action,
      stage_label: action,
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
    errorMessage.value = error instanceof Error ? error.message : '任务启动失败。'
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
    errorMessage.value = error instanceof Error ? error.message : '终止任务失败。'
  }
}

onMounted(async () => {
  await loadSchemes()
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

.scheme-note {
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.75);
  display: grid;
  gap: 6px;
}

.scheme-note strong {
  color: var(--text-strong);
  font-size: 14px;
}

.scheme-note p {
  margin: 0;
  color: var(--text-main);
  font-size: 12px;
}

.scheme-note__path code {
  font-size: 12px;
}

.yaml-editor {
  min-height: 420px;
}

.config-path {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.dataset-help {
  display: grid;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  background: rgba(255, 255, 255, 0.74);
}

.dataset-help h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 13px;
}

.dataset-help ul {
  margin: 0;
  padding-left: 16px;
  color: var(--text-main);
  display: grid;
  gap: 4px;
  font-size: 12px;
}

.dataset-source-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px dashed var(--line-soft);
  background: rgba(255, 255, 255, 0.62);
}

.dataset-source-info span {
  color: var(--text-muted);
  font-size: 12px;
}

.dataset-source-info strong {
  color: var(--text-strong);
  font-size: 14px;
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
  gap: 8px;
  flex-wrap: wrap;
}

.command-hint {
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.72);
  padding: 10px;
  display: grid;
  gap: 8px;
}

.command-hint h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 13px;
}

.command-hint pre {
  margin: 0;
  padding: 8px;
  overflow: auto;
  border-radius: 8px;
  border: 1px solid var(--line-soft);
  background: rgba(15, 23, 42, 0.04);
  color: var(--text-main);
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-word;
}

@media (max-width: 760px) {
  .job-grid {
    grid-template-columns: 1fr;
  }
}
</style>
