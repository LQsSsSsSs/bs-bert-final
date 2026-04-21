import { nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'

export type EChartHandle = {
  chartRef: Ref<HTMLDivElement | null>
  setOptions: (options: EChartsOption) => void
  clear: () => void
  resize: () => void
}

export function useEChart(): EChartHandle {
  const chartRef = ref<HTMLDivElement | null>(null)

  let chartInstance: ECharts | null = null
  let resizeObserver: ResizeObserver | null = null

  function ensureInstance() {
    const el = chartRef.value
    if (!el) {
      return null
    }

    if (chartInstance && chartInstance.getDom() !== el) {
      chartInstance.dispose()
      chartInstance = null
    }

    if (!chartInstance) {
      chartInstance = echarts.init(el)
    }

    return chartInstance
  }

  function setOptions(options: EChartsOption) {
    const chart = ensureInstance()
    if (!chart) {
      return
    }
    chart.setOption(options, true)
    void nextTick(() => {
      requestAnimationFrame(() => {
        chart.resize()
      })
    })
  }

  function clear() {
    chartInstance?.clear()
  }

  function resize() {
    chartInstance?.resize()
  }

  onMounted(() => {
    window.addEventListener('resize', resize)
  })

  watch(
    chartRef,
    (el, prev) => {
      if (typeof ResizeObserver === 'undefined') {
        return
      }

      if (!resizeObserver) {
        resizeObserver = new ResizeObserver(() => {
          resize()
        })
      }

      if (prev) {
        resizeObserver.unobserve(prev)
      }
      if (el) {
        resizeObserver.observe(el)
      }
    },
    { immediate: true }
  )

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
    clear,
    resize
  }
}
