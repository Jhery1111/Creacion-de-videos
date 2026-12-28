# MINERVA · Guía del Habilitador

Video tutorial (1920x1080, ~2 min, voz es-BO pausada con trato de usted, subtítulos) para el personal
con rol **Habilitador** de MINERVA: cómo habilitar a los policías inscritos para el examen de ascenso.
Colores verde oliva y blanco, música institucional suave sin letra.

Resultado: `renders/minerva-habilitador.mp4` y `.srt`. Guion: `GUION.md`.

Las pantallas son **de referencia**: `pantallas/minerva.html` recrea el portal y el módulo de
Habilitaciones con el estilo de MINERVA y **datos ficticios** (no son capturas del sistema real).
Cambiando el estado del hash (`#portal`, `#login`, `#sesion`, `#hab-lleno`, ...) se ve cada pantalla.

## Cómo se regenera

1. Capturas: `node capturar.cjs` → `caps/*.png` y `build/targets.json` (cajas de cada `data-t`).
2. Voz y tiempos: `python3 narration.py` y `python3 timeline.py`.
3. Efectos y mezcla: `node preview.cjs --eventos` y `python3 audio.py`.
4. Render: `node render.cjs --workers 4`.

Usa el motor de `../tutorial/core.js` y el kit de escenas de `../siscop-respuestas`.
