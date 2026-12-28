import { writeFileSync } from 'node:fs'
// ---------- sprites (facing right, feet on the last row) ----------
const S = {}
S.sit = `
..o.......o...
.obo.....obo..
.onbo...obno..
.obbbooobbbo..
.obbsbsbsbbo..
.obbbbbbbbbo..
.obeebbbeebo..
.obeebbbeebo..
.obbblnlbbbo..
..obblllbbo...
...ooooooo....
...obblbbbo...
..obblllbbbo..
..obblllbbbo..
..obblllbbbbo.
..obbblbbbbbo.
..obbobobbbbo.
..ollololoobo.
...oo.oo..oo..`
S.tailA = `
...oo.
..obbo
...obo
...obo
..obbo
.obbo.
obbo..
ooo...`
S.tailB = `
......
......
..ooo.
.obbbo
.oobbo
..obbo
oobbo.
ooooo.`
const top = `
.oo.............o.....o..
obbo...........obo...obo.
obbo...........onbooobno.
.obo...........obbsbsbbo.
.obo...........obeebbeeo.
.obbooooooooooobeebbeebo.
..obbsbbsbbsbbbbbbnnbbbo.
..obbsbbsbbsbbbbblllbbo..
..obbbbbbbbbbbbbbooooo...
..obbbbbbbbbbbbbbo.......
..obblllllllllbbbo.......`
S.walkA = top + `
..obbooobboobboobbo......
.obbo..obbobbo..obbo.....
.ollo..olloll....ollo....
..oo....oo.oo.....oo.....`
S.walkB = top + `
..obbobbo..obbobbo.......
...obobbo..obbobo........
...ololl...ollolo........
....o.oo....oo.o.........`
S.jump = `
....................o.....o..
...................obo...obo.
...................onbooobno.
...................obbsbsbbo.
ooo................obeebbeeo.
obboo...ooooooooooobeebbeebo.
.oobboooobbsbbsbbsbbbbnnbbbo.
...oobbbbbbsbbsbbsbbblllbbo..
.....oobbbbbbbbbbbbbbooooooo.
....obbbbbbbbbbbbbbbbbbbbblo.
..oobbblllllllllbbbbooooooo..
.obbbboooooooooooobbbboo.....
olbboo............oobbblo....
.ooo................oooo.....`
S.sleep = `
........ooooooo......
..o...oobbsbbsboo....
.obooobbbsbbsbbsboo..
.onbbbnobbbbbbbbbbbo.
obbbbbbbobbbbbbbbbbbo
obbbbbbbobbbbbbbbbbbo
oboobboobbbbbbbbbbbbo
obbbnnbbobbooooooobbo
.obllllbobbllbbbbbbbo
..ooooooooooooooooooo`
S.crouch = `
...............o.....o..
..............obo...obo.
.oo...........onbooobno.
obbo.....ooooobbsbsbbo..
obbo..ooobbsbbbbbbbbbo..
.obooobbsbbsbbobeebbeeo.
..obbbbbsbbsbbobeebbeeo.
..obbbbbbbbbbbbbbnnbbo..
..obbbbbbbbbbbbblllbo...
..olloooooolloooooolo...
...oo......oo......o....`
const rows = s => { const r = s.trim().split('\n').filter(Boolean); return r }
const cls = { o:'ko', b:'kb', l:'kl', s:'ks', e:'ke', g:'kg', n:'kn' }
// merge vertical runs of equal horizontal runs
function pathOf(rowsIn, ch) {
  const runs = []
  rowsIn.forEach((r, y) => { let x = 0; while (x < r.length) { if (r[x] === ch) { let x2 = x; while (r[x2] === ch) x2++; runs.push({ x, y, w: x2 - x, h: 1 }); x = x2 } else x++ } })
  const out = []
  for (const r of runs) { const p = out.find(q => q.x === r.x && q.w === r.w && q.y + q.h === r.y); if (p) p.h++; else out.push(r) }
  return out.map(r => `M${r.x} ${r.y}h${r.w}v${r.h}h-${r.w}z`).join('')
}
function sprite(id, name, dx, dy) {
  const r = rows(S[name]); const h = r.length, w = Math.max(...r.map(a => a.length))
  const ox = dx ?? -Math.floor(w / 2), oy = dy ?? -h
  const parts = Object.keys(cls).map(c => { const d = pathOf(r, c); return d && `<path class="${cls[c]}" d="${d}"/>` }).filter(Boolean).join('')
  return `<g id="${id}"><g transform="translate(${ox} ${oy})">${parts}</g></g>`
}
const defs = [
  sprite('cat-sit', 'sit'), sprite('cat-taila', 'tailA', 5, -9), sprite('cat-tailb', 'tailB', 5, -9),
  sprite('cat-walka', 'walkA'), sprite('cat-walkb', 'walkB'), sprite('cat-jump', 'jump', undefined, -14),
  sprite('cat-sleep', 'sleep'), sprite('cat-crouch', 'crouch'),
].join('')

// ---------- cats: a small choreography language ----------
const f = n => String(Math.round(n * 1000) / 1000)
class Cat {
  constructor(id, x, y, look, dir = 1) { Object.assign(this, { id, x, y, look, dir }); this.t = 0; this.m = [[0, x, y]]; this.p = [[0, 'sit']]; this.d = [[0, dir]] }
  pose(p) { if (this.p.at(-1)[1] !== p) this.p.push([this.t, p]) }
  face(d) { if (this.d.at(-1)[1] !== d) this.d.push([this.t, d]); this.dir = d }
  hold(s) { this.m.push([this.t, this.x, this.y]); this.t += s; this.m.push([this.t, this.x, this.y]) }
  sit(s) { this.pose('sit'); this.hold(s); return this }
  nap(s) { this.pose('sleep'); this.hold(s); return this }
  walk(x, speed = 13) { this.face(x > this.x ? 1 : -1); this.pose('walk'); this.m.push([this.t, this.x, this.y]); this.t += Math.abs(x - this.x) / speed; this.x = x; this.m.push([this.t, x, this.y]); return this }
  jump(x, y) {
    this.face(x > this.x ? 1 : -1); this.pose('crouch'); this.hold(0.7)
    this.pose('jump'); const x0 = this.x, y0 = this.y, t0 = this.t
    const peak = Math.min(y0, y) - 9, up = Math.sqrt(y0 - peak), dn = Math.sqrt(y - peak), T = 0.55 + (up + dn) * 0.045
    const n = 10
    for (let i = 1; i <= n; i++) { const u = i / n, k = u * (up + dn) - up; this.m.push([t0 + u * T, x0 + (x - x0) * u, peak + k * k]) }
    this.t = t0 + T; this.x = x; this.y = y; this.pose('crouch'); this.hold(0.35); return this
  }
  build() {
    const T = this.t, id = this.id, pc = t => f(t / T * 100) + '%'
    const uniq = a => { const o = []; for (const k of a) { const q = o.at(-1); if (q && pc(q[0]) === pc(k[0])) o[o.length - 1] = k; else o.push(k) } return o }
    let css = `@keyframes ${id}m{${uniq(this.m).map(([t, x, y]) => `${pc(t)}{transform:translate(${f(x)}px,${f(y)}px)}`).join('')}}`
    css += `.${id}m{animation:${id}m ${f(T)}s linear infinite}`
    const ds = uniq(this.d); if (ds.at(-1)[0] < T) ds.push([T, ds.at(-1)[1]])
    if (this.d.length > 1) css += `@keyframes ${id}d{${ds.map(([t, d]) => `${pc(t)}{transform:scaleX(${d})}`).join('')}}.${id}d{animation:${id}d ${f(T)}s step-end infinite}`
    const kinds = [...new Set(this.p.map(q => q[1]))]
    let body = ''
    for (const k of kinds) {
      const on = uniq(this.p.map(([t, p]) => [t, p === k ? 1 : 0])).filter((q, i, a) => !i || a[i - 1][1] !== q[1]); on.push([T, on.at(-1)[1]])
      const first = this.p[0][1] === k
      if (kinds.length > 1) css += `@keyframes ${id}${k}{${on.map(([t, v]) => `${pc(t)}{opacity:${v}}`).join('')}}.${id}${k}{animation:${id}${k} ${f(T)}s step-end infinite}`
      const inner = k === 'sit' ? SIT(this.look.delay) : k === 'walk' ? WALK : `<use href="#cat-${k}"/>`
      body += `<g class="${id}${k}"${first ? '' : ' opacity="0"'}>${inner}</g>`
    }
    const L = this.look
    const vars = `--o:${L.o};--b:${L.b};--l:${L.l};--s:${L.s};--e:${L.e};--n:${L.n}`
    css += `.${id}c{${vars}}`
    return { css, svg: `<g class="${id}c ${id}m" transform="translate(${this.m[0][1]} ${this.m[0][2]})"><g class="${id}d" transform="scale(${this.d[0][1]} 1)">${body}</g></g>`, T }
  }
}
const SIT = (d = 0) => `<g class="ta" style="animation-delay:-${d}s"><use href="#cat-taila"/></g><g class="tb" opacity="0" style="animation-delay:-${d}s"><use href="#cat-tailb"/></g><use href="#cat-sit"/><g class="bl" opacity="0" style="animation-delay:-${d * 1.7}s"><path class="kb" d="M-4 -13h2v1h-2zM1 -13h2v1h-2z"/><path class="ko" d="M-4 -12h2v1h-2zM1 -12h2v1h-2z"/></g>`
const WALK = `<g class="wa"><use href="#cat-walka"/></g><g class="wb" opacity="0"><use href="#cat-walkb"/></g>`

const LOOKS = {
  orange: { o:'#5a2a18', b:'#e8924a', l:'#fbe3c0', s:'#c26a2c', e:'#2a1a14', n:'#e77f86', delay: 0 },
  grey:   { o:'#2c3040', b:'#8e98ac', l:'#dfe4ee', s:'#6a7389', e:'#1d2230', n:'#e29aa4', delay: 1.3 },
  tux:    { o:'#14131c', b:'#3b3a4c', l:'#f3f0ea', s:'#2f2e3e', e:'#d9c34a', n:'#e8a0a8', delay: 2.1 },
  siam:   { o:'#4a372e', b:'#f0e2cb', l:'#fff7ea', s:'#a88668', e:'#3f7fb8', n:'#8a6455', delay: 3.4 },
  cream:  { o:'#6b4630', b:'#f2cfa0', l:'#fff0d8', s:'#dca86c', e:'#3a2a20', n:'#e58f8f', delay: .6 },
}
// platforms (y = surface)
const FL = 172, P = { sill: 84, s1: 112, s2: 140, r1: 58, r2: 90, r3: 114, tree: 138 }
// Calm timings: each cat rests most of the time, and mostly one cat is on the move at once.
const orange = new Cat('ca', 276, P.r1, LOOKS.orange, 1)
  .sit(50).jump(268, P.r2).sit(65).jump(303, P.r3).sit(70).jump(276, P.tree).sit(60).walk(280).jump(306, FL).walk(250).sit(55).jump(276, P.tree).sit(45).jump(303, P.r3).sit(40).jump(268, P.r2).sit(30).jump(276, P.r1).sit(20)
const grey = new Cat('cb', 72, P.sill, LOOKS.grey, 1)
  .sit(25).walk(94).sit(60).jump(72, P.s1).sit(75).jump(102, P.s2).sit(65).jump(112, FL).walk(128).sit(70).jump(102, P.s2).sit(50).jump(72, P.s1).sit(60).jump(94, P.sill).sit(40).walk(72).sit(30)
const tux = new Cat('cc', 226, FL + 14, LOOKS.tux, -1)
  .sit(85).walk(110, 16).sit(110).walk(200, 13).sit(90).walk(296, 16).sit(100).walk(226, 13).sit(20)
const siam = new Cat('cd', 304, P.r1, LOOKS.siam, -1).sit(10)
const cream = new Cat('ce', 79, FL + 5, LOOKS.cream, 1); cream.p = [[0, 'sleep']]; cream.nap(10)
const built = [siam, orange, grey, cream, tux].map(c => { const b = c.build(); console.log(c.id, 'loop', f(b.T) + 's'); return b })

// ---------- room ----------
const R = (c, x, y, w, h) => `<path class="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`
const M = (c, list) => `<path class="${c}" d="${list.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('')}"/>`
let room = ''
room += R('w1', 0, 0, 320, 200)
// wallpaper: small paw-ish dots
{ const a = []; for (let y = 4; y < 130; y += 24) for (let x = 2; x < 320; x += 24) { const o = ((y - 4) / 24 % 2) * 12; a.push([x + o, y, 3, 2], [x + o - 1, y - 2, 1, 1], [x + o + 1, y - 3, 1, 1], [x + o + 3, y - 2, 1, 1]) } room += M('w2', a) }
room += R('w3', 0, 132, 320, 32) + R('sk', 0, 160, 320, 6) + R('wd', 0, 130, 320, 2)
{ const a = []; for (let x = 12; x < 320; x += 16) a.push([x, 134, 1, 26]); room += M('w4', a) }
// floor
room += R('f1', 0, 166, 320, 34)
{ const a = [], b = []; [172, 180, 189].forEach((y, i) => { a.push([0, y, 320, 1]); for (let x = 11 + i * 17; x < 320; x += 46) b.push([x, y + 1, 1, 7]) }); room += M('f2', [...a, ...b]) }
// window
room += R('wn', 58, 26, 52, 58) + R('sy', 61, 29, 46, 52) + R('sz', 61, 57, 46, 24)
room += `<g class="day"><path class="su" d="M92 34h6v1h1v1h1v6h-1v1h-1v1h-6v-1h-1v-1h-1v-6h1v-1h1z"/><g class="cl">${M('cw', [[66, 40, 12, 3], [68, 38, 7, 2], [80, 50, 9, 2], [82, 49, 5, 1]])}</g></g>`
room += `<g class="ngt"><path class="mo" d="M92 33h5v1h2v1h1v1h-3v1h-1v1h-1v4h1v1h1v1h3v1h-1v1h-2v1h-5v-1h-2v-2h-1v-7h1v-2h2z"/><g class="t1">${M('st', [[66, 34, 1, 1], [75, 42, 1, 1], [103, 50, 1, 1]])}</g><g class="t2">${M('st', [[82, 36, 1, 1], [70, 50, 1, 1], [87, 52, 1, 1]])}</g></g>`
room += M('ci', [[61, 70, 9, 11], [70, 66, 7, 15], [77, 72, 8, 9], [85, 68, 6, 13], [91, 73, 9, 8], [100, 69, 7, 12]])
room += `<g class="ngt">${M('li', [[63, 72, 1, 1], [66, 75, 1, 1], [72, 69, 1, 1], [74, 73, 1, 1], [79, 75, 1, 1], [87, 71, 1, 1], [88, 76, 1, 1], [102, 72, 1, 1], [104, 76, 1, 1], [94, 76, 1, 1]])}</g>`
// palms
room += M('pa', [[96, 53, 2, 28], [90, 52, 6, 1], [98, 52, 6, 1], [88, 53, 3, 1], [103, 53, 3, 1], [93, 50, 3, 1], [98, 50, 3, 1], [90, 51, 4, 1], [100, 51, 4, 1], [87, 54, 2, 2], [105, 54, 2, 2], [91, 54, 4, 1], [99, 54, 4, 1], [90, 55, 2, 2], [102, 55, 2, 2], [94, 55, 1, 2], [99, 55, 1, 2], [95, 51, 4, 2]])
room += M('wn', [[83, 29, 2, 52], [61, 54, 46, 2]])
room += M('cu', [[54, 23, 10, 40], [104, 23, 10, 40], [54, 63, 7, 8], [107, 63, 7, 8]]) + M('cv', [[57, 24, 1, 44], [61, 24, 1, 38], [107, 24, 1, 38], [111, 24, 1, 44]]) + R('wd', 50, 21, 68, 2)
// shelves
const shelf = (x, y, w) => R('wh', x, y, w, 1) + R('wd', x, y + 1, w, 3) + M('wk', [[x, y + 4, w, 1], [x + 4, y + 5, 2, 4], [x + w - 6, y + 5, 2, 4]])
const book = (x, y, a) => a.map(([c, w, h]) => { const s = R(c, x, y - h, w, h) + R('bk', x, y - h + 2, w, 1); x += w; return s }).join('')
const plant = (x, y) => M('po', [[x, y - 6, 8, 2], [x + 1, y - 4, 6, 4]]) + M('g1', [[x + 3, y - 14, 2, 8], [x, y - 12, 3, 2], [x - 2, y - 14, 3, 2], [x + 5, y - 11, 3, 2], [x + 7, y - 13, 3, 2]]) + M('g2', [[x + 3, y - 16, 2, 2], [x + 1, y - 9, 2, 2], [x + 5, y - 8, 2, 2], [x - 3, y - 15, 2, 1], [x + 9, y - 14, 2, 1]])
const trail = (x, y) => M('g1', [[x, y, 2, 9], [x + 3, y, 2, 14], [x + 6, y, 2, 6]]) + M('g2', [[x - 1, y + 3, 1, 2], [x + 2, y + 6, 1, 2], [x + 5, y + 4, 1, 2], [x + 5, y + 10, 1, 2], [x + 8, y + 3, 1, 2], [x + 2, y + 11, 1, 2]])
room += shelf(54, 84, 60)
room += shelf(58, 112, 30) + shelf(88, 140, 30)
room += shelf(262, 58, 56) + shelf(254, 90, 30) + shelf(288, 114, 32)
// centre: quiet decor
room += shelf(142, 50, 60) + book(146, 50, [['b1', 3, 13], ['b2', 4, 11], ['b3', 3, 14], ['b4', 3, 10], ['b1', 4, 12], ['b2', 3, 13]]) + plant(188, 50) + M('po', [[171, 46, 6, 4]]) + M('g2', [[172, 41, 4, 5], [170, 43, 2, 2], [176, 42, 2, 2]])
const frame = (x, y, w, h) => R('wd', x, y, w, h) + R('fr', x + 2, y + 2, w - 4, h - 4)
room += frame(216, 34, 22, 26) + M('wk', [[222, 44, 2, 2], [230, 44, 2, 2], [222, 46, 10, 7], [224, 53, 6, 2]]) + M('fr', [[224, 48, 1, 1], [229, 48, 1, 1]])
room += frame(128, 74, 24, 18) + M('b2', [[134, 81, 9, 4], [135, 80, 7, 6], [143, 82, 1, 2], [144, 80, 2, 6]]) + M('fr', [[136, 82, 1, 1]])
// decor on side shelves
room += trail(312, 62) + trail(256, 94)
room += plant(311, 114) + book(60, 112, []) 
// string lights
{ const w = [], l = [[], [], []], cs = ['y1', 'y2', 'y3']; for (let x = 0; x < 320; x += 4) { const s = 6 + Math.round(5 * Math.sin((((x % 80) + 80) % 80) / 80 * Math.PI)); w.push([x, s, 4, 1]); if (((x / 4) % 3 + 3) % 3 === 0) l[((x / 12) % 3 + 3) % 3].push([x + 1, s + 1, 2, 3]) } room += M('wk', w) + l.map((a, i) => `<g class="tw${i}">${M(cs[i], a)}</g>`).join('') }
// cat tree
room += R('ro', 273, 142, 6, 26) + M('rp', [144, 148, 152, 156, 160, 164].map(y => [273, y, 6, 1])) + R('ca1', 262, 138, 30, 4) + R('ca2', 262, 141, 30, 1) + R('ca1', 258, 168, 36, 4) + R('ca2', 258, 171, 36, 1)
room += `<g class="toy"><path class="wk" d="M264 142h1v9h-1z"/><path class="b1" d="M263 151h3v3h-3z"/></g>`
// rug
room += M('r1', [[134, 180, 92, 14], [130, 182, 100, 10]]) + M('r2', [[138, 182, 84, 1], [138, 191, 84, 1], [134, 184, 1, 6], [225, 184, 1, 6]]) + M('r2', [150, 164, 178, 192, 206].map(x => [x, 185, 5, 3]))
// bed behind the sleeper, bowl, yarn
const bedBack = M('be', [[64, 166, 30, 10], [62, 169, 34, 8]]) + R('bf', 66, 168, 26, 6)
const bedFront = M('be', [[62, 175, 34, 5], [64, 180, 30, 1]]) + R('bg', 62, 175, 34, 1)
const bowls = M('b2', [[232, 177, 12, 2], [233, 179, 10, 3]]) + M('fd', [[234, 175, 8, 2], [236, 174, 4, 1]])
const yarn = `<g class="ya"><path class="b1" d="M308 183h5v1h1v1h1v5h-1v1h-1v1h-5v-1h-1v-1h-1v-5h1v-1h1z"/><path class="yk" d="M308 185h5v1h-5zM307 188h4v1h-4zM311 186h1v4h-1z"/></g>` + M('b1', [[300, 191, 7, 1], [296, 192, 4, 1], [292, 191, 4, 1]])
const zz = `<g class="z1">${M('zz', [[66, 157, 4, 1], [68, 158, 1, 1], [67, 159, 1, 1], [66, 160, 4, 1]])}</g><g class="z2" opacity="0">${M('zz', [[71, 149, 5, 1], [74, 150, 1, 1], [73, 151, 1, 1], [72, 152, 1, 1], [71, 153, 5, 1]])}</g>`

const day = { w1:'#f3dcc0', w2:'#eccfae', w3:'#e3c3a0', w4:'#d6b38e', sk:'#fbf1e0', wd:'#b98253', wh:'#d9a877', wk:'#8a5a3a', f1:'#cf9d6c', f2:'#b98657', wn:'#fbf4e6', sy:'#9ed3ee', sz:'#c9e8f2', su:'#ffd35c', cw:'#ffffff', ci:'#a9c3cf', pa:'#5f8a6c', cu:'#e79a8a', cv:'#d58474', mo:'#fff', st:'#fff', li:'#fff', po:'#cf7048', g1:'#5f9a5c', g2:'#83bb72', b1:'#d9695f', b2:'#5a93b8', b3:'#e3b04b', b4:'#7aa874', bk:'#fff3dc', fr:'#fff6e4', y1:'#ffcf5a', y2:'#f58f7c', y3:'#8cc7a6', ro:'#e2c08e', rp:'#c79f68', ca1:'#a6bfa8', ca2:'#86a38a', r1:'#d98c7a', r2:'#f7dcc0', be:'#7fa3bf', bf:'#54758f', bg:'#a9c6da', fd:'#8a5a3a', yk:'#b84c46', zz:'#8a6a54', gl:'#000' }
const night = { w1:'#2b2740', w2:'#322d4a', w3:'#26223a', w4:'#2e2944', sk:'#3a3454', wd:'#6b4a3f', wh:'#8a6350', wk:'#46302f', f1:'#3a2a32', f2:'#2e2129', wn:'#5a4f78', sy:'#141a38', sz:'#232a54', su:'#fff', cw:'#fff', ci:'#0e1228', pa:'#0a0d1e', cu:'#6d3f5c', cv:'#5a334c', mo:'#fbeec2', st:'#e8ecff', li:'#f7c873', po:'#9a5140', g1:'#3c6b52', g2:'#548a64', b1:'#b0525a', b2:'#4a739a', b3:'#b88a44', b4:'#5a8466', bk:'#d8c8b4', fr:'#cbbba6', y1:'#ffd27a', y2:'#f79a7e', y3:'#9ad8c0', ro:'#a78560', rp:'#846544', ca1:'#5f7a70', ca2:'#475d56', r1:'#6b3d50', r2:'#a9708a', be:'#46618a', bf:'#2f4263', bg:'#6583ae', fd:'#8a5f45', yk:'#873a44', zz:'#b9b2d8', gl:'#000' }
const pal = p => Object.entries(p).map(([k, v]) => `.${k}{fill:${v}}`).join('')
const css = `.ko{fill:var(--o)}.kb{fill:var(--b)}.kl{fill:var(--l)}.ks{fill:var(--s)}.ke{fill:var(--e)}.kg{fill:#fff}.kn{fill:var(--n)}`
 + pal(day) + `.ngt{display:none}@media (prefers-color-scheme:dark){${pal(night)}.ngt{display:inline}.day{display:none}}`
 + `@keyframes on{0%{opacity:1}50%{opacity:0}100%{opacity:1}}@keyframes off{0%{opacity:0}50%{opacity:1}100%{opacity:0}}`
 + `.wa{animation:on .44s step-end infinite}.wb{animation:off .44s step-end infinite}.ta{animation:on 7s step-end infinite}.tb{animation:off 7s step-end infinite}`
 + `@keyframes blink{0%{opacity:0}95%{opacity:1}98%{opacity:0}100%{opacity:0}}.bl{animation:blink 6.5s step-end infinite}`
 + `@keyframes tw{0%{opacity:1}50%{opacity:.55}100%{opacity:1}}.tw0{animation:tw 10s ease-in-out infinite}.tw1{animation:tw 10s ease-in-out -1.7s infinite}.tw2{animation:tw 10s ease-in-out -3.4s infinite}.t1{animation:tw 9s ease-in-out infinite}.t2{animation:tw 9s ease-in-out -4s infinite}`
 + `@keyframes cl{0%{transform:translateX(0)}50%{transform:translateX(8px)}100%{transform:translateX(0)}}.cl{animation:cl 60s steps(16) infinite}`
 + `@keyframes toy{0%{transform:translateX(0)}50%{transform:translateX(1px)}100%{transform:translateX(0)}}.toy{animation:toy 6s step-end infinite}`
 + `@keyframes za{0%{opacity:0;transform:translateY(3px)}30%{opacity:.9}70%{opacity:0;transform:translateY(-4px)}100%{opacity:0;transform:translateY(-4px)}}.z1{animation:za 6s linear infinite}.z2{animation:za 6s linear -3s infinite}`
 + `@keyframes br{0%{transform:translateY(0)}50%{transform:translateY(1px)}100%{transform:translateY(0)}}.br{animation:br 4.4s step-end infinite}`
 + built.map(b => b.css).join('')
const [bSiam, bOrange, bGrey, bCream, bTux] = built.map(b => b.svg)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges"><style>${css}</style><defs>${defs}</defs>${room}${bSiam}${bedBack}<g class="br">${bCream}</g>${bedFront}${zz}${bGrey}${bOrange}${bowls}${yarn}${bTux}</svg>`
console.log('bytes', svg.length, 'elements', (svg.match(/<[a-z]/g) || []).length, 'use', (svg.match(/<use/g) || []).length)
writeFileSync('scene.svg', svg)
writeFileSync('preview.html', `<!doctype html><meta name="color-scheme" content="light dark"><style>html,body{margin:0;height:100%;overflow:hidden}svg{width:100vw;height:100vh;display:block}</style>${svg}`)

const day2 = svg.replace('@media (prefers-color-scheme:dark)', '@media (max-width:1px)'), ngt2 = svg.replace('@media (prefers-color-scheme:dark)', '@media all')
const page = v => `<!doctype html><style>html,body{margin:0;height:100%;overflow:hidden;background:#000}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}iframe{border:0;width:100%;height:340px}</style><div class="g">` + v.map(([n, t]) => `<iframe src="one-${n}.html#${t}"></iframe>`).join('') + '</div>'
for (const [n, v] of [['day', day2], ['night', ngt2]]) writeFileSync(`one-${n}.html`, `<!doctype html><style>html,body{margin:0;height:100%;overflow:hidden}svg{width:100vw;height:100vh;display:block}</style>${v}<script>const t=+location.hash.slice(1)*1000;for(const a of document.getAnimations()){a.pause();a.currentTime=t}</script>`)
writeFileSync('sheet.html', page([['night', 51.2], ['night', 27], ['night', 89], ['day', 118.6], ['day', 191], ['day', 260], ['night', 330], ['day', 400], ['night', 440]]))
// how calm is it: share of time each cat, and any cat, is moving
{ const mv = [orange, grey, tux].map(c => { const w = c.p.map(([t, p], i) => [t, c.p[i + 1]?.[0] ?? c.t, p]).filter(q => q[2] !== 'sit'); return { T: c.t, w } })
  let any = 0, two = 0, n = 0; for (let t = 0; t < 7200; t += .25) { const k = mv.filter(m => m.w.some(([a, b]) => t % m.T >= a && t % m.T < b)).length; n++; if (k) any++; if (k > 1) two++ }
  console.log('someone moving', (any / n * 100).toFixed(1) + '%', 'two at once', (two / n * 100).toFixed(1) + '%') }
