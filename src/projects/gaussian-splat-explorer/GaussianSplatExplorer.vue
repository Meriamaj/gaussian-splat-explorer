<script setup>
import { computed, reactive, ref } from 'vue'
import SplatControls from './SplatControls.vue'
import SplatStatsPanel from './SplatStatsPanel.vue'
import SplatViewer from './SplatViewer.vue'
import { splatDatasets } from './datasets'

const viewerRef = ref(null)
const fps = ref(0)
const uploadedFile = ref(null)
const uploadFileInfo = ref(null)
const uploadMessage = ref('')

const viewerMeta = reactive({
  assetName: 'No file',
  averageFps: 0,
  currentFps: 0,
  devicePixelRatio: 1,
  fileSize: '-',
  frameTimeMs: 0,
  loadTimeMs: 0,
  renderingMode: 'Idle',
  rendererType: '-',
  renderedPoints: 0,
  maxFps: 0,
  minFps: 0,
  qualityPreset: 'medium',
  sourcePoints: 0,
  loaderStatus: 'Choose a local file to start',
})

const controls = reactive({
  pointSize: 1.1,
  opacity: 0.9,
  backgroundMode: 'white',
  showGrid: true,
  quality: 'medium',
  fixOrientation: true,
})

const activeDataset = computed(() => {
  const dataset = splatDatasets[0]

  if (!uploadFileInfo.value) {
    return dataset
  }

  return {
    ...dataset,
    name: uploadFileInfo.value.name,
    format: `.${uploadFileInfo.value.extension}`,
    size: uploadFileInfo.value.sizeLabel,
    sourcePath: 'local browser file',
  }
})

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Unknown size'

  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unitIndex = 0

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}

function updateControl({ key, value }) {
  controls[key] = value
}

function handleFileSelected(file) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

  uploadFileInfo.value = {
    name: file.name,
    extension,
    sizeLabel: formatBytes(file.size),
  }

  if (['ply', 'spz', 'splat', 'ksplat'].includes(extension)) {
    uploadedFile.value = {
      id: `${file.name}-${file.size}-${file.lastModified}`,
      file,
    }
    uploadMessage.value = `${extension.toUpperCase()} selected`
    return
  }

  uploadedFile.value = null
  uploadMessage.value = 'Use .ply, .spz, .splat, or .ksplat'
}

function updateViewerMeta(meta) {
  Object.assign(viewerMeta, meta)
}

function resetCamera() {
  viewerRef.value?.resetCamera()
}

function toggleFullscreen() {
  viewerRef.value?.toggleFullscreen()
}
</script>

<template>
  <section class="splat-project" aria-labelledby="project-title">
    <header class="project-header">
      <div>
        <h1 id="project-title">Gaussian Splat Explorer</h1>
        <p>Local splat loading, render controls, and basic viewer statistics.</p>
      </div>
    </header>

    <div class="viewer-layout">
      <div class="viewer-column">
        <SplatViewer
          ref="viewerRef"
          :dataset="activeDataset"
          :controls="controls"
          :uploaded-file="uploadedFile"
          @fps="fps = $event"
          @asset-meta="updateViewerMeta"
        />
      </div>

      <div class="side-column">
        <SplatControls
          :controls="controls"
          :upload-message="uploadMessage"
          :upload-file-info="uploadFileInfo"
          @update-control="updateControl"
          @file-selected="handleFileSelected"
          @reset-camera="resetCamera"
          @toggle-fullscreen="toggleFullscreen"
        />

        <SplatStatsPanel
          :dataset="activeDataset"
          :fps="fps"
          :viewer-meta="viewerMeta"
        />
      </div>
    </div>
  </section>
</template>
