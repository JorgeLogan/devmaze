import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec2 vPoint;
  void main() {
    vPoint = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uProgress;
  uniform vec3 uColor;
  varying vec2 vPoint;

  void main() {
    // De la derecha (0) a la izquierda (1), pasando por delante.
    float along = atan(vPoint.y, vPoint.x) / 3.14159;
    if (along < 0.0) discard;
    float head = uProgress * 1.7;
    float behind = head - along;
    float trail = step(0.0, behind) * exp(-behind * 1.5);
    // Media luna: ancha en el centro y afilada en las puntas.
    float width = 0.5 * sin(along * 3.14159) + 0.001;
    float across = (1.0 - length(vPoint)) / width;
    float edge = step(0.0, across) * pow(max(0.0, 1.0 - across), 1.3);
    float alpha = trail * edge * (1.0 - smoothstep(0.75, 1.0, uProgress));
    gl_FragColor = vec4(mix(uColor, vec3(1.0), edge * edge) * 1.4, alpha);
    #include <colorspace_fragment>
  }
`

/** Estela del tajo: una media luna de radio 1 que se dibuja de derecha a izquierda. */
export function createSlash(color: string) {
  const progress = { value: 0 }
  const material = new THREE.ShaderMaterial({
    uniforms: { uProgress: progress, uColor: { value: new THREE.Color(color) } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
  return {
    material,
    /** De 0 a 1. */
    update(value: number) {
      progress.value = value
    },
    dispose: () => material.dispose(),
  }
}
