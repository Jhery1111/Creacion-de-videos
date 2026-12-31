// Fotografia las pantallas de referencia de MINERVA para el video del examen.
//
// Celular: pantallas/movil.html (390x844, escala 3 -> 1170x2532), capturas m-*.png
// Computadora: pantallas/pc.html (1600x900, escala 2 -> 3200x1800), capturas d-*.png
// Las cajas de los elementos con data-t quedan en build/targets.json/.js (pixeles de la captura).
// Uso: node capturar.cjs
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const RAIZ = __dirname
const DISP = [
  { html: 'movil.html', vp: { width: 390, height: 844 }, k: 3 },
  { html: 'pc.html', vp: { width: 1600, height: 900 }, k: 2 },
]

;(async () => {
  fs.mkdirSync(path.join(RAIZ, 'caps'), { recursive: true })
  fs.mkdirSync(path.join(RAIZ, 'build'), { recursive: true })
  const b = await chromium.launch()
  const targets = {}
  for (const d of DISP) {
    const page = await b.newPage({ viewport: d.vp, deviceScaleFactor: d.k })
    page.on('pageerror', (e) => console.log('ERROR página:', e.message))
    await page.goto('file://' + path.join(RAIZ, 'pantallas', d.html))
    await page.evaluate(() => document.fonts.ready)
    const estados = await page.evaluate(() => window.ESTADOS)
    for (const nombre of estados) {
      await page.evaluate((s) => window.mostrar(s), nombre)
      await page.waitForTimeout(120)
      await page.screenshot({ path: path.join(RAIZ, 'caps', `${nombre}.png`) })
      targets[nombre] = await page.evaluate((k) => {
        const t = {}
        for (const n of document.querySelectorAll('[data-t]')) {
          const r = n.getBoundingClientRect()
          if (!r.width || !r.height) continue
          if (t[n.dataset.t]) continue
          t[n.dataset.t] = [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * k))
        }
        return t
      }, d.k)
    }
    console.log('✓', d.html, estados.length, 'capturas')
    await page.close()
  }
  await b.close()
  fs.writeFileSync(path.join(RAIZ, 'build', 'targets.json'), JSON.stringify(targets, null, 1))
  fs.writeFileSync(path.join(RAIZ, 'build', 'targets.js'), 'window.TARGETS = ' + JSON.stringify(targets) + ';\n')
})()
