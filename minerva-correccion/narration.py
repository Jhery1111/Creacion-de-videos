"""Narracion del video vertical MINERVA · Correccion de datos (edge-tts, voz de Bolivia, tuteo, pausada).

Cada escena es una lista de frases; cada frase, una lista de segmentos (texto en
pantalla, texto hablado). Los tiempos por palabra alimentan los subtitulos.
Uso: python3 narration.py  ->  audio/hNN_uM.mp3 + build/narration_h.json
"""
import asyncio
import json
import os
import ssl
import subprocess
from pathlib import Path

import edge_tts
import edge_tts.communicate

# El proxy de la sesion re-firma TLS: confiar en su CA si existe.
_CA = "/root/.ccr/ca-bundle.crt"
if os.path.exists(_CA):
    _ctx = ssl.create_default_context(cafile=_CA)
    edge_tts.communicate._SSL_CTX = _ctx  # edge-tts 6.x
    edge_tts.communicate.SSL_CTX = _ctx   # edge-tts 7.x

VOICE = "es-BO-SofiaNeural"
RATE = "+4%"
ROOT = Path(__file__).parent


def s(text, spoken=None):
    return (text, spoken or text)


SCRIPT = {
    # 0 · Portada
    0: [[s("Si un policía se prerregistró"), s("con algún dato mal,"),
         s("el habilitador lo corrige en un minuto."), s("Te mostramos cómo.")]],
    # 1 · Ingreso
    1: [[s("Ingresa con tu usuario de habilitador"), s("y entra a Habilitación.")],
        [s("Elige la sesión.")]],
    # 2 · Buscar al policia
    2: [[s("Busca al policía por su carnet,"), s("su nombre o su escalafón.")],
        [s("Abre sus datos.")]],
    # 3 · Comparar con el carnet
    3: [[s("Compara los datos con su carnet.")],
        [s("Fíjate bien en el apellido,"), s("el escalafón"), s("y, sobre todo, el grado:")],
        [s("muchos se registraron como «de servicio»", "muchos se registraron como de servicio"), s("sin serlo.")]],
    # 4 · Corregir
    4: [[s("Pulsa Editar datos,"), s("corrige lo que esté mal"), s("y guarda.")],
        [s("El escalafón se escribe primero con números,"), s("luego un guion y las letras.")]],
    # 5 · Cambio automatico de sesion
    5: [[s("Si corregiste el grado,"), s("el sistema lo pasa solo a la sesión de su grado,"), s("con su nuevo horario.")],
        [s("Por eso ya no aparecerá"), s("en la lista de esta sesión:")],
        [s("búscalo en la sesión que indica el aviso.")]],
    # 6 · Nuevo acceso del policia
    6: [[s("Y si corregiste el escalafón o el carnet,"), s("su acceso también se actualiza:")],
        [s("desde ahora el policía ingresa"), s("con su carnet y el escalafón corregido."), s("Avísale.")]],
    # 7 · Cierre
    7: [[s("Datos correctos,"), s("examen sin problemas.")]],
}


def words(text):
    return [w for w in text.replace(",", " ").replace(".", " ").replace(":", " ").replace(";", " ").split() if w.strip("¿?¡!-")]


async def synth(spoken, out):
    com = edge_tts.Communicate(spoken, VOICE, rate=RATE, boundary="WordBoundary")
    bounds = []
    with open(out, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                bounds.append((chunk["offset"] / 1e7, (chunk["offset"] + chunk["duration"]) / 1e7))
    return bounds


def duration(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))


async def main():
    (ROOT / "audio").mkdir(exist_ok=True)
    (ROOT / "build").mkdir(exist_ok=True)
    data = {}
    for scene, utts in SCRIPT.items():
        data[scene] = []
        for ui, segs in enumerate(utts):
            path = ROOT / "audio" / f"h{scene:02d}_u{ui}.mp3"
            bounds = await synth(" ".join(x[1] for x in segs), path)
            dur = duration(path)
            counts = [len(words(x[1])) for x in segs]
            ok = len(bounds) == sum(counts)
            out, idx = [], 0
            for k, (disp, _) in enumerate(segs):
                if ok:
                    start = bounds[idx][0] if k else 0.0
                    idx += counts[k]
                    end = bounds[idx - 1][1]
                else:
                    tot = sum(counts)
                    start, end = dur * sum(counts[:k]) / tot, dur * sum(counts[:k + 1]) / tot
                out.append({"text": disp, "start": round(start, 3), "end": round(end, 3)})
            data[scene].append({"file": path.name, "dur": round(dur, 3), "segments": out})
            print(f"h{scene} u{ui}: {dur:.2f}s aligned={ok}")
    (ROOT / "build" / "narration_h.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    print("total voz:", round(sum(u["dur"] for x in data.values() for u in x), 1), "s")


if __name__ == "__main__":
    asyncio.run(main())
