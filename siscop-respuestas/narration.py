"""Narracion del video SISCOP: como responder una correspondencia (edge-tts, voz de Bolivia).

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
    # Presentacion
    0: [[s("SISCOP: cómo responder una correspondencia.")],
        [s("Para contestar un documento se usa el botón Responder,"),
         s("nunca una nueva correspondencia.")]],
    # 1 · Lo que no se hace
    1: [[s("Un error frecuente es registrar una Nueva correspondencia para contestar un documento.")],
        [s("Así la respuesta queda suelta: no se une al documento que te mandaron,"),
         s("quien lo envió no la recibe como respuesta,"),
         s("y en su documento no aparece ninguna.")],
        [s("Nueva correspondencia es solo para documentos nuevos, que no contestan a otro.")]],
    # 2 · Donde esta lo que hay que contestar
    2: [[s("Lo que tenés que contestar llega a tu Bandeja de entrada."),
         s("En cada fila ves quién lo envió y, cuando ya se contestó, quién lo respondió.")],
        [s("La carpeta Por responder te muestra lo que tu unidad todavía tiene que contestar.")],
        [s("Al abrir un documento, sus instrucciones dicen qué se pide; por ejemplo, Dar respuesta.")],
        [s("Antes de responder, recepcioná el documento:"),
         s("solo se responde lo que tu unidad ya recibió.")]],
    # 3 · Responder paso a paso
    3: [[s("Abrí el documento completo y hacé clic en Responder:"),
         s("la respuesta va directo a la bandeja de quien te lo envió.")],
        [s("En el paso uno, si vuelve a otra unidad de la Policía, elegí Externo;"),
         s("y marcá la clasificación.")],
        [s("En el paso dos cargá los datos de tu oficio y adjuntá su PDF.")],
        [s("El sistema une tu respuesta al documento que recibiste:"),
         s("sus hojas van primero, con candado, y las tuyas después.")],
        [s("Podés sumar más de un PDF y ordenarlos antes de aplicar.")],
        [s("En el paso tres el remitente ya viene cargado: escribí la referencia."),
         s("Revisá el resumen y hacé clic en Enviar respuesta.")]],
    # 4 · Resultado
    4: [[s("El documento queda Atendido, con tu respuesta dentro de su expediente.")],
        [s("Y en la bandeja queda a la vista quién de tu unidad lo respondió.")]],
    # 5 · Del otro lado
    5: [[s("Del otro lado, el Comando General la recibe en Respuestas recibidas,"),
         s("marcada como Respuesta.")],
        [s("Al abrir su documento, en la pestaña Respuestas tiene una tarjeta por cada unidad que contestó,"),
         s("con su escudo y su documento.")],
        [s("Toca la tuya y ve tu respuesta con el original adelante."),
         s("Una nueva correspondencia nunca aparecería acá.")],
        [s("Lo mismo vale para tu unidad:"),
         s("las respuestas a lo que enviaste te llegan a Respuestas recibidas.")]],
    # Cierre
    6: [[s("Recordá: recepcioná primero,"),
         s("contestá siempre con Responder"),
         s("y adjuntá tu oficio firmado.")],
        [s("Nueva correspondencia, solo para documentos nuevos.")],
        [s("SISCOP: cada respuesta, unida a su documento.")]],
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
