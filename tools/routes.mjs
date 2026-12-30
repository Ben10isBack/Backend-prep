// ByteTrail routes. Each unit is one native pixel, with 16px ground tiles.
// Run with node tools/routes.mjs. Only the finished backgrounds ship to the browser.
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'
const W = 480,
  H = 160
const raster = new Uint32Array(W * H)
const colors = (spec) => spec.split(' ').map((v) => parseInt(v, 16))
const [ink, brown, wood, oak, tan, cream, white, cyan, sky, blue, red, orange, yellow] = colors(
  '34304a 734550 b16847 e6a859 ffda91 fff1c9 ffffee a0ffff 5ad5ff 4178c4 db4759 ff8450 fff06e',
)
function rect(x, y, w, h, c) {
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
    if (x < W && x + w > 0) raster.fill(c, j * W + Math.max(0, x), j * W + Math.min(W, x + w))
}
function dot(x, y, c) {
  rect(x, y, 1, 1, c)
}
function line(x, y, u, v, c) {
  const n = Math.max(1, Math.abs(u - x), Math.abs(v - y))
  for (let i = 0; i <= n; i++)
    dot(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), c)
}
function box(x, y, w, h, c, b = ink) {
  rect(x, y, w, h, b)
  rect(x + 1, y + 1, w - 2, h - 2, c)
}
function oval(x, y, w, h, c) {
  for (let j = -h; j <= h; j++) {
    const r = Math.round(w * Math.sqrt(1 - (j * j) / (h * h + 0.2)))
    rect(x - r, y + j, r * 2 + 1, 1, c)
  }
}
let seed
function random(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((n * seed) / 4294967296)
}
const schemes = {
  // lawn, pathway, foliage, roof shingles, water
  grass: [
    '449b69 69c57a 8bdd84 a0e783 b9f692',
    'd29859 ebbb6c ffd984 ffe79f',
    '125359 147560 20985d 32bb60 78dc54 b2f65d',
    '813245 c7444d f06552 ff9561 ffd38a',
    '2468be 398fe0 4bb2f5 6de4fb befff7',
  ],
  water: [
    '32a994 62d398 86e6a2 a6f6a0 caffab',
    'd19560 eec27e ffe39e fff3bd',
    '165570 137576 12a47b 21c786 6be572 bfff80',
    '2e3e84 306abf 399def 65d6ff b5ffff',
    '1859bc 217ddc 32a5f6 63dffe d6ffff',
  ],
  fire: [
    '54694a 83994f a7be6b bed37a e0e69b',
    'a45f42 da935c f5bc7b ffda94',
    '582940 813443 ae4941 dc6343 f28d46 ffbd65',
    '642b3a 99313b d44934 f57843 ffba6d',
    '2c6577 37878e 58b6b1 86d8c7 cbf7df',
  ],
  electric: [
    '739344 96b54d bcd95d d6e964 e8fc89',
    'c58a42 dfaa53 f6cd6a fff098',
    '264351 226254 388448 65ae43 a4d83f e0fa61',
    '864027 cc7425 f6b627 ffdd42 fffba3',
    '345db0 4289c3 63b2ef 87e6fa e4ffff',
  ],
  ghost: [
    '373563 4a497d 615991 726aaa 9d8aca',
    '453564 695481 8a74a6 af91b4',
    '1c183c 312155 4b2b74 7341a0 9858bd d47bdf',
    '302142 533073 794aa4 a466d5 d9aafe',
    '292055 3d2e70 514292 8653bd ccaaff',
  ],
  eevee: [
    '988238 bca445 dbbf59 f4d96d fff190',
    'b56d42 d99151 f8b962 ffd983',
    '6a3731 9c402b ce602b f7902f ffb936 ffee76',
    '683048 9f4438 c56536 e88e4e ffd178',
    '2777b1 369abe 58c3d4 8de4e2 dffff6',
  ],
  espeon: [
    '689386 8bbb92 addb9f cdeb9f f4ffb5',
    'c2847f e8a798 ffccb1 ffe1c9',
    '623561 a55383 e071a6 f49dc3 ffc3df ffe7ed',
    '533460 7f478d b464a4 f285bb ffc5d9',
    '4356af 567dd0 83aeed bcdafa ffeaff',
  ],
  umbreon: [
    '1d3157 27416c 305789 406b9b 5483b6',
    '313564 4b5085 686fa0 898fbe',
    '101c3c 192855 1b3a79 225198 3276bc 4b9fe3',
    '1b204a 353573 454a98 696ac5 9591ef',
    '0b1e49 142f6f 204b95 3379cf 85ddff',
  ],
}
let lawn, dirt, leaf, roof, water, night, fire, ghost
function terrain() {
  rect(0, 0, W, H, lawn[2])
  for (let i = 0; i < 1850; i++) {
    const x = random(W),
      y = random(H)
    rect(x, y, random(4) + 1, 1, lawn[random(2) ? 1 : 3])
    if (i % 8 === 0) {
      line(x, y, x + 2, y + 2, lawn[1])
      line(x + 3, y + 2, x + 5, y - 1, lawn[1])
      rect(x + 2, y, 2, 1, lawn[4])
    }
  }
}
function trail(x, y, w, h) {
  rect(x - 2, y - 2, w + 4, h + 4, dirt[1])
  rect(x - 1, y - 1, w + 2, h + 2, dirt[3])
  rect(x, y, w, h, dirt[2])
  for (let i = 0; i < (w * h) / 40; i++) {
    const a = x + random(w),
      b = y + random(h)
    rect(a, b, random(3) + 1, 1, dirt[1])
    rect(a, b + 1, 2, 1, dirt[3])
  }
  for (let i = x; i < x + w; i += 4) {
    rect(i, y - 2, random(4) + 1, random(3) + 1, dirt[3])
    rect(i, y + h, random(4) + 1, random(3) + 1, dirt[1])
  }
}
// Blend overlapping trails at a junction.
function joinPath(x, y, w, h) {
  rect(x, y, w, h, dirt[2])
  for (let i = 0; i < (w * h) / 50; i++) {
    const a = x + random(w),
      b = y + random(h)
    rect(a, b, 3, 1, dirt[1])
    rect(a, b + 1, 3, 1, dirt[3])
  }
}
function tuft(x, y) {
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 5; i++) {
      const a = x + i * 3 + (j % 2),
        b = y + j * 5
      line(a - 1, b, a + 2, b + 4, leaf[1])
      rect(a, b + 2, 3, 4, leaf[2])
      line(a + 1, b + 3, a + 3, b, leaf[4])
      dot(a, b + 1, leaf[5])
      dot(a + 2, b + 5, leaf[1])
    }
  }
}
function flowers(x, y, n, base = red, tip = cream) {
  for (let i = 0; i < n; i++) {
    const a = x + i * 8,
      b = y + (i % 2) * 4
    oval(a, b + 3, 3, 1, lawn[0])
    line(a - 3, b + 1, a, b + 3, leaf[3])
    line(a + 3, b, a + 1, b + 3, leaf[1])
    rect(a - 2, b - 1, 5, 3, base)
    rect(a - 1, b - 2, 3, 5, base)
    dot(a - 2, b - 1, tip)
    rect(a - 1, b - 2, 2, 1, tip)
    dot(a + 2, b, tip)
    rect(a - 1, b, 2, 1, yellow)
  }
}
// Banded crowns with small clusters of leaves and scalloped low branches.
function tree(x, y, p = leaf) {
  oval(x, y - 1, 13, 4, lawn[0])
  rect(x - 5, y - 11, 11, 12, ink)
  rect(x - 3, y - 7, 6, 7, brown)
  rect(x - 2, y - 6, 2, 6, wood)
  for (const [cx, cy, r] of [
    [0, -15, 15],
    [-2, -21, 12],
    [1, -27, 9],
    [0, -32, 6],
  ]) {
    const a = x + cx,
      b = y + cy
    oval(a, b, r, 9, p[0])
    oval(a, b - 1, r - 1, 8, p[1])
    oval(a - 1, b - 3, r - 3, 6, p[2])
  }
  for (const [dy, w] of [
    [-10, 11],
    [-16, 12],
    [-22, 10],
    [-28, 7],
    [-34, 4],
  ]) {
    for (let dx = -w; dx <= w; dx += 5) {
      const a = x + dx,
        b = y + dy - Math.floor((w - Math.abs(dx)) / 4) + (dx % 2)
      const shade = dy === -10 || dx > 7 ? 1 : dy === -16 || dx > 4 ? 2 : 3
      oval(a, b, 3, 3, p[shade - 1])
      oval(a, b - 2, 3, 3, p[shade])
      rect(a - 2, b - 4, 4, 2, p[shade + 1])
      rect(a - 3, b - 3, 2, 3, p[shade + 1])
      if (dx <= 4) {
        rect(a - 2, b - 4, 2, 1, p[shade + 2])
        dot(a - 1, b - 1, p[shade + 1])
      }
    }
  }
  rect(x - 2, y - 40, 5, 1, p[0])
  rect(x - 4, y - 39, 9, 1, p[0])
  rect(x - 3, y - 38, 5, 1, p[5])
}
function grove(x, y, n, step = 32) {
  for (let i = 0; i < n; i++) tree(x + i * step, y)
}
function fence(x, y, n) {
  const [dark, post, shine] = night ? [ink, roof[2], roof[4]] : [brown, tan, cream]
  rect(x, y + 2, n * 16 + 5, 2, lawn[0])
  for (const d of [-9, -5]) {
    rect(x, y + d, n * 16, 4, dark)
    rect(x, y + d, n * 16, 2, post)
    rect(x, y + d, n * 16, 1, shine)
  }
  for (let i = 0; i <= n; i++) {
    const a = x + i * 16
    box(a, y - 12, 6, 14, post, dark)
    rect(a + 1, y - 11, 1, 12, shine)
    rect(a + 1, y - 12, 4, 2, shine)
    rect(a + 1, y - 1, 4, 2, night ? roof[1] : wood)
  }
}
function sign(x, y) {
  rect(x - 3, y, 8, 2, lawn[0])
  box(x - 2, y - 10, 5, 11, wood)
  box(x - 8, y - 17, 18, 12, oak)
  rect(x - 6, y - 15, 14, 7, cream)
  rect(x - 4, y - 13, 10, 1, wood)
  rect(x - 4, y - 11, 7, 1, wood)
}
function sparkle(x, y, c) {
  rect(x - 2, y, 5, 1, c)
  rect(x, y - 3, 1, 7, c)
  dot(x + 3, y - 3, c)
}
function stream(start, width, bend = 0) {
  for (let y = 0; y < H; y++) {
    const shift =
      bend * Math.max(0, Math.min(8, Math.floor((y - 27) / 2), Math.floor((99 - y) / 2)))
    const x = start + shift
    rect(x - 4, y, width + 8, 1, lawn[0])
    rect(x - 2, y, width + 4, 1, dirt[0])
    rect(x, y, width, 1, water[2])
    rect(x, y, 6, 1, water[3])
    rect(x + width - 6, y, 6, 1, water[3])
    const k = [1, 1, 2, 2, 2, 1, 1, 0][y % 8]
    rect(x + k, y, 2, 1, water[4])
    rect(x + width - k - 2, y, 2, 1, water[4])
    for (let a = x + 7; a < x + width - 7; a += 16) {
      const t = (y + Math.floor(a / 16) * 5) % 16
      if (t === 3 || t === 11) {
        let b = a + (t === 3 ? 0 : 6)
        rect(b, y, 7, 1, water[1])
        rect(b + 2, y - 1, 5, 1, water[3])
        rect(b + 4, y - 2, 4, 1, water[4])
      }
      if (t === 7) rect(a + 4, y, 4, 1, water[3])
    }
  }
  for (let i = 0; i < width / 5; i++) sparkle(start + random(width - 38) + 19, random(H), water[4])
}
function bridge(x, y, w) {
  box(x, y - 13, w, 32, brown)
  for (let i = 0; i < w - 3; i += 6) {
    rect(x + i + 1, y - 11, 5, 28, wood)
    rect(x + i + 1, y - 10, 4, 25, oak)
    rect(x + i + 1, y - 7, 1, 20, tan)
    rect(x + i + 3, y - 5, 1, random(16), wood)
  }
  for (const s of [y - 14, y + 13]) {
    box(x - 1, s, w + 2, 5, wood)
    rect(x, s + 1, w, 1, tan)
    for (let i = 0; i <= w; i += 12) {
      box(x + i - 2, s - 3, 6, 9, wood)
      rect(x + i - 1, s - 2, 4, 3, tan)
      rect(x + i, s - 1, 2, 1, oak)
    }
  }
}
function windowPane(x, y, w = 12, h = 13) {
  box(x, y, w, h, night ? orange : blue)
  rect(x + 1, y + 1, w - 2, h - 4, night ? yellow : sky)
  rect(x + 1, y + 1, w - 2, 2, night ? tan : cyan)
  line(x + 1, y + 6, x + 5, y + 2, white)
  line(x + 3, y + 7, x + 7, y + 3, white)
  rect(x + Math.floor(w / 2) - 1, y + 1, 2, h - 1, night ? brown : cream)
  rect(x + 1, y + Math.floor(h / 2), w - 2, 1, night ? brown : cream)
  rect(x - 1, y + h, w + 2, 2, night ? roof[3] : cream)
  rect(x, y + h + 2, w, 1, ink)
}
function door(x, y) {
  box(x - 8, y - 20, 17, 20, night ? roof[2] : wood)
  box(x - 6, y - 18, 13, 18, night ? ink : brown)
  rect(x - 5, y - 17, 11, 16, night ? roof[1] : wood)
  windowPane(x - 4, y - 16, 9, 7)
  rect(x + 3, y - 6, 2, 2, yellow)
  rect(x - 10, y, 21, 4, night ? roof[1] : brown)
  rect(x - 9, y, 19, 2, night ? roof[3] : cream)
}
function shingles(x, y, w, h, p = roof) {
  for (let j = 0; j < h; j++) {
    const slope = Math.floor((h - j) / 4),
      a = x + slope,
      b = y + j,
      width = w - slope * 2
    rect(a, b, width, 1, ink)
    rect(a + 1, b, width - 2, 1, p[[0, 1, 2, 2, 3, 2][j % 6]])
    if (j > 0)
      for (let i = 3; i < width - 2; i += 6) {
        rect(a + i, b, 1, 1, p[j % 6 === 0 ? 1 : 3])
        dot(a + i + 1, b, p[j % 6 === 0 ? 0 : 1])
      }
    if (j > 0) rect(a + 1, b, 2, 1, p[4])
  }
  box(x + Math.floor(h / 4) - 1, y - 3, w - 2 * Math.floor(h / 4) + 2, 5, p[2])
  rect(x + Math.floor(h / 4), y - 2, w - 2 * Math.floor(h / 4), 1, p[4])
  box(x - 1, y + h - 1, w + 2, 5, p[1])
  rect(x, y + h, w, 1, p[4])
  rect(x, y + h + 1, w, 1, p[3])
}
function gable(x, y, w, h) {
  for (let j = 0; j < h; j++) {
    const r = Math.round((w * j) / h)
    rect(x - r, y + j, 2 * r + 1, 1, ink)
    if (r > 1) rect(x - r + 1, y + j, r * 2 - 1, 1, roof[3])
    if (r > 4) rect(x - r + 4, y + j, r * 2 - 7, 1, roof[0])
    if (r > 6) rect(x - r + 6, y + j, r * 2 - 11, 1, night ? roof[2] : tan)
  }
}
function house(x, y, type = 'house') {
  const w = type === 'power' ? 80 : 64,
    wall = night ? roof[2] : type === 'power' ? 0xcadbed : cream,
    trim = night ? roof[1] : type === 'power' ? 0x8198b5 : oak
  rect(x - w / 2 + 2, y - 22, w + 2, 26, lawn[0])
  box(x - w / 2, y - 35, w, 36, trim)
  for (let i = 0; i < 4; i++) rect(x - w / 2 + 2, y - 24 + i * 5, w - 4, 4, wall)
  rect(x - w / 2 + 1, y - 3, w - 2, 3, night ? ink : brown)
  for (const i of [-1, 1]) {
    windowPane(x + i * (w / 2 - 12) - 7, y - 20, 14, 12)
    rect(x + i * (w / 2 - 3), y - 24, 2, 21, trim)
  }
  door(x, y)
  shingles(x - w / 2 - 4, y - 53, w + 8, 24)
  if (type === 'power') {
    box(x - 13, y - 46, 27, 25, ink, roof[4])
    for (let j = 0; j < 10; j++) {
      rect(x + 1 - j, y - 43 + j, 7, 1, yellow)
      rect(x + 2 - j, y - 34 + j, 6, 1, yellow)
    }
    rect(x - 6, y - 35, 13, 3, yellow)
    for (const dx of [-31, 16]) {
      box(x + dx, y - 63, 15, 11, 0x798ba3)
      for (let i = 2; i < 14; i += 3) rect(x + dx + i, y - 61, 1, 7, ink)
    }
  } else {
    gable(x, y - 43, 16, 19)
    windowPane(x - 4, y - 33, 9, 8)
    box(x + 16, y - 60, 10, 14, night ? roof[2] : wood)
    box(x + 14, y - 62, 14, 5, night ? roof[3] : oak)
  }
}
function spire(x, y, kind) {
  const lamp = kind === 'light',
    tower = kind === 'tower'
  for (let j = 0; j < 47; j++) {
    const r = 12 + Math.floor(j / 7),
      color = lamp ? (j % 24 < 11 ? red : white) : night ? roof[2] : cream
    rect(x - r, y - 47 + j, r * 2 + 1, 1, ink)
    rect(x - r + 1, y - 47 + j, r * 2 - 1, 1, color)
    rect(
      x + r - 5,
      y - 47 + j,
      5,
      1,
      lamp ? (color === red ? 0x992947 : 0xa3bfdf) : night ? roof[1] : wood,
    )
    if (!lamp && j % 6 === 1) rect(x - r + 1, y - 47 + j, 2 * r - 6, 1, night ? roof[1] : tan)
  }
  box(x - 15, y - 65, 31, 19, night ? roof[1] : cream)
  for (let i = -1; i <= 1; i++) windowPane(x - 12 + i * 9 + 9, y - 63, 8, 11)
  box(x - 18, y - 49, 37, 5, roof[3])
  gable(x, y - 83, 20, 19)
  box(x - 19, y - 66, 39, 4, roof[1])
  rect(x - 1, y - 90, 3, 9, ink)
  rect(x + 1, y - 90, 11, 5, roof[3])
  rect(x + 2, y - 90, 9, 1, roof[4])
  windowPane(x - 5, y - 39, 11, 11)
  door(x, y)
  if (tower) {
    oval(x, y - 32, 9, 9, ink)
    oval(x, y - 32, 7, 7, tan)
    line(x, y - 32, x, y - 37, ink)
    line(x, y - 32, x + 4, y - 30, ink)
  }
  if (kind === 'mill') rotor(x, y - 51)
}
function rotor(x, y) {
  for (const [a, b] of [
    [1, 2],
    [-2, 1],
    [-1, -2],
    [2, -1],
  ]) {
    for (let i = 2; i <= 15; i++)
      for (let j = 0; j < (i < 7 ? 2 : 9); j++) {
        const dx = x + a * i - Math.round((b * j) / 2),
          dy = y + b * i + Math.round((a * j) / 2)
        const c =
          j === 0 || j === 8 || i === 15 || i === 7
            ? ink
            : j === 1 || i % 4 === 0
              ? brown
              : night
                ? 0x99afdc
                : cream
        rect(dx, dy, 2, 2, c)
      }
  }
  oval(x, y, 5, 5, ink)
  oval(x, y, 4, 4, wood)
  oval(x - 1, y - 1, 2, 2, yellow)
}
function boat(x, y) {
  oval(x, y + 6, 17, 6, water[0])
  for (let j = 0; j < 8; j++) {
    const w = 18 - Math.floor((j * j) / 8)
    rect(x - w, y + j, 2 * w, 1, ink)
    rect(x - w + 2, y + j, 2 * w - 4, 1, j === 0 ? cream : j < 3 ? red : j < 6 ? wood : brown)
  }
  rect(x - 1, y - 32, 2, 32, brown)
  rect(x, y - 32, 10, 4, red)
  for (let j = 0; j < 23; j++) {
    const w = Math.floor(j * 0.65)
    rect(x - w - 2, y - 26 + j, w + 1, 1, blue)
    rect(x - w - 1, y - 26 + j, w, 1, white)
    if (j > 5) rect(x + 2, y - 26 + j, w - 2, 1, cream)
  }
}
function pole(x, y) {
  box(x - 2, y - 55, 6, 56, brown)
  rect(x - 1, y - 54, 2, 52, oak)
  for (const j of [36, 46]) {
    box(x - 12, y - j, 26, 4, wood)
    for (const i of [-10, 9]) {
      box(x + i, y - j - 4, 4, 5, blue)
      rect(x + i, y - j - 3, 4, 1, cyan)
    }
  }
}
function wire(x, y, u, v) {
  for (let i = 0; i <= u - x; i++) {
    const r = i / (u - x)
    dot(x + i, Math.round(y + (v - y) * r + 42 * r * (1 - r)), ink)
  }
}
function lamp(x, y) {
  box(x - 2, y - 28, 5, 30, night ? roof[2] : wood)
  box(x - 5, y - 30, 11, 13, orange)
  rect(x - 3, y - 28, 7, 8, yellow)
  rect(x - 2, y - 27, 5, 6, white)
  box(x - 6, y - 31, 13, 4, roof[3])
  rect(x - 2, y - 34, 5, 3, ink)
  sparkle(x - 4, y - 21, cream)
}
function stone(x, y) {
  const rock = ghost ? 0x8c81b4 : 0x936064,
    glint = ghost ? 0xc2b3d9 : 0xe49a76
  oval(x, y, 10, 3, lawn[0])
  if (ghost) {
    box(x - 6, y - 13, 13, 13, rock)
    oval(x, y - 12, 6, 5, ink)
    oval(x, y - 12, 5, 4, rock)
    rect(x - 4, y - 14, 2, 11, glint)
    rect(x - 1, y - 11, 5, 1, ink)
    rect(x - 1, y - 8, 4, 1, ink)
    box(x - 8, y - 3, 17, 5, rock)
  } else {
    oval(x, y - 6, 9, 8, ink)
    oval(x, y - 6, 8, 7, brown)
    oval(x - 1, y - 8, 7, 5, rock)
    rect(x - 4, y - 12, 7, 3, glint)
    rect(x - 6, y - 10, 3, 3, glint)
    rect(x + 1, y - 7, 5, 3, brown)
  }
}
function palms(x, y) {
  oval(x, y, 10, 3, lawn[0])
  for (let j = 0; j < 30; j++) {
    const a = x - Math.floor((j * j) / 180)
    rect(a, y - j, 7, 1, brown)
    rect(a + 1, y - j, 4, 1, j % 5 === 0 ? wood : oak)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 20; j++) {
      const a = x - 2 + s * j
      for (const dy of [-29, -42]) {
        const b = y + dy + Math.floor(((j - 9) * (j - 9)) / 10) + Math.floor(j / 3)
        rect(a, b, 1, 9, leaf[0])
        rect(a, b, 1, j % 5 === 3 ? 4 : 8, leaf[2])
        rect(a, b + 1, 1, 3, leaf[4])
        dot(a, b + 1, leaf[5])
      }
    }
    oval(x - 2 + s * 3, y - 28, 3, 3, brown)
    rect(x - 3 + s * 3, y - 30, 3, 2, oak)
  }
}
function route(id) {
  seed = 1734
  ;[lawn, dirt, leaf, roof, water] = schemes[id].map(colors)
  ghost = id === 'ghost'
  night = ghost || id === 'umbreon'
  fire = id === 'fire'
  terrain()
  trail(-8, 98, 500, 22)
  trail(153, -5, 30, 176)
  grove(0, 18, 7)
  grove(8, 42, 4)
  house(75, 85)
  trail(65, 89, 22, 14)
  joinPath(65, 94, 22, 14)
  joinPath(147, 98, 45, 22)
  const fieldWidth = id === 'water' ? 0 : ghost ? 1 : id === 'electric' || id === 'grass' ? 5 : 3
  for (let i = 0; i < fieldWidth; i++) for (let j = 0; j < 2; j++) tuft(187 + i * 16, 52 + j * 16)
  if (fieldWidth) fence(186, 91, fieldWidth)
  grove(8, 157, 8)
  flowers(118, 130, 4)
  const petals = night ? 0xac8cf7 : id === 'espeon' ? 0xff6794 : fire ? orange : red
  switch (id) {
    case 'water':
      stream(390, 150)
      stream(195, 47)
      bridge(190, 107, 60)
      trail(334, 89, 20, 13)
      joinPath(334, 94, 20, 16)
      grove(254, 20, 5)
      fence(278, 67, 2)
      flowers(280, 78, 4, sky)
      palms(282, 48)
      palms(375, 64)
      spire(344, 95, 'light')
      sign(310, 93)
      bridge(380, 108, 60)
      boat(440, 75)
      boat(414, 149)
      flowers(305, 129, 6, sky)
      palms(265, 173)
      palms(290, 190)
      palms(374, 174)
      break
    case 'fire': {
      // A spring-fed village with warm accents in the maples and roof.
      const evergreen = colors('204849 276356 35835d 5ca059 8db956 c9d66e')
      stream(256, 44, 1)
      bridge(248, 108, 60)
      trail(359, 85, 26, 85)
      joinPath(345, 98, 49, 22)
      for (let i = 0; i < 6; i++) tree(323 + i * 32, 24, i % 2 ? leaf : evergreen)
      house(372, 86)

      for (const x of [318, 337, 416, 436]) stone(x, 89)
      for (const x of [319, 420]) lamp(x, 92)
      for (const x of [334, 444]) {
        flowers(x - 12, 130, 4, yellow)
        fence(x - 21, 149, 2)
      }
      grove(217, 186, 1)
      grove(413, 196, 3)
      stone(326, 160)
      stone(435, 157)
      tree(243, 49, evergreen)
      tree(319, 61, evergreen)
      tree(454, 169, evergreen)
      flowers(332, 62, 2, orange)
      flowers(429, 66, 3, red)
      tree(453, 62)
      tree(471, 83, evergreen)
      break
    }
    case 'electric':
      trail(303, -6, 20, 180)
      joinPath(295, 98, 38, 22)
      grove(247, 24, 9)
      fence(338, 95, 2)
      fence(400, 95, 3)
      trail(374, 83, 24, 20)
      joinPath(374, 92, 24, 16)
      house(385, 84, 'power')
      for (const x of [282, 331, 445]) pole(x, 88)
      for (const j of [39, 49]) {
        wire(272, 88 - j, 320, 88 - j)
        wire(454, 88 - j, 503, 69 - j)
        wire(210, 36 - j, 272, 88 - j)
      }
      flowers(346, 138, 8, yellow)
      sign(349, 92)
      grove(202, 164, 3)
      grove(433, 160, 3)
      for (let i = 0; i < 5; i++) tuft(340 + i * 16, 146)
      break
    case 'ghost':
      stream(205, 56)
      bridge(196, 108, 72)
      grove(260, 35, 9)
      grove(255, 60, 3)
      grove(413, 54, 4)
      trail(354, 70, 24, 98)
      joinPath(345, 98, 42, 22)
      house(367, 91)
      spire(366, 93, 'tower')
      for (const x of [276, 297, 318, 419, 440, 461]) {
        stone(x, 84)
        stone(x - 4, 150)
      }
      for (const x of [332, 400]) {
        lamp(x, 96)
        flowers(x - 9, 129, 3, petals)
      }
      grove(216, 181, 4)
      grove(423, 185, 3)
      for (let i = 0; i < 36; i++)
        sparkle(245 + random(230), random(145), i % 2 ? 0xdba3ff : 0x8c8ff0)
      break
    case 'grass':
      stream(272, 48)
      bridge(265, 108, 60)
      grove(179, 23, 11)
      grove(324, 43, 6)
      trail(365, 84, 21, 18)
      joinPath(365, 94, 21, 16)
      house(375, 86)
      sign(343, 94)
      flowers(393, 91, 5)
      flowers(346, 132, 7)
      fence(332, 147, 5)
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) tuft(420 + i * 16, 35 + j * 16)
      tree(455, 50)
      tree(474, 79)
      grove(407, 171, 4)
      grove(177, 163, 3)
      break
    default:
      stream(243, 61, 1)
      bridge(237, 108, 72)
      grove(308, 28, 7)
      grove(419, 58, 3)
      trail(356, 87, 20, 85)
      joinPath(349, 98, 34, 22)
      spire(366, 100, 'mill')
      fence(394, 87, 4)
      if (!night) sign(326, 90)
      for (const x of [303, 399]) {
        flowers(x, 133, 6, petals)
        flowers(x, 147, 6, night ? yellow : cream, orange)
      }
      flowers(403, 93, 6, petals)
      grove(207, 181, 2)
      grove(457, 150, 2)
      if (night) {
        lamp(330, 95)
        lamp(404, 95)
        for (let i = 0; i < 38; i++) sparkle(233 + random(240), random(H), yellow)
      }
      if (id === 'espeon')
        for (let i = 0; i < 110; i++) {
          const x = 209 + random(266),
            y = random(H)
          rect(x, y, 3, 2, 0xffaccd)
          rect(x + 1, y - 1, 2, 2, 0xffeff3)
        }
  }
}
// Encode the original pixel grid as a tiny truecolor PNG. No dependencies.
function uint(value) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(value)
  return b
}
function chunk(type, data) {
  const bytes = Buffer.concat([Buffer.from(type), data])
  return Buffer.concat([uint(data.length), bytes, uint(crc32(bytes))])
}
function png() {
  const pixels = Buffer.alloc(H * (W * 3 + 1))
  for (let i = 0; i < raster.length; i++)
    pixels.writeUIntBE(raster[i], 1 + i * 3 + Math.floor(i / W), 3)
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint(W), uint(H), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
for (const id of Object.keys(schemes)) {
  route(id)
  writeFileSync(new URL('../public/scenes/' + id + '.png', import.meta.url), png())
}
