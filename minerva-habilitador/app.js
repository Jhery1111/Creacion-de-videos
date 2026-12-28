/* MINERVA · Guia del Habilitador (horizontal 1920x1080).
 * Como habilitar a los policias inscritos para el examen de ascenso.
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
    1: ['INGRESAR', 'Tarjeta Administrador'], 2: ['HABILITACIONES', 'Sus sesiones'], 3: ['SESIÓN', 'Contadores'],
    4: ['BUSCAR', 'Al policía'], 5: ['HABILITAR', 'Con factura'], 6: ['RESULTADO', 'Habilitado'], 7: ['OTRAS ACCIONES', 'Corregir errores'],
  };
  const NCH = 7;
  const EMB = 'pantallas/minerva_emblem.png', WORD = 'pantallas/minerva_word.png';

  function greenBg(root) {
    root.classList.add('green-bg');
    const g = el('grid-green', '', root);
    const rings = el('abs', `<svg width="${W}" height="${H}"><g fill="none" stroke="#cfd8a8" stroke-opacity=".22">
      <circle class="r1" cx="${W / 2}" cy="300" r="200" stroke-width="2" pathLength="1"/>
      <circle class="r2" cx="${W / 2}" cy="300" r="250" stroke-width="1.5" pathLength="1" stroke-dasharray=".02 .03"/></g></svg>`, root, { left: 0, top: 0 });
    return { g, rings };
  }
  function drawGreen(G, t) {
    G.g.style.transform = `translate(${(t * 8) % 60}px, ${(t * 5) % 60}px)`;
    const r1 = G.rings.querySelector('.r1'); r1.style.strokeDasharray = '1'; r1.style.strokeDashoffset = 1 - inOut(P(t, 0.2, 1.4));
    const r2 = G.rings.querySelector('.r2'); r2.style.transformOrigin = `${W / 2}px 300px`; r2.style.transform = `rotate(${t * 12}deg)`;
  }
  // logo MINERVA: emblema y palabra (imagenes del sistema)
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

  // ===== 0: PRESENTACION =====
  scene(0, function (root, T, ctx) {
    const G = greenBg(root);
    const L = logo(root, 270, 250);
    const tag = el('abs', 'POLICÍA BOLIVIANA · SISTEMA DE EVALUACIÓN PSICOLÓGICA', root, {
      left: 0, width: W + 'px', textAlign: 'center', color: '#e1e7cb', font: "700 22px 'Inter'", letterSpacing: '.16em' });
    place(tag, 0, 70);
    const title = el('abs', 'MINERVA – Guía del Habilitador', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 84px/1 'Inter'" });
    place(title, 0, 600);
    const sub = el('abs', 'Cómo habilitar a los policías inscritos para el examen de ascenso', root, { padding: '14px 34px', borderRadius: '999px', background: '#fff',
      color: '#343d18', font: "800 32px 'Inter'", whiteSpace: 'nowrap' });
    place(sub, W / 2 - 540, 740);
    const u1 = T.S(1, 0);
    ev(ctx, 0.5, 'chime'); ev(ctx, u1 + 0.1, 'pop');
    return function (t) {
      drawGreen(G, t);
      drawLogo(L, t, 0.2);
      reveal(tag, t, 1.0, { d: 0.5, dy: -14 });
      pop(title, t, 1.3, null, 0.85);
      pop(sub, t, u1 + 0.1, null, 0.85);
    };
  });

  // ===== 1: INGRESAR =====
  scene(1, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const PO = '01-portal', LO = '02-login', LL = '03-login-lleno', CL = '04-clave';
    const tAdm = S(0, 0) + 0.6, tLog = tAdm + 0.5, tU = S(0, 1) - 0.1, tC = tU + 1.0, tIn = tC + 0.9, tCl = tIn + 0.5;
    k.shot(PO).shot(LO, tLog, 0.35).shot(CL, tCl, 0.4);
    k.spot(PO, 'admin', 0.3, tAdm + 0.2, 6).click(PO, 'admin', tAdm, 0.9);
    k.tip('Tarjeta Administrador', 'minerva.policia.bo', 0.4, tLog, { icon: IC.users, pos: 'tr' });
    k.zoom(union(R(LO, 'usuario'), R(LO, 'ingresar')), 1.3, tLog + 0.2, 0.7);
    k.click(LO, 'usuario', tU - 0.3, 0.6).type(LL, 'usuario', tU, 0.7);
    k.click(LO, 'clave', tC - 0.3, 0.5).type(LL, 'clave', tC, 0.6);
    k.tip('Ejemplo: JperezL', 'Usuario y contraseña entregados', tU, tCl - 0.1, { icon: IC.users, pos: 'bl' });
    k.click(LO, 'ingresar', tIn, 0.6).home(tIn + 0.2, 0.5);
    k.spot(CL, 'dialogo', tCl + 0.3, T.dur - 0.2, 6).hl(CL, 'guardarClave', S(1, 0) + 0.8, T.dur - 0.2, 4);
    k.at(mid(R(CL, 'guardarClave')), S(1, 0) + 0.9, 0.8);
    k.tip('Cambie su contraseña', 'Primer ingreso', S(1, 0) + 0.2, T.dur - 0.2, { icon: ICON.lock, warn: true, pos: 'tr' });
    return k.done();
  });

  // ===== 2: HABILITACIONES =====
  scene(2, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const IN = '05-inicio', SE = '06-sesiones';
    const tM = S(0, 0) + 1.6;
    k.shot(IN).shot(SE, tM + 0.4, 0.35);
    k.spot(IN, 'menuHab', 0.4, tM + 0.2, 6).click(IN, 'menuHab', tM, 1.0);
    k.spot(SE, 'grupos', tM + 0.8, S(1, 0) + 0.2, 6);
    k.tip('Sesiones Abiertas a Inscripción', 'ASCENSOS · GRUPO 1 a 4', tM + 0.9, S(1, 0), { icon: IC.check, pos: 'br' });
    k.zoom(R(SE, 'dep'), 1.5, S(1, 0) + 0.1, 0.8).hl(SE, 'dep', S(1, 0) + 0.4, T.dur - 0.2, 4);
    k.at(mid(R(SE, 'dep')), S(1, 0) + 0.5, 0.8);
    k.tip('Solo su departamento', 'Inscritos que verá', S(1, 0) + 0.6, T.dur - 0.2, { icon: IC.users, pos: 'bl' });
    return k.done();
  });

  // ===== 3: ENTRAR A UNA SESION =====
  scene(3, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const SE = '06-sesiones', SN = '07-sesion', PE = '08-pendientes';
    const tG = S(0, 0) + 0.3, tP = S(1, 0) + 2.4;
    k.shot(SE).shot(SN, tG + 0.45, 0.35).shot(PE, tP + 0.35, 0.3);
    k.hl(SE, 'g2', 0.2, tG + 0.3, 4).click(SE, 'g2', tG, 0.8);
    k.spot(SN, 'contadores', tG + 0.9, tP - 0.2, 6);
    k.tip('Total · Pendientes · Habilitados · Cancelados', 'ASCENSOS · GRUPO 2', tG + 1.0, S(1, 0) + 0.4, { icon: IC.users, pos: 'br' });
    k.hl(SN, 'pend', S(1, 0) + 0.3, tP + 0.3, 4).click(SN, 'pend', tP, 0.9);
    k.spot(PE, 'tabla', tP + 0.6, T.dur - 0.2, 6);
    k.tip('Filtro: Pendientes', 'Toque una tarjeta', tP + 0.4, T.dur - 0.2, { icon: IC.clock, pos: 'tr' });
    return k.done();
  });

  // ===== 4: BUSCAR AL POLICIA =====
  scene(4, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const PE = '08-pendientes', BU = '09-buscar';
    const tB = S(0, 0) + 0.6, tShot = tB + 1.1;
    k.shot(PE).shot(BU, tShot, 0.3);
    k.zoom(union(R(PE, 'buscar'), R(PE, 'fila')), 1.25, 0.2, 0.7);
    k.click(PE, 'buscar', tB - 0.4, 0.7).type(BU, 'buscar', tB, 0.9);
    k.spot(BU, 'tabla', tShot + 0.3, S(1, 0) - 0.2, 6);
    k.tip('pérez = PÉREZ = Perez', 'Sin importar tildes ni mayúsculas', S(0, 1) - 0.2, S(1, 0) - 0.2, { icon: IC.search, pos: 'tr' });
    k.home(S(1, 0) - 0.3, 0.6);
    k.tip('Revise su departamento y la sesión de su grado', 'Si no aparece', S(1, 0) + 0.2, T.dur - 0.2, { warn: true, pos: 'br' });
    return k.done();
  });

  // ===== 5: HABILITAR CON FACTURA =====
  scene(5, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const BU = '09-buscar', HV = '10-hab', HL = '11-hab-lleno';
    const tH = S(0, 0) + 0.5, tD = tH + 0.5, tF = S(2, 0) + 0.1, tN = tF + 0.1, tM = tN + 0.8, tFe = tM + 0.7, tFull = tFe + 0.7, tGo = T.dur - 1.0;
    k.shot(BU).shot(HV, tD, 0.35).shot(HL, tFull, 0.2);
    k.hl(BU, 'habilitarFila', 0.2, tH + 0.2, 4).click(BU, 'habilitarFila', tH, 0.8);
    k.lens(BU, 'habilitarFila', 0.3, tH + 0.2, { dx: -220, dy: -150 });
    k.spot(HV, 'datos', S(1, 0) - 0.1, tF - 0.2, 6);
    k.tip('Compare con el carnet físico', 'Datos del participante', S(1, 0), S(1, 1) + 0.2, { icon: IC.users, pos: 'tr' });
    k.hl(HV, 'guardarCorr', S(1, 1) + 0.3, tF - 0.2, 4).at(mid(R(HV, 'guardarCorr')), S(1, 1) + 0.4, 0.8);
    k.tip('Si hay error: corrija y guarde', 'Guardar correcciones', S(1, 1) + 0.4, tF - 0.2, { icon: IC.check, pos: 'tr' });
    k.spot(HV, 'factura', tF, tGo - 0.1, 6);
    k.click(HV, 'numero', tN - 0.3, 0.6).type(HL, 'numero', tN, 0.5);
    k.click(HV, 'monto', tM - 0.3, 0.5).type(HL, 'monto', tM, 0.4);
    k.click(HV, 'fecha', tFe - 0.3, 0.5).type(HL, 'fecha', tFe, 0.5);
    k.hl(HL, 'nota', S(2, 1) + 0.1, tGo - 0.1, 4);
    k.tip('Un número de factura no se usa dos veces', 'Factura 000123', S(2, 1), T.dur - 0.2, { warn: true, pos: 'tr' });
    k.click(HL, 'habilitar', tGo, 0.8).sfx(tGo + 0.2, 'chime');
    return k.done();
  });

  // ===== 6: RESULTADO =====
  scene(6, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const HB = '12-habilitado';
    k.shot(HB);
    k.zoom(union(R(HB, 'fila'), R(HB, 'toast')), 1.15, 0.3, 0.8);
    k.spot(HB, 'fila', 0.5, T.dur - 0.2, 4).hl(HB, 'estado', S(0, 0) + 0.6, T.dur - 0.2, 4).hl(HB, 'facturaFila', S(0, 0) + 1.2, T.dur - 0.2, 3);
    k.at(mid(R(HB, 'estado')), S(0, 0) + 0.7, 0.8);
    k.tip('HABILITADO · Factura 000123', 'Listo', S(0, 0) + 0.4, T.dur - 0.2, { icon: IC.check, pos: 'bl' });
    return k.done();
  });

  // ===== 7: OTRAS ACCIONES =====
  scene(7, function (root, T, ctx) {
    const k = kit(root, ctx);
    const S = T.S;
    const AC = '13-acciones';
    k.shot(AC);
    k.zoom(union(R(AC, 'fila'), R(AC, 'filaR')), 1.3, 0.2, 0.7);
    k.hl(AC, 'datosBtn', S(0, 0) + 0.3, S(1, 0) - 0.1, 4).at(mid(R(AC, 'datosBtn')), S(0, 0) + 0.4, 0.8);
    k.tip('Datos: ver o corregir', 'Otras acciones', S(0, 0) + 0.3, S(1, 0) - 0.1, { icon: IC.file, pos: 'tr' });
    k.hl(AC, 'deshab', S(1, 0) + 0.3, T.dur - 0.2, 4).hl(AC, 'quitar', S(1, 0) + 1.3, T.dur - 0.2, 4);
    k.at(mid(R(AC, 'deshab')), S(1, 0) + 0.4, 0.7).at(mid(R(AC, 'quitar')), S(1, 0) + 1.4, 0.7);
    k.tip('Deshabilitar · Quitar: solo para corregir errores', 'Quitar, solo si aún no tiene factura', S(1, 0) + 0.2, T.dur - 0.2, { warn: true, pos: 'bl' });
    return k.done();
  });

  // ===== 8: RECORDATORIOS =====
  scene(8, function (root, T, ctx) {
    const G = greenBg(root);
    G.rings.style.opacity = 0;
    const S = T.S;
    const card = el('check-card', '<h3>RECUERDE</h3>', root);
    place(card, W / 2 - 560, 250, 1120);
    const rows = ['Solo verá a los inscritos de su departamento.', 'Cada policía debe estar en la sesión de su grado.',
      'El usuario del policía es su CI y su contraseña es su escalafón.', 'Si la pantalla no se actualiza, recargue la página.']
      .map((txt, i) => el('check-row n', `<div class="ic">${i + 1}</div>${txt}`, card));
    const at = [S(0, 1), S(0, 2), S(1, 0), S(2, 0)];
    at.forEach((x) => ev(ctx, x, 'pop'));
    return function (t) {
      drawGreen(G, t);
      card.style.opacity = P(t, 0.1, 0.3);
      card.style.transform = `translateY(${(1 - backOut(P(t, 0.1, 0.6))) * 60}px)`;
      rows.forEach((r, i) => {
        const p = backOut(P(t, at[i], 0.45));
        r.style.opacity = P(t, at[i], 0.15);
        r.style.transform = `translateX(${(1 - Math.min(1, p)) * -30}px)`;
        r.querySelector('.ic').style.transform = `scale(${Math.max(0, p)})`;
      });
    };
  });

  // ===== 9: CIERRE =====
  scene(9, function (root, T, ctx) {
    const G = greenBg(root);
    const L = logo(root, 290, 240);
    const l1 = el('abs', 'Habilitaciones hasta antes del examen del 4 de enero', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "800 44px 'Inter'" });
    place(l1, 0, 620);
    const url = el('abs', 'minerva.policia.bo', root, { padding: '14px 40px', borderRadius: '999px', background: '#fff', color: '#343d18',
      font: "900 34px 'Inter'", letterSpacing: '.04em' });
    place(url, W / 2 - 190, 730);
    ev(ctx, 0.4, 'chime');
    return function (t) {
      drawGreen(G, t);
      drawLogo(L, t, 0.2);
      pop(l1, t, 1.0, null, 0.85);
      pop(url, t, 1.6);
    };
  });

  // ---------- capa global ----------
  const strip = el('', '', stage, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: '104px', zIndex: 39,
    background: 'linear-gradient(rgba(246,247,241,.98) 80%, rgba(246,247,241,0))' });
  const brand = el('brandbar', `<div class="em"><img src="pantallas/minerva_emblem.png" style="height:28px"></div>POLICÍA BOLIVIANA · MINERVA`, stage);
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

  const TRANS = ['mask', 'push', 'wipe', 'push', 'whip', 'punch', 'push', 'wipe', 'mask'];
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
