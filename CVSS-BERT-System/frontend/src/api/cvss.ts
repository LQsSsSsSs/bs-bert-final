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

export type HistorySummaryRow = {
  id: number
  query_time: string
  input_description: string
  predicted_vuln_type: string
  severity_level: string
  source_ip: string
  cwe_title?: string | null
}

export type HistoryDetailRow = HistorySummaryRow & {
  analysis_mode?: string | null
  model_name?: string | null
  training_method?: string | null
  model_version?: string | null
  model_profile?: string | null
  cwe_description?: string | null
  cwe_url?: string | null
}

export type HistoryPageResponse = {
  page: number
  page_size: number
  total: number
  items: HistorySummaryRow[]
}

// Backward compatibility for existing consumers.
export type HistoryRow = HistorySummaryRow

export type ProfileListResponse = {
  default_training_method?: string | null
  items: string[]
}

export async function predict(payload: PredictionRequest, options: PredictRequestOptions = {}) {
  const { data } = await api.post<PredictionResponse>('/api/predict', payload, {
    signal: options.signal,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache'
    }
  })
  return data
}

export async function getProfiles() {
  const { data } = await api.get<ProfileListResponse>('/api/profiles')
  return data
}

export async function stopPrediction(analysisId: string) {
  const { data } = await api.post<PredictionStopResponse>(
    `/api/predict/${encodeURIComponent(analysisId)}/stop`,
    undefined,
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        Pragma: 'no-cache'
      }
    }
  )
  return data
}

export async function getHistory(limit = 10, training_method?: string | null) {
  const { data } = await api.get<HistorySummaryRow[]>('/api/history', {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache'
    },
    params: {
      limit,
      training_method: training_method || undefined,
      _ts: Date.now()
    }
  })
  return data
}

export async function getHistoryPage(page = 1, pageSize = 30, training_method?: string | null) {
  const { data } = await api.get<HistoryPageResponse>('/api/history/page', {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache'
    },
    params: {
      page,
      page_size: pageSize,
      training_method: training_method || undefined,
      _ts: Date.now()
    }
  })
  return data
}

export async function getHistoryDetail(logId: number) {
  const { data } = await api.get<HistoryDetailRow>(`/api/history/${logId}`, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache'
    },
    params: {
      _ts: Date.now()
    }
  })
  return data
}

