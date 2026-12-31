# MINERVA · Cómo dar su evaluación (para policías)

Video horizontal (1920x1080, ~6:24) para POLICÍAS que rinden su evaluación en MINERVA: abrir la página,
ingresar con carnet y escalafón, entender el perfil (barra de abajo en el celular, menú de la izquierda en la
computadora), sala de espera, aceptar los términos, responder, enviar y salir.

En cada paso se ve primero el CELULAR y después la COMPUTADORA; el texto de cada botón aparece en letras grandes
en el panel de la derecha y el número de paso queda fijo arriba a la izquierda («Paso 3 de 10»).
Voz es-BO (Sofía) con trato de usted, subtítulos, verde policial, blanco y dorado.

Resultado: `renders/minerva-examen.mp4` y `.srt`. Guion: `GUION.md`.

Las pantallas son **de referencia**: `pantallas/movil.html` (celular 390x844) y `pantallas/pc.html`
(computadora 1600x900) recrean MINERVA con **datos ficticios** (CARLOS ANDRÉS MAMANI ROJAS, CAPITÁN,
CI 5520468, escalafón 5801-OF, evaluación del 4 de enero de 2027 a las 08:30). No son capturas del sistema real.
Los datos y los íconos compartidos están en `pantallas/comun.js`.

## Cómo se regenera

1. Capturas: `node capturar.cjs` → `caps/m-*.png`, `caps/d-*.png` y `build/targets.json`.
2. Voz y tiempos: `python3 narration.py` y `python3 timeline.py`.
3. Efectos y mezcla: `node preview.cjs --eventos` y `python3 audio.py`.
4. Render: `node render.cjs --workers 4`.

Usa el motor de `../tutorial/core.js`; el kit de dos dispositivos está en `app.js`.
