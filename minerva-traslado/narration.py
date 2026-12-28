"""Narracion del video vertical MINERVA · Traer de otro departamento (edge-tts, voz de Bolivia, tuteo, pausada).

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
RATE = "-2%"
ROOT = Path(__file__).parent


def s(text, spoken=None):
    return (text, spoken or text)


SCRIPT = {
    # 0 · El problema
    0: [[s("A veces el policía se prerregistró"), s("con otro departamento"), s("y por eso no aparece en tu lista.")],
        [s("Ahora lo puedes traer tú mismo.")]],
    # 1 · El boton
    1: [[s("En tu sesión, toca"), s("Buscar en todo el país por C.I.", "Buscar en todo el país por ce, i.")]],
    # 2 · Buscar por carnet
    2: [[s("Escribe su número de carnet completo,"), s("sin complemento, y busca.")],
        [s("Verás su nombre, su sesión"), s("y el departamento con el que se registró.")]],
    # 3 · Verificar con el carnet
    3: [[s("Verifica que sea la misma persona,"), s("con su carnet en la mano.")]],
    # 4 · Traer
    4: [[s("Elige tu departamento y toca Traer.")],
        [s("Listo: ahora es de tu departamento.")]],
    # 5 · Habilitar como siempre
    5: [[s("Cierra la ventana"), s("y búscalo en la lista de tu sesión.")],
        [s("Revisa sus datos"), s("y habilítalo como siempre.")]],
    # 6 · Importante
    6: [[s("Recuerda: solo puedes traer"), s("a quien está pendiente,"), s("solo a tu propio departamento,")],
        [s("y cada traslado queda registrado"), s("con tu usuario.")]],
    # 7 · Cierre
    7: [[s("Cada policía en su departamento,"), s("examen sin problemas.")]],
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
