# SISCOP · Cómo responder una correspondencia

Video corto (1920x1080, ~2 min 30 s, voz es-BO, subtítulos) para secretarías: **para contestar un
documento se usa el botón Responder, nunca una Nueva correspondencia.** Muestra dónde llega lo que hay
que contestar, cómo se responde paso a paso, qué queda registrado y cómo lo ve la unidad que envió el
documento (Respuestas recibidas y una tarjeta por unidad).

Resultado: `renders/siscop-respuestas.mp4` y `.srt`. Guion: `GUION.md`.

Capturas reales de SISCOP v2 (rama `main` al 14/12/2026, con la derivación suspendida) corriendo en local con **datos ficticios**.
Usa el mismo motor y los mismos datos de ejemplo que `../siscop-secretaria`.

## Cómo se regenera

1. SISCOP local en `:5050` (ver `../siscop-secretaria/README.md`), con `qpdf` instalado.
2. Datos: `BACKEND=<ruta>/siscop-v2/backend ./datos/preparar.sh`
   (corre el preparar de `siscop-secretaria` con `CG_SIN_INSTRUCCIONES=1`: el oficio del Comando General va
   sin instrucciones y no hay derivaciones, que en SISCOP están suspendidas).
3. Capturas: `node capturar.cjs` → `caps/*.png` y `build/targets.json`.
4. Voz y tiempos: `python3 narration.py` y `python3 timeline.py`.
5. Efectos y mezcla: `node preview.cjs --eventos` y `python3 audio.py`.
6. Render: `node render.cjs --workers 4`.
