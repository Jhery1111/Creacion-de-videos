// Datos de ejemplo extra para el video de Respuestas (se corre despues de ../siscop-secretaria/datos/preparar.sh).
// La derivacion del informe de conectividad a Informatica queda recepcionada: aparece en Por responder.
// Uso: BACKEND=/ruta/siscop-v2/backend node datos/extra.mjs
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'

const BACKEND = process.env.BACKEND
const API = process.env.API || 'http://127.0.0.1:5050/api'
const require = createRequire(path.join(BACKEND, 'package.json'))
const { PrismaClient } = require('@prisma/client')
for (const l of fs.readFileSync(path.join(BACKEND, '.env'), 'utf8').split('\n')) {
  const m = /^([A-Z_]+)="?(.*?)"?$/.exec(l.trim())
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}
const prisma = new PrismaClient()
const DATOS = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'siscop-secretaria', 'datos')
const tok = JSON.parse(fs.readFileSync(path.join(DATOS, 'sesiones.json'), 'utf8'))
const U = { TELEMATICA: 37, INFORMATICA: 349, TELECOM: 348 }

async function api(t, metodo, ruta, cuerpo) {
  const o = { method: metodo, headers: { Authorization: `Bearer ${t}` } }
  if (cuerpo instanceof FormData) o.body = cuerpo
  else if (cuerpo) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(cuerpo) }
  const r = await fetch(API + ruta, o)
  const x = await r.text()
  if (!r.ok) throw new Error(`${metodo} ${ruta} -> ${r.status} ${x.slice(0, 300)}`)
  return x ? JSON.parse(x) : null
}

const informe = await prisma.correspondencia.findFirst({ where: { referencia: { startsWith: 'Informe de conectividad' } } })
const info = await prisma.detalleCorrespondencia.findFirst({ where: { correspondenciaId: informe.id, estructuraDestinatarioId: U.INFORMATICA, detallePadreId: { not: null } } })
// La ventanilla de toda la unidad la lleva la secretaria: recepciona lo derivado a Informatica,
// que queda en la carpeta Por responder hasta que se conteste.
await api(tok.carla, 'PATCH', `/detalle/${info.id}/recepcionar`, { estado: 'RECEPCIONADO' })
console.log('extra listo')
await prisma.$disconnect()
