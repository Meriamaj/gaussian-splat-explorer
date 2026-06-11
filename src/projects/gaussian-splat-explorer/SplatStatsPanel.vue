<script setup>
import { computed } from 'vue'

const props = defineProps({
  dataset: {
    type: Object,
    required: true,
  },
  fps: {
    type: Number,
    default: 0,
  },
  viewerMeta: {
    type: Object,
    required: true,
  },
})

const fpsLabel = computed(() => (props.fps > 0 ? `${Math.round(props.fps)} FPS` : '-'))

const averageFpsLabel = computed(() => (
  props.viewerMeta.averageFps > 0 ? `${Math.round(props.viewerMeta.averageFps)} FPS` : '-'
))

const minMaxFpsLabel = computed(() => {
  if (!props.viewerMeta.minFps || !props.viewerMeta.maxFps) return '-'

  return `${Math.round(props.viewerMeta.minFps)} / ${Math.round(props.viewerMeta.maxFps)}`
})

const frameTimeLabel = computed(() => (
  props.viewerMeta.frameTimeMs > 0 ? `${props.viewerMeta.frameTimeMs.toFixed(1)} ms` : '-'
))

const loadTimeLabel = computed(() => (
  props.viewerMeta.loadTimeMs > 0 ? `${Math.round(props.viewerMeta.loadTimeMs)} ms` : '-'
))

const activeCountLabel = computed(() => {
  if (!props.viewerMeta.renderedPoints) return '-'

  return props.viewerMeta.renderedPoints.toLocaleString()
})

const sourceCountLabel = computed(() => {
  if (!props.viewerMeta.sourcePoints) return '-'

  return props.viewerMeta.sourcePoints.toLocaleString()
})
</script>

<template>
  <aside class="stats-panel" aria-label="Render stats">
    <dl class="stats-grid">
      <div>
        <dt>File</dt>
        <dd>{{ dataset.name }}</dd>
      </div>
      <div>
        <dt>Format</dt>
        <dd>{{ dataset.format }}</dd>
      </div>
      <div>
        <dt>Size</dt>
        <dd>{{ viewerMeta.fileSize || dataset.size }}</dd>
      </div>
      <div>
        <dt>Mode</dt>
        <dd>{{ viewerMeta.renderingMode }}</dd>
      </div>
      <div>
        <dt>Renderer</dt>
        <dd>{{ viewerMeta.rendererType }}</dd>
      </div>
      <div>
        <dt>Active</dt>
        <dd>{{ activeCountLabel }}</dd>
      </div>
      <div>
        <dt>Source</dt>
        <dd>{{ sourceCountLabel }}</dd>
      </div>
      <div>
        <dt>FPS</dt>
        <dd>{{ fpsLabel }}</dd>
      </div>
      <div>
        <dt>Avg FPS</dt>
        <dd>{{ averageFpsLabel }}</dd>
      </div>
      <div>
        <dt>Min / Max</dt>
        <dd>{{ minMaxFpsLabel }}</dd>
      </div>
      <div>
        <dt>Frame</dt>
        <dd>{{ frameTimeLabel }}</dd>
      </div>
      <div>
        <dt>Load</dt>
        <dd>{{ loadTimeLabel }}</dd>
      </div>
      <div>
        <dt>DPR</dt>
        <dd>{{ viewerMeta.devicePixelRatio }}</dd>
      </div>
      <div>
        <dt>Quality</dt>
        <dd>{{ viewerMeta.qualityPreset }}</dd>
      </div>
    </dl>
  </aside>
</template>
