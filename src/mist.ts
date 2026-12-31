import * as THREE from 'three'

/** Ruido suave en 3D, entre 0 y 1. */
const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
`

const barrierVertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vPoint;
  void main() {
    vPoint = position.xy;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const barrierFragment = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform float uGone;
  varying vec2 vPoint;
  ${NOISE}

  /** Trazo nítido del anillo (x) y resplandor que lo rodea (y). */
  vec2 ring(float r, float radius) {
    float d = abs(r - radius);
    return vec2(1.0 - smoothstep(0.01, 0.01 + fwidth(r), d), exp(-d * 11.0));
  }

  void main() {
    float r = length(vPoint);
    float angle = atan(vPoint.y, vPoint.x);
    float closing = 1.0 - uGone * uGone;

    // La bruma gira despacio en espiral, y mucho más cerrada al deshacerse.
    float turn = uTime * 0.3 + 1.8 * (1.0 - r) + uGone * 3.5 * (1.5 - r);
    vec2 p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vPoint;
    float cloud = noise(vec3(p * 2.6, uTime * 0.35)) * 0.65 + noise(vec3(p * 6.0, uTime * 0.6)) * 0.35;

    // Los dos anillos respiran a destiempo y ondulan un poco.
    float breath = sin(uTime * 1.7);
    vec2 inner = ring(r, (0.7 - breath * 0.025 + sin(angle * 4.0 - uTime * 1.6) * 0.012) * closing);
    vec2 outer = ring(r, (0.86 + breath * 0.02 + sin(angle * 5.0 + uTime * 1.3) * 0.012) * closing);
    // Un destello recorre cada anillo, en sentidos contrarios.
    float rings = max(
      inner.x * (0.45 + 0.55 * pow(0.5 + 0.5 * sin(angle + uTime * 1.4), 2.0)),
      outer.x * (0.45 + 0.55 * pow(0.5 + 0.5 * sin(angle * 2.0 - uTime * 1.1), 2.0)));
    float halo = (inner.y * 0.5 + outer.y) * (0.3 + 0.5 * cloud) * (0.85 + breath * 0.15);

    // Portal redondo: se difumina antes de tocar las paredes.
    float inside = 1.0 - smoothstep(0.8, 1.12, r + (cloud - 0.5) * 0.25);
    float veil = inside * (0.1 + 0.55 * smoothstep(0.3, 0.8, cloud));
    float border = 1.0 - smoothstep(0.86, 1.0, max(abs(vPoint.x), abs(vPoint.y)));
    float glow = 0.0;
    float haze = 0.0;

    if (uGone > 0.0) {
      float d = r + (cloud - 0.5) * 1.1;
      // Borde que avanza desde las esquinas hasta el centro.
      float edge = mix(2.0, -0.6, uGone);
      float left = 1.0 - smoothstep(edge - 0.12, edge, d);
      glow = smoothstep(edge - 0.3, edge, d) * left;
      haze = (1.0 - left) * (1.0 - smoothstep(edge, edge + 1.1, d)) * smoothstep(0.25, 0.8, cloud);
      haze *= 1.0 - smoothstep(0.7, 1.0, uGone);
      veil *= left;
      rings *= left;
      halo *= left;
    }

    vec3 color = mix(vec3(0.3, 0.08, 1.0), vec3(0.694, 0.381, 1.0), clamp(rings + glow + halo * 0.6 + haze * 0.4, 0.0, 1.0));
    float alpha = max(veil + halo * 0.55, rings) + glow * 0.55 + haze * 0.6;
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0) * border);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

/** Materiales de un guardián, que se deshacen en bruma cuando `gone` va de 0 a 1. */
export function createGuardianMaterials() {
  const gone = { value: 0 }
  const time = { value: 0 }

  /** Añade a un material de three.js que se deshilache a jirones con el borde encendido. */
  const unravel = <M extends THREE.Material>(material: M): M => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGone = gone
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vLocal;\nuniform float uGone;\n${NOISE}`)
        .replace(
          '#include <opaque_fragment>',
          `if (uGone > 0.0) {
            float shred = noise(vLocal * 9.0) * 0.7 + noise(vLocal * 21.0) * 0.3 - uGone * 1.4;
            if (shred < 0.0) discard;
            outgoingLight += vec3(0.6, 0.3, 1.0) * (1.0 - smoothstep(0.0, 0.14, shred));
          }
          #include <opaque_fragment>`,
        )
    }
    return material
  }

  const materials = {
    robe: unravel(new THREE.MeshLambertMaterial({ color: '#3b2a63', emissive: '#1a1035', side: THREE.DoubleSide })),
    hood: unravel(new THREE.MeshLambertMaterial({ color: '#4a3578', emissive: '#20143f' })),
    face: unravel(new THREE.MeshBasicMaterial({ color: '#07040f' })),
    eyes: unravel(new THREE.MeshBasicMaterial({ color: '#d9a6ff' })),
    barrier: new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: time, uGone: gone },
      vertexShader: barrierVertex,
      fragmentShader: barrierFragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
    }),
  }

  return {
    ...materials,
    update(seconds: number, progress: number) {
      time.value = seconds
      gone.value = progress
    },
    dispose: () => Object.values(materials).forEach((m) => m.dispose()),
  }
}
