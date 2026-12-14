#!/usr/bin/env bash
# Deja el SISCOP local listo para grabar el video de Respuestas (sin derivaciones: estan suspendidas).
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
CG_SIN_INSTRUCCIONES=1 BACKEND="${BACKEND:?ruta al backend}" "$DIR/../../siscop-secretaria/datos/preparar.sh" > /dev/null
echo "datos listos"
