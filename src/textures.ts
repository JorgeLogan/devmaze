import * as THREE from 'three'

/** Texturas dibujadas en un canvas: el proyecto no necesita descargar ninguna imagen. */

const SIZE = 256

// Aleatorio con semilla, para que las piedras salgan siempre iguales.
function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function canvasTexture(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

function speckle(ctx: CanvasRenderingContext2D, rand: () => number, amount: number) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.13)'
    const r = 1 + rand() * 3
    ctx.fillRect(rand() * SIZE, rand() * SIZE, r, r)
  }
}

function stones(seed: number, rows: number, cols: number, offset: boolean, hue: number) {
  return canvasTexture((ctx) => {
    const rand = random(seed)
    ctx.fillStyle = '#1b1815'
    ctx.fillRect(0, 0, SIZE, SIZE)
    const w = SIZE / cols
    const h = SIZE / rows
    for (let row = 0; row < rows; row++) {
      const shift = offset && row % 2 ? w / 2 : 0
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = `hsl(${hue + rand() * 12}, ${8 + rand() * 8}%, ${40 + rand() * 16}%)`
        const x = col * w + shift
        // La piedra que se sale por la derecha se repite por la izquierda.
        for (const px of x + w > SIZE ? [x, x - SIZE] : [x]) {
          ctx.beginPath()
          ctx.roundRect(px + 2, row * h + 2, w - 4, h - 4, 6)
          ctx.fill()
        }
      }
    }
    speckle(ctx, rand, 1800)
  })
}

function wood() {
  return canvasTexture((ctx) => {
    const rand = random(77)
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `hsl(27, 45%, ${27 + rand() * 9}%)`
      ctx.fillRect(i * 64, 0, 64, SIZE)
      ctx.fillStyle = '#140c06'
      ctx.fillRect(i * 64, 0, 3, SIZE)
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'
      for (let j = 0; j < 6; j++) {
        const x = i * 64 + 6 + rand() * 52
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.bezierCurveTo(x + 5, 80, x - 5, 170, x, SIZE)
        ctx.stroke()
      }
    }
    speckle(ctx, rand, 500)
  })
}

/** Grieta sobre fondo transparente. Con `glow`, el halo que ve el ladrón. */
function crack(glow: boolean) {
  return canvasTexture((ctx) => {
    const rand = random(5)
    const line = (x: number, y: number, dx: number, steps: number, width: number) => {
      for (let i = 0; i < steps; i++) {
        const nx = x + dx + (rand() - 0.5) * 30
        const ny = y + 13 + rand() * 9
        ctx.lineWidth = glow ? width + 3 : width * (1 - i / (steps * 1.4))
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        if (width > 6 && i % 3 === 1) line(nx, ny, rand() > 0.5 ? 13 : -13, 4, width * 0.45)
        x = nx
        y = ny
      }
    }
    ctx.lineCap = 'round'
    ctx.strokeStyle = glow ? '#7dfff0' : '#050302'
    if (glow) {
      ctx.shadowColor = '#22e6d2'
      ctx.shadowBlur = 22
    }
    line(122, 22, 0, 12, 9)
  })
}

export const crackTexture = crack(false)
export const crackGlowTexture = crack(true)
export const wallTexture = stones(11, 6, 3, true, 28)
export const floorTexture = stones(23, 2, 2, false, 32)
export const ceilingTexture = stones(37, 3, 3, true, 22)
export const woodTexture = wood()
