import { api } from './client'

export type TrainingFieldItem = {
  key: string
  label: string
  description: string
  type: 'string' | 'integer' | 'number' | 'boolean' | 'list' | 'object'
  required: boolean
}

export type TrainingSchemeSummary = {
  name: string
  config_path: string
  description: string
  model_kind: string
  selected: boolean
}

export type TrainingSchemeListResponse = {
  items: TrainingSchemeSummary[]
}

export type TrainingConfigResponse = {
  scheme: string
  config_path: string
  yaml_text: string
  config: Record<string, unknown>
  fields: TrainingFieldItem[]
}

export type TrainingDatasetItem = {
  kind: 'zip' | 'csv'
  name: string
  path: string
  size_bytes: number
  size_mb: number
  modified_at: string
  selected: boolean
  role: string
}

export type TrainingProcessedPreviewRow = {
  values: Record<string, string | number | null>
}

export type TrainingProcessedSummary = {
  available: boolean
  split_mode?: string | null
  total_samples: number
  train_samples: number
  val_samples: number
  test_samples: number
  split_ratio_target?: Record<string, number> | null
  split_ratio_actual: Record<string, number>
  source_distribution?: Record<string, number> | null
  preview_columns: string[]
  preview_rows: TrainingProcessedPreviewRow[]
}

export type TrainingDatasetListResponse = {
  items: TrainingDatasetItem[]
  current_selection: string[]
  current_csv_path: string | null
  scheme?: string | null
  processed_summary?: TrainingProcessedSummary | null
}

export type TrainingDatasetProcessRequest = {
  scheme?: string
  dataset_files?: string[]
}

export type TrainingDatasetProcessResponse = {
  current_csv_path: string
  items: TrainingDatasetItem[]
  scheme?: string | null
  processed_summary?: TrainingProcessedSummary | null
}

export type TrainingJobCreateRequest = {
  scheme: string
  action?: 'train' | 'evaluate' | 'export'
  dataset_files: string[]
}

export type TrainingJobResponse = {
  job_id: string
  status: string
  message: string
}

export type TrainingJobStatusResponse = {
  job_id: string
  scheme: string
  action?: string
  dataset_files: string[]
  status: string
  stage: string
  stage_label: string
  progress: number
  current_step: number
  total_steps: number
  current_epoch: number
  total_epochs: number
  latest_loss?: number | null
  best_score?: number | null
  message: string
  error?: string | null
  created_at: string
  updated_at: string
  started_at?: string | null
  finished_at?: string | null
  elapsed_seconds?: number | null
  speed_steps_per_second?: number | null
  speed_epochs_per_second?: number | null
  profile_dir?: string | null
  config_path?: string | null
  data_path?: string | null
  metrics: Record<string, unknown>
}

export async function getTrainingSchemes() {
  const { data } = await api.get<TrainingSchemeListResponse>('/api/training/schemes')
  return data
}

export async function getTrainingScheme(scheme: string) {
  const { data } = await api.get<TrainingConfigResponse>(`/api/training/schemes/${scheme}`)
  return data
}

export async function saveTrainingScheme(scheme: string, yamlText: string) {
  const { data } = await api.put<TrainingConfigResponse>(`/api/training/schemes/${scheme}`, {
    yaml_text: yamlText
  })
  return data
}

export async function getTrainingDatasets(scheme?: string) {
  const { data } = await api.get<TrainingDatasetListResponse>('/api/training/datasets', {
    params: scheme ? { scheme } : undefined
  })
  return data
}

export async function processTrainingDatasets(payload: TrainingDatasetProcessRequest) {
  const { data } = await api.post<TrainingDatasetProcessResponse>('/api/training/datasets/process', payload)
  return data
}

export async function startTrainingJob(payload: TrainingJobCreateRequest) {
  const { data } = await api.post<TrainingJobResponse>('/api/training/jobs', payload)
  return data
}

export async function stopTrainingJob(jobId: string) {
  const { data } = await api.post<TrainingJobStatusResponse>(`/api/training/jobs/${jobId}/stop`)
  return data
}

export async function getTrainingJob(jobId: string) {
  const { data } = await api.get<TrainingJobStatusResponse>(`/api/training/jobs/${jobId}`)
  return data
}

export async function getCurrentTrainingJob() {
  const { data } = await api.get<TrainingJobStatusResponse | null>('/api/training/jobs/current')
  return data
}
