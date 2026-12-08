"""Narracion del tutorial de navegadores (edge-tts) con tiempos por segmento para subtitulos.

Version corta (~1 min), mismo guion en horizontal y vertical.
Uso: python3 narration.py [--vertical]  ->  audio/{h,v}NN_uM.mp3 + build/narration_{h,v}.json
"""
import asyncio
import json
import os
import ssl
import subprocess
import sys
from pathlib import Path

import edge_tts
import edge_tts.communicate

# El proxy de la sesion re-firma TLS: confiar en su CA si existe.
_CA = "/root/.ccr/ca-bundle.crt"
if os.path.exists(_CA):
    # el nombre del contexto cambia entre versiones de edge-tts
    for _name in ("SSL_CTX", "_SSL_CTX"):
        if hasattr(edge_tts.communicate, _name):
            setattr(edge_tts.communicate, _name, ssl.create_default_context(cafile=_CA))

VOICE = "es-BO-SofiaNeural"
RATE = "+2%"
ROOT = Path(__file__).parent


def s(text, spoken=None):
    return (text, spoken or text)


def k(text):
    """Segmento con atajos: en pantalla 'Ctrl + Shift + R', en voz 'Control, Shift y R'."""
    spoken = (text.replace("Ctrl + Shift + Supr", "Control, Shift y Suprimir")
              .replace("Ctrl + Shift + ", "Control, Shift y ").replace("Ctrl + ", "Control más ")
              .replace("F5", "efe cinco"))
    return (text, spoken)


def script(v):
    """Version corta: para que sirve (una frase) y como hacerlo. Igual en ambos formatos."""
    return {
        0: [[s("¿Una página se ve mal o no carga?")],
            [k("Pulsa Ctrl + Shift + R:"), s("la recarga forzada la arregla.")]],
        1: [[s("Para que no se vean las páginas que visitaste, borra tu historial.")],
            [k("Pulsa Ctrl + H,"), s("pasa el cursor sobre la página y quítala.")]],
        2: [[k("Para borrar todo, pulsa Ctrl + Shift + Supr.")],
            [s("Elige Desde siempre y pulsa Eliminar datos.")],
            [s("La caché arregla páginas que fallan; las cookies cierran tus sesiones.")]],
        3: [[k("¿No quieres dejar historial? Usa Ctrl + Shift + N."), s("Lo que navegas ahí no se guarda.")]],
        4: [[s("Funciona igual en Edge, Brave y Opera.")],
            [k("En Firefox, el historial completo es Ctrl + Shift + H.")]],
        5: [[s("Ojo: no marques contraseñas ni autocompletado.")],
            [s("Guarda este video para tenerlo a mano.")]],
    }


def words(text):
    return [w for w in text.replace(",", " ").replace(".", " ").replace(":", " ").split() if w.strip("¿?¡!-")]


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


async def main(v):
    pre = "v" if v else "h"
    (ROOT / "audio").mkdir(exist_ok=True)
    (ROOT / "build").mkdir(exist_ok=True)
    data = {}
    for scene, utts in script(v).items():
        data[scene] = []
        for ui, segs in enumerate(utts):
            path = ROOT / "audio" / f"{pre}{scene:02d}_u{ui}.mp3"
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
            print(f"{pre}{scene} u{ui}: {dur:.2f}s aligned={ok}")
    (ROOT / "build" / f"narration_{pre}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    print("total voz:", round(sum(u["dur"] for x in data.values() for u in x), 1), "s")


asyncio.run(main("--vertical" in sys.argv))
