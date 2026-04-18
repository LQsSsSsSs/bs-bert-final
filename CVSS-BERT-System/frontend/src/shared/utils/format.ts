export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN'

export function normalizeSeverity(raw: string | null | undefined): SeverityLevel {
  const value = (raw || 'UNKNOWN').toUpperCase()
  if (value === 'CRITICAL' || value === 'HIGH' || value === 'MEDIUM' || value === 'LOW' || value === 'UNKNOWN') {
    return value
  }
  return 'UNKNOWN'
}

export function severityTagType(raw: string | null | undefined): '' | 'success' | 'info' | 'warning' | 'danger' {
  const severity = normalizeSeverity(raw)
  if (severity === 'CRITICAL') {
    return 'danger'
  }
  if (severity === 'HIGH') {
    return 'warning'
  }
  if (severity === 'MEDIUM') {
    return 'info'
  }
  if (severity === 'LOW') {
    return 'success'
  }
  return ''
}

export function formatMetric(value: number | null | undefined, digits = 4): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 'N/A'
  }
  return value.toFixed(digits)
}

export function toPercent(value: number | null | undefined, digits = 1): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 'N/A'
  }
  return `${(value * 100).toFixed(digits)}%`
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(date)
}

export function shortPath(path: string | null | undefined): string {
  if (!path) {
    return '-'
  }
  const parts = path.split(/[/\\]/)
  return parts.slice(-3).join('/')
}
