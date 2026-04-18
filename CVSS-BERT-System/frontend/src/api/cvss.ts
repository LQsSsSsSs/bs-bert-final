import { api } from './client'

export type PredictionRequest = {
  description: string
  model_name?: string | null
  training_method?: string | null
  model_version?: string | null
  analysis_id?: string | null
}

export type PredictRequestOptions = {
  signal?: AbortSignal
}

export type PredictionStopResponse = {
  analysis_id: string
  status: string
  message: string
}

export type CweDetail = {
  label: string
  confidence: number
  info?: {
    title?: string
    zh_title?: string
    description?: string
    url?: string
  } | null
}

export type PredictionResponse = {
  vector: string
  base_score: number
  severity: string
  details: Record<string, unknown>
  predicted_vuln_type?: string | null
  cwe?: CweDetail | null
  cwe_top3?: CweDetail[] | null
  cwe_debug?: Record<string, unknown> | null
  model_profile?: string | null
}

export type HistoryRow = {
  id: number
  query_time: string
  input_description: string
  predicted_vuln_type: string
  severity_level: string
  source_ip: string
  analysis_mode?: string | null
  model_name?: string | null
  training_method?: string | null
  model_version?: string | null
  model_profile?: string | null
  cwe_title?: string | null
  cwe_description?: string | null
  cwe_url?: string | null
}

export type ProfileListResponse = {
  default_training_method?: string | null
  items: string[]
}

export async function predict(payload: PredictionRequest, options: PredictRequestOptions = {}) {
  const { data } = await api.post<PredictionResponse>('/api/predict', payload, {
    signal: options.signal
  })
  return data
}

export async function getProfiles() {
  const { data } = await api.get<ProfileListResponse>('/api/profiles')
  return data
}

export async function stopPrediction(analysisId: string) {
  const { data } = await api.post<PredictionStopResponse>(`/api/predict/${encodeURIComponent(analysisId)}/stop`)
  return data
}

export async function getHistory(limit = 10, training_method?: string | null) {
  const { data } = await api.get<HistoryRow[]>('/api/history', {
    params: {
      limit,
      training_method: training_method || undefined
    }
  })
  return data
}

