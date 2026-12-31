"""Narracion del video MINERVA · Guia de la evaluación para policias (edge-tts, voz de Bolivia, trato de usted, lenta).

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
RATE = "+0%"
ROOT = Path(__file__).parent


def s(text, spoken=None):
    return (text, spoken or text)


SCRIPT = {
    0: [
        [s('En este video aprenderá, paso a paso,'), s('cómo ingresar a MINERVA,'), s('cómo encontrar su evaluación y cómo enviarla.')],
        [s('Necesita su carnet de identidad, su escalafón'), s('y un celular o computadora'), s('con internet y batería cargada.')],
    ],
    1: [
        [s('Abra el navegador y escriba'), s('minerva.policia.bo.', 'minerva punto policía punto bo.')],
        [s('Aparecen las tarjetas de acceso.')],
        [s('Toque la tarjeta «Policía»,', 'Toque la tarjeta Policía,'), s('la que dice «Carnet y escalafón policial».', 'la que dice: carnet y escalafón policial.')],
        [s('No use la tarjeta «Administrador».', 'No use la tarjeta Administrador.'), s('Use «Prerregistro» solo si todavía no se prerregistró.', 'Use Prerregistro solo si todavía no se prerregistró.')],
        [s('En la computadora es igual:'), s('haga clic en la tarjeta «Policía».', 'haga clic en la tarjeta Policía.')],
    ],
    2: [
        [s('En «Número de carnet» escriba su carnet,', 'En Número de carnet, escriba su carnet,'), s('por ejemplo 5520468.', 'por ejemplo: cinco, cinco, dos, cero, cuatro, seis, ocho.')],
        [s('Si su carnet tiene complemento,'), s('escríbalo así: 5520468-1M.', 'escríbalo así: cinco, cinco, dos, cero, cuatro, seis, ocho, guion, uno eme.')],
        [s('En «Escalafón policial» escriba primero los números', 'En Escalafón policial, escriba primero los números'), s('y después las letras, por ejemplo 5801-OF.', 'y después las letras, por ejemplo: cinco ocho cero uno, o efe.')],
        [s('El sistema pone el guion solo.')],
        [s('En el celular, si el teclado tapa el botón, deslice hacia arriba o cierre el teclado.')],
        [s('Luego toque «Ingresar al Sistema».', 'Luego toque: Ingresar al Sistema.')],
        [s('Si sale un mensaje, mire este cuadro de ayuda.')],
    ],
    3: [
        [s('Arriba están su nombre, su grado y su carnet,'), s('con los botones «Actualizar» y «Salir».', 'con los botones Actualizar y Salir.')],
        [s('Abajo hay una barra fija con seis botones.')],
        [s('«Todas»: muestra todas sus evaluaciones juntas.', 'Todas: muestra todas sus evaluaciones juntas.'), s('Así se abre siempre.')],
        [s('«Inscripción»: su evaluación', 'Inscripción: su evaluación'), s('mientras la habilitación está abierta.')],
        [s('«Próximas»: su evaluación ya está programada.', 'Próximas: su evaluación ya está programada.'), s('Muestra cuánto falta para que empiece.')],
        [s('«Disponibles»: la evaluación ya empezó', 'Disponibles: la evaluación ya empezó'), s('y usted puede rendirla AHORA.', 'y usted puede rendirla ahora.')],
        [s('«Calificación»: ya la envió y se está calificando.', 'Calificación: ya la envió y se está calificando.')],
        [s('«Resultados»: aquí verá su resultado.', 'Resultados: aquí verá su resultado.')],
        [s('Mire siempre la barra de abajo.'), s('El número rojo en cada botón'), s('indica cuántas evaluaciones hay ahí.')],
        [s('Cuando su evaluación cambia de estado,'), s('pasa sola de un botón a otro:'), s('de «Inscripción» a «Próximas»,', 'de Inscripción a Próximas,'), s('y de «Próximas» a «Disponibles».', 'y de Próximas a Disponibles.')],
        [s('Si no ve su evaluación, toque «Todas»', 'Si no ve su evaluación, toque Todas,'), s('o toque «Actualizar», arriba.', 'o toque Actualizar, arriba.')],
        [s('Si la tarjeta es larga, deslice hacia arriba'), s('para ver los botones de abajo de la tarjeta.')],
    ],
    4: [
        [s('El menú tiene: «En Inscripción», «Pendientes»,', 'El menú tiene: En Inscripción, Pendientes,'), s('«Ya Disponibles», «En Calificación» y «Ya Calificados».', 'Ya Disponibles, En Calificación y Ya Calificados.')],
        [s('La pantalla se abre en «En Inscripción».', 'La pantalla se abre en: En Inscripción.')],
        [s('Cuando su evaluación cambie de estado,'), s('NO aparece sola en la pantalla del centro:', 'no aparece sola en la pantalla del centro:'), s('usted debe hacer clic en el menú de la izquierda.')],
        [s('Antes de la evaluación haga clic en «Pendientes».', 'Antes de la evaluación, haga clic en Pendientes.')],
        [s('Cuando la evaluación empiece, haga clic en «Ya Disponibles».', 'Cuando la evaluación empiece, haga clic en Ya Disponibles.')],
        [s('Fíjese en el número de color al lado de cada opción:'), s('ahí está su evaluación.')],
    ],
    5: [
        [s('Si su tarjeta dice «INSCRITO»,', 'Si su tarjeta dice inscrito,'), s('su prerregistro está hecho.')],
        [s('Si se lo piden, toque «Descargar Consentimiento».', 'Si se lo piden, toque Descargar Consentimiento.')],
        [s('Cuando cierre la habilitación,'), s('su evaluación pasa al botón «Próximas»;', 'su evaluación pasa al botón Próximas;'), s('en la computadora, «Pendientes».', 'en la computadora, Pendientes.')],
        [s('Allí verá la fecha, la hora, la duración'), s('y un reloj con los días, horas y minutos que faltan.')],
    ],
    6: [
        [s('El día de la evaluación, unos minutos antes de su hora,'), s('toque «Entrar al Lobby».', 'toque Entrar al Lobi.')],
        [s('Esta es la sala de espera.')],
        [s('Revise que su estado diga «HABILITADO».', 'Revise que su estado diga habilitado.'), s('Si dice «PENDIENTE», acuda al habilitador.', 'Si dice pendiente, acuda al habilitador.')],
        [s('Espere aquí.'), s('El botón está gris hasta que llegue la hora.'), s('No cierre la página.')],
        [s('Si la evaluación ya empezó, en el celular la tarjeta sale primero en «Todas»,', 'Si la evaluación ya empezó, en el celular la tarjeta sale primero en Todas,'), s('con «EN VIVO» y el botón verde «Entrar a la Evaluación».', 'con el letrero: en vivo, y el botón verde Entrar a la Evaluación.')],
        [s('En la computadora, está en «Ya Disponibles».', 'En la computadora, está en Ya Disponibles.')],
    ],
    7: [
        [s('Cuando llegue la hora,'), s('verá «¡Evaluación Disponible!».', 'verá: Evaluación disponible.')],
        [s('En el celular, los términos y el botón están más abajo:'), s('deslice hacia arriba hasta ver la caja'), s('«Términos y Condiciones».', 'Términos y Condiciones.')],
        [s('Marque la casilla.'), s('Si no la marca, el botón no funciona.')],
        [s('Después toque «Iniciar Evaluación».', 'Después toque Iniciar Evaluación.')],
        [s('En la computadora, la caja está a la derecha.')],
        [s('Si aparece «Su turno de ingreso se habilita en…»,', 'Si aparece: su turno de ingreso se habilita en, tantos segundos,'), s('espere sin salir de la página.')],
    ],
    8: [
        [s('Lea la pregunta'), s('y toque la opción que mejor lo describe.')],
        [s('Puede cambiarla tocando otra.')],
        [s('Para avanzar toque «Siguiente»; para volver, «Anterior».', 'Para avanzar toque Siguiente; para volver, Anterior.'), s('En el celular solo se ven flechas.')],
        [s('Los números verdes ya están respondidos.'), s('Toque un número para ir a esa pregunta.')],
        [s('No cambie de aplicación ni conteste llamadas.'), s('Si se tapan las preguntas, toque «Toque para continuar».', 'Si se tapan las preguntas, toque donde dice: Toque para continuar.')],
        [s('No toque «Salir» ni «Abandonar»:', 'No toque Salir ni Abandonar:'), s('se pierde el intento.')],
        [s('Y vigile el reloj de arriba.')],
    ],
    9: [
        [s('En la última pregunta, el botón dice «Enviar evaluación».', 'En la última pregunta, el botón dice Enviar evaluación.'), s('También puede tocar el botón verde «Enviar» de arriba.', 'También puede tocar el botón verde Enviar, de arriba.')],
        [s('Se abre la ventana de envío.'), s('Su evaluación todavía NO fue enviada.', 'Su evaluación todavía no fue enviada.')],
        [s('Si le faltan preguntas, verá cuáles son.'), s('Toque un número para volver a esa pregunta,'), s('o toque «Responder las que faltan».', 'o toque Responder las que faltan.')],
        [s('Si respondió todo, verá «¡Todo listo! Falta enviar».', 'Si respondió todo, verá: Todo listo, falta enviar.')],
        [s('Para terminar de verdad,'), s('debe tocar «✓ Enviar Evaluación».', 'debe tocar Enviar Evaluación.')],
        [s('Si cierra esta ventana, su evaluación NO se envía.', 'Si cierra esta ventana, su evaluación no se envía.')],
        [s('Espere mientras se envía.'), s('Al final verá «¡Evaluación Enviada Exitosamente!»', 'Al final verá: Evaluación enviada exitosamente,'), s('y el botón «Volver al Perfil».', 'y el botón Volver al Perfil.')],
        [s('Si sale «Error en el envío», toque «Reintentar Envío».', 'Si sale: Error en el envío, toque Reintentar Envío.'), s('Si se acaba el tiempo, la evaluación se envía sola.')],
    ],
    10: [
        [s('Listo. Su evaluación quedó guardada.')],
        [s('Más adelante pasará a «Calificación»', 'Más adelante pasará a Calificación'), s('y luego a «Resultados»;', 'y luego a Resultados;'), s('en la computadora, «En Calificación» y «Ya Calificados».', 'en la computadora, En Calificación y Ya Calificados.')],
        [s('Para salir, toque «Salir» arriba en el celular,', 'Para salir, toque Salir, arriba, en el celular,'), s('o «Cerrar Sesión» en la computadora.', 'o Cerrar Sesión en la computadora.')],
    ],
    11: [
        [s('Recuerde estos siete pasos.')],
        [s('Si tiene dudas, pida ayuda al encargado de la sala.')],
        [s('¡Éxitos en su evaluación!', 'Éxitos en su evaluación.')],
    ],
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
