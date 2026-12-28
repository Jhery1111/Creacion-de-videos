"""Narracion del tutorial de prerregistro MINERVA (edge-tts) con tiempos por segmento para subtitulos.

Solo formato vertical 9:16 (WhatsApp). Voz boliviana pausada.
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
RATE = "-8%"  # pausado, para todas las edades
ROOT = Path(__file__).parent


def s(text, spoken=None):
    return (text, spoken or text)


MINERVA_URL = ("minerva.policia.bo", "minerva punto policía punto bo")


def script(v):
    """Prerregistro MINERVA: una accion por escena, trato de usted, ritmo pausado."""
    return {
        0: [[s("MINERVA: cómo prerregistrarse para el examen de ascenso.")],
            [s("El examen es el domingo 4 de enero."),
             s("El prerregistro es hasta el 3 de enero, a las 23:59.", "El prerregistro es hasta el 3 de enero, a las veintitrés y cincuenta y nueve.")]],
        1: [[s(f"Ingrese desde su celular o computadora a {MINERVA_URL[0]}.", f"Ingrese desde su celular o computadora a {MINERVA_URL[1]}.")]],
        2: [[s("Toque la tarjeta Prerregistro.")],
            [s("Si le aparece Postulante en vez de Prerregistro,"), s("abra la página en una pestaña de incógnito.")]],
        3: [[s("Escriba sus datos tal como figuran en su carnet.")],
            [s("Su escalafón será su contraseña"), s("para entrar el día del examen.")]],
        4: [[s("Primero elija su grado;"), s("el sistema le mostrará la sesión que le corresponde.")]],
        5: [[s("Revise con calma.")], [s("Si algo está mal, toque Corregir.")], [s("Si todo está bien, confirme.")]],
        6: [[s("Si ya tenía cuenta, no se preocupe:"), s("puede continuar y su inscripción quedará en la sesión elegida.")]],
        7: [[s("Su inscripción queda pendiente.")],
            [s("Presente su factura al habilitador de su departamento"), s("para quedar habilitado.")]],
        8: [[s("Prerregistro hasta el 3 de enero, a las 23:59.", "Prerregistro hasta el 3 de enero, a las veintitrés y cincuenta y nueve.")],
            [s("Examen el 4 de enero."), s(f"Ingrese a {MINERVA_URL[0]}.", f"Ingrese a {MINERVA_URL[1]}.")]],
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
