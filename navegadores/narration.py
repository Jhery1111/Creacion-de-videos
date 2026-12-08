"""Narracion del tutorial de navegadores (edge-tts) con tiempos por segmento para subtitulos.

Horizontal: guia completa (~4:40). Vertical: version corta (~80 s) para TikTok / Reels.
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
    """v=True: version vertical corta (TikTok / Reels)."""
    if v:
        return {
            0: [[k("¿Una página falla? Pulsa Ctrl + Shift + R:"), s("la recarga forzada la arregla en segundos.")]],
            1: [[s("Historial: privacidad, no cierra sesiones.")], [s("Caché: arregla páginas que se ven mal.")],
                [s("Cookies: si las borras, se cierran tus sesiones.")]],
            2: [[s("Atajos clave:")], [k("Ctrl + H: tu historial.")], [k("Ctrl + Shift + Supr: la ventana de borrado.")],
                [k("Ctrl + Shift + N: ventana privada, sin historial.")]],
            3: [[s("En la ventana de borrado, elige el período"), s("y marca solo el historial para no cerrar sesiones.")],
                [s("Deja sin marcar contraseñas y autocompletado.")]],
            4: [[s("¿Solo una página? Abre el historial,"), s("pasa el cursor sobre ella y quítala.")]],
            5: [[s("Funciona en Chrome, Edge, Firefox, Brave y Opera.")], [s("Guarda este video para tenerlo a mano.")]],
        }
    return {
        0: [[s("¿Una página se ve mal o no carga como debería?")],
            [s("Muchas veces se arregla en dos segundos con este atajo.")],
            [s("Y si quieres borrar tu historial, también te enseño cómo.")]],
        1: [[s("En esta guía verás los atajos más útiles,"), s("cómo ver y borrar tu historial,"),
             s("y cómo limpiar la caché y las cookies en Chrome, Edge, Firefox, Brave y Opera.")]],
        2: [[s("Primero, elige según tu objetivo.")],
            [s("El historial es la lista de páginas que visitaste."), s("Bórralo por privacidad: no cierra ninguna sesión.")],
            [s("La caché guarda copias de las páginas para que carguen rápido."), s("Bórrala si una web se ve mal o desactualizada.")],
            [s("Las cookies mantienen tus sesiones iniciadas."), s("Si las borras, tendrás que volver a entrar con tu contraseña.")]],
        3: [[s("Aprende estos cinco atajos.")],
            [k("Uno: recarga normal, con F5 o Ctrl + R."), s("Vuelve a cargar la página y puede reutilizar copias guardadas.")],
            [k("Dos: recarga forzada, con Ctrl + Shift + R."), s("Descarga todo de nuevo: pruébala primero si una página falla.")],
            [k("Tres: el historial, con Ctrl + H."), k("En Firefox, la lista completa se abre con Ctrl + Shift + H.")],
            [k("Cuatro: la ventana de borrado, con Ctrl + Shift + Supr."), s("Es el atajo maestro y funciona igual en los cinco navegadores.")],
            [k("Y cinco: la ventana privada, con Ctrl + Shift + N,"), k("o Ctrl + Shift + P en Firefox."), s("Lo que navegas ahí no queda en el historial.")]],
        4: [[k("Con Ctrl + Shift + Supr se abre la ventana de borrado.")],
            [s("Arriba eliges el período: la última hora, hoy o desde siempre.")],
            [s("Luego marca solo lo que necesitas.")],
            [s("Para borrar tu historial sin cerrar sesiones, marca únicamente el historial.")],
            [s("Si una página falla, marca solo la caché.")],
            [s("Y marca las cookies solo si quieres empezar de cero."), s("Para terminar, pulsa el botón de borrar.")]],
        5: [[s("En Chrome, abre los tres puntos, entra en Historial y otra vez en Historial.")],
            [s("Para borrar una sola página, pasa el cursor sobre ella,"), s("abre sus tres puntos y elige Quitar del historial.")]],
        6: [[k("En Edge, Ctrl + H abre un panel.")],
            [s("Para ver la lista completa, pulsa sus tres puntos y elige Abrir página del historial.")],
            [s("Para borrar una página, pasa el cursor sobre ella y pulsa la equis.")]],
        7: [[k("En Firefox, usa Ctrl + Shift + H para abrir el historial completo.")],
            [s("Para borrar una página, haz clic derecho sobre ella y elige Eliminar página.")]],
        8: [[s("Brave funciona igual que Chrome:"), s("menú de las tres líneas, Historial,")],
            [s("y cada página se quita desde sus tres puntos.")]],
        9: [[k("En Opera, abre el historial con Ctrl + H o con el reloj de la barra lateral,")],
            [s("y borra cada página con la equis.")]],
        10: [[s("Un cuidado importante: en Chrome, Brave y Opera hay opciones avanzadas.")],
             [s("Deja sin marcar las contraseñas y el autocompletado,"), s("o borrarás tus claves guardadas.")],
             [s("Y si una página falla, sigue este orden:"), s("primero la recarga forzada, después solo la caché,"),
              s("y las cookies únicamente como último recurso.")]],
        11: [[s("Listo. Ya sabes ver y borrar tu historial, limpiar la caché y las cookies,"), s("y usar los atajos que lo hacen en segundos.")],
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
