// Fotografia las pantallas de referencia de MINERVA (pantallas/minerva.html) para el video.
//
// Cada captura: caps/<nombre>.png a 3200x1800 (viewport 1600x900 con escala 2) y las cajas de
// todo elemento visible con data-t, en pixeles de la captura: build/targets.json y build/targets.js.
// Uso: node capturar.cjs
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const RAIZ = __dirname
const ESCALA = 2
const CAPTURAS = [
  ['01-portal', 'portal'], ['02-login', 'login'], ['03-login-lleno', 'login-lleno'], ['04-clave', 'clave'],
  ['05-inicio', 'inicio'], ['06-sesiones', 'sesiones'], ['07-sesion', 'sesion'], ['08-pendientes', 'pendientes'],
  ['09-buscar', 'buscar'], ['10-hab', 'hab-vacio'], ['11-hab-lleno', 'hab-lleno'], ['12-habilitado', 'habilitado'],
  ['13-acciones', 'acciones'],
]

;(async () => {
  fs.mkdirSync(path.join(RAIZ, 'caps'), { recursive: true })
  fs.mkdirSync(path.join(RAIZ, 'build'), { recursive: true })
  const b = await chromium.launch()
  const page = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: ESCALA })
  page.on('pageerror', (e) => console.log('ERROR página:', e.message))
  await page.goto('file://' + path.join(RAIZ, 'pantallas', 'minerva.html'))
  await page.evaluate(() => document.fonts.ready)
  const targets = {}
  for (const [nombre, estado] of CAPTURAS) {
    await page.evaluate((s) => window.mostrar(s), estado)
    await page.waitForTimeout(150)
    await page.screenshot({ path: path.join(RAIZ, 'caps', `${nombre}.png`) })
    targets[nombre] = await page.evaluate((k) => {
      const t = {}
      for (const n of document.querySelectorAll('[data-t]')) {
        const r = n.getBoundingClientRect()
        if (!r.width || !r.height || !n.offsetParent && getComputedStyle(n).position !== 'fixed') continue
        if (t[n.dataset.t]) continue
        t[n.dataset.t] = [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * k))
      }
      return t
    }, ESCALA)
    console.log('✓', nombre, Object.keys(targets[nombre]).join(', '))
  }
  await b.close()
  fs.writeFileSync(path.join(RAIZ, 'build', 'targets.json'), JSON.stringify(targets, null, 1))
  fs.writeFileSync(path.join(RAIZ, 'build', 'targets.js'), 'window.TARGETS = ' + JSON.stringify(targets) + ';\n')
})()
