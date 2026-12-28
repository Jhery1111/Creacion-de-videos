/* MINERVA · El policia se registro en otro departamento: traelo al tuyo (vertical 1080x1920).
 * Para habilitadores: buscar en todo el pais por C.I. y traer al policia a su departamento.
 * Motor compartido: ../tutorial/core.js (seek determinista, cursor, camara, tiempos de la voz).
 * Las capturas son pantallas de referencia (pantallas/minerva.html) con datos ficticios; las
 * posiciones de los controles salen del DOM al capturar (build/targets.js, pixeles 3200x1800).
 */
(function () {
  'use strict';
  const { bez, ease, easeIn, clamp, P, lerp, el, px, place, reveal, ICON, TL, cursor, drawCursor, camAt, applyCam,
    VIEW, highlight, drawHighlight, scene, ev, SCENES, EVENTS } = window.CORE;

  const backOut = bez(0.34, 1.4, 0.64, 1);
  const inOut = bez(0.65, 0, 0.35, 1);
  const TG = window.TARGETS;
  const W = TL.width, H = TL.height;
  const CAPW = 3200;
  // zona de pantalla (recortada) entre el titulo de arriba y las tarjetas de abajo
  const ZONE = { y0: 330, y1: 1150 };
  const SCR = { x: 40, y: 479, w: 1000, h: 562.5 };
  const K = SCR.w / CAPW;
  VIEW.cx = W / 2; VIEW.cy = (ZONE.y0 + ZONE.y1) / 2;
  const CAM0 = { x: VIEW.cx, y: VIEW.cy, s: 1 };
  const stage = document.getElementById('stage');
  const src = (cap) => `caps/${cap}.png`;

  const SVG = (d, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2.2}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    send: SVG('<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>'),
    inbox: SVG('<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>'),
    route: SVG('<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>'),
    archive: SVG('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9"/><path d="M10 13h4"/>'),
    reply: SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 5 5v6"/>'),
    file: SVG('<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/>'),
    clock: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    users: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'),
    tree: SVG('<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>'),
    bell: SVG('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    gear: SVG('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'),
    hand: SVG('<path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M10 10V4a1.5 1.5 0 0 1 3 0v6"/><path d="M13 10V5a1.5 1.5 0 0 1 3 0v7"/><path d="M16 9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1a6 6 0 0 1-4.8-2.4L3.5 15a1.6 1.6 0 0 1 2.4-2L7 14.2V11"/>'),
    once: SVG('<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5h5"/><path d="M17 3v4h4"/>'),
    check: ICON.check, alert: ICON.alert, mail: ICON.mail, search: ICON.search,
    no: SVG('<path d="M6 6l12 12M18 6L6 18"/>', 3),
  };

  // ---------- geometria (captura -> pantalla del video) ----------
  function R(cap, key, pad) {
    const b = TG[cap] && TG[cap][key];
    if (!b) throw new Error(`falta objetivo ${cap}.${key}`);
    pad = pad || 0;
    return { x: b[0] * K - pad, y: b[1] * K - pad, w: (b[2] - b[0]) * K + 2 * pad, h: (b[3] - b[1]) * K + 2 * pad };
  }
  const box = (b) => ({ x: b[0] * K, y: b[1] * K, w: (b[2] - b[0]) * K, h: (b[3] - b[1]) * K });
  const pt = (x, y) => ({ x: x * K, y: y * K });
  const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const union = (...rs) => {
    const x0 = Math.min(...rs.map((r) => r.x)), y0 = Math.min(...rs.map((r) => r.y));
    const x1 = Math.max(...rs.map((r) => r.x + r.w)), y1 = Math.max(...rs.map((r) => r.y + r.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  const focus = (r, s) => { const m = mid(r); return { x: SCR.x + m.x, y: SCR.y + m.y, s }; };
  // la camara no deja ver fuera del navegador si el zoom alcanza para llenar la zona
  function camApply(node, c) {
    const hw = W / 2 / c.s, hh = (ZONE.y1 - ZONE.y0) / 2 / c.s;
    const x0 = SCR.x, x1 = SCR.x + SCR.w, y0 = SCR.y - 40, y1 = SCR.y + SCR.h;
    const x = 2 * hw < x1 - x0 ? clamp(c.x, x0 + hw, x1 - hw) : (x0 + x1) / 2;
    const y = 2 * hh < y1 - y0 ? clamp(c.y, y0 + hh, y1 - hh) : VIEW.cy;
    applyCam(node, { x, y, s: c.s });
  }
  const rr = (cap, key, pad) => (typeof key === 'string' ? R(cap, key, pad) : key);

  // ---------- piezas ----------
  function device(root) {
    const zone = el('', '', root, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: H + 'px',
      clipPath: `inset(${ZONE.y0}px 0 ${H - ZONE.y1}px 0 round 0)` });
    const cam = el('cam', '', zone);
    const f = el('frame-browser', `<div class="chrome"><i></i><i></i><i></i><div class="url">${ICON.lock.replace('<svg', '<svg width="14" height="14"')}minerva.policia.bo</div></div>`, cam);
    place(f, SCR.x, SCR.y - 40, SCR.w, SCR.h + 40);
    const vp = el('viewport', '', cam);
    place(vp, SCR.x, SCR.y, SCR.w, SCR.h);
    return { cam, vp };
  }
  function drawSpot(n, t, a, out) {
    const p = ease(P(t, a, 0.35));
    n.style.opacity = p * (out != null ? 1 - P(t, out, 0.3) : 1);
    n.style.transform = `scale(${lerp(1.08, 1, p)})`;
  }
  function pop(n, t, a, out, from) {
    const p = backOut(P(t, a, 0.5));
    n.style.opacity = P(t, a, 0.12) * (out != null ? 1 - P(t, out, 0.3) : 1);
    n.style.transform = `translateY(${(1 - Math.min(1, p)) * 22}px) scale(${lerp(from == null ? 0.7 : from, 1, p)})`;
  }
  function drawLens(n, t, a, out) {
    const p = backOut(P(t, a, 0.45));
    const q = out != null ? P(t, out, 0.25) : 0;
    n.style.opacity = P(t, a, 0.12) * (1 - q);
    n.style.transform = `scale(${Math.max(0, p) * (1 - 0.3 * q)})`;
  }

  /* Kit de escena: una pantalla de navegador con capturas que se suceden, un cursor,
   * una camara y capas de enfasis. Cada metodo agrega una pieza con sus tiempos. */
  function kit(root, ctx) {
    const { cam, vp } = device(root);
    const shots = [], items = [], keys = [], camKeys = [{ t: 0, ...CAM0 }];
    // tiempo en pantalla de una captura: desde su aparicion hasta que la siguiente la tapa
    const ventana = (cap) => {
      const i = shots.findIndex((s) => s.cap === cap);
      if (i < 0) return [0, Infinity];
      return [shots[i].t, i + 1 < shots.length ? shots[i + 1].t + shots[i + 1].d : Infinity];
    };
    // fin de un parche de escritura: la primera pantalla posterior que no es la captura llena
    const finDe = (cap, t0) => {
      const s = shots.find((q) => q.t > t0 && q.cap !== cap);
      return s ? s.t + s.d : Infinity;
    };
    const k = {
      vp,
      shot(cap, t, fadeD) {
        const im = document.createElement('img');
        im.className = 'shot'; im.src = src(cap);
        im.style.zIndex = String(1 + shots.length);
        vp.appendChild(im);
        shots.push({ cap, im, t: t || 0, d: fadeD == null ? 0.25 : fadeD });
        return k;
      },
      spot(cap, key, a, out, pad) {
        const r = rr(cap, key);
        pad = pad == null ? 8 : pad;
        const n = el('spot', '', vp); place(n, r.x - pad, r.y - pad, r.w + 2 * pad, r.h + 2 * pad);
        items.push((t) => drawSpot(n, t, a, out));
        return k;
      },
      hl(cap, key, a, out, pad) {
        const n = highlight(vp, rr(cap, key), pad == null ? 5 : pad);
        items.push((t) => drawHighlight(n, t, a, out));
        return k;
      },
      lens(cap, key, a, out, o) {
        o = o || {};
        const r = rr(cap, key);
        const L = o.size || 220, Z = o.zoom || 2.2;
        const n = el('lens', '', vp);
        n.style.width = n.style.height = px(L);
        const c = mid(r);
        n.style.backgroundImage = `url(${src(cap)})`;
        n.style.backgroundSize = `${SCR.w * Z}px auto`;
        n.style.backgroundPosition = `${-(c.x * Z - L / 2)}px ${-(c.y * Z - L / 2)}px`;
        const lx = clamp(c.x + (o.dx == null ? 170 : o.dx), L / 2 + 8, SCR.w - L / 2 - 8);
        const ly = clamp(c.y + (o.dy == null ? -150 : o.dy), L / 2 + 8, SCR.h - L / 2 - 8);
        place(n, lx - L / 2, ly - L / 2);
        items.push((t) => drawLens(n, t, a, out));
        return k;
      },
      move(cap, key, t, d) { keys.push({ t, ...mid(rr(cap, key)), d: d || 0.8 }); return k; },
      at(p, t, d) { keys.push({ t, x: p.x, y: p.y, d: d || 0.8 }); return k; },
      click(cap, key, t, d) {
        keys.push({ t, ...mid(rr(cap, key)), d: d || 0.8, click: true });
        ev(ctx, t, 'click');
        return k;
      },
      zoom(r, s, t, d) { camKeys.push({ t, ...focus(r, s), d: d || 0.9 }); return k; },
      home(t, d) { camKeys.push({ t, ...CAM0, d: d || 0.8 }); return k; },
      // escritura simulada: revela el campo lleno (de otra captura) de izquierda a derecha
      type(capFilled, key, t0, dur) {
        const r = R(capFilled, key);
        const n = el('patch', `<img src="${src(capFilled)}">`, vp);
        place(n, r.x, r.y, r.w, r.h);
        const im = n.firstChild; im.style.width = px(SCR.w); im.style.left = px(-r.x); im.style.top = px(-r.y);
        const fin = finDe(capFilled, t0);
        items.push((t) => {
          n.style.display = t < fin ? 'block' : 'none';
          n.style.opacity = P(t, t0 - 0.05, 0.1);
          const p = P(t, t0, dur);
          n.style.clipPath = `inset(0 ${100 - lerp(14, 100, p)}% 0 0)`;
        });
        for (let x = t0; x < t0 + dur; x += 0.075) ev(ctx, x, 'key');
        return k;
      },
      // campo ya lleno en la captura: se tapa su valor y se descubre al escribir
      cover(cap, key, t0, dur, o) {
        o = o || {};
        const r = R(cap, key);
        const l = o.l == null ? 34 : o.l, tp = o.t == null ? 8 : o.t, rt = o.r == null ? 6 : o.r, bt = o.b == null ? 5 : o.b;
        const n = el('cover', '', vp, { background: o.bg || '#fff' });
        place(n, r.x + l, r.y + tp, r.w - l - rt, r.h - tp - bt);
        const [ini, fin] = ventana(cap);
        items.push((t) => {
          const p = P(t, t0, dur);
          n.style.clipPath = `inset(0 0 0 ${p * 100}%)`;
          n.style.display = p >= 1 || t < Math.max(ini, o.from || 0) || t >= fin ? 'none' : 'block';
        });
        for (let x = t0; x < t0 + dur; x += 0.075) ev(ctx, x, 'key');
        return k;
      },
      // muestra una region de otra captura (estado anterior) hasta 'out'
      patch(capSrc, r, a, out) {
        const n = el('patch', `<img src="${src(capSrc)}">`, vp);
        place(n, r.x, r.y, r.w, r.h);
        const im = n.firstChild; im.style.width = px(SCR.w); im.style.left = px(-r.x); im.style.top = px(-r.y);
        items.push((t) => { n.style.display = t >= a && t < out ? 'block' : 'none'; });
        return k;
      },
      tip(text, small, a, out, o) {
        o = o || {};
        const w = el('tipw', '', root);
        w.style.top = px(o.y == null ? 1190 : o.y);
        const n = el('tip' + (o.warn ? ' warn' : ''), `<div class="ic">${o.icon || (o.warn ? IC.alert : IC.check)}</div><div>${small ? `<small>${small}</small>` : ''}${text}</div>`, w);
        n.style.transformOrigin = '50% 50%';
        items.push((t) => pop(n, t, a, out));
        ev(ctx, a, 'pop');
        return k;
      },
      // resaltado rojo: dato a revisar
      bad(cap, key, a, out, pad) {
        const n = highlight(vp, rr(cap, key), pad == null ? 5 : pad);
        n.classList.add('bad');
        items.push((t) => drawHighlight(n, t, a, out));
        return k;
      },
      // flecha verde que senala un boton (dir: down = apunta hacia abajo, desde arriba)
      arrow(cap, key, a, out, o) {
        o = o || {};
        const r = rr(cap, key), m = mid(r), L = o.size || 46, dir = o.dir || 'down';
        const n = el('arrow', '<svg viewBox="0 0 24 24"><path d="M12 3v14M5 11l7 8 7-8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>', vp);
        n.style.width = n.style.height = px(L);
        const rot = { down: 0, up: 180, right: -90, left: 90 }[dir];
        const ax = dir === 'down' || dir === 'up' ? m.x - L / 2 : dir === 'right' ? r.x - L - 4 : r.x + r.w + 4;
        const ay = dir === 'down' ? r.y - L - 4 : dir === 'up' ? r.y + r.h + 4 : m.y - L / 2;
        place(n, ax, ay);
        const dv = { down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] }[dir];
        items.push((t) => {
          const o2 = P(t, a, 0.25) * (out != null ? 1 - P(t, out, 0.25) : 1);
          const b = Math.abs(Math.sin((t - a) * 5)) * L * 0.18;
          n.style.opacity = o2;
          n.style.transform = `translate(${dv[0] * b}px, ${dv[1] * b}px) rotate(${rot}deg)`;
        });
        return k;
      },
      sfx(t, type) { ev(ctx, t, type); return k; },
      draw(fn) { items.push(fn); return k; },
      done() {
        keys.sort((x, y) => x.t - y.t);
        camKeys.sort((x, y) => x.t - y.t);
        const cur = keys.length ? cursor(vp, false) : null;
        if (cur) cur.style.zIndex = 40;
        return function (t) {
          const c = camAt(camKeys, t); camApply(cam, c);
          let top = 0;
          shots.forEach((s, i) => { if (t >= s.t) top = i; });
          shots.forEach((s, i) => {
            const o = i === 0 ? 1 : P(t, s.t, s.d);
            const covered = shots.some((q, j) => j > i && t >= q.t + q.d);
            s.im.style.opacity = o;
            s.im.style.display = i > top || covered ? 'none' : 'block';
          });
          items.forEach((f) => f(t, c));
          if (cur) drawCursor(cur, keys, t, c.s, null, false);
        };
      },
    };
    return k;
  }

  // ---------- fondo animado global ----------
  const bgfx = el('bgfx', '', stage);
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const blobs = Array.from({ length: 5 }, () => ({ x: rnd() * W, y: rnd() * H, r: 260 + rnd() * 260, ph: rnd() * 6.28, sp: 0.05 + rnd() * 0.06 }));
  const dots = Array.from({ length: 40 }, () => ({ x: rnd() * W, y: rnd() * H, r: 2 + rnd() * 3, vy: -6 - rnd() * 10, ph: rnd() * 6.28 }));
  bgfx.innerHTML = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0">
    <defs><radialGradient id="bl"><stop offset="0" stop-color="#8d9c58" stop-opacity=".2"/><stop offset="1" stop-color="#8d9c58" stop-opacity="0"/></radialGradient></defs>
    <g class="blobs">${blobs.map(() => '<circle fill="url(#bl)"/>').join('')}</g>
    <g fill="#5f6e2c" class="dots">${dots.map(() => '<circle/>').join('')}</g></svg>`;
  const blobEls = [...bgfx.querySelectorAll('.blobs circle')], dotEls = [...bgfx.querySelectorAll('.dots circle')];
  function drawBg(t) {
    blobs.forEach((b, i) => {
      blobEls[i].setAttribute('cx', b.x + Math.sin(t * b.sp + b.ph) * 120);
      blobEls[i].setAttribute('cy', b.y + Math.cos(t * b.sp * 1.3 + b.ph) * 90);
      blobEls[i].setAttribute('r', b.r);
    });
    dots.forEach((d, i) => {
      dotEls[i].setAttribute('cx', d.x + Math.sin(t * 0.4 + d.ph) * 14);
      dotEls[i].setAttribute('cy', ((d.y + d.vy * t) % H + H) % H);
      dotEls[i].setAttribute('r', d.r);
      dotEls[i].style.opacity = 0.16 + 0.1 * Math.sin(t * 1.5 + d.ph);
    });
  }

  // ---------- capitulos ----------
  const STEPS = {
    1: ['EL BOTÓN', 'Buscar en todo el país por C.I.'],
    2: ['BUSCAR', 'Escribe el carnet COMPLETO, sin complemento'],
    3: ['VERIFICAR', 'Verifica con su carnet en la mano'],
    4: ['TRAER', 'Traer a mi departamento'],
    5: ['HABILITAR', 'Habilítalo como siempre'],
  };
  const NCH = 5;
  const EMB = 'pantallas/minerva_emblem.png', WORD = 'pantallas/minerva_word.png', PB = '../tutorial/assets/logo200_white.png';

  function greenBg(root) {
    root.classList.add('green-bg');
    const g = el('grid-green', '', root);
    const rings = el('abs', `<svg width="${W}" height="${H}"><g fill="none" stroke="#cfd8a8" stroke-opacity=".22">
      <circle class="r1" cx="${W / 2}" cy="560" r="250" stroke-width="2" pathLength="1"/>
      <circle class="r2" cx="${W / 2}" cy="560" r="310" stroke-width="1.5" pathLength="1" stroke-dasharray=".02 .03"/></g></svg>`, root, { left: 0, top: 0 });
    return { g, rings };
  }
  function drawGreen(G, t) {
    G.g.style.transform = `translate(${(t * 8) % 60}px, ${(t * 5) % 60}px)`;
    const r1 = G.rings.querySelector('.r1'); r1.style.strokeDasharray = '1'; r1.style.strokeDashoffset = 1 - inOut(P(t, 0.2, 1.4));
    const r2 = G.rings.querySelector('.r2'); r2.style.transformOrigin = `${W / 2}px 560px`; r2.style.transform = `rotate(${t * 12}deg)`;
  }
  function logo(root, cy, h) {
    const em = el('logo-em', `<img src="${EMB}">`, root);
    const ew = h * 754 / 864; place(em, W / 2 - ew / 2, cy - h / 2, ew);
    const wd = el('logo-em', `<img src="${WORD}">`, root);
    const ww = h * 1.45; place(wd, W / 2 - ww / 2, cy + h / 2 + 26, ww);
    return { em, wd };
  }
  function drawLogo(L, t, a) {
    L.em.style.opacity = P(t, a, 0.25);
    L.em.style.transform = `scale(${lerp(0.6, 1, backOut(P(t, a, 0.8)))})`;
    L.wd.style.clipPath = `inset(0 ${100 - inOut(P(t, a + 0.6, 0.7)) * 100}% 0 0)`;
  }
  function head(root, n, kick, text) {
    const h = el('head', `<div class="k"><b>${n}</b>${kick || `PASO ${n} DE ${NCH} · ${STEPS[n][0]}`}</div><div class="t">${text || STEPS[n][1]}</div>`, root);
    const k = h.querySelector('.k'), tt = h.querySelector('.t');
    return (t) => { reveal(k, t, 0.05, { d: 0.4, dy: -12 }); reveal(tt, t, 0.15, { d: 0.5, dy: 18 }); };
  }
  function card(root, cls, html, y, a, out) {
    const n = el('vcard ' + cls, html, root);
    place(n, 70, y, W - 140);
    return { n, draw: (t) => pop(n, t, a, out, 0.85) };
  }
  function rowsIn(C, rt) {
    const rows = [...C.n.querySelectorAll('.vrow')];
    return (t) => rows.forEach((r, i) => { r.style.opacity = P(t, rt[i], 0.25); r.style.transform = `translateX(${(1 - backOut(P(t, rt[i], 0.45))) * -40}px)`; });
  }
  const USER = SVG('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>');
  const PIN = SVG('<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>');
  const GLOBE = SVG('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>');
  const CARNET = `<div class="top">CARNET POLICIAL<span>EJEMPLO</span></div>
      <div class="bd"><div class="ph">${USER}</div><div class="gr">
        <div class="c" data-c="0"><label>APELLIDOS</label><b>QUISPE MAMANI</b></div>
        <div class="c" data-c="1"><label>NOMBRES</label><b>JUAN CARLOS</b></div>
        <div class="c" data-c="2"><label>GRADO</label><b>SGTO. 1RO.</b></div>
        <div class="c"><label>ESCALAFÓN</label><b>12345-PC</b></div>
        <div class="c" data-c="3"><label>C.I.</label><b>1234567</b></div></div></div><div class="wm">EJEMPLO</div>`;

  // ===== 0: EL PROBLEMA =====
  scene(0, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S;
    const hd = head(root, '!', 'MINERVA · PARA HABILITADORES', '¿El policía se registró en otro departamento? Tráelo al tuyo');
    const VA = '02-vacia';
    k.shot(VA).zoom(union(R(VA, 'buscar'), R(VA, 'vacio')), 1.6, 0.01, 0.01).hl(VA, 'vacio', 0.9, T.dur - 0.1, 4);
    const C = card(root, '', `<div class="vrow" style="font-size:34px"><div class="ic">${USER}</div><div><small>Policía de ejemplo · CI 1234567</small>Se registró en Cochabamba, pero trabaja en La Paz</div></div>
      <div class="vrow old"><div class="ic">${PIN}</div><div><small>Departamento registrado</small>Cochabamba</div><div class="val" style="text-decoration:none;color:#b7791f">No aparece</div></div>
      <div class="vrow new"><div class="ic">${PIN}</div><div><small>Trabaja en</small>La Paz</div><div class="val">Tu lista</div></div>`, 1185, S(0, 0), null);
    const rin = rowsIn(C, [S(0, 0) + 0.1, S(0, 1), S(0, 2)]);
    [S(0, 0), S(0, 1), S(0, 2)].forEach((x) => ev(ctx, x, 'pop'));
    k.tip('Ahora lo traes tú mismo', 'Nuevo', S(1, 0), T.dur - 0.1, { icon: GLOBE, y: 352 });
    const f = k.done();
    return (t) => { hd(t); f(t); C.draw(t); rin(t); };
  });

  // ===== 1: EL BOTON =====
  scene(1, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, hd = head(root, 1);
    const VA = '02-vacia', PA = '03-pais';
    const tC = T.dur - 1.3;
    k.shot(VA).shot(PA, tC + 0.35, 0.3);
    k.zoom(union(R(VA, 'buscar'), R(VA, 'vacio')), 1.6, 0.01, 0.01).zoom(R(VA, 'pais'), 2.3, S(0, 1) - 0.3, 0.7);
    k.arrow(VA, 'pais', S(0, 1), tC + 0.2, { size: 34 }).hl(VA, 'pais', S(0, 1) + 0.2, tC + 0.3, 4);
    k.click(VA, 'pais', tC, 0.8);
    k.tip('Junto al buscador de tu sesión', 'Botón', S(0, 1) + 0.3, tC + 0.2, { icon: GLOBE });
    k.zoom(R(PA, 'dialogoPais'), 1.5, tC + 0.9, 0.5);
    return ((f) => (t) => { hd(t); f(t); })(k.done());
  });

  // ===== 2: BUSCAR POR CARNET =====
  scene(2, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, hd = head(root, 2);
    const PA = '03-pais', PL = '04-pais-lleno', RE = '05-resultado';
    const tT = 0.8, tB = S(0, 1) + 0.6;
    k.shot(PA).shot(PL, tT + 1.1, 0.1).shot(RE, tB + 0.35, 0.3);
    k.zoom(R(PA, 'dialogoPais'), 1.5, 0.01, 0.01).zoom(union(R(PA, 'ciPais'), R(PA, 'buscarPais')), 1.65, 0.5, 0.5);
    k.click(PA, 'ciPais', tT - 0.2, 0.5).type(PL, 'ciPais', tT, 1.0);
    k.tip('1234567 ✓ · sin complemento', 'Carnet completo', S(0, 1) - 0.3, tB + 0.6, { icon: IC.check });
    k.click(PL, 'buscarPais', tB, 0.7);
    k.zoom(R(RE, 'resultado'), 1.55, tB + 0.9, 0.6).hl(RE, 'resultado', S(1, 0), T.dur - 0.1, 5);
    k.bad(RE, 'depReg', S(1, 1), T.dur - 0.1, 4).arrow(RE, 'depReg', S(1, 1) + 0.2, T.dur - 0.1, { size: 34, dir: 'left' });
    k.tip('Nombre · sesión · departamento', 'Verás', S(1, 0), T.dur - 0.1, { icon: IC.users });
    return ((f) => (t) => { hd(t); f(t); })(k.done());
  });

  // ===== 3: VERIFICAR CON EL CARNET =====
  scene(3, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, hd = head(root, 3);
    const RE = '05-resultado';
    k.shot(RE).zoom(R(RE, 'resultado'), 1.55, 0.01, 0.01).hl(RE, 'resultado', 0.3, T.dur - 0.1, 5);
    const C = card(root, 'carnet', CARNET, 1185, 0.4, null);
    ev(ctx, 0.4, 'pop');
    const on = [S(0, 0) + 0.4, S(0, 0) + 0.8, S(0, 0) + 1.2, S(0, 0) + 1.6];
    on.forEach((x) => ev(ctx, x, 'pop'));
    k.tip('Misma persona: nombre, grado y C.I.', 'Verifica', S(0, 1), T.dur - 0.1, { icon: IC.check, y: 352 });
    const f = k.done();
    return function (t) {
      hd(t); f(t); C.draw(t);
      C.n.querySelectorAll('[data-c]').forEach((c) => c.classList.toggle('on', t >= on[+c.dataset.c]));
    };
  });

  // ===== 4: TRAER =====
  scene(4, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, hd = head(root, 4);
    const RE = '05-resultado', LI = '06-lista', EL = '07-elegido', OK = '08-listo';
    const tS = 0.9, tO = 1.6, tT = S(0, 0) + 2.0;
    k.shot(RE).shot(LI, tS + 0.3, 0.2).shot(EL, tO + 0.3, 0.2).shot(OK, tT + 0.35, 0.3);
    k.zoom(R(RE, 'resultado'), 1.55, 0.01, 0.01).zoom(union(R(RE, 'depReg'), R(RE, 'btnTraer')), 1.75, 0.6, 0.5);
    k.click(RE, 'traerA', tS, 0.5).click(LI, 'optLP', tO, 0.45);
    k.tip('Traer a: La Paz', 'Tu departamento', tS + 0.2, tT + 0.3, { icon: PIN });
    k.arrow(EL, 'btnTraer', tO + 0.4, tT + 0.2, { size: 34 }).hl(EL, 'btnTraer', tO + 0.5, tT + 0.3, 4).click(EL, 'btnTraer', tT, 0.6).sfx(tT + 0.4, 'chime');
    k.zoom(union(R(OK, 'depReg'), R(OK, 'listo')), 1.55, tT + 0.9, 0.6).hl(OK, 'listo', tT + 0.7, T.dur - 0.1, 5);
    k.tip('Ahora es de La Paz', 'Listo', S(1, 0), T.dur - 0.1, { icon: IC.check });
    return ((f) => (t) => { hd(t); f(t); })(k.done());
  });

  // ===== 5: HABILITAR COMO SIEMPRE =====
  scene(5, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, hd = head(root, 5);
    const OK = '08-listo', SO = '09-sesion-ok', HB = '10-hab', HD = '11-habilitado';
    const tC = 0.6, tH = S(1, 0) + 0.2, tG = T.dur - 1.2;
    k.shot(OK).shot(SO, tC + 0.35, 0.3).shot(HB, tH + 0.35, 0.3).shot(HD, tG + 0.35, 0.3);
    k.zoom(R(OK, 'cerrarPais'), 1.8, 0.01, 0.01).click(OK, 'cerrarPais', tC, 0.5);
    k.zoom(union(R(SO, 'buscar'), R(SO, 'fila')), 1.55, tC + 0.9, 0.6).hl(SO, 'fila', tC + 1.2, tH, 4);
    k.tip('Ya aparece en tu sesión', 'Lista de la sesión', S(0, 1), tH, { icon: IC.check });
    k.arrow(SO, 'habilitarFila', S(1, 0) - 0.4, tH + 0.2, { size: 34 }).click(SO, 'habilitarFila', tH, 0.6);
    k.zoom(R(HB, 'dialogo'), 1.55, tH + 0.9, 0.6).spot(HB, 'datos', tH + 0.8, tG - 0.2, 6);
    k.click(HB, 'habilitar', tG, 0.6).sfx(tG + 0.3, 'chime');
    k.zoom(union(R(HD, 'fila'), R(HD, 'toast')), 1.3, tG + 0.8, 0.5);
    return ((f) => (t) => { hd(t); f(t); })(k.done());
  });

  // ===== 6: IMPORTANTE =====
  scene(6, function (root, T, ctx) {
    const G = greenBg(root);
    G.rings.style.opacity = 0;
    const S = T.S;
    const cardn = el('check-card', '<h3>IMPORTANTE</h3>', root, { padding: '44px 48px' });
    place(cardn, 70, 470, W - 140);
    const rows = ['Solo policías PENDIENTES', 'Solo a tu propio departamento', 'Queda registrado quién lo trajo']
      .map((txt, i) => el('check-row n', `<div class="ic">${i + 1}</div>${txt}`, cardn, { font: "800 42px/1.2 'Inter'", padding: '18px 0' }));
    const at = [S(0, 1), S(0, 2), S(1, 0)];
    at.forEach((x) => ev(ctx, x, 'pop'));
    return function (t) {
      drawGreen(G, t);
      cardn.style.opacity = P(t, 0.1, 0.3);
      cardn.style.transform = `translateY(${(1 - backOut(P(t, 0.1, 0.6))) * 60}px)`;
      rows.forEach((r, i) => {
        const p = backOut(P(t, at[i], 0.45));
        r.style.opacity = P(t, at[i], 0.15);
        r.style.transform = `translateX(${(1 - Math.min(1, p)) * -30}px)`;
        r.querySelector('.ic').style.transform = `scale(${Math.max(0, p)})`;
      });
    };
  });

  // ===== 7: CIERRE =====
  scene(7, function (root, T, ctx) {
    const G = greenBg(root);
    const pb = el('logo-em', `<img src="${PB}">`, root); place(pb, W / 2 - 230, 150, 460);
    const L = logo(root, 720, 220);
    const l1 = el('big-t', 'Cada policía en su departamento, examen sin problemas', root, { font: "900 60px/1.12 'Inter'" });
    place(l1, 60, 1030);
    const url = el('abs', 'minerva.policia.bo', root, { padding: '16px 44px', borderRadius: '999px', background: '#fff', color: '#343d18',
      font: "900 38px 'Inter'", letterSpacing: '.04em' });
    place(url, W / 2 - 210, 1280);
    ev(ctx, 0.3, 'chime');
    return function (t) {
      drawGreen(G, t);
      reveal(pb, t, 0.1, { d: 0.7, dy: -20 });
      drawLogo(L, t, 0.3);
      pop(l1, t, 0.5, null, 0.85);
      pop(url, t, 1.3);
    };
  });

  // ---------- capa global ----------
  const strip = el('', '', stage, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: '118px', zIndex: 39,
    background: 'linear-gradient(rgba(246,247,241,.98) 80%, rgba(246,247,241,0))' });
  const brand = el('brandbar', `<div class="em"><img src="pantallas/minerva_emblem.png" style="height:28px"></div>POLICÍA BOLIVIANA · MINERVA`, stage);
  place(brand, 40, 40);
  const prog = el('progress', '', stage);
  const PX0 = 700, PX1 = 1030, PY = 60;
  place(prog, 0, 0, W, 1);
  const pl = el('line', '', prog); place(pl, PX0, PY - 2, PX1 - PX0);
  const pf = el('fill', '', prog); place(pf, PX0, PY - 2, 0);
  const pdots = Array.from({ length: NCH }, (_, i) => { const d = el('dot', String(i + 1), prog); place(d, PX0 + (PX1 - PX0) * i / (NCH - 1), PY); return d; });
  const subs = el('', '<div class="box"></div>', stage); subs.id = 'subs';
  subs.style.bottom = px(200);
  subs.firstChild.style.cssText = "max-width: 980px; font: 800 44px/1.25 'Inter'; padding: 16px 32px 18px; border-radius: 18px;";
  const fade = el('', '', stage, { position: 'absolute', inset: 0, background: '#000', zIndex: 80 });

  const TRANS = ['mask', 'push', 'wipe', 'push', 'punch', 'push', 'mask'];
  const D = 0.3;
  TL.scenes.slice(1).forEach((s) => EVENTS.push({ t: s.start - 0.22, type: 'whoosh' }));
  SCENES.forEach((s) => s.events.forEach((e) => EVENTS.push({ t: s.T.start + e.t, type: e.type })));
  EVENTS.sort((x, y) => x.t - y.t);
  window.EVENTS = EVENTS;

  function styleScene(sc, role, kind, p) {
    const r = sc.root.style;
    r.display = 'block'; r.transform = ''; r.filter = ''; r.clipPath = ''; r.opacity = 1; r.zIndex = role === 'in' ? 2 : 1;
    if (!kind) return;
    const e = inOut(p);
    if (kind === 'whip') {
      const blur = Math.sin(Math.PI * p) * 12;
      r.transform = `translateX(${role === 'out' ? -e * W : (1 - e) * W}px)`;
      r.filter = `blur(${blur}px)`;
    } else if (kind === 'punch') {
      if (role === 'out') { r.transform = `scale(${1 + 0.18 * e})`; r.opacity = 1 - e; } else { r.transform = `scale(${lerp(0.86, 1, backOut(p))})`; r.opacity = Math.min(1, p * 2); }
    } else if (kind === 'wipe') {
      if (role === 'in') { const X = lerp(-0.35 * W, 1.35 * W, e); r.clipPath = `polygon(0 0, ${X}px 0, ${X - 0.35 * W}px ${H}px, 0 ${H}px)`; }
    } else if (kind === 'mask') {
      if (role === 'in') r.clipPath = `circle(${e * Math.hypot(W, H) * 0.6}px at 50% 50%)`;
    } else if (kind === 'push') {
      r.transform = role === 'out' ? `translateY(${-e * H * 0.3}px)` : `translateY(${(1 - e) * H}px)`;
      if (role === 'out') r.opacity = 1 - 0.5 * e;
    }
  }

  window.seek = function (t) {
    drawBg(t);
    const N = TL.scenes.length;
    let idx = TL.scenes.findIndex((s) => t >= s.start && t < s.start + s.dur);
    if (idx < 0) idx = N - 1;
    let pair = null;
    const b0 = TL.scenes[idx].start, b1 = idx < N - 1 ? TL.scenes[idx + 1].start : Infinity;
    if (idx > 0 && t - b0 < D) pair = [idx - 1, idx, (t - (b0 - D)) / (2 * D), TRANS[idx - 1]];
    else if (b1 - t < D) pair = [idx, idx + 1, (t - (b1 - D)) / (2 * D), TRANS[idx]];
    SCENES.forEach((s, i) => {
      if (pair ? (i === pair[0] || i === pair[1]) : i === idx) return;
      s.root.style.display = 'none';
    });
    if (pair) {
      const [o, n, p, kind] = pair;
      styleScene(SCENES[o], 'out', kind, p); SCENES[o].update(t - TL.scenes[o].start);
      styleScene(SCENES[n], 'in', kind, p); SCENES[n].update(t - TL.scenes[n].start);
    } else {
      styleScene(SCENES[idx], 'solo'); SCENES[idx].update(t - TL.scenes[idx].start);
    }

    // barra de capitulos y rotulo
    const sid = TL.scenes[idx].id, lt = t - TL.scenes[idx].start;
    const showProg = sid >= 1 && sid <= NCH;
    const po = showProg ? ease(P(lt, 0, 0.4)) : (sid === NCH + 1 ? 1 - P(lt, 0, 0.3) : 0);
    prog.style.opacity = po; brand.style.opacity = po; strip.style.opacity = po;
    const cur = clamp(sid, 1, NCH);
    pf.style.width = px((PX1 - PX0) * (cur - 1) / (NCH - 1));
    pdots.forEach((d, i) => {
      d.className = 'dot' + (i + 1 < cur ? ' done' : i + 1 === cur ? ' cur' : '');
      d.style.transform = `translate(-50%,-50%) scale(${i + 1 === cur ? 1.15 + 0.25 * backOut(P(lt, 0.1, 0.5)) * (1 - P(lt, 0.8, 0.5)) : 1})`;
    });
    const cue = TL.cues.find((c) => t >= c.start && t < c.end);
    if (cue) { subs.firstChild.textContent = cue.text; subs.style.opacity = P(t, cue.start, 0.1) * (1 - P(t, cue.end - 0.1, 0.1)); } else subs.style.opacity = 0;
    fade.style.opacity = Math.max(1 - P(t, 0, 0.5), P(t, TL.duration - 1.0, 0.9));
  };

  window.ready = (async function () {
    await document.fonts.ready;
    await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))));
    window.seek(0);
    return true;
  })();
})();
