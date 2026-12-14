#!/usr/bin/env bash
# Deja el SISCOP local listo para grabar el video de Respuestas.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND="${BACKEND:?ruta al backend}" "$DIR/../../siscop-secretaria/datos/preparar.sh" > /dev/null
BACKEND="$BACKEND" node "$DIR/extra.mjs" > /dev/null
echo "datos listos"
