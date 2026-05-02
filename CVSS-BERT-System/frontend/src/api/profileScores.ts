import { api } from './client'

export type ProfileEpochScore = {
  epoch: number
  train_loss?: number | null
  valid_total_accuracy?: number | null
  valid_cvss_accuracy_mean?: number | null
  cwe_accuracy?: number | null
  cwe_macro_f1?: number | null
  valid_loss?: number | null
  valid_selection_score?: number | null
}

export type ProfileComponentScore = {
  component: string
  best_epoch?: number | null
  best_valid_total_accuracy?: number | null
  best_cwe_macro_f1?: number | null
  best_valid_loss?: number | null
  last_epoch?: number | null
  last_valid_total_accuracy?: number | null
  last_cwe_macro_f1?: number | null
  last_valid_loss?: number | null
  epochs: ProfileEpochScore[]
}

export type ProfileScoreItem = {
  scheme: string
  available: boolean
  status: string
  score: number | null
  summary: string
  evaluation: Record<string, number>
  training_history_available: boolean
  training_history_summary?: string | null
  training_epochs: ProfileEpochScore[]
  component_scores: ProfileComponentScore[]
}

export type ProfileScoreOverviewResponse = {
  default_training_method: string | null
  metric_explanations: Record<string, string>
  items: ProfileScoreItem[]
}

export async function getProfileScores() {
  const { data } = await api.get<ProfileScoreOverviewResponse>('/api/profile-scores')
  return data
}