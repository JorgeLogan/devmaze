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

/** Mitad del lado del plano en el que se pinta el orbe, con sitio para el halo. */
const ORB_REACH = 0.3
const ORB_RADIUS = 0.08

const orbVertex = /* glsl */ `
  uniform float uScale;
  varying vec2 vPoint;
  void main() {
    vPoint = position.xy;
    // Siempre de cara a la cámara, y un poco por delante para tapar la punta del báculo.
    vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    center.xy += position.xy * uScale;
    center.z += ${ORB_RADIUS} * uScale;
    gl_Position = projectionMatrix * center;
  }
`

const orbFragment = /* glsl */ `
  #include <common>
  uniform float uTime;
  varying vec2 vPoint;
  ${NOISE}

  void main() {
    float r = length(vPoint) / ${ORB_RADIUS};
    float aa = fwidth(r);
    float ball = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
    float breath = 0.5 + 0.5 * sin(uTime * 1.7);

    // Profundidad que tendría la esfera en este punto: el ruido la envuelve al girar.
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec2 p = vPoint / ${ORB_RADIUS};
    float turn = uTime * 0.7;
    vec3 q = vec3(p.x * cos(turn) + z * sin(turn), p.y, z * cos(turn) - p.x * sin(turn));
    float cloud = noise(q * 2.2 + vec3(0.0, uTime * 0.4, 0.0)) * 0.65 + noise(q * 5.0 - vec3(0.0, uTime * 0.6, 0.0)) * 0.35;

    // Fondo oscuro, con filamentos de energía donde el ruido cruza su valor medio.
    float veins = pow(1.0 - min(abs(cloud - 0.5) * 5.0, 1.0), 3.0);
    vec3 color = mix(vec3(0.0, 0.03, 0.22), vec3(0.01, 0.2, 0.75), smoothstep(0.3, 0.7, cloud));
    color += vec3(0.15, 0.6, 1.0) * veins * (0.7 + 0.5 * breath);
    color += vec3(0.05, 0.4, 0.9) * pow(1.0 - z, 2.0);
    // Reflejo fijo arriba a la izquierda, como en un cristal.
    color += 0.7 * (1.0 - smoothstep(0.02, 0.2, length(p - vec2(-0.4, 0.45))));

    float outside = max(r - 1.0, 0.0);
    float angle = atan(vPoint.y, vPoint.x);
    float wisps = 0.8 + 0.2 * sin(angle * 3.0 + uTime * 1.1) * sin(angle * 2.0 - uTime * 0.8);
    float halo = exp(-outside * 1.7) * (0.6 + 0.25 * breath) * wisps;
    halo *= 1.0 - smoothstep(0.5, 1.0, length(vPoint) / ${ORB_REACH});

    gl_FragColor = vec4(mix(vec3(0.03, 0.35, 1.0), color, ball), max(ball, halo));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/** Orbe del báculo: una esfera perfecta con energía girando dentro y un halo que respira. */
export function createOrb(scale: number) {
  const time = { value: 0 }
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uScale: { value: scale } },
    vertexShader: orbVertex,
    fragmentShader: orbFragment,
    transparent: true,
    depthWrite: false,
  })
  return {
    size: ORB_REACH * 2,
    material,
    update(seconds: number) {
      time.value = seconds
    },
    dispose: () => material.dispose(),
  }
}
