// Recorre SISCOP para el video de Respuestas y guarda las capturas.
//
// Cada captura: caps/<nombre>.png a 3200x1800 (viewport 1600x900 con escala 2) y las cajas de
// los controles que el video senala, tomadas del DOM: build/targets.json y build/targets.js.
//
// Datos: ../siscop-secretaria/datos/preparar.sh y luego datos/extra.mjs.
// Uso: node capturar.cjs [--solo seccion,...]   (SISCOP local en :5050)
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const RAIZ = __dirname
const DATOS = path.join(RAIZ, '..', 'siscop-secretaria', 'datos')
const BASE = 'http://127.0.0.1:5050'
const tok = JSON.parse(fs.readFileSync(path.join(DATOS, 'sesiones.json'), 'utf8'))
const IDS = JSON.parse(fs.readFileSync(path.join(DATOS, 'ids.json'), 'utf8'))
const PDF_RESP = path.join(DATOS, 'OF-DNTT-230-2026.pdf')
const PDF_ANX = path.join(DATOS, 'ANX-DNTT-230-2026.pdf')
const ESCALA = 2

let page, ctx
const TJSON = path.join(RAIZ, 'build', 'targets.json')
const targets = fs.existsSync(TJSON) ? JSON.parse(fs.readFileSync(TJSON, 'utf8')) : {}
const espera = (ms) => page.waitForTimeout(ms)

/** Captura la pantalla y las cajas de los objetivos. */
async function cap(nombre, objetivos = {}) {
  await espera(700)
  await page.screenshot({ path: path.join(RAIZ, 'caps', `${nombre}.png`) })
  const t = {}
  for (const [k, loc] of Object.entries(objetivos)) {
    const bb = await loc.first().boundingBox()
    if (!bb) throw new Error(`${nombre}.${k}: no visible`)
    t[k] = [bb.x, bb.y, bb.x + bb.width, bb.y + bb.height].map((v) => Math.round(v * ESCALA))
  }
  targets[nombre] = t
  console.log('✓', nombre, Object.keys(t).join(', '))
}

const txt = (s, exact = true) => page.getByText(s, { exact })
const btn = (name) => page.getByRole('button', { name })
const css = (s) => page.locator(s)
const ir = async (ruta) => { await page.goto(BASE + ruta, { waitUntil: 'networkidle' }); await espera(900) }
const nav = (titulo) => css('.layout-vertical-nav .nav-link').filter({ hasText: titulo })
const campo = (label) => page.getByLabel(label, { exact: true }).locator('xpath=ancestor::div[contains(@class,"v-input")][1]')
const pestana = (t) => css('.app-step-header__item').filter({ hasText: t })
const carpeta = (t) => css('.bandeja-layout .v-navigation-drawer').getByText(t, { exact: true })
const fila = (t) => css('.bandeja-row').filter({ hasText: t }).first()
const quitarMouse = async () => { await page.mouse.move(1500, 880); await espera(250) }
const cerrarAviso = async () => {
  const x = css('.app-toast .v-btn')
  if (await x.count() && await x.first().isVisible()) { await x.first().click(); await espera(400) }
}
async function sesion(quien) {
  await ctx.clearCookies()
  await ctx.addCookies([
    { name: 'siscop_at', value: tok[quien], url: BASE },
    { name: 'SISCOP-theme', value: 'light', url: BASE },
  ])
}

const MANT = 'Mantenimiento preventivo de equipos de computación'
const SECCIONES = []
const seccion = (nombre, fn) => SECCIONES.push([nombre, fn])

// Sin capturas: el remitente de la unidad (paso 3 de Responder) viene de Configuracion
seccion('preparar', async () => {
  await ir('/configuracion')
  await pestana('Remitente').click(); await espera(500)
  await page.getByLabel('Nombre del remitente').fill('Cnl. DESP. FREDDY ARANCIBIA MOLINA')
  await page.getByLabel('Cargo del remitente').fill('DIRECTOR NACIONAL DE TECNOLOGIA Y TELEMATICA')
  await page.getByLabel('Teléfono / Celular institucional').fill('2-2157310')
  await btn(/Guardar Cambios/i).click(); await espera(900)
})

seccion('bandeja', async () => {
  await ir('/bandeja/entrada'); await quitarMouse()
  await cap('01-entrada', {
    menu: nav('Bandeja de entrada'),
    carpetas: css('.bandeja-layout .v-navigation-drawer').first(),
    porResponder: carpeta('Por responder'),
    respuestas: carpeta('Respuestas recibidas'),
    fila: fila(MANT),
    enviadoPor: fila(MANT).getByText(/Enviado por/),
    respondido: fila('Requerimiento de cuentas').getByText(/Respondido por/),
    chipPor: css('.bandeja-row').getByText('Por responder', { exact: true }).first(),
  })
  await carpeta('Por responder').click(); await espera(1200); await quitarMouse()
  await cap('02-por-responder', {
    carpeta: carpeta('Por responder'),
    fila: css('.bandeja-row').first(),
    chip: css('.bandeja-row').first().getByText('Por responder', { exact: true }),
    contador: css('.v-chip').filter({ hasText: /por responder/ }).first(),
  })
  await ir('/correspondencia/nueva'); await quitarMouse()
  await cap('03-nueva', {
    menu: nav('Nueva correspondencia'),
    titulo: txt('Nueva correspondencia').last(),
    tarjetas: css('.option-card').first().locator('xpath=ancestor::div[contains(@class,"v-row")][1]'),
    siguiente: btn(/Siguiente/),
  })
})

seccion('responder', async () => {
  await ir('/bandeja/entrada')
  await fila(MANT).click(); await espera(1000)
  const panel = css('.v-navigation-drawer').filter({ hasText: 'Abrir Completo' }).last()
  await quitarMouse()
  await cap('04-panel', {
    fila: fila(MANT),
    panel,
    instrucciones: panel.getByText('Instrucciones', { exact: true }).locator('xpath=..'),
    recepcionar: panel.getByRole('button', { name: /^Recepcionar/ }),
  })
  await panel.getByRole('button', { name: /^Recepcionar/ }).click(); await espera(800)
  const dlg = css('.v-overlay--active .v-card').last()
  await dlg.getByRole('button', { name: /Confirmar recepción/i }).click(); await espera(1400)
  await quitarMouse()
  await cap('05-recepcionada', {
    aviso: css('.app-toast .v-snackbar__wrapper'),
    estado: fila(MANT).getByText('Recepcionado', { exact: true }),
  })
  await cerrarAviso()
  await fila(MANT).click(); await espera(900)
  await css('.v-navigation-drawer').filter({ hasText: 'Abrir Completo' }).last().getByRole('button', { name: /Abrir completo/i }).click(); await espera(1600)
  const acciones = css('.v-card-actions').filter({ hasText: 'Responder' }).first()
  await quitarMouse()
  await cap('06-detalle', {
    codigo: css('.text-h5, .text-h4').filter({ hasText: /^\d+[IE][A-Z]$/ }).first(),
    instrucciones: txt('Instrucciones:').locator('xpath=..'),
    responder: acciones.getByRole('button', { name: /^Responder$/i }),
  })
  await acciones.getByRole('button', { name: /^Responder$/i }).click(); await espera(1500)
  await css('.option-card').nth(1).click(); await espera(300)
  await css('.clasificacion-chip').filter({ hasText: 'CORRIENTE' }).click(); await espera(300)
  await quitarMouse()
  await cap('07-resp-p1', {
    destino: txt(/la respuesta llega a la bandeja de/, false).first(),
    pasos: css('.app-step-header').first(),
    interno: css('.option-card').nth(0),
    externo: css('.option-card').nth(1),
    clasif: css('.clasificacion-chip').filter({ hasText: 'CORRIENTE' }),
    siguiente: btn(/Siguiente/),
  })
  await btn(/Siguiente/).click(); await espera(1200)
  let unir = css('.v-overlay--active .v-card').filter({ hasText: 'Unir y ordenar el documento' }).last()
  if (!(await unir.count())) { await btn(/Ordenar y quitar hojas|Elegir|Revisar el orden/i).first().click(); await espera(1200) }
  unir = css('.v-overlay--active .v-card').filter({ hasText: 'Unir y ordenar el documento' }).last()
  await unir.locator('input[type=file]').last().setInputFiles(PDF_RESP); await espera(4500)
  await quitarMouse()
  await cap('08-unir', {
    dialogo: unir,
    bloqueadas: unir.getByText(/Ya en el expediente/).first().locator('xpath=..'),
    candado: unir.locator('.editor-hoja-candado').first(),
    suyas: unir.getByText('Sus hojas', { exact: true }),
    anadir: unir.getByRole('button', { name: /Añadir otro PDF/i }),
  })
  await unir.locator('input[type=file]').last().setInputFiles(PDF_ANX); await espera(4500)
  await quitarMouse()
  await cap('09-unir2', {
    dialogo: unir,
    contador: unir.getByText(/hojas en el expediente/).locator('xpath=..'),
    suyas: unir.getByText('Sus hojas', { exact: true }).locator('xpath=..'),
    usar: unir.getByRole('button', { name: /Usar este documento/i }),
  })
  await unir.getByRole('button', { name: /Usar este documento/i }).click(); await espera(1500)
  await page.getByLabel('Número de documento *', { exact: true }).fill('OF. DNTT N° 230/2026')
  await page.getByLabel('Tipo de documento *', { exact: true }).click(); await espera(400)
  await page.getByRole('option', { name: 'OFICIO', exact: true }).click(); await espera(300)
  await page.mouse.click(1500, 330); await espera(300)
  await cap('10-resp-p2', {
    numero: campo('Número de documento *'),
    tipo: campo('Tipo de documento *'),
    hojas: campo('Número de hojas *'),
    pdf: css('.v-card').filter({ hasText: /\.pdf/ }).last(),
    siguiente: btn(/Siguiente/),
  })
  await btn(/Siguiente/).click(); await espera(700)
  await page.getByLabel('Referencia / Asunto *', { exact: true })
    .fill('Respuesta: mantenimiento preventivo programado para la semana del 21 de diciembre')
  await page.mouse.click(1500, 330); await espera(300)
  await cap('11-resp-p3', {
    nombre: campo('Nombre del remitente *'),
    cargo: campo('Cargo del remitente *'),
    referencia: campo('Referencia / Asunto *'),
    siguiente: btn(/Siguiente/),
  })
  await btn(/Siguiente/).click(); await espera(700)
  await btn(/Enviar respuesta/).scrollIntoViewIfNeeded(); await espera(500)
  await quitarMouse()
  await cap('12-resp-enviar', {
    resumen: txt('Responde a').locator('xpath=ancestor::div[contains(@class,"v-card") or contains(@class,"v-sheet")][1]'),
    enviar: btn(/Enviar respuesta/),
  })
  await btn(/Enviar respuesta/).click(); await espera(2500)
  await quitarMouse()
  await cap('13-respondida', {
    aviso: css('.app-toast .v-snackbar__wrapper'),
    estado: css('.v-chip').filter({ hasText: /^ATENDIDO$/ }).first(),
    respuesta: css('.v-alert, .v-card').filter({ hasText: /Respondido — Doc/ }).last(),
  })
  await cerrarAviso()
  await ir('/bandeja/entrada'); await quitarMouse()
  await cap('14-entrada-despues', {
    fila: fila(MANT),
    respondido: fila(MANT).getByText(/Respondido por/),
    estado: fila(MANT).getByText('Atendido', { exact: true }),
  })
  await carpeta('Respuestas recibidas').click(); await espera(1200); await quitarMouse()
  await cap('15-resp-recibidas', {
    carpeta: carpeta('Respuestas recibidas'),
    filas: css('.bandeja-row').first().locator('xpath=..'),
    chip: css('.bandeja-row').first().getByText('Respuesta', { exact: true }),
  })
})

seccion('otro', async () => {
  await sesion('elena')
  await ir('/bandeja/entrada')
  await carpeta('Respuestas recibidas').click(); await espera(1300); await quitarMouse()
  const dntt = fila('TECNOLOGIA Y TELEMATICA')
  await cap('16-cg-resp-recibidas', {
    carpeta: carpeta('Respuestas recibidas'),
    fila: dntt,
    chip: dntt.getByText('Respuesta', { exact: true }),
    filas: css('.bandeja-row').first().locator('xpath=..'),
  })
  await ir(`/correspondencia/${IDS.principal}`)
  await pestana('Respuestas').click(); await espera(1000); await quitarMouse()
  const tDntt = css('.respuesta-tarjeta').filter({ hasText: 'TECNOLOGIA' }).first()
  await cap('17-cg-tarjetas', {
    pestana: pestana('Respuestas'),
    tarjetas: css('.respuesta-tarjeta').first().locator('xpath=..'),
    dntt: tDntt,
  })
  await tDntt.click(); await espera(5500)
  const vr = css('.v-overlay--active .visor-pdf').last()
  await quitarMouse()
  await cap('18-cg-visor', { dialogo: vr, cerrar: vr.getByRole('button', { name: 'Cerrar' }) })
})

;(async () => {
  fs.mkdirSync(path.join(RAIZ, 'caps'), { recursive: true })
  fs.mkdirSync(path.join(RAIZ, 'build'), { recursive: true })
  // Chromium completo (headless nuevo): el modo shell no dibuja los PDF dentro de la pagina.
  const b = await chromium.launch({
    channel: 'chromium',
    args: ['--lang=es-BO'],
    // Sin LANG el campo de fecha sale en formato de EE. UU. (mm/dd/aaaa).
    env: { ...process.env, LANG: 'es_BO.UTF-8', LANGUAGE: 'es_BO:es', LC_ALL: 'es_BO.UTF-8' },
  })
  ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: ESCALA, timezoneId: 'America/La_Paz', locale: 'es-BO' })
  page = await ctx.newPage()
  page.on('pageerror', (e) => { if (!/nodeType/.test(e.message)) console.log('ERROR página:', e.message) })
  await sesion('carla')
  const solo = process.argv.includes('--solo') ? process.argv[process.argv.indexOf('--solo') + 1].split(',') : null
  try {
    for (const [nombre, fn] of SECCIONES) if (!solo || solo.includes(nombre)) await fn()
  } catch (e) { console.error(e); await page.screenshot({ path: path.join(RAIZ, 'build', 'error.png') }); process.exitCode = 1 }
  fs.writeFileSync(TJSON, JSON.stringify(targets, null, 1))
  fs.writeFileSync(path.join(RAIZ, 'build', 'targets.js'), 'window.TARGETS = ' + JSON.stringify(targets) + ';\n')
  await b.close()
})()
