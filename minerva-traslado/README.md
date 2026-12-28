# MINERVA · ¿El policía se registró en otro departamento? Tráelo al tuyo

Video vertical (1080x1920, ~1:09) para HABILITADORES de MINERVA: buscar en todo el país por C.I., verificar
con el carnet, traer al policía al propio departamento y habilitarlo como siempre.
Voz es-BO pausada con tuteo, subtítulos grandes, verde oliva, música suave.

Resultado: `renders/minerva-traslado.mp4` y `.srt`. Guion: `GUION.md`.

Las pantallas son **de referencia**: `pantallas/minerva.html` recrea MINERVA con **datos ficticios**
(policía de ejemplo JUAN CARLOS QUISPE MAMANI, CI 1234567); no son capturas del sistema real.

## Cómo se regenera

1. Capturas: `node capturar.cjs` → `caps/*.png` y `build/targets.json`.
2. Voz y tiempos: `python3 narration.py` y `python3 timeline.py`.
3. Efectos y mezcla: `node preview.cjs --eventos` y `python3 audio.py`.
4. Render: `node render.cjs --workers 4`.

Usa el motor de `../tutorial/core.js` y el kit vertical de `../minerva-correccion`.
