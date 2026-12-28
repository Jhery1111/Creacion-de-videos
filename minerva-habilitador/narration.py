"""Narracion del video MINERVA · Guia del Habilitador (edge-tts, voz de Bolivia, trato de usted, pausada).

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
RATE = "-3%"
ROOT = Path(__file__).parent


def s(text, spoken=None):
    return (text, spoken or text)


SCRIPT = {
    # Presentacion
    0: [[s("MINERVA: Guía del Habilitador.")],
        [s("Cómo habilitar a los policías inscritos para el examen de ascenso.")]],
    # 1 · Ingresar
    1: [[s("Ingrese por la tarjeta Administrador"),
         s("con el usuario y contraseña que le entregaron.")],
        [s("En el primer ingreso, cambie su contraseña.")]],
    # 2 · Habilitaciones
    2: [[s("En el menú lateral, entre a Habilitaciones.")],
        [s("Usted solo verá a los inscritos de su departamento.")]],
    # 3 · Entrar a una sesion
    3: [[s("Entre a una sesión y verá sus contadores.")],
        [s("Toque una tarjeta para filtrar: por ejemplo, Pendientes.")]],
    # 4 · Buscar al policia
    4: [[s("Busque por carnet, nombre, apellido o escalafón."),
         s("No importan las tildes ni las mayúsculas.")],
        [s("Si no aparece, verifique que sea de su departamento"),
         s("y que esté buscando en la sesión de su grado.")]],
    # 5 · Habilitar con factura
    5: [[s("Presione Habilitar.")],
        [s("Revise los datos contra el carnet;"),
         s("si hay un error, corríjalo y guarde las correcciones.")],
        [s("Registre la factura y habilite."),
         s("Un número de factura no se puede usar dos veces.")]],
    # 6 · Resultado
    6: [[s("Listo. El policía ya puede rendir el examen"),
         s("el día y la hora de su sesión.")]],
    # 7 · Otras acciones
    7: [[s("Con Datos puede ver o corregir la información.")],
        [s("Use Deshabilitar o Quitar solo para corregir errores.")]],
    # 8 · Recordatorios
    8: [[s("Recuerde:"),
         s("solo verá a los inscritos de su departamento,"),
         s("y cada policía debe estar en la sesión de su grado.")],
        [s("El usuario del policía es su carnet,"),
         s("y su contraseña es su escalafón.")],
        [s("Si la pantalla no se actualiza, recargue la página.")]],
    # Cierre
    9: [[s("Habilitaciones hasta antes del examen del 4 de enero.", "Habilitaciones hasta antes del examen del cuatro de enero."),
         s("MINERVA, Policía Boliviana.")]],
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
