export function createPerformanceStats() {
  const maxReportedFps = 240
  const minReportedFrameTimeMs = 1000 / maxReportedFps
  const state = {
    averageFps: 0,
    frameTimeMs: 0,
    lastFrameTime: performance.now(),
    maxFps: 0,
    minFps: Number.POSITIVE_INFINITY,
    samples: 0,
    smoothedFps: 0,
    totalFps: 0,
  }

  return {
    reset() {
      state.averageFps = 0
      state.frameTimeMs = 0
      state.lastFrameTime = performance.now()
      state.maxFps = 0
      state.minFps = Number.POSITIVE_INFINITY
      state.samples = 0
      state.smoothedFps = 0
      state.totalFps = 0
    },
    update(now = performance.now()) {
      const delta = Math.max(now - state.lastFrameTime, minReportedFrameTimeMs)
      state.lastFrameTime = now

      const instantFps = Math.min(1000 / delta, maxReportedFps)
      state.samples += 1
      state.totalFps += instantFps
      state.averageFps = state.totalFps / state.samples
      state.minFps = Math.min(state.minFps, instantFps)
      state.maxFps = Math.max(state.maxFps, instantFps)
      state.frameTimeMs = delta
      state.smoothedFps = state.samples === 1
        ? instantFps
        : state.smoothedFps * 0.9 + instantFps * 0.1

      // These values are lightweight viewer telemetry, not a scientific benchmark.
      return {
        averageFps: state.averageFps,
        currentFps: state.smoothedFps,
        frameTimeMs: state.frameTimeMs,
        maxFps: state.maxFps,
        minFps: state.minFps,
      }
    },
  }
}
