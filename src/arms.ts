import * as THREE from 'three'
import type { HeroId } from './heroes'
import * as models from './models'
import type { Model } from './models'

const lambert = (color: string) =>
  new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.2, flatShading: true })
// Sin un entorno que reflejar, un metal físico se ve negro: el brillo lo pone el reflejo especular.
const metal = (color: string) =>
  new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.2,
    specular: '#8a8478',
    shininess: 40,
    flatShading: true,
  })

/** Los colores planos del modelo, por el nombre de su material en Blender. */
const MATERIALS: Record<string, THREE.Material> = {
  Iron: metal('#b9b4b8'),
  Gold: metal('#e0b437'),
  Bronze: metal('#6b8b4e'),
  Handle: lambert('#632b23'),
  Wood: lambert('#86481c'),
  Rope: lambert('#c9c07a'),
  ArrowIron: metal('#d0b6ac'),
  ArrowWood: lambert('#9d6e56'),
  Tail: lambert('#e7d966'),
  StaffWood: lambert('#58774f'),
}

/** La piel y el brazal de cada héroe. */
const ARMS: Record<HeroId, Record<string, THREE.Material>> = {
  warrior: { Skin: lambert('#c68f6a'), WristArmor: lambert('#7d2f22') },
  thief: { Skin: lambert('#b98663'), WristArmor: lambert('#4a3a5c') },
  archer: { Skin: lambert('#cf9c76'), WristArmor: lambert('#3f6b34') },
  mage: { Skin: lambert('#d3a583'), WristArmor: lambert('#2f4a86') },
}

/** Un modelo listo para <mesh>: una geometría con un grupo por color. */
function build(model: Model, materials = MATERIALS) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(model.positions, 3))
  const names = Object.keys(model.parts)
  geometry.setIndex(names.flatMap((name) => model.parts[name]))
  let start = 0
  names.forEach((name, i) => {
    geometry.addGroup(start, model.parts[name].length, i)
    start += model.parts[name].length
  })
  return { geometry, material: names.map((name) => materials[name]) }
}

/** Afila la hoja de la daga: más estrecha, más fina y algo más larga. La guarda y el mango no cambian. */
function slimBlade(geometry: THREE.BufferGeometry) {
  const guard = 0.14
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    if (y < guard) continue
    position.setXYZ(i, position.getX(i) * 0.75, guard + (y - guard) * 1.25, position.getZ(i) * 0.58)
  }
}

export const SWORD = build(models.sword)
// Una cara de la guarda viene en dorado: se iguala con el resto.
export const DAGGER = build(models.dagger, { ...MATERIALS, Gold: MATERIALS.Bronze })
slimBlade(DAGGER.geometry)
export const BOW = build(models.bow)
export const ARROW = build(models.arrow)

// La gema del modelo solo marca el sitio: en el juego la pinta el orbe de energía.
const { StaffJewel, StaffWood } = models.staff.parts
export const STAFF = build({ ...models.staff, parts: { StaffWood } })
export const JEWEL = new THREE.Box3()
  .setFromPoints(StaffJewel.map((i) => new THREE.Vector3().fromArray(models.staff.positions, i * 3)))
  .getCenter(new THREE.Vector3())

export const ROPE = build(models.ropeRelaxed)

/** Lo que retrocede el centro de la cuerda, y con él la flecha, del reposo a la tensión total. */
export const DRAW_LENGTH = 0.7043

/** Tensa la cuerda: 0 en reposo, 1 como el modelo tensado. */
export function drawRope(amount: number) {
  const position = ROPE.geometry.getAttribute('position') as THREE.BufferAttribute
  const { positions: relaxed } = models.ropeRelaxed
  const { positions: drawn } = models.ropeDrawn
  for (let i = 0; i < relaxed.length; i++) position.array[i] = relaxed[i] + (drawn[i] - relaxed[i]) * amount
  position.needsUpdate = true
}

/** La muñeca en el modelo: aquí empieza el brazal. */
const WRIST = new THREE.Vector3(0.015, 0, 0.111)
const AXIS = new THREE.Vector3(1, 0, 0)
const vertex = new THREE.Vector3()

/** El brazo de un héroe. `bulk` engorda del brazal hacia atrás, sin tocar la mano. */
export function createArm(hero: HeroId, bulk: number) {
  const { geometry, material } = build(models.hand, ARMS[hero])
  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const rest = models.hand.positions

  return {
    geometry,
    material,
    /** Dobla la muñeca. El brazal y el brazo giran enteros: solo cede la piel de la mano que los une. */
    bend(angle: number) {
      for (let i = 0; i < position.count; i++) {
        vertex.fromArray(rest, i * 3)
        if (vertex.z < 0.11) continue
        vertex.sub(WRIST)
        vertex.x *= bulk
        vertex.y *= bulk
        vertex.applyAxisAngle(AXIS, angle).add(WRIST)
        position.setXYZ(i, vertex.x, vertex.y, vertex.z)
      }
      position.needsUpdate = true
    },
    dispose: () => geometry.dispose(),
  }
}
