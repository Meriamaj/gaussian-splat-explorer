<script setup>
import { backgroundModes, qualityPresets } from './datasets'

defineProps({
  controls: {
    type: Object,
    required: true,
  },
  uploadMessage: {
    type: String,
    default: '',
  },
  uploadFileInfo: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits([
  'update-control',
  'reset-camera',
  'toggle-fullscreen',
  'file-selected',
])

function updateControl(key, value) {
  emit('update-control', { key, value })
}

function handleFile(file) {
  if (file) {
    emit('file-selected', file)
  }
}

function handleFileInput(event) {
  handleFile(event.target.files?.[0])
  event.target.value = ''
}

function handleDrop(event) {
  handleFile(event.dataTransfer.files?.[0])
}
</script>

<template>
  <section class="controls-panel" aria-label="Viewer controls">
    <div
      class="upload-zone"
      @dragover.prevent
      @drop.prevent="handleDrop"
    >
      <div>
        <span>File</span>
        <strong>{{ uploadFileInfo?.name ?? 'No file selected' }}</strong>
      </div>
      <label class="upload-button">
        Upload
        <input
          type="file"
          accept=".ply,.splat,.spz,.ksplat"
          @change="handleFileInput"
        />
      </label>
    </div>

    <p class="upload-note">
      {{ uploadMessage || '.ply .spz .splat .ksplat' }}
    </p>

    <label class="field">
      <span>Size</span>
      <input
        :value="controls.pointSize"
        type="range"
        min="0.35"
        max="3"
        step="0.05"
        @input="updateControl('pointSize', Number($event.target.value))"
      />
      <output>{{ controls.pointSize.toFixed(2) }}</output>
    </label>

    <label class="field">
      <span>Opacity</span>
      <input
        :value="controls.opacity"
        type="range"
        min="0.2"
        max="1"
        step="0.01"
        @input="updateControl('opacity', Number($event.target.value))"
      />
      <output>{{ Math.round(controls.opacity * 100) }}%</output>
    </label>

    <label class="field field--select">
      <span>Background</span>
      <select
        :value="controls.backgroundMode"
        @change="updateControl('backgroundMode', $event.target.value)"
      >
        <option v-for="(mode, key) in backgroundModes" :key="key" :value="key">
          {{ mode.label }}
        </option>
      </select>
    </label>

    <div class="toggle-line">
      <span>Grid</span>
      <button
        class="toggle"
        type="button"
        :aria-pressed="controls.showGrid"
        @click="updateControl('showGrid', !controls.showGrid)"
      >
        {{ controls.showGrid ? 'On' : 'Off' }}
      </button>
    </div>

    <div class="toggle-line">
      <span>Fix orientation</span>
      <button
        class="toggle"
        type="button"
        :aria-pressed="controls.fixOrientation"
        @click="updateControl('fixOrientation', !controls.fixOrientation)"
      >
        {{ controls.fixOrientation ? 'On' : 'Off' }}
      </button>
    </div>

    <fieldset class="quality-field">
      <legend>Quality</legend>
      <div class="segmented-control">
        <button
          v-for="(preset, key) in qualityPresets"
          :key="key"
          type="button"
          :class="{ 'is-active': controls.quality === key }"
          @click="updateControl('quality', key)"
        >
          {{ preset.label }}
        </button>
      </div>
    </fieldset>

    <div class="action-row">
      <button class="tool-button" type="button" @click="emit('reset-camera')">
        Reset
      </button>
      <button class="tool-button" type="button" @click="emit('toggle-fullscreen')">
        Fullscreen
      </button>
    </div>
  </section>
</template>
