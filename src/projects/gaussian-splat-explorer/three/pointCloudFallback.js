import * as THREE from 'three'
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js'
import { NORMALIZED_MODEL_SIZE, POINT_SCALE } from './renderingConstants'

export function getFileExtension(name) {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

export function normalizeGeometry(geometry) {
  const normalized = geometry.clone()
  normalized.computeBoundingBox()

  const bounds = normalized.boundingBox
  if (!bounds) return normalized

  const center = new THREE.Vector3()
  const size = new THREE.Vector3()
  bounds.getCenter(center)
  bounds.getSize(size)

  const longestSide = Math.max(size.x, size.y, size.z) || 1
  const scale = NORMALIZED_MODEL_SIZE / longestSide

  normalized.translate(-center.x, -center.y, -center.z)
  normalized.scale(scale, scale, scale)
  normalized.computeBoundingSphere()
  normalized.computeBoundingBox()

  return normalized
}

export async function loadNormalizedPlyGeometry(file, fileId) {
  const buffer = await file.arrayBuffer()
  const parsedGeometry = new PLYLoader().parse(buffer)
  const normalizedGeometry = normalizeGeometry(parsedGeometry)
  normalizedGeometry.userData.fileId = fileId
  parsedGeometry.dispose()

  return normalizedGeometry
}

function colorFromPosition(x, y, z) {
  return [
    THREE.MathUtils.clamp(0.58 + y * 0.08, 0.34, 0.86),
    THREE.MathUtils.clamp(0.55 + z * 0.06, 0.34, 0.82),
    THREE.MathUtils.clamp(0.5 + x * 0.05, 0.32, 0.78),
  ]
}

function readColor(sourceColor, sourceIndex, component) {
  const value = component === 0
    ? sourceColor.getX(sourceIndex)
    : component === 1
      ? sourceColor.getY(sourceIndex)
      : sourceColor.getZ(sourceIndex)

  return value > 1 ? value / 255 : value
}

export function createRenderablePointGeometry(sourceGeometry, budget) {
  const sourcePosition = sourceGeometry.getAttribute('position')
  const sourceColor = sourceGeometry.getAttribute('color')

  if (!sourcePosition?.count) {
    throw new Error('No vertex positions were found in this PLY file.')
  }

  const targetCount = Math.min(sourcePosition.count, budget)
  const positions = new Float32Array(targetCount * 3)
  const colors = new Float32Array(targetCount * 3)
  const scales = new Float32Array(targetCount)

  // The fallback keeps interaction cheap by sampling ordinary PLY vertices deterministically.
  const stride = Math.max(Math.floor(sourcePosition.count / targetCount), 1)

  for (let targetIndex = 0; targetIndex < targetCount; targetIndex += 1) {
    const sourceIndex = Math.min(targetIndex * stride, sourcePosition.count - 1)
    const x = sourcePosition.getX(sourceIndex)
    const y = sourcePosition.getY(sourceIndex)
    const z = sourcePosition.getZ(sourceIndex)

    positions[targetIndex * 3] = x
    positions[targetIndex * 3 + 1] = y
    positions[targetIndex * 3 + 2] = z

    if (sourceColor) {
      colors[targetIndex * 3] = readColor(sourceColor, sourceIndex, 0)
      colors[targetIndex * 3 + 1] = readColor(sourceColor, sourceIndex, 1)
      colors[targetIndex * 3 + 2] = readColor(sourceColor, sourceIndex, 2)
    } else {
      const generatedColor = colorFromPosition(x, y, z)
      colors[targetIndex * 3] = generatedColor[0]
      colors[targetIndex * 3 + 1] = generatedColor[1]
      colors[targetIndex * 3 + 2] = generatedColor[2]
    }

    scales[targetIndex] = POINT_SCALE
  }

  const renderGeometry = new THREE.BufferGeometry()
  renderGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  renderGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  renderGeometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
  renderGeometry.computeBoundingSphere()
  renderGeometry.computeBoundingBox()

  return {
    geometry: renderGeometry,
    renderedPoints: targetCount,
    sourcePoints: sourcePosition.count,
  }
}
