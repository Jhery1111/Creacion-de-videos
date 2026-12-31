"""Linea de tiempo del video MINERVA · Guia del examen para policias a partir de la narracion.

Entrada corta (rotulo del capitulo), pausas entre frases para que se vea cada
accion y una cola que deja leer el resultado.
Uso: python3 timeline.py  ->  build/timeline_h.json y .js (window.TL)
"""
import json
from pathlib import Path

ROOT = Path(__file__).parent
narr = json.loads((ROOT / "build" / "narration_h.json").read_text())

# escena: (entrada, [pausa tras cada frase], cola)
PACING = {
    0: (1.6, [0.5], 1.6),
    1: (1.0, [0.4, 0.3, 0.8, 0.5], 1.6),
    2: (0.8, [0.4, 0.4, 0.3, 0.4, 0.6, 2.4], 5.6),
    3: (0.7, [0.4, 0.4, 0.35, 0.35, 0.35, 0.35, 0.35, 0.35, 0.5, 0.5, 0.5], 1.8),
    4: (0.8, [0.4, 0.4, 0.6, 0.6, 0.5], 3.6),
    5: (0.7, [0.4, 0.6, 0.5], 1.4),
    6: (0.7, [0.9, 0.3, 0.4, 0.6, 0.6], 1.6),
    7: (0.7, [0.4, 0.4, 0.3, 1.6, 0.9], 2.8),
    8: (1.6, [0.4, 0.5, 0.6, 0.5, 0.5], 1.8),
    9: (0.7, [0.6, 0.4, 0.6, 0.3, 0.3, 0.6, 0.5], 1.6),
    10: (0.7, [0.5, 0.5], 1.6),
    11: (1.0, [6.8, 0.4], 3.0),
}

scenes, cues, t = [], [], 0.0
for sid in sorted(PACING):
    lead, gaps, tail = PACING[sid]
    lt, placed = lead, []
    for i, u in enumerate(narr[str(sid)]):
        segs = [{"text": x["text"], "start": round(lt + x["start"], 3), "end": round(lt + x["end"], 3)} for x in u["segments"]]
        placed.append({"file": u["file"], "start": round(lt, 3), "dur": u["dur"], "segments": segs})
        cues += [{"text": x["text"], "start": round(t + x["start"], 3), "end": round(t + x["end"], 3)} for x in segs]
        # la voz trae ~0.8 s de silencio al final: se cuenta hasta la ultima palabra
        eff = min(u["dur"], u["segments"][-1]["end"] + 0.25)
        lt += eff + (gaps[i] if i < len(gaps) else 0)
    dur = round(lt + tail, 3)
    scenes.append({"id": sid, "start": round(t, 3), "dur": dur, "utts": placed})
    t += dur

for i, c in enumerate(cues):
    nxt = cues[i + 1]["start"] if i + 1 < len(cues) else c["end"] + 1.0
    c["end"] = round(min(c["end"] + 0.5, nxt - 0.05), 3)

TL = {"fps": 30, "width": 1920, "height": 1080, "duration": round(t, 3), "scenes": scenes, "cues": cues}
(ROOT / "build" / "timeline_h.json").write_text(json.dumps(TL, ensure_ascii=False, indent=1))
(ROOT / "build" / "timeline_h.js").write_text("window.TL = " + json.dumps(TL, ensure_ascii=False) + ";\n")
print(" ".join(f"{s['id']}:{s['dur']:.1f}" for s in scenes), f"| TOTAL {t:.1f}s")
