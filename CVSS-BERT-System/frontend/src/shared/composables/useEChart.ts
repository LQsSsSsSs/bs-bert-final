import { onMounted, onUnmounted, ref, type Ref } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'

export type EChartHandle = {
  chartRef: Ref<HTMLDivElement | null>
  setOptions: (options: EChartsOption) => void
  resize: () => void
}

export function useEChart(): EChartHandle {
  const chartRef = ref<HTMLDivElement | null>(null)

  let chartInstance: ECharts | null = null
  let resizeObserver: ResizeObserver | null = null

  function ensureInstance() {
    if (!chartRef.value) {
      return null
    }

    if (!chartInstance) {
      chartInstance = echarts.init(chartRef.value)
    }

    return chartInstance
  }

  function setOptions(options: EChartsOption) {
    const chart = ensureInstance()
    chart?.setOption(options, true)
  }

  function resize() {
    chartInstance?.resize()
  }

  onMounted(() => {
    window.addEventListener('resize', resize)

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        resize()
      })

      if (chartRef.value) {
        resizeObserver.observe(chartRef.value)
      }
    }
  })

  onUnmounted(() => {
    window.removeEventListener('resize', resize)
    resizeObserver?.disconnect()
    resizeObserver = null
    chartInstance?.dispose()
    chartInstance = null
  })

  return {
    chartRef,
    setOptions,
    resize
  }
}
