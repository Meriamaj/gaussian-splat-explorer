import * as THREE from 'three'
import {
  CAMERA_FAR_MULTIPLIER,
  CAMERA_NEAR_DIVISOR,
  DEFAULT_CAMERA_OFFSET,
  DEFAULT_CAMERA_RADIUS,
  MIN_CAMERA_FAR,
  MIN_CAMERA_NEAR,
} from './renderingConstants'

export function getActiveBounds({ splatMesh, pointCloud }) {
  if (splatMesh) {
    const box = splatMesh.getBoundingBox(true)
    if (box && !box.isEmpty()) return box
  }

  if (pointCloud) {
    pointCloud.geometry.computeBoundingBox()
    const box = pointCloud.geometry.boundingBox
    if (box && !box.isEmpty()) return box
  }

  return new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1))
}

export function fitCameraToBounds({ camera, orbit, bounds }) {
  const center = new THREE.Vector3()
  const size = new THREE.Vector3()
  bounds.getCenter(center)
  bounds.getSize(size)

  const radius = Math.max(size.length() * 0.5, DEFAULT_CAMERA_RADIUS)

  orbit.target.copy(center)
  camera.position.set(
    center.x + radius * DEFAULT_CAMERA_OFFSET.x,
    center.y + radius * DEFAULT_CAMERA_OFFSET.y,
    center.z + radius * DEFAULT_CAMERA_OFFSET.z,
  )
  camera.near = Math.max(radius / CAMERA_NEAR_DIVISOR, MIN_CAMERA_NEAR)
  camera.far = Math.max(radius * CAMERA_FAR_MULTIPLIER, MIN_CAMERA_FAR)
  camera.updateProjectionMatrix()
  orbit.update()
}
