import * as THREE from 'three'
import {
  MAX_POINT_SIZE,
  MIN_POINT_SIZE,
  POINT_ALPHA_INNER_RADIUS,
  POINT_ALPHA_OUTER_RADIUS,
  POINT_ALPHA_THRESHOLD,
  POINT_SIZE_DISTANCE_FACTOR,
} from './renderingConstants'

export function createPointCloudMaterial({ pointSize, opacity }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPointSize: { value: pointSize },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      attribute float aScale;
      uniform float uPointSize;
      varying vec3 vColor;

      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(
          aScale * uPointSize * (${POINT_SIZE_DISTANCE_FACTOR.toFixed(1)} / max(-mvPosition.z, 0.35)),
          ${MIN_POINT_SIZE.toFixed(1)},
          ${MAX_POINT_SIZE.toFixed(1)}
        );
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;

      void main() {
        vec2 centered = gl_PointCoord - vec2(0.5);
        float radius = dot(centered, centered);
        float alpha = smoothstep(${POINT_ALPHA_OUTER_RADIUS}, ${POINT_ALPHA_INNER_RADIUS}, radius) * uOpacity;
        if (alpha < ${POINT_ALPHA_THRESHOLD}) discard;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  })
}
