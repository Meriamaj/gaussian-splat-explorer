<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import { backgroundModes, qualityPresets } from './datasets'
import { fitCameraToBounds, getActiveBounds } from './three/cameraUtils'
import { createPerformanceStats } from './three/performanceStats'
import { createPointCloudMaterial } from './three/pointCloudMaterial'
import {
  createRenderablePointGeometry,
  getFileExtension,
  loadNormalizedPlyGeometry,
} from './three/pointCloudFallback'
import {
  CAMERA_FOV,
  DEFAULT_FOG_FAR,
  DEFAULT_FOG_NEAR,
  DEFAULT_GRID_DIVISIONS,
  DEFAULT_GRID_OPACITY,
  DEFAULT_GRID_SIZE,
  DEFAULT_GRID_Y,
  DEFAULT_ORIENTATION_QUATERNION,
  DEFAULT_QUALITY_BUDGET,
  INITIAL_CAMERA_FAR,
  INITIAL_CAMERA_NEAR,
  INITIAL_CAMERA_POSITION,
  ORBIT_DAMPING_FACTOR,
  ORBIT_MAX_DISTANCE,
  ORBIT_MIN_DISTANCE,
  ORIENTATION_FIX_QUATERNION,
  RENDERER_PIXEL_RATIO_LIMIT,
  SPARK_BLUR_FACTOR,
  SPARK_MAX_PIXEL_RADIUS_FACTOR,
  SPARK_MAX_STD_DEV_BASE,
  SPARK_MAX_STD_DEV_FACTOR,
  SPARK_MIN_PIXEL_RADIUS_FACTOR,
  SUPPORTED_SPLAT_FILE_TYPES,
} from './three/renderingConstants'

const props = defineProps({
  dataset: {
    type: Object,
    required: true,
  },
  controls: {
    type: Object,
    required: true,
  },
  uploadedFile: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['fps', 'asset-meta'])

const viewerEl = ref(null)
const canvasEl = ref(null)
const isLoading = ref(true)
const loadingLabel = ref('Preparing scene')
const renderModeLabel = ref('No model loaded')

const renderer = shallowRef(null)
const sparkRenderer = shallowRef(null)
const scene = shallowRef(null)
const camera = shallowRef(null)
const orbit = shallowRef(null)
const activeSplatMesh = shallowRef(null)
const activePointCloud = shallowRef(null)
const grid = shallowRef(null)
const resizeObserver = shallowRef(null)
const uploadedPointGeometry = shallowRef(null)

const performanceStats = createPerformanceStats()

let animationFrame = 0
let lastFpsEmit = 0
let lastSparkStatsEmit = 0

const renderBudget = computed(() => qualityPresets[props.controls.quality]?.pointBudget ?? DEFAULT_QUALITY_BUDGET)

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

function getDevicePixelRatio() {
  const pixelRatio = renderer.value?.getPixelRatio?.() ?? window.devicePixelRatio ?? 1
  return Number(pixelRatio.toFixed(2))
}

function emitAssetMeta(meta) {
  emit('asset-meta', {
    devicePixelRatio: getDevicePixelRatio(),
    qualityPreset: props.controls.quality,
    ...meta,
  })
}

function disposeActiveObjects() {
  if (activeSplatMesh.value && scene.value) {
    scene.value.remove(activeSplatMesh.value)
    activeSplatMesh.value.dispose()
    activeSplatMesh.value = null
  }

  if (activePointCloud.value && scene.value) {
    scene.value.remove(activePointCloud.value)
    activePointCloud.value.geometry.dispose()
    activePointCloud.value.material.dispose()
    activePointCloud.value = null
  }
}

function disposeSparkRenderer() {
  try {
    sparkRenderer.value?.dispose()
  } catch {
    // SparkJS can throw while terminating its worker during Vite hot reload.
  }
}

function applyOrientation() {
  const quaternion = props.controls.fixOrientation
    ? ORIENTATION_FIX_QUATERNION
    : DEFAULT_ORIENTATION_QUATERNION

  activeSplatMesh.value?.quaternion.copy(quaternion)
  activePointCloud.value?.quaternion.copy(quaternion)
}

function fitCameraToActiveObject() {
  if (!camera.value || !orbit.value) return

  fitCameraToBounds({
    camera: camera.value,
    orbit: orbit.value,
    bounds: getActiveBounds({
      splatMesh: activeSplatMesh.value,
      pointCloud: activePointCloud.value,
    }),
  })
}

function addSplatMesh(mesh, meta) {
  disposeActiveObjects()
  mesh.name = meta.assetName
  activeSplatMesh.value = mesh
  scene.value.add(mesh)
  performanceStats.reset()
  updateControls()
  renderModeLabel.value = meta.renderingMode
  emitAssetMeta(meta)
  fitCameraToActiveObject()
}

function addPointCloud(geometry, meta) {
  disposeActiveObjects()
  activePointCloud.value = new THREE.Points(
    geometry,
    createPointCloudMaterial({
      pointSize: props.controls.pointSize,
      opacity: props.controls.opacity,
    }),
  )
  activePointCloud.value.name = meta.assetName
  scene.value.add(activePointCloud.value)
  performanceStats.reset()
  updateControls()
  renderModeLabel.value = meta.renderingMode
  emitAssetMeta(meta)
  fitCameraToActiveObject()
}

async function loadFallbackPointPly(file, originalError, loadStartedAt) {
  if (!uploadedPointGeometry.value || uploadedPointGeometry.value.userData.fileId !== props.uploadedFile.id) {
    uploadedPointGeometry.value?.dispose()
    uploadedPointGeometry.value = await loadNormalizedPlyGeometry(file, props.uploadedFile.id)
  }

  const { geometry, renderedPoints, sourcePoints } = createRenderablePointGeometry(
    uploadedPointGeometry.value,
    renderBudget.value,
  )

  // PLY is ambiguous: SparkJS expects Gaussian splat PLY data, while many files are ordinary point clouds.
  addPointCloud(geometry, {
    assetName: file.name,
    fileSize: formatBytes(file.size),
    loaderStatus: `Loaded as an ordinary PLY point cloud because SparkJS could not decode Gaussian splat data. Spark error: ${originalError}`,
    loadTimeMs: performance.now() - loadStartedAt,
    renderedPoints,
    renderingMode: 'Three.js fallback: ordinary PLY point cloud',
    rendererType: 'Three.js Points',
    sourcePoints,
  })
}

async function loadUploadedAsset() {
  if (!props.uploadedFile?.file || !scene.value) return

  isLoading.value = true
  performanceStats.reset()
  const file = props.uploadedFile.file
  const loadStartedAt = performance.now()
  loadingLabel.value = `Loading ${file.name}`

  try {
    const extension = getFileExtension(file.name)
    const fileType = SUPPORTED_SPLAT_FILE_TYPES[extension]

    if (!fileType) {
      throw new Error('Supported local formats are .ply, .spz, .splat, and .ksplat.')
    }

    const fileBytes = await file.arrayBuffer()
    const mesh = new SplatMesh({
      fileBytes,
      fileName: file.name,
      fileType,
      lod: props.controls.quality === 'high' ? 'quality' : true,
      onProgress: (event) => {
        if (event.lengthComputable) {
          loadingLabel.value = `Loading ${file.name} ${Math.round((event.loaded / event.total) * 100)}%`
        }
      },
    })

    await mesh.initialized
    uploadedPointGeometry.value?.dispose()
    uploadedPointGeometry.value = null
    addSplatMesh(mesh, {
      assetName: file.name,
      fileSize: formatBytes(file.size),
      loaderStatus: 'Loaded locally in the browser through SparkJS; no server upload.',
      loadTimeMs: performance.now() - loadStartedAt,
      renderedPoints: mesh.numSplats,
      renderingMode: `SparkJS ${extension.toUpperCase()} Gaussian splat renderer`,
      rendererType: 'SparkJS',
      sourcePoints: mesh.numSplats,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown load error'

    if (getFileExtension(file.name) === 'ply') {
      await loadFallbackPointPly(file, message, loadStartedAt)
    } else {
      disposeActiveObjects()
      renderModeLabel.value = 'No renderable asset'
      emitAssetMeta({
        assetName: file.name,
        fileSize: formatBytes(file.size),
        loaderStatus: message,
        loadTimeMs: performance.now() - loadStartedAt,
        renderedPoints: 0,
        renderingMode: 'SparkJS loader error',
        rendererType: 'SparkJS',
        sourcePoints: 0,
      })
    }
  } finally {
    isLoading.value = false
  }
}

function rebuildActiveAsset() {
  if (props.uploadedFile?.file) {
    loadUploadedAsset()
    return
  }

  uploadedPointGeometry.value?.dispose()
  uploadedPointGeometry.value = null
  disposeActiveObjects()
  renderModeLabel.value = 'No model loaded'
  performanceStats.reset()
  emitAssetMeta({
    assetName: 'No file',
    fileSize: '-',
    loaderStatus: 'Choose a local file to start.',
    loadTimeMs: 0,
    renderedPoints: 0,
    renderingMode: 'Idle',
    rendererType: '-',
    sourcePoints: 0,
  })
  isLoading.value = false
}

function updateBackground() {
  if (!scene.value || !grid.value) return

  const mode = backgroundModes[props.controls.backgroundMode] ?? backgroundModes.white
  scene.value.background = new THREE.Color(mode.color)
  scene.value.fog = new THREE.Fog(mode.fog, DEFAULT_FOG_NEAR, DEFAULT_FOG_FAR)
  grid.value.material.color.set(mode.grid)
}

function updateSparkSettings() {
  if (!sparkRenderer.value) return

  sparkRenderer.value.lodSplatCount = renderBudget.value
  sparkRenderer.value.maxPixelRadius = Math.round(SPARK_MAX_PIXEL_RADIUS_FACTOR * props.controls.pointSize)
  sparkRenderer.value.minPixelRadius = Math.max(0, props.controls.pointSize * SPARK_MIN_PIXEL_RADIUS_FACTOR)
  sparkRenderer.value.maxStdDev = Math.sqrt(SPARK_MAX_STD_DEV_BASE + props.controls.pointSize * SPARK_MAX_STD_DEV_FACTOR)
  sparkRenderer.value.blurAmount = Math.max(0, (props.controls.pointSize - 1) * SPARK_BLUR_FACTOR)
  sparkRenderer.value.setDirty()
}

function updateControls() {
  updateSparkSettings()

  if (activeSplatMesh.value) {
    applyOrientation()
    activeSplatMesh.value.opacity = props.controls.opacity
    activeSplatMesh.value.updateVersion()
  }

  if (activePointCloud.value?.material?.uniforms) {
    applyOrientation()
    activePointCloud.value.material.uniforms.uPointSize.value = props.controls.pointSize
    activePointCloud.value.material.uniforms.uOpacity.value = props.controls.opacity
  }

  if (grid.value) {
    grid.value.visible = props.controls.showGrid
  }

  updateBackground()
}

function resizeRenderer() {
  if (!viewerEl.value || !renderer.value || !camera.value) return

  const bounds = viewerEl.value.getBoundingClientRect()
  const width = Math.max(bounds.width, 1)
  const height = Math.max(bounds.height, 1)

  renderer.value.setSize(width, height, false)
  renderer.value.setPixelRatio(Math.min(window.devicePixelRatio, RENDERER_PIXEL_RATIO_LIMIT))
  camera.value.aspect = width / height
  camera.value.updateProjectionMatrix()
}

function resetCamera() {
  fitCameraToActiveObject()
}

async function toggleFullscreen() {
  if (!viewerEl.value) return

  if (!document.fullscreenElement) {
    await viewerEl.value.requestFullscreen()
  } else {
    await document.exitFullscreen()
  }
}

function animate(now = performance.now()) {
  animationFrame = window.requestAnimationFrame(animate)

  const stats = performanceStats.update(now)

  if (now - lastFpsEmit > 300) {
    emit('fps', stats.currentFps)
    emitAssetMeta(stats)
    lastFpsEmit = now
  }

  if (now - lastSparkStatsEmit > 850 && sparkRenderer.value && activeSplatMesh.value) {
    emitAssetMeta({
      assetName: activeSplatMesh.value.name || props.dataset.name,
      renderedPoints: sparkRenderer.value.activeSplats || activeSplatMesh.value.numSplats,
      renderingMode: renderModeLabel.value,
      rendererType: 'SparkJS',
      sourcePoints: activeSplatMesh.value.numSplats,
    })
    lastSparkStatsEmit = now
  }

  orbit.value?.update()
  renderer.value?.render(scene.value, camera.value)
}

onMounted(async () => {
  await nextTick()

  scene.value = new THREE.Scene()
  camera.value = new THREE.PerspectiveCamera(CAMERA_FOV, 1, INITIAL_CAMERA_NEAR, INITIAL_CAMERA_FAR)
  renderer.value = new THREE.WebGLRenderer({
    alpha: false,
    antialias: false,
    canvas: canvasEl.value,
    powerPreference: 'high-performance',
  })
  renderer.value.outputColorSpace = THREE.SRGBColorSpace

  sparkRenderer.value = new SparkRenderer({
    enableLod: true,
    lodSplatCount: renderBudget.value,
    maxPixelRadius: Math.round(SPARK_MAX_PIXEL_RADIUS_FACTOR * props.controls.pointSize),
    minAlpha: 0.5 / 255,
    onDirty: () => renderer.value?.render(scene.value, camera.value),
    renderer: renderer.value,
    sortRadial: true,
  })
  scene.value.add(sparkRenderer.value)

  orbit.value = new OrbitControls(camera.value, canvasEl.value)
  orbit.value.enableDamping = true
  orbit.value.dampingFactor = ORBIT_DAMPING_FACTOR
  orbit.value.minDistance = ORBIT_MIN_DISTANCE
  orbit.value.maxDistance = ORBIT_MAX_DISTANCE

  const keyLight = new THREE.DirectionalLight('#ffffff', 1.1)
  keyLight.position.set(3, 5, 4)
  scene.value.add(keyLight)
  scene.value.add(new THREE.AmbientLight('#ffffff', 0.65))

  grid.value = new THREE.GridHelper(DEFAULT_GRID_SIZE, DEFAULT_GRID_DIVISIONS, '#d7d7d7', '#eeeeee')
  grid.value.position.y = DEFAULT_GRID_Y
  grid.value.material.transparent = true
  grid.value.material.opacity = DEFAULT_GRID_OPACITY
  scene.value.add(grid.value)

  camera.value.position.copy(INITIAL_CAMERA_POSITION)
  orbit.value.target.set(0, 0, 0)

  resizeObserver.value = new ResizeObserver(resizeRenderer)
  resizeObserver.value.observe(viewerEl.value)
  resizeRenderer()
  updateControls()
  rebuildActiveAsset()
  animate()
})

watch(
  () => [props.dataset.id, props.controls.quality, props.uploadedFile?.id],
  () => rebuildActiveAsset(),
)

watch(
  () => props.controls,
  () => updateControls(),
  { deep: true },
)

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationFrame)
  resizeObserver.value?.disconnect()
  orbit.value?.dispose()
  disposeActiveObjects()
  uploadedPointGeometry.value?.dispose()
  grid.value?.geometry.dispose()
  grid.value?.material.dispose()
  disposeSparkRenderer()
  renderer.value?.dispose()
})

defineExpose({
  resetCamera,
  toggleFullscreen,
})
</script>

<template>
  <div ref="viewerEl" class="viewer-surface">
    <canvas ref="canvasEl" class="viewer-canvas" aria-label="Interactive Gaussian splat viewer" />

    <div class="viewer-badge">
      <span></span>
      {{ renderModeLabel }}
    </div>

    <div v-if="isLoading" class="viewer-loading" role="status">
      <span class="loader-ring"></span>
      {{ loadingLabel }}
    </div>
  </div>
</template>
