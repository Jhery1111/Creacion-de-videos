# MINERVA · Cómo corregir datos, grado y escalafón del policía

Video vertical (1080x1920, ~1:13) para HABILITADORES de MINERVA: corregir los datos del pre-registro
(apellido, escalafón, grado) desde Habilitaciones, el cambio automático de sesión y el nuevo acceso del policía.
Voz es-BO pausada con tuteo, subtítulos grandes, verde oliva, música suave.

Resultado: `renders/minerva-correccion.mp4` y `.srt`. Guion: `GUION.md`.

Las pantallas son **de referencia**: `pantallas/minerva.html` recrea MINERVA con **datos ficticios**
(policía de ejemplo JUAN CARLOS QUISPE MAMANI, CI 1234567); no son capturas del sistema real.

## Cómo se regenera

1. Capturas: `node capturar.cjs` → `caps/*.png` y `build/targets.json`.
2. Voz y tiempos: `python3 narration.py` y `python3 timeline.py`.
3. Efectos y mezcla: `node preview.cjs --eventos` y `python3 audio.py`.
4. Render: `node render.cjs --workers 4`.

Usa el motor de `../tutorial/core.js` y el kit de escenas de `../minerva-habilitador`, adaptado al formato vertical.
