/* SISCOP · Cómo responder una correspondencia (horizontal 1920x1080).
 * Mensaje central: para contestar se usa Responder, nunca una Nueva correspondencia.
 * Motor compartido: ../tutorial/core.js (seek determinista, cursor, camara, tiempos de la voz).
 * Las capturas son pantallas reales de SISCOP con datos ficticios; las posiciones de los
 * controles salen del DOM al capturar (build/targets.js, en pixeles de la captura 3200x1800).
 * Movimiento: curva firma (0.4,0,0.2,1), rotulos con resorte suave, cambios de pantalla por fundido.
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
  const SCR = { x: 240, y: 152, w: 1440, h: 810 };
  const K = SCR.w / CAPW;
  VIEW.cx = SCR.x + SCR.w / 2; VIEW.cy = SCR.y + SCR.h / 2;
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
  function camApply(node, c) {
    if (c.s > 1) {
      const mx = (SCR.w / 2) * (1 - 1 / c.s), my = (SCR.h / 2) * (1 - 1 / c.s);
      c = { x: clamp(c.x, VIEW.cx - mx, VIEW.cx + mx), y: clamp(c.y, VIEW.cy - my, VIEW.cy + my), s: c.s };
    }
    applyCam(node, c);
  }
  const rr = (cap, key, pad) => (typeof key === 'string' ? R(cap, key, pad) : key);

  // ---------- piezas ----------
  function device(root) {
    const cam = el('cam', '', root);
    const f = el('frame-browser', `<div class="chrome"><i></i><i></i><i></i><div class="url">${ICON.lock.replace('<svg', '<svg width="14" height="14"')}SISCOP · Sistema de Correspondencia Policial</div></div>`, cam);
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
        const n = el('tip' + (o.warn ? ' warn' : ''), `<div class="ic">${o.icon || (o.warn ? IC.alert : IC.check)}</div><div>${small ? `<small>${small}</small>` : ''}${text}</div>`, root);
        const pos = o.pos || 'tr';
        if (pos[1] === 'r') n.style.right = px(W - (SCR.x + SCR.w) + 26); else n.style.left = px(SCR.x + 26);
        n.style.top = px(pos[0] === 't' ? SCR.y + 24 : SCR.y + SCR.h - 112);
        if (o.x != null) { n.style.left = px(o.x); n.style.right = ''; }
        if (o.y != null) n.style.top = px(o.y);
        n.style.transformOrigin = pos[1] === 'r' ? '100% 0' : '0 0';
        items.push((t) => pop(n, t, a, out));
        ev(ctx, a, 'pop');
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
    <defs><radialGradient id="bl"><stop offset="0" stop-color="#77a845" stop-opacity=".2"/><stop offset="1" stop-color="#77a845" stop-opacity="0"/></radialGradient></defs>
    <g class="blobs">${blobs.map(() => '<circle fill="url(#bl)"/>').join('')}</g>
    <g fill="#45751b" class="dots">${dots.map(() => '<circle/>').join('')}</g></svg>`;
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
    1: ['NO', 'Nueva correspondencia'], 2: ['POR RESPONDER', 'Dónde está'], 3: ['RESPONDER', 'Paso a paso'],
    4: ['RESULTADO', 'Atendido'], 5: ['DEL OTRO LADO', 'Respuestas recibidas'],
  };
  const NCH = 5;

  function greenBg(root) {
    root.classList.add('green-bg');
    const g = el('grid-green', '', root);
    const rings = el('abs', `<svg width="${W}" height="${H}"><g fill="none" stroke="#b5d398" stroke-opacity=".22">
      <circle class="r1" cx="${W / 2}" cy="330" r="230" stroke-width="2" pathLength="1"/>
      <circle class="r2" cx="${W / 2}" cy="330" r="285" stroke-width="1.5" pathLength="1" stroke-dasharray=".02 .03"/></g></svg>`, root, { left: 0, top: 0 });
    return { g, rings };
  }
  function drawGreen(G, t) {
    G.g.style.transform = `translate(${(t * 8) % 60}px, ${(t * 5) % 60}px)`;
    const r1 = G.rings.querySelector('.r1'); r1.style.strokeDasharray = '1'; r1.style.strokeDashoffset = 1 - inOut(P(t, 0.2, 1.4));
    const r2 = G.rings.querySelector('.r2'); r2.style.transformOrigin = `${W / 2}px 330px`; r2.style.transform = `rotate(${t * 12}deg)`;
  }
  // emblema: sobre que recorre una ruta (dibujado, sin logos de terceros)
  function emblem(root, cx, cy, size) {
    const n = el('abs', `<svg width="${size}" height="${size}" viewBox="0 0 120 120">
      <rect x="6" y="6" width="108" height="108" rx="30" fill="#fff"/>
      <path class="rt" pathLength="1" d="M22 92 C 40 92, 40 70, 58 70 S 80 50, 98 50" fill="none" stroke="#77a845" stroke-width="5" stroke-linecap="round" stroke-dasharray="1"/>
      <g class="env"><rect x="34" y="30" width="52" height="38" rx="6" fill="#45751b"/><path d="M36 33 L60 52 L84 33" fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/></g>
      <circle cx="22" cy="92" r="6" fill="#223d16"/><circle class="end" cx="98" cy="50" r="6" fill="#223d16"/></svg>`, root);
    place(n, cx - size / 2, cy - size / 2);
    return n;
  }

  // ===== 0: PRESENTACION =====
  scene(0, function (root, T, ctx) {
    const G = greenBg(root);
    const em = emblem(root, W / 2, 330, 260);
    const word = el('abs', 'SISCOP', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 150px/1 'Inter'", letterSpacing: '.04em' });
    place(word, 0, 488);
    const tag = el('abs', 'POLICÍA BOLIVIANA · SISTEMA DE CORRESPONDENCIA POLICIAL', root, {
      left: 0, width: W + 'px', textAlign: 'center', color: '#d3e6c1', font: "700 22px 'Inter'", letterSpacing: '.16em' });
    place(tag, 0, 90);
    const sub = el('abs', 'CÓMO RESPONDER UNA CORRESPONDENCIA', root, { padding: '12px 32px', borderRadius: '999px', background: '#fff', color: '#223d16',
      font: "900 30px 'Inter'", letterSpacing: '.12em', whiteSpace: 'nowrap' });
    place(sub, W / 2 - 375, 672);
    const items = [['Recepcioná', IC.inbox], ['Respondé', IC.reply], ['Adjuntá', IC.file], ['Enviá', IC.send]];
    const pills = items.map(([txt, ic], i) => {
      const c = el('pill', `<div class="ic">${ic}</div>${txt}`, root);
      place(c, 330 + i * 345, 800);
      return c;
    });
    const u1 = T.S(1, 0);
    ev(ctx, 0.5, 'chime');
    pills.forEach((_, i) => ev(ctx, u1 + 0.5 + i * 0.35, 'pop'));
    return function (t) {
      drawGreen(G, t);
      const pe = P(t, 0.2, 0.8);
      em.style.opacity = P(t, 0.2, 0.2);
      em.style.transform = `scale(${lerp(0.6, 1, backOut(pe))})`;
      em.querySelector('.rt').style.strokeDashoffset = 1 - inOut(P(t, 0.7, 1.0));
      em.querySelector('.env').style.transform = `translate(${Math.sin(t * 1.6) * 2}px, ${Math.cos(t * 1.3) * 2}px)`;
      word.style.clipPath = `inset(0 ${100 - inOut(P(t, 0.9, 0.7)) * 100}% 0 0)`;
      reveal(tag, t, 1.3, { d: 0.5, dy: -14 });
      pop(sub, t, 1.8, null, 0.85);
      pills.forEach((c, i) => pop(c, t, u1 + 0.5 + i * 0.35));
    };
  });

  // ===== 1: LO QUE NO SE HACE =====
  scene(1, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const C = '03-nueva';
    k.shot(C);
    k.click(C, 'menu', S(0, 0) + 1.0, 1.0).spot(C, 'tarjetas', S(0, 0) + 1.6, S(1, 0) - 0.2, 6);
    // sello: para contestar, no
    const sello = el('stamp', `${IC.no}<span>Para contestar, NO</span>`, root);
    place(sello, SCR.x + SCR.w / 2 - 330, SCR.y + 300);
    const tSello = S(0, 0) + 2.6;
    ev(ctx, tSello, 'pop');
    // comparacion: Nueva correspondencia contra Responder
    const dim = el('abs', '', root, { left: 0, top: 0, width: W + 'px', height: H + 'px', background: 'rgba(14,28,8,.58)', zIndex: 44 });
    const cmp = el('compare', `
      <div class="col no"><h4><span class="ic">${IC.no}</span>Con Nueva correspondencia</h4>
        <div class="item"><span class="ic">${IC.no}</span>Queda suelta, sin el documento que te mandaron</div>
        <div class="item"><span class="ic">${IC.no}</span>Quien lo envió no la recibe como respuesta</div>
        <div class="item"><span class="ic">${IC.no}</span>En su documento no aparece ninguna</div></div>
      <div class="col si"><h4><span class="ic">${IC.check}</span>Con Responder</h4>
        <div class="item"><span class="ic">${IC.check}</span>Se une al documento que recibiste</div>
        <div class="item"><span class="ic">${IC.check}</span>Le llega a Respuestas recibidas</div>
        <div class="item"><span class="ic">${IC.check}</span>Aparece en su pestaña Respuestas</div></div>`, root);
    place(cmp, W / 2 - 590, 230);
    const no = [...cmp.querySelectorAll('.no .item')], si = [...cmp.querySelectorAll('.si .item')];
    const at = [S(1, 0) + 0.3, S(1, 1) + 0.1, S(1, 2) + 0.1];
    at.forEach((x) => ev(ctx, x, 'pop'));
    const fin = S(2, 0) - 0.2;
    k.tip('Solo para documentos nuevos', 'Nueva correspondencia', S(2, 0) + 0.3, T.dur - 0.2, { icon: IC.file, pos: 'br' });
    k.draw((t) => {
      pop(sello, t, tSello, S(1, 0) - 0.3, 1.4);
      sello.style.transform += ' rotate(-8deg)';
      const o = P(t, S(1, 0) - 0.3, 0.4) * (1 - P(t, fin, 0.4));
      dim.style.opacity = o;
      cmp.style.opacity = o;
      cmp.style.transform = `translateY(${(1 - ease(P(t, S(1, 0) - 0.3, 0.5))) * 40}px)`;
      [no, si].forEach((col) => col.forEach((n, i) => {
        const p = backOut(P(t, at[i], 0.45));
        n.style.opacity = P(t, at[i], 0.15);
        n.style.transform = `translateX(${(1 - Math.min(1, p)) * -24}px)`;
      }));
    });
    return k.done();
  });

  // ===== 2: DONDE ESTA LO QUE HAY QUE CONTESTAR =====
  scene(2, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const E = '01-entrada', PR = '02-por-responder', PA = '04-panel';
    const tPor = S(1, 0) + 0.3, tPanel = S(2, 0) - 0.2, tRec = S(3, 0) + 0.9;
    k.shot(E).shot(PR, tPor + 0.15).shot(PA, tPanel, 0.4).shot('05-recepcionada', tRec + 0.25);
    k.click(E, 'menu', S(0, 0) + 0.8, 1.0).spot(E, 'fila', S(0, 0) + 1.3, S(0, 1), 3);
    k.zoom(union(R(E, 'fila'), R(E, 'respondido')), 1.35, S(0, 1) + 0.1, 0.8);
    k.hl(E, 'enviadoPor', S(0, 1) + 0.4, S(0, 1) + 2.2, 3).hl(E, 'respondido', S(0, 1) + 2.4, tPor - 0.2, 3);
    k.at(mid(R(E, 'enviadoPor')), S(0, 1) + 0.5, 0.8).at(mid(R(E, 'respondido')), S(0, 1) + 2.5, 0.7);
    k.tip('Quién envió · quién respondió', 'En cada fila', S(0, 1) + 0.6, tPor - 0.2, { icon: IC.users, pos: 'br' });
    k.home(tPor - 0.3, 0.5).click(E, 'porResponder', tPor, 0.8);
    k.spot(PR, 'fila', tPor + 0.5, tPanel - 0.1, 4).hl(PR, 'contador', tPor + 0.9, tPanel - 0.1, 3);
    k.tip('Lo que falta contestar', 'Por responder', S(1, 0) + 0.6, tPanel - 0.1, { icon: IC.reply, pos: 'br' });
    k.zoom(R(PA, 'panel'), 1.3, tPanel + 0.3, 0.7).spot(PA, 'instrucciones', S(2, 0) + 0.6, tRec - 0.3, 4);
    k.at(mid(R(PA, 'instrucciones')), S(2, 0) + 0.9, 0.8);
    k.tip('Dar respuesta', 'Lo que se pide', S(2, 0) + 1.2, S(3, 0) - 0.1, { icon: IC.check, pos: 'bl' });
    k.click(PA, 'recepcionar', tRec, 0.8).home(tRec + 0.2, 0.6).sfx(tRec + 0.4, 'chime');
    k.spot('05-recepcionada', 'estado', tRec + 0.5, T.dur - 0.2, 5);
    k.tip('Primero recepcioná', 'Antes de responder', S(3, 1) + 0.1, T.dur - 0.2, { icon: IC.inbox, pos: 'br' });
    return k.done();
  });

  // ===== 3: RESPONDER PASO A PASO =====
  scene(3, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S, E = T.E;
    const D = '06-detalle', P1 = '07-resp-p1', U1 = '08-unir', U2 = '09-unir2', P2 = '10-resp-p2', P3 = '11-resp-p3', P4 = '12-resp-enviar';
    const tR = S(0, 0) + 1.6, tSig = S(2, 0) + 0.2, tAnx = S(4, 0) + 0.7, tUsar = S(5, 0) - 0.5, t3 = S(5, 0) + 0.6,
      t4 = S(5, 1) + 0.2, tEnv = E(5) + 0.4;
    k.shot(D).shot(P1, tR + 0.15).shot(U1, tSig + 0.25, 0.3).shot(U2, tAnx + 0.2, 0.3).shot(P2, tUsar + 0.15)
      .shot(P3, t3 + 0.15).shot(P4, t4 + 0.15, 0.4).shot('13-respondida', tEnv + 0.15);
    k.spot(D, 'instrucciones', 0.2, tR - 0.6, 4);
    k.click(D, 'responder', tR, 1.1).lens(D, 'responder', tR - 0.6, tR + 0.4, { dx: -240, dy: 150 });
    k.spot(P1, 'destino', S(0, 1) + 0.05, S(1, 0) - 0.1, 4);
    k.tip('Llega a quien te lo envió', 'Respuesta', S(0, 1) + 0.3, S(1, 0) - 0.1, { icon: IC.reply, pos: 'br' });
    k.zoom(union(R(P1, 'interno'), R(P1, 'externo'), R(P1, 'clasif')), 1.2, S(1, 0) + 0.3, 0.8);
    k.click(P1, 'externo', S(1, 0) + 1.4, 0.8).hl(P1, 'externo', S(1, 0) + 1.4, tSig, 3).click(P1, 'clasif', S(1, 1) + 0.4, 0.7);
    k.tip('Vuelve a otra unidad: Externo', 'Paso 1', S(1, 0) + 0.6, tSig, { icon: IC.send, pos: 'br' });
    k.home(tSig - 0.4, 0.5).click(P1, 'siguiente', tSig, 0.8);
    k.zoom(R(U1, 'dialogo'), 1.12, tSig + 0.6, 0.7);
    k.tip('Tu oficio en PDF', 'Paso 2', S(2, 0) + 0.8, S(3, 0) - 0.1, { icon: IC.file, pos: 'br' });
    k.spot(U1, 'bloqueadas', S(3, 0) + 0.05, S(4, 0) - 0.1, 4).hl(U1, 'candado', S(3, 1) + 0.1, S(4, 0) - 0.1, 3);
    k.tip('Primero, con candado', 'Hojas recibidas', S(3, 1) + 0.2, S(4, 0) - 0.1, { icon: IC.alert, warn: true, pos: 'br' });
    k.click(U1, 'anadir', tAnx, 0.8);
    k.spot(U2, 'suyas', tAnx + 0.5, tUsar - 0.1, 4).hl(U2, 'contador', tAnx + 0.7, tUsar - 0.1, 3);
    k.tip('Las tuyas, después', 'Tus hojas', S(4, 0) + 0.9, tUsar - 0.1, { icon: IC.file, pos: 'br' });
    k.click(U2, 'usar', tUsar, 0.6).home(tUsar + 0.1, 0.5);
    k.click(P2, 'siguiente', t3, 0.6);
    k.spot(P3, union(R(P3, 'nombre'), R(P3, 'cargo')), t3 + 0.3, S(5, 0) + 1.7, 6);
    k.cover(P3, 'referencia', S(5, 0) + 1.3, 1.2, { t: 8, b: 30 }).hl(P3, 'referencia', S(5, 0) + 1.2, t4, 3);
    k.click(P3, 'siguiente', t4, 0.7);
    k.spot(P4, 'resumen', t4 + 0.5, tEnv - 0.1, 4);
    k.click(P4, 'enviar', tEnv, 0.8).lens(P4, 'enviar', tEnv - 0.6, tEnv + 0.4, { dx: -260, dy: -150 }).sfx(tEnv + 0.3, 'chime');
    return k.done();
  });

  // ===== 4: RESULTADO =====
  scene(4, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const R13 = '13-respondida', B = '14-entrada-despues';
    const t1 = S(1, 0) - 0.3;
    k.shot(R13).shot(B, t1, 0.4);
    k.spot(R13, 'estado', 0.3, t1 - 0.1, 6).spot(R13, 'respuesta', S(0, 0) + 0.8, t1 - 0.1, 4);
    k.tip('Atendido', 'Estado del documento', S(0, 0) + 0.5, t1 - 0.1, { icon: IC.check, pos: 'tr' });
    k.zoom(union(R(B, 'fila'), R(B, 'respondido')), 1.4, t1 + 0.4, 0.8);
    k.spot(B, 'fila', t1 + 0.3, T.dur - 0.2, 3).hl(B, 'respondido', S(1, 0) + 0.8, T.dur - 0.2, 3);
    k.at(mid(R(B, 'respondido')), S(1, 0) + 1.0, 0.8);
    return k.done();
  });

  // ===== 5: DEL OTRO LADO =====
  scene(5, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const RR = '16-cg-resp-recibidas', TJ = '17-cg-tarjetas', VI = '18-cg-visor', PROPIA = '15-resp-recibidas';
    const t1 = S(1, 0) - 0.3, tVis = S(2, 0) + 0.4, t3 = S(3, 0) - 0.3;
    k.shot(RR).shot(TJ, t1, 0.4).shot(VI, tVis + 0.2, 0.3).shot(PROPIA, t3, 0.4);
    k.tip('Así lo ve el Comando General', 'Quien envió el documento', 0.3, t3 - 0.1, { icon: IC.users, pos: 'tr' });
    k.spot(RR, 'fila', S(0, 0) + 0.8, t1 - 0.1, 4).hl(RR, 'chip', S(0, 1) + 0.1, t1 - 0.1, 3);
    k.at(mid(R(RR, 'chip')), S(0, 1) + 0.3, 0.8);
    k.zoom(R(TJ, 'tarjetas'), 1.3, t1 + 0.4, 0.8).spot(TJ, 'tarjetas', t1 + 0.4, tVis - 0.1, 4).hl(TJ, 'dntt', S(1, 1) + 0.1, tVis, 3);
    k.click(TJ, 'dntt', tVis, 0.8).home(tVis + 0.1, 0.5);
    k.tip('Una nueva correspondencia nunca aparecería acá', 'Por eso, Responder', S(2, 1) + 0.1, t3 - 0.1, { icon: IC.alert, warn: true, pos: 'br' });
    k.tip('Tu unidad', 'Respuestas recibidas', t3 + 0.4, T.dur - 0.2, { icon: IC.inbox, pos: 'tr' });
    k.spot(PROPIA, 'filas', t3 + 0.4, T.dur - 0.2, 4).hl(PROPIA, 'chip', S(3, 1) + 0.2, T.dur - 0.2, 3).hl(PROPIA, 'carpeta', S(3, 1) + 0.2, T.dur - 0.2, 3);
    return k.done();
  });

  // ===== 6: CIERRE =====
  scene(6, function (root, T, ctx) {
    const G = greenBg(root);
    G.rings.style.opacity = 0;
    const S = T.S;
    const card = el('check-card', '<h3>PARA RESPONDER</h3>', root);
    place(card, W / 2 - 430, 170, 860);
    const rows = ['Recepcioná primero', 'Contestá con Responder', 'Adjuntá tu oficio firmado', 'Nueva correspondencia, solo para lo nuevo']
      .map((txt) => el('check-row', `<div class="ic">${IC.check}</div>${txt}`, card));
    const at = [S(0, 0) + 0.8, S(0, 1) + 0.1, S(0, 2) + 0.1, S(1, 0) + 0.2];
    at.forEach((x) => ev(ctx, x, 'pop'));
    const u2 = S(2, 0);
    const em = emblem(root, W / 2, 330, 220);
    const word = el('abs', 'SISCOP', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 130px/1 'Inter'", letterSpacing: '.04em' });
    place(word, 0, 470);
    const l2 = el('abs', 'Cada respuesta, unida a su documento', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#d3e6c1', font: "700 36px 'Inter'" });
    place(l2, 0, 630);
    const cta = el('abs', 'POLICÍA BOLIVIANA · SISCOP', root, { padding: '14px 34px', borderRadius: '999px', background: '#fff', color: '#223d16',
      font: "900 26px 'Inter'", letterSpacing: '.16em' });
    place(cta, W / 2 - 235, 730);
    ev(ctx, u2 + 0.2, 'chime');
    return function (t) {
      drawGreen(G, t);
      const out = easeIn(P(t, u2 - 0.4, 0.5));
      card.style.opacity = P(t, 0.1, 0.3) * (1 - out);
      card.style.transform = `translateY(${(1 - backOut(P(t, 0.1, 0.6))) * 60 - out * 40}px) scale(${1 - out * 0.06})`;
      rows.forEach((r, i) => {
        const p = backOut(P(t, at[i], 0.45));
        r.style.opacity = P(t, at[i], 0.15);
        r.style.transform = `translateX(${(1 - Math.min(1, p)) * -30}px)`;
        const ic = r.querySelector('.ic'); ic.style.transform = `scale(${Math.max(0, p)})`;
        const ck = r.querySelector('.ck'); if (ck) { ck.style.strokeDasharray = '1'; ck.style.strokeDashoffset = 1 - ease(P(t, at[i] + 0.1, 0.35)); }
      });
      G.rings.style.opacity = P(t, u2, 0.4);
      const pe = P(t, u2, 0.8);
      em.style.opacity = P(t, u2, 0.2);
      em.style.transform = `scale(${lerp(0.6, 1, backOut(pe))})`;
      em.querySelector('.rt').style.strokeDashoffset = 1 - inOut(P(t, u2 + 0.4, 1.0));
      word.style.clipPath = `inset(0 ${100 - inOut(P(t, u2 + 0.5, 0.7)) * 100}% 0 0)`;
      pop(l2, t, u2 + 0.9, null, 0.85);
      pop(cta, t, u2 + 1.6);
    };
  });

  // ---------- capa global ----------
  const strip = el('', '', stage, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: '104px', zIndex: 39,
    background: 'linear-gradient(rgba(243,246,240,.98) 80%, rgba(243,246,240,0))' });
  const brand = el('brandbar', `<div class="em">${IC.mail}</div>POLICÍA BOLIVIANA · SISCOP`, stage);
  place(brand, 40, 34);
  const prog = el('progress', '', stage);
  const PX0 = 720, PX1 = 1850, PY = 56;
  place(prog, 0, 0, W, 1);
  const pl = el('line', '', prog); place(pl, PX0, PY - 2, PX1 - PX0);
  const pf = el('fill', '', prog); place(pf, PX0, PY - 2, 0);
  const pdots = Array.from({ length: NCH }, (_, i) => { const d = el('dot', String(i + 1), prog); place(d, PX0 + (PX1 - PX0) * i / (NCH - 1), PY); return d; });
  const plab = el('lab', '', prog); place(plab, 0, PY + 20);
  const stitle = el('steptitle', '<div class="n"></div><div><div class="k"></div><div class="t"></div></div>', stage);
  place(stitle, 270, 140);
  const subs = el('', '<div class="box"></div>', stage); subs.id = 'subs';
  subs.style.bottom = px(20);
  const fade = el('', '', stage, { position: 'absolute', inset: 0, background: '#000', zIndex: 80 });

  const TRANS = ['mask', 'push', 'wipe', 'whip', 'punch', 'push', 'mask'];
  const D = 0.32;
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
    const st = STEPS[cur];
    plab.textContent = `${cur} · ${st[0]}`;
    plab.style.left = px(clamp(PX0 + (PX1 - PX0) * (cur - 1) / (NCH - 1), PX0 + 90, PX1 - 90));
    if (showProg) {
      stitle.querySelector('.n').textContent = String(sid).padStart(2, '0');
      stitle.querySelector('.k').textContent = `CAPÍTULO ${sid} DE ${NCH}`;
      stitle.querySelector('.t').textContent = `${st[0]} · ${st[1]}`;
      const pin = backOut(P(lt, 0.05, 0.5)), pout = easeIn(P(lt, 1.9, 0.35));
      stitle.style.opacity = P(lt, 0.05, 0.12) * (1 - pout);
      stitle.style.transform = `translate(${(1 - Math.min(1, pin)) * -80}px, ${-pout * 30}px) scale(${lerp(0.7, 1, pin)})`;
    } else stitle.style.opacity = 0;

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
