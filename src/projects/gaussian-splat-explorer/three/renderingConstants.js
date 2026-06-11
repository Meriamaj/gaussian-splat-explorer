import * as THREE from 'three'
import { SplatFileType } from '@sparkjsdev/spark'

export const SUPPORTED_SPLAT_FILE_TYPES = {
  ply: SplatFileType.PLY,
  spz: SplatFileType.SPZ,
  splat: SplatFileType.SPLAT,
  ksplat: SplatFileType.KSPLAT,
}

export const DEFAULT_QUALITY_BUDGET = 12000
export const CAMERA_FOV = 50
export const INITIAL_CAMERA_POSITION = new THREE.Vector3(4, 2.6, 4.8)
export const INITIAL_CAMERA_NEAR = 0.05
export const INITIAL_CAMERA_FAR = 100
export const RENDERER_PIXEL_RATIO_LIMIT = 2
export const ORBIT_DAMPING_FACTOR = 0.08
export const ORBIT_MIN_DISTANCE = 0.35
export const ORBIT_MAX_DISTANCE = 16

export const NORMALIZED_MODEL_SIZE = 3.4
export const POINT_SIZE_DISTANCE_FACTOR = 220
export const MIN_POINT_SIZE = 1
export const MAX_POINT_SIZE = 46
export const POINT_SCALE = 0.86
export const POINT_ALPHA_OUTER_RADIUS = 0.25
export const POINT_ALPHA_INNER_RADIUS = 0.02
export const POINT_ALPHA_THRESHOLD = 0.015

export const DEFAULT_CAMERA_OFFSET = new THREE.Vector3(1.5, 0.95, 1.95)
export const DEFAULT_CAMERA_RADIUS = 1
export const CAMERA_NEAR_DIVISOR = 160
export const CAMERA_FAR_MULTIPLIER = 18
export const MIN_CAMERA_NEAR = 0.01
export const MIN_CAMERA_FAR = 40

export const DEFAULT_FOG_NEAR = 7
export const DEFAULT_FOG_FAR = 15

export const DEFAULT_GRID_SIZE = 6
export const DEFAULT_GRID_DIVISIONS = 12
export const DEFAULT_GRID_Y = -1.85
export const DEFAULT_GRID_OPACITY = 0.34

export const SPARK_MAX_PIXEL_RADIUS_FACTOR = 48
export const SPARK_MIN_PIXEL_RADIUS_FACTOR = 0.12
export const SPARK_MAX_STD_DEV_BASE = 5.5
export const SPARK_MAX_STD_DEV_FACTOR = 2.5
export const SPARK_BLUR_FACTOR = 0.08

export const ORIENTATION_FIX_QUATERNION = new THREE.Quaternion(1, 0, 0, 0)
export const DEFAULT_ORIENTATION_QUATERNION = new THREE.Quaternion()
