/* MINERVA · Como dar su evaluación (para policias). Horizontal 1920x1080, 12 escenas.
 * En cada paso se ve primero el CELULAR y despues la COMPUTADORA, con el texto del boton
 * en letras grandes en el panel de la derecha y el numero de paso fijo arriba a la izquierda.
 * Motor compartido: ../tutorial/core.js. Las capturas son pantallas de referencia
 * (pantallas/movil.html y pantallas/pc.html) con datos ficticios; las posiciones de los
 * controles salen del DOM al capturar (build/targets.js, en pixeles de cada captura).
 */
(function () {
  'use strict';
  const { bez, ease, clamp, P, lerp, el, px, place, reveal, TL, cursor, drawCursor, camAt, applyCam,
    VIEW, highlight, drawHighlight, scene, ev, SCENES, EVENTS } = window.CORE;

  const backOut = bez(0.34, 1.4, 0.64, 1);
  const inOut = bez(0.65, 0, 0.35, 1);
  const TG = window.TARGETS;
  const W = TL.width, H = TL.height;
  const stage = document.getElementById('stage');
  const src = (cap) => `caps/${cap}.png`;

  // ---------- dispositivos: pantalla en el video y panel de textos ----------
  const DEV = {
    m: { cw: 1170, scr: { x: 419, y: 142, w: 362 }, panel: { x: 900, w: 930 } },
    d: { cw: 3200, scr: { x: 66, y: 196, w: 1200 }, panel: { x: 1316, w: 566 } },
  };
  DEV.m.K = DEV.m.scr.w / 1170; DEV.m.scr.h = 2532 * DEV.m.K;
  DEV.d.K = DEV.d.scr.w / 3200; DEV.d.scr.h = 1800 * DEV.d.K;
  const devOf = (cap) => (cap[0] === 'd' ? 'd' : 'm');

  const SVG = (d, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2.2}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {};
  Object.keys(window.ICS || {}).forEach((k) => { IC[k] = SVG(window.ICS[k]); });
  Object.assign(IC, {
    phone: SVG('<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>'),
    pc: SVG('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    stop: SVG('<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="M8 12h8"/>', 2.6),
    finger: SVG('<path d="M9 11V5a2 2 0 0 1 4 0v5"/><path d="M13 10a2 2 0 0 1 4 0v1"/><path d="M17 11a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-1a7 7 0 0 1-5.3-2.5L3.5 16a1.8 1.8 0 0 1 2.7-2.4L9 16V11"/>'),
    battery: SVG('<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M9.5 10v4M13 10v4"/>'),
    wifi: SVG('<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1"/>'),
    arrowR: SVG('<path d="M5 12h14M13 6l6 6-6 6"/>', 3),
    up: SVG('<path d="M12 19V5M6 11l6-6 6 6"/>', 3),
    info: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', 2.6),
  });
  const DATOS = window.D;

  function R(cap, key, pad) {
    const b = TG[cap] && TG[cap][key];
    if (!b) throw new Error(`falta objetivo ${cap}.${key}`);
    const K = DEV[devOf(cap)].K;
    pad = pad || 0;
    return { x: b[0] * K - pad, y: b[1] * K - pad, w: (b[2] - b[0]) * K + 2 * pad, h: (b[3] - b[1]) * K + 2 * pad };
  }
  const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  const union = (...rs) => {
    const x0 = Math.min(...rs.map((r) => r.x)), y0 = Math.min(...rs.map((r) => r.y));
    const x1 = Math.max(...rs.map((r) => r.x + r.w)), y1 = Math.max(...rs.map((r) => r.y + r.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  const rr = (cap, key, pad) => (typeof key === 'string' ? R(cap, key, pad) : key);

  function pop(n, t, a, out, from) {
    const p = backOut(P(t, a, 0.5));
    n.style.opacity = P(t, a, 0.12) * (out != null ? 1 - P(t, out, 0.3) : 1);
    n.style.transform = `translateY(${(1 - Math.min(1, p)) * 22}px) scale(${lerp(from == null ? 0.8 : from, 1, p)})`;
  }

  // ---------- un dispositivo dentro de una escena ----------
  function device(root, ctx, dev) {
    const D = DEV[dev], S = D.scr;
    const grp = el('dev', '', root);
    if (dev === 'm') {
      const body = el('phone-body', '<div class="notch"></div>', grp);
      place(body, S.x - 14, S.y - 14, S.w + 28, S.h + 28);
      [[150, 70], [240, 110]].forEach(([y, h]) => { const b = el('btn-s', '', body); b.style.top = px(y); b.style.height = px(h); });
    } else {
      const b = el('browser', `<div class="chrome"><i></i><i></i><i></i><div class="url">${SVG(window.ICS.lock).replace('<svg', '<svg width="15" height="15"')}minerva.policia.bo</div></div>`, grp);
      place(b, S.x, S.y - 44, S.w, S.h + 44);
    }
    const vp = el('vp' + (dev === 'm' ? ' phone-vp' : ''), '', grp);
    place(vp, S.x, S.y, S.w, S.h);
    const cam = el('cam', '', vp);
    place(cam, 0, 0, S.w, S.h);
    const C0 = { x: S.w / 2, y: S.h / 2, s: 1 };
    const shots = [], items = [], keys = [], camKeys = [{ t: 0, ...C0 }];
    const finDe = (cap, t0) => { const s = shots.find((q) => q.t > t0 && q.cap !== cap); return s ? s.t + s.d : Infinity; };
    const touch = dev === 'm';
    const k = {
      grp, dev,
      shot(cap, t, fadeD, o) {
        const im = document.createElement('img');
        im.className = 'shot'; im.src = src(cap); im.style.zIndex = String(1 + shots.length);
        cam.appendChild(im);
        const s = { cap, im, t: t || 0, d: fadeD == null ? 0.25 : fadeD, o: o || {} };
        if (s.o.scroll) {
          const prev = shots[shots.length - 1].cap;
          const L = el('scrl', `<img src="${src(prev)}"><img src="${src(cap)}">`, cam);
          L.style.zIndex = String(2 + shots.length);
          s.layer = L;
        }
        shots.push(s);
        return k;
      },
      hl(cap, key, a, out, o) {
        o = o || {};
        const n = highlight(cam, rr(cap, key), o.pad == null ? 4 : o.pad);
        if (o.cls) o.cls.split(' ').forEach((c) => n.classList.add(c));
        items.push((t) => drawHighlight(n, t, a, out));
        return k;
      },
      bad(cap, key, a, out, o) { return k.hl(cap, key, a, out, Object.assign({ cls: 'bad' }, o)); },
      ok(cap, key, a, out, o) { return k.hl(cap, key, a, out, Object.assign({ cls: 'ok' }, o)); },
      // flecha dorada grande (dir: down = viene de arriba y apunta hacia abajo)
      arrow(cap, key, a, out, o) {
        o = o || {};
        const r = rr(cap, key), m = mid(r), L = o.size || (touch ? 54 : 50), dir = o.dir || 'down';
        const n = el('arrow', '<svg viewBox="0 0 24 24"><path class="o" d="M12 2v15M4.5 10.5L12 19l7.5-8.5" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 2v15M4.5 10.5L12 19l7.5-8.5" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', cam);
        n.style.width = n.style.height = px(L);
        const rot = { down: 0, up: 180, right: -90, left: 90 }[dir];
        const ax = dir === 'down' || dir === 'up' ? m.x - L / 2 + (o.dx || 0) : dir === 'right' ? r.x - L - 4 : r.x + r.w + 4;
        const ay = dir === 'down' ? r.y - L - 2 : dir === 'up' ? r.y + r.h + 2 : m.y - L / 2;
        place(n, ax, ay);
        const dv = { down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] }[dir];
        items.push((t, c) => {
          const o2 = P(t, a, 0.25) * (out != null ? 1 - P(t, out, 0.25) : 1);
          const b = Math.abs(Math.sin((t - a) * 5)) * L * 0.2;
          n.style.opacity = o2;
          n.style.transform = `translate(${dv[0] * b}px, ${dv[1] * b}px) rotate(${rot}deg) scale(${1 / Math.sqrt(c.s)})`;
        });
        return k;
      },
      move(cap, key, t, d) { keys.push({ t, ...mid(rr(cap, key)), d: d || 0.8 }); return k; },
      tap(cap, key, t, d) {
        keys.push({ t, ...mid(rr(cap, key)), d: d || 0.8, click: true });
        ev(ctx, t, touch ? 'tap' : 'click');
        return k;
      },
      zoom(cap, key, s, t, d) {
        const r = Array.isArray(key) ? union(...key.map((q) => rr(cap, q))) : rr(cap, key);
        camKeys.push({ t, ...mid(r), s, d: d || 0.9 });
        return k;
      },
      home(t, d) { camKeys.push({ t, ...C0, d: d || 0.8 }); return k; },
      // escritura: revela el valor del campo lleno (otra captura) de izquierda a derecha
      type(capFilled, key, t0, dur, inset) {
        const r = R(capFilled, key, -(inset == null ? 2 : inset));
        const n = el('patch', `<img src="${src(capFilled)}">`, cam);
        place(n, r.x, r.y, r.w, r.h);
        const im = n.firstChild; im.style.width = px(S.w); im.style.left = px(-r.x); im.style.top = px(-r.y);
        const fin = finDe(capFilled, t0);
        items.push((t) => {
          n.style.display = t < fin ? 'block' : 'none';
          n.style.opacity = P(t, t0 - 0.05, 0.1);
          n.style.clipPath = `inset(0 ${100 - lerp(12, 100, P(t, t0, dur))}% 0 0)`;
        });
        for (let x = t0; x < t0 + dur; x += 0.11) ev(ctx, x, 'key');
        return k;
      },
      // dedo que desliza hacia arriba (coordenadas de la captura)
      swipe(cap, x, y0, y1, t, d) {
        const K = D.K;
        const n = el('swipe', `<div class="tr"></div><div class="d"></div><div class="hand">${IC.finger}</div>`, cam);
        const tr = n.querySelector('.tr');
        d = d || 0.9;
        items.push((tt, c) => {
          const p = inOut(P(tt, t, d));
          const y = lerp(y0, y1, p) * K;
          n.style.left = px(x * K); n.style.top = px(y);
          n.style.opacity = P(tt, t - 0.3, 0.25) * (1 - P(tt, t + d + 0.1, 0.25));
          n.style.transform = `scale(${1 / c.s})`;
          const len = (y0 - y1) * K * p;
          tr.style.top = '0px'; tr.style.height = px(len); tr.style.transform = 'translateY(0)';
        });
        return k;
      },
      draw(fn) { items.push(fn); return k; },
      done() {
        keys.sort((x, y) => x.t - y.t);
        camKeys.sort((x, y) => x.t - y.t);
        const cur = keys.length ? cursor(cam, touch) : null;
        return function (t, vis) {
          const c = camAt(camKeys, t);
          const hw = S.w / 2 / c.s, hh = S.h / 2 / c.s;
          const cc = { x: clamp(c.x, hw, S.w - hw), y: clamp(c.y, hh, S.h - hh), s: c.s };
          VIEW.cx = S.w / 2; VIEW.cy = S.h / 2;
          applyCam(cam, cc);
          let top = 0;
          shots.forEach((s, i) => { if (t >= s.t) top = i; });
          shots.forEach((s, i) => {
            const covered = shots.some((q, j) => j > i && t >= q.t + q.d);
            s.im.style.display = i > top || covered ? 'none' : 'block';
            if (s.layer) {
              const p = P(t, s.t, s.d), e = inOut(p), sc = s.o.scroll, K = D.K;
              s.im.style.opacity = 1;
              const on = t >= s.t && p < 1;
              s.layer.style.display = on ? 'block' : 'none';
              if (on) {
                const [a, b] = s.layer.children;
                const cl = `inset(${sc.y0 * K}px 0 ${(sc.y1 == null ? 0 : S.h - sc.y1 * K)}px 0)`;
                s.layer.style.clipPath = cl; a.style.clipPath = cl; b.style.clipPath = cl;
                a.style.transform = `translateY(${-sc.dy * K * e}px)`;
                b.style.transform = `translateY(${sc.dy * K * (1 - e)}px)`;
              }
            } else s.im.style.opacity = i === 0 ? 1 : P(t, s.t, s.d);
          });
          items.forEach((f) => f(t, cc));
          if (cur) drawCursor(cur, keys, t, cc.s, null, touch);
          if (cur && !touch) cur.style.opacity = Math.min(parseFloat(cur.style.opacity) || 0, vis);
        };
      },
    };
    return k;
  }

  /* Kit de escena: los dos dispositivos, cual se ve en cada momento, y el panel de textos. */
  function kit(root, ctx) {
    const devs = { m: device(root, ctx, 'm'), d: device(root, ctx, 'd') };
    const sw = [];
    const panels = [];
    const tags = {};
    ['m', 'd'].forEach((dv) => {
      const P0 = DEV[dv].panel;
      const tg = el('devtag', `<span class="i">${dv === 'm' ? IC.phone : IC.pc}</span>${dv === 'm' ? 'CELULAR' : 'COMPUTADORA'}`, root);
      place(tg, P0.x, 132);
      tags[dv] = tg;
    });
    // visibilidad de cada dispositivo (0..1) y desplazamiento al cambiar
    function vis(dv, t) {
      if (!sw.length) return dv === 'm' ? 1 : 0;
      let o = 0;
      for (let i = 0; i < sw.length; i++) {
        const s = sw[i], e = i + 1 < sw.length ? sw[i + 1].t : Infinity;
        if (s.dev !== dv) continue;
        const a = i === 0 ? 1 : P(t, s.t, 0.45);
        const b = 1 - P(t, e, 0.35);
        if (t >= (i === 0 ? -1 : s.t) && t < e + 0.35) o = Math.max(o, a * b);
      }
      return o;
    }
    const k = {
      m: devs.m, d: devs.d,
      show(dv, t) { sw.push({ dev: dv, t }); if (sw.length > 1) ev(ctx, t, 'whoosh'); return k; },
      // tarjeta del panel: rotulo pequeno + boton/texto grande
      lab(dv, cap, html, a, out, o) {
        o = o || {};
        const P0 = DEV[dv].panel;
        const n = el('lab' + (dv === 'd' ? ' pcpanel' : ''), `<div class="cap">${o.icon || (dv === 'm' ? IC.finger : IC.hand)}${cap}</div>${html}`, root);
        place(n, P0.x, o.y == null ? 220 : o.y, o.w || null);
        if (!o.w) n.style.maxWidth = px(P0.w);
        if (dv === 'd') n.classList.add('pcpanel');
        panels.push({ dv, n, f: (t) => pop(n, t, a, out) });
        ev(ctx, a, 'pop');
        return k;
      },
      note(dv, html, a, out, o) {
        o = o || {};
        const P0 = DEV[dv].panel;
        const kind = o.kind || 'info';
        const icon = o.icon || { warn: IC.alert, stop: IC.stop, ok: IC.check, info: IC.info }[kind];
        const n = el('note ' + kind + (dv === 'd' ? ' pcpanel' : ''), `<div class="ic">${icon}</div><div>${o.small ? `<small>${o.small}</small>` : ''}${html}</div>`, root);
        place(n, P0.x, o.y == null ? 520 : o.y, P0.w);
        panels.push({ dv, n, f: (t) => pop(n, t, a, out, 0.9) });
        ev(ctx, a, 'pop');
        return k;
      },
      draw(fn) { panels.push({ dv: null, f: fn }); return k; },
      done() {
        const fm = devs.m.done(), fd = devs.d.done();
        return function (t) {
          const vm = vis('m', t), vd = vis('d', t);
          [['m', vm, fm], ['d', vd, fd]].forEach(([dv, v, f]) => {
            const g = devs[dv].grp;
            g.style.display = v > 0.001 ? 'block' : 'none';
            g.style.opacity = v;
            g.style.transform = `translateX(${(1 - v) * (dv === 'm' ? -50 : 50)}px)`;
            tags[dv].style.opacity = v; tags[dv].style.display = v > 0.001 ? 'flex' : 'none';
            if (v > 0.001) f(t, v);
          });
          panels.forEach((p) => {
            if (p.dv) {
              const v = p.dv === 'm' ? vm : vd;
              if (v <= 0.001) { p.n.style.display = 'none'; return; }
              p.n.style.display = 'block';
              p.f(t);
              p.n.style.opacity = (parseFloat(p.n.style.opacity) || 0) * v;
              if (p.n.classList.contains('note')) p.n.style.display = 'flex';
            } else p.f(t);
          });
        };
      },
    };
    return k;
  }

  // boton en letras grandes
  const bb = (cls, icon, txt) => `<div class="bb ${cls}">${icon ? IC[icon] || '' : ''}${txt}</div>`;
  const desc = (txt) => `<div class="desc">${txt}</div>`;

  // ventana central (cuadro de ayuda)
  function helpBox(root, ctx, html, a, out) {
    const o = el('ovl', '', root);
    const b = el('helpbox', html, root);
    const rows = [...b.querySelectorAll('.hrow')];
    ev(ctx, a, 'pop');
    return (t, rt) => {
      o.style.opacity = P(t, a, 0.3) * (out != null ? 1 - P(t, out, 0.3) : 1);
      pop(b, t, a, out, 0.92);
      rows.forEach((r, i) => { r.style.opacity = P(t, rt[i], 0.3); r.style.transform = `translateX(${(1 - backOut(P(t, rt[i], 0.45))) * -30}px)`; });
    };
  }

  // ---------- fondo animado global ----------
  const bgfx = el('bgfx', '', stage);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const blobs = Array.from({ length: 5 }, () => ({ x: rnd() * W, y: rnd() * H, r: 260 + rnd() * 260, ph: rnd() * 6.28, sp: 0.05 + rnd() * 0.06 }));
  bgfx.innerHTML = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0">
    <defs><radialGradient id="bl"><stop offset="0" stop-color="#c9a227" stop-opacity=".12"/><stop offset="1" stop-color="#c9a227" stop-opacity="0"/></radialGradient>
    <radialGradient id="bl2"><stop offset="0" stop-color="#8d9c58" stop-opacity=".2"/><stop offset="1" stop-color="#8d9c58" stop-opacity="0"/></radialGradient></defs>
    <g class="blobs">${blobs.map((_, i) => `<circle fill="url(#${i % 2 ? 'bl' : 'bl2'})"/>`).join('')}</g></svg>`;
  const blobEls = [...bgfx.querySelectorAll('.blobs circle')];
  function drawBg(t) {
    blobs.forEach((b, i) => {
      blobEls[i].setAttribute('cx', b.x + Math.sin(t * b.sp + b.ph) * 120);
      blobEls[i].setAttribute('cy', b.y + Math.cos(t * b.sp * 1.3 + b.ph) * 90);
      blobEls[i].setAttribute('r', b.r);
    });
  }

  const STEPS = ['ABRIR LA PÁGINA', 'INGRESAR', 'SU PERFIL EN EL CELULAR', 'SU PERFIL EN LA COMPUTADORA', 'ANTES DEL DÍA DE LA EVALUACIÓN',
    'LA SALA DE ESPERA (LOBBY)', 'ACEPTAR Y COMENZAR', 'RESPONDER LAS PREGUNTAS', 'ENVIAR LA EVALUACIÓN', 'DESPUÉS DE ENVIAR'];
  const NST = STEPS.length;
  const EMB = 'pantallas/minerva_emblem.png', WORD = 'pantallas/minerva_word.png', PB = '../tutorial/assets/logo200_white.png';

  function greenBg(root) {
    root.classList.add('green-bg');
    const g = el('grid-green', '', root);
    return (t) => { g.style.transform = `translate(${(t * 8) % 60}px, ${(t * 5) % 60}px)`; };
  }

  // ===== 0: BIENVENIDA =====
  scene(0, function (root, T, ctx) {
    const S = T.S, gb = greenBg(root);
    const pb = el('logo-em', `<img src="${PB}">`, root); place(pb, 300, 120, 230);
    const em = el('logo-em', `<img src="${EMB}">`, root); place(em, W / 2 - 95, 90, 190);
    const wd = el('logo-em', `<img src="${WORD}">`, root); place(wd, W / 2 - 160, 322, 320);
    const tt = el('title-x', `<div class="a">Cómo dar su evaluación en MINERVA</div><div class="b">PASO A PASO · EN EL CELULAR Y EN LA COMPUTADORA</div>`, root);
    place(tt, 0, 410);
    const NEED = [['id', 'Carnet de identidad', 'Su número de carnet'], ['shield', 'Escalafón', 'Ejemplo: 5801-OF'],
      ['phone', 'Celular o computadora', 'Con internet'], ['battery', 'Batería cargada', 'Durante toda la evaluación']];
    const cards = NEED.map(([ic, b, s], i) => { const n = el('need', `<div class="ic">${IC[ic]}</div><b>${b}</b><span>${s}</span>`, root); place(n, 210 + i * 385, 640, 345); return n; });
    const at = [S(1, 0) + 0.2, S(1, 0) + 1.6, S(1, 1), S(1, 2)];
    at.forEach((x) => ev(ctx, x, 'pop'));
    ev(ctx, 0.4, 'chime');
    return function (t) {
      gb(t);
      reveal(pb, t, 0.1, { d: 0.7, dy: -20 }); pb.style.opacity *= 0.9;
      reveal(em, t, 0.2, { d: 0.7, scale: 0.6 });
      wd.style.clipPath = `inset(0 ${100 - inOut(P(t, 0.7, 0.7)) * 100}% 0 0)`;
      reveal(tt, t, 0.9, { d: 0.6, dy: 26 });
      cards.forEach((n, i) => pop(n, t, at[i], null, 0.7));
    };
  });

  // ===== 1: ABRIR LA PAGINA =====
  scene(1, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const UV = 'm-url-vacio', UL = 'm-url', PO = 'm-portal', DP = 'd-portal';
    const tTy = 0.9, tGo = S(0, 1) + 1.6, tTap = S(2, 1) + 1.8, tPC = S(4, 0) - 0.2;
    m.shot(UV).shot(UL, tTy + 1.4, 0.05).shot(PO, tGo + 0.3, 0.35);
    m.zoom(UV, 'url', 1.2, 0.01, 0.01).tap(UV, 'url', tTy - 0.15, 0.6).type(UL, 'url', tTy, 1.3, 6).home(tGo + 0.4, 0.7);
    k.lab('m', 'Escriba', `<div class="field">${IC.lock}minerva.policia.bo</div>`, S(0, 0) + 0.3, tGo + 0.5, { icon: IC.edit });
    m.tap(UL, 'url', tGo, 0.4);
    m.hl(PO, 'policia', S(2, 0), tTap + 0.3, { pad: 3 }).arrow(PO, 'policia', S(2, 0) + 0.2, tTap + 0.2, { size: 46 }).tap(PO, 'policia', tTap, 0.7);
    k.lab('m', 'Toque la tarjeta', bb('dark', 'user', 'Policía') + desc('La que dice «Carnet y escalafón policial»'), S(2, 0), S(3, 0) - 0.1);
    m.bad(PO, 'admin', S(3, 0), S(4, 0), { pad: 3 }).hl(PO, 'prereg', S(3, 1), S(4, 0), { pad: 3, cls: 'warnc' });
    k.note('m', 'No use la tarjeta «Administrador».', S(3, 0), null, { kind: 'stop', small: 'Advertencia', y: 220 });
    k.note('m', 'Use la tarjeta «Prerregistro» solo si todavía no se prerregistró.', S(3, 1), null, { kind: 'warn', y: 380 });
    k.show('m', 0).show('d', tPC);
    d.shot(DP).zoom(DP, ['admin', 'prereg'], 1.25, 0.01, 0.01);
    d.hl(DP, 'policia', tPC + 0.6, T.dur, { pad: 4 }).arrow(DP, 'policia', tPC + 0.7, T.dur, { size: 44 });
    d.move(DP, 'prereg', tPC + 0.5, 0.4).tap(DP, 'policia', T.dur - 1.0, 0.8);
    k.lab('d', 'Haga clic en', bb('dark', 'user', 'Policía') + desc('«Carnet y escalafón policial»'), tPC + 0.5, null);
    return k.done();
  });

  // ===== 2: INGRESAR =====
  scene(2, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const K1 = 'm-login-kb1', K2 = 'm-login-kb2', KB = 'm-login-kb', LL = 'm-login-lleno', DL = 'd-login';
    const tCi = S(0, 1) + 0.3, tEs = S(2, 1) + 0.4, tSw = S(4, 0) + 3.0, tIn = S(5, 0) + 1.6, tPC = S(5, 0) + 3.2;
    m.shot(K1).shot(K2, tEs - 0.3, 0.05).shot(KB, tEs + 1.6, 0.05).shot(LL, tSw + 0.45, 0.3);
    m.zoom(K1, ['ci', 'esc'], 1.12, 0.01, 0.01);
    m.tap(K1, 'ci', tCi - 0.3, 0.5).type(KB, 'ci', tCi, 1.4, 5).hl(K1, 'ci', S(0, 0), S(2, 0), { pad: 3 });
    k.lab('m', 'Número de carnet', `<div class="field">${IC.id}5520468</div>`, S(0, 0) + 0.2, S(2, 0) - 0.3, { icon: IC.edit });
    k.lab('m', 'Con complemento', `<div class="field">${IC.id}5520468<span class="cm">-1M</span></div>`, S(1, 0), S(2, 0) - 0.3, { icon: IC.info, y: 470 });
    m.tap(K2, 'esc', tEs - 0.25, 0.5).type(KB, 'esc', tEs, 1.4, 5).hl(KB, 'esc', S(2, 0), S(4, 0), { pad: 3 });
    // escalafon: numeros primero, letras despues, el guion lo pone el sistema
    const esc = el('lab', `<div class="cap">${IC.edit}Escalafón policial</div><div class="field">${IC.lock}5801<span class="g">-</span>OF</div>
      <div class="esc2"><span>1° NÚMEROS</span><span>2° LETRAS</span><span class="gd">GUION AUTOMÁTICO</span></div>`, root);
    place(esc, DEV.m.panel.x, 220); esc.style.maxWidth = px(DEV.m.panel.w);
    const gd = esc.querySelector('.gd'), gch = esc.querySelector('.field .g');
    ev(ctx, S(2, 0), 'pop');
    k.draw((t) => {
      const v = t >= S(2, 0) - 0.1 && t < S(4, 0) + 0.2;
      esc.style.display = v ? 'block' : 'none';
      if (!v) return;
      pop(esc, t, S(2, 0), S(4, 0) - 0.2);
      const on = P(t, S(3, 0), 0.3);
      gd.style.background = on > 0 ? '#fbf4dc' : ''; gd.style.color = on > 0 ? '#b7791f' : '';
      gch.style.opacity = 0.35 + 0.65 * on;
    });
    // teclado que tapa el boton
    m.zoom(KB, ['esc', 'ingresar'], 1.0, S(4, 0) + 0.2, 0.7);
    m.bad(KB, 'ingresar', S(4, 0) + 0.6, tSw + 0.2, { pad: 2 });
    m.swipe(KB, 585, 2150, 1500, tSw - 0.4, 0.8);
    k.note('m', 'El teclado tapa el botón: deslice hacia arriba o cierre el teclado.', S(4, 0), S(6, 0), { kind: 'warn', small: 'Celular', y: 220 });
    m.zoom(LL, 'ingresar', 1.2, tSw + 0.9, 0.7).arrow(LL, 'ingresar', tSw + 0.9, tIn + 0.2, { size: 40 }).hl(LL, 'ingresar', tSw + 0.9, tIn + 0.3, { pad: 3 }).tap(LL, 'ingresar', tIn, 0.6);
    k.lab('m', 'Toque', bb('', 'in', 'Ingresar al Sistema'), S(5, 0), null, { y: 420 });
    k.show('m', 0).show('d', tPC);
    d.shot(DL).zoom(DL, ['ci', 'ingresar'], 1.7, 0.01, 0.01).move(DL, 'esc', tPC + 0.5, 0.4).hl(DL, 'ingresar', tPC + 0.5, T.dur, { pad: 3 }).tap(DL, 'ingresar', tPC + 1.3, 0.7);
    k.lab('d', 'Haga clic en', bb('', 'in', 'Ingresar al Sistema'), tPC + 0.4, null);
    // cuadro de ayuda con los mensajes
    const hb = helpBox(root, ctx, `<h3>${IC.info}Si sale un mensaje</h3>
      <div class="hrow"><b>«Carnet no registrado»</b><span>Todavía no se prerregistró o escribió mal el carnet.</span></div>
      <div class="hrow"><b>«Escalafón incorrecto»</b><span>Revise el escalafón. Si se lo corrigieron en la habilitación, use el corregido.</span></div>
      <div class="hrow y"><b>«Demasiados intentos»</b><span>Espere hasta 15 minutos antes de volver a probar.</span></div>
      <div class="hrow y"><b>«Sesión Activa Detectada»</b><span>Ya entró en otro aparato. Siga lo que dice la ventana.</span></div>`, S(6, 0), null);
    const rt = [S(6, 0) + 0.5, S(6, 0) + 1.6, S(6, 0) + 2.9, S(6, 0) + 4.3];
    rt.forEach((x) => ev(ctx, x, 'pop'));
    const f = k.done();
    return function (t) { f(t); hb(t, rt); };
  });

  // ===== 3: PERFIL EN EL CELULAR =====
  scene(3, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m;
    const TO = 'm-todas', IN = 'm-insc', PR = 'm-prox', DI = 'm-disptab', PS = 'm-prox-scroll';
    const tIn = S(9, 2), tPr = S(9, 3) - 0.3, tDi = S(9, 3) + 1.0, tBack = S(10, 0) - 0.2, tLong = S(11, 0) - 0.3, tScr = S(11, 0) + 1.2;
    m.shot(TO).shot(IN, tIn, 0.3).shot(PR, tPr, 0.3).shot(DI, tDi, 0.3).shot(TO, tBack, 0.3).shot(PR, tLong, 0.3).shot(PS, tScr, 0.9, { scroll: { dy: 450, y0: 174, y1: 2334 } });
    m.zoom(TO, 'perfil', 1.12, 0.01, 0.01).hl(TO, 'perfil', 0.4, S(1, 0) - 0.2, { pad: 0 });
    m.hl(TO, 'actualizar', S(0, 1), S(1, 0) - 0.1, { pad: 3 }).hl(TO, 'salir', S(0, 1) + 0.6, S(1, 0) - 0.1, { pad: 3, cls: 'bad' });
    k.lab('m', 'Arriba', `<div class="mini"><div>${IC.user}Nombre</div><div>${IC.star}Grado</div><div>${IC.id}Carnet</div></div>
      <div style="display:flex;gap:14px;flex-wrap:wrap">${bb('green', 'refresh', 'Actualizar')}${bb('red', 'out', 'Salir')}</div>`, 0.4, S(1, 0) - 0.2, { icon: IC.info });
    // la barra de abajo, boton por boton
    m.zoom(TO, 'barra', 1.0, S(1, 0) + 0.3, 0.8).hl(TO, 'barra', S(1, 0) + 0.4, S(2, 0) - 0.1, { pad: 1 });
    const BAR = [['b-todas', 'Todas', 'list', 'Muestra todas sus evaluaciones juntas. Así se abre siempre.'],
      ['b-insc', 'Inscripción', 'edit', 'Su evaluación mientras la habilitación está abierta.'],
      ['b-prox', 'Próximas', 'clock', 'Su evaluación ya está programada. Muestra cuánto falta.'],
      ['b-disp', 'Disponibles', 'play', 'La evaluación ya empezó: puede rendirla AHORA.'],
      ['b-calif', 'Calificación', 'hour', 'Ya la envió y se está calificando.'],
      ['b-res', 'Resultados', 'star', 'Aquí verá su resultado.']];
    BAR.forEach(([key, name, ic, txt], i) => {
      const a = S(2 + i, 0) - 0.15, out = S(3 + i, 0) - 0.15;
      m.hl(TO, key, a, out, { pad: 0 }).zoom(TO, key, 1.8, a + 0.3, 0.5);
      k.lab('m', `Botón ${i + 1} de 6`, bb('wh', ic, `«${name}»`) + desc(txt), a, out, { icon: IC.grid });
    });
    // numero rojo
    m.zoom(TO, ['b-todas', 'b-insc'], 1.7, S(8, 0), 0.5).hl(TO, 'n-todas', S(8, 1), S(9, 0), { pad: 2, cls: 'bad round' }).hl(TO, 'n-insc', S(8, 1) + 0.3, S(9, 0), { pad: 2, cls: 'bad round' });
    k.note('m', 'Mire siempre la barra de abajo. El <b style="color:#c62828">número rojo</b> dice cuántas evaluaciones hay en cada botón.', S(8, 0), S(9, 0) - 0.1, { kind: 'info', y: 220 });
    // la evaluación pasa sola de un boton a otro
    m.zoom(TO, ['tarjeta', 'barra'], 1.0, S(9, 0) - 0.2, 0.7);
    m.hl(IN, 'b-insc', tIn, tPr, { pad: 0 }).hl(PR, 'b-prox', tPr + 0.1, tDi, { pad: 0 }).hl(DI, 'b-disp', tDi + 0.1, tBack, { pad: 0 });
    const flow = el('lab', `<div class="cap">${IC.refresh}Pasa solo</div><div class="flow"><span class="c">Inscripción</span>${IC.arrowR}<span class="c">Próximas</span>${IC.arrowR}<span class="c">Disponibles</span></div>`, root);
    place(flow, DEV.m.panel.x, 220); flow.style.maxWidth = px(DEV.m.panel.w);
    const fc = [...flow.querySelectorAll('.c')];
    ev(ctx, S(9, 0), 'pop');
    k.draw((t) => {
      pop(flow, t, S(9, 0), S(10, 0) - 0.2);
      [tIn, tPr, tDi].forEach((x, i) => fc[i].classList.toggle('on', t >= x && t < [tPr, tDi, Infinity][i]));
    });
    // si no ve su evaluación
    m.zoom(TO, 'actualizar', 1.0, tBack + 0.1, 0.5).hl(TO, 'b-todas', S(10, 0), S(11, 0) - 0.2, { pad: 0 }).hl(TO, 'actualizar', S(10, 1), S(11, 0) - 0.2, { pad: 3 });
    k.lab('m', 'Si no ve su evaluación', `<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">${bb('wh', 'list', '«Todas»')}<span style="font:800 30px Inter;color:#6b7160">o</span>${bb('green', 'refresh', 'Actualizar')}</div>`, S(10, 0), S(11, 0) - 0.2);
    // tarjeta larga: deslizar
    m.swipe(PR, 585, 1900, 1300, tScr - 0.1, 0.9).hl(PS, 'lobby', tScr + 1.0, T.dur, { pad: 3 });
    k.note('m', 'Si la tarjeta es larga, deslice hacia arriba para ver los botones de abajo.', S(11, 0), null, { kind: 'info', icon: IC.up, y: 220 });
    return k.done();
  });

  // ===== 4: PERFIL EN LA COMPUTADORA =====
  scene(4, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, d = k.d;
    const IV = 'd-insc-vacio', PE = 'd-pend', YA = 'd-ya';
    const tPe = S(3, 0) + 2.2, tYa = S(4, 0) + 3.0;
    k.show('d', 0);
    d.shot(IV).shot(PE, tPe + 0.35, 0.3).shot(YA, tYa + 0.35, 0.3);
    d.zoom(IV, ['who', 'menu'], 1.9, 0.01, 0.01).hl(IV, 'who', 0.2, S(0, 0), { pad: 2 }).move(IV, 'vacio', S(2, 0) + 0.5, 0.8);
    const MEN = [['m-insc', 'En Inscripción'], ['m-pend', 'Pendientes'], ['m-ya', 'Ya Disponibles'], ['m-calif', 'En Calificación'], ['m-cal', 'Ya Calificados']];
    const mt = [S(0, 0) + 1.3, S(0, 0) + 2.6, S(0, 1) + 0.1, S(0, 1) + 1.3, S(0, 1) + 2.6];
    MEN.forEach(([key], i) => d.hl(IV, key, mt[i], i < 4 ? mt[i + 1] : S(1, 0) - 0.2, { pad: 1 }));
    const menu = el('lab pcpanel', `<div class="cap">${IC.list}Menú de la izquierda</div><div class="mrows">${MEN.map(([, n]) => `<div class="bb wh sm" style="display:flex;margin-top:10px">«${n}»</div>`).join('')}</div>`, root);
    place(menu, DEV.d.panel.x, 215); menu.style.width = px(DEV.d.panel.w);
    const mr = [...menu.querySelectorAll('.bb')];
    ev(ctx, S(0, 0), 'pop');
    k.draw((t) => {
      pop(menu, t, S(0, 0), S(1, 0) - 0.2);
      mr.forEach((r, i) => { r.style.opacity = 0.35 + 0.65 * P(t, mt[i], 0.25); r.style.borderColor = t >= mt[i] && t < (mt[i + 1] || S(1, 0)) ? '#c9a227' : ''; });
    });
    // se abre en En Inscripcion
    d.zoom(IV, ['menu', 'vacio'], 1.1, S(1, 0) - 0.2, 0.7).hl(IV, 'm-insc', S(1, 0), S(2, 0), { pad: 1 });
    k.lab('d', 'Se abre en', bb('wh', 'edit', '«En Inscripción»'), S(1, 0), S(2, 0) - 0.1, { icon: IC.info });
    // no aparece sola en el centro
    d.bad(IV, 'vacio', S(2, 0), S(3, 0), { pad: 6 }).arrow(IV, 'm-pend', S(2, 2), tPe + 0.2, { dir: 'left', size: 50 });
    k.note('d', 'Su evaluación <b>NO aparece sola</b> en el centro: haga clic en el menú de la izquierda.', S(2, 0), S(3, 0) - 0.1, { kind: 'stop', small: 'Importante', y: 215 });
    d.hl(IV, 'm-pend', S(3, 0), tPe + 0.3, { pad: 1 }).tap(IV, 'm-pend', tPe, 0.8);
    k.lab('d', 'Antes de la evaluación', bb('org', 'clock', '«Pendientes»'), S(3, 0), S(4, 0) - 0.1);
    d.hl(PE, 'tarjeta', tPe + 0.5, S(4, 0), { pad: 4 });
    d.hl(PE, 'm-ya', S(4, 0), tYa + 0.3, { pad: 1 }).tap(PE, 'm-ya', tYa, 0.8);
    k.lab('d', 'Cuando empiece', bb('ok', 'play', '«Ya Disponibles»'), S(4, 0), S(5, 0) - 0.1);
    d.hl(YA, 'n-ya', S(5, 0), T.dur, { pad: 4, cls: 'round' }).hl(YA, 'tarjeta', tYa + 0.6, S(5, 0), { pad: 4 });
    k.note('d', 'El <b>número de color</b> al lado de cada opción le dice dónde está su evaluación.', S(5, 0), null, { kind: 'ok', y: 215 });
    k.note('d', 'En una laptop pequeña o en una tablet, la pantalla se ve como en el celular, con la barra de botones abajo.', S(5, 0) + 4.2, null, { kind: 'info', icon: IC.phone, small: 'Nota', y: 470 });
    return k.done();
  });

  // ===== 5: ANTES DEL DIA DE LA EVALUACIÓN =====
  scene(5, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const IN = 'm-insc', PR = 'm-prox', PE = 'd-pend';
    const tPr = S(2, 0) + 0.3, tPC = S(2, 2) - 0.2;
    m.shot(IN).shot(PR, tPr, 0.35);
    m.zoom(IN, 'tarjeta', 1.12, 0.01, 0.01).hl(IN, 'inscrito', S(0, 0), S(1, 0), { pad: 3, cls: 'ok' });
    k.lab('m', 'Si su tarjeta dice', bb('stamp', 'tick', '✓ INSCRITO') + desc('Su prerregistro está hecho.'), S(0, 0), S(1, 0) - 0.1, { icon: IC.check });
    m.hl(IN, 'consent', S(1, 0), tPr, { pad: 3 }).arrow(IN, 'consent', S(1, 0) + 0.2, tPr, { size: 34 }).tap(IN, 'consent', S(1, 0) + 2.2, 0.6);
    k.lab('m', 'Si se lo piden', bb('out', 'down', 'Descargar Consentimiento'), S(1, 0), S(2, 0) - 0.1);
    m.zoom(PR, ['tarjeta', 'barra'], 1.0, tPr + 0.1, 0.6).hl(PR, 'b-prox', tPr + 0.4, tPC + 0.5, { pad: 0 });
    k.lab('m', 'Después pasa a', bb('wh', 'clock', '«Próximas»'), S(2, 0), null);
    k.show('m', 0).show('d', tPC);
    d.shot(PE).zoom(PE, ['menu', 'tarjeta'], 1.15, 0.01, 0.01).hl(PE, 'm-pend', tPC + 0.4, S(3, 0), { pad: 1 });
    k.lab('d', 'En la computadora', bb('org', 'clock', '«Pendientes»'), tPC + 0.3, S(3, 0) - 0.1);
    d.zoom(PE, 'tarjeta', 1.8, S(3, 0) - 0.1, 0.7).hl(PE, 'reloj', S(3, 1), T.dur, { pad: 4 });
    k.lab('d', 'Verá', `<div class="mini" style="grid-template-columns:1fr"><div>${IC.cal}Fecha · ${DATOS.fecha}</div><div>${IC.clock}Hora · ${DATOS.hora}</div><div>${IC.hour}Duración · ${DATOS.dur}</div></div>`
      + desc('Y un reloj con los días, horas y minutos que faltan.'), S(3, 0), null, { icon: IC.info });
    return k.done();
  });

  // ===== 6: LOBBY =====
  scene(6, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const PR = 'm-prox', LO = 'm-lobby', VI = 'm-vivo', YA = 'd-ya';
    const tTap = S(0, 1) + 1.4, tVi = S(4, 0) - 0.2, tPC = S(5, 0) - 0.3;
    m.shot(PR).shot(LO, tTap + 0.35, 0.35).shot(VI, tVi, 0.35);
    m.zoom(PR, 'lobby', 1.06, 0.01, 0.01).hl(PR, 'lobby', S(0, 0) + 0.6, tTap + 0.3, { pad: 3 }).arrow(PR, 'lobby', S(0, 0) + 0.8, tTap + 0.2, { size: 40 }).tap(PR, 'lobby', tTap, 0.7);
    k.lab('m', 'Toque', bb('org', 'door', 'Entrar al Lobby') + desc('Unos minutos antes de su hora.'), S(0, 0), S(1, 0) - 0.1);
    m.home(tTap + 0.5, 0.6).hl(LO, 'lobbyInfo', S(1, 0), S(2, 0), { pad: 3 });
    k.lab('m', 'Sala de espera', desc('Nombre de la evaluación, duración, intentos y estado de la inscripción.'), S(1, 0), S(2, 0) - 0.1, { icon: IC.door });
    m.zoom(LO, 'lobbyInfo', 1.12, S(2, 0) - 0.2, 0.6).hl(LO, 'estado', S(2, 0), S(3, 0), { pad: 4, cls: 'ok' });
    k.lab('m', 'Revise que diga', bb('stamp', 'check', 'HABILITADO'), S(2, 0), S(3, 0) - 0.1, { icon: IC.check });
    k.note('m', 'Si dice «PENDIENTE», acuda al habilitador.', S(2, 1), S(3, 0) - 0.1, { kind: 'warn', y: 440 });
    m.zoom(LO, 'inicio', 1.12, S(3, 0) - 0.2, 0.6).hl(LO, 'inicio', S(3, 0), tVi, { pad: 3 });
    k.lab('m', 'Espere aquí', bb('gray', 'clock', 'Esperando Hora de Inicio') + desc('«Tiempo para inicio»: días, horas, minutos y segundos.'), S(3, 0), tVi - 0.1, { icon: IC.clock });
    k.note('m', 'No cierre la página.', S(3, 2), tVi - 0.1, { kind: 'stop', y: 520 });
    m.zoom(VI, ['toast', 'entrar'], 1.15, tVi + 0.1, 0.6).hl(VI, 'envivo', S(4, 0) + 1.8, tPC + 0.4, { pad: 3, cls: 'ok' }).hl(VI, 'entrar', S(4, 1), tPC + 0.4, { pad: 3 });
    k.lab('m', 'Si ya empezó: en «Todas»', bb('live', '', '● EN VIVO — puede rendir ahora') + '<br>' + bb('ok', 'play', 'Entrar a la Evaluación'), S(4, 0), null, { icon: IC.list });
    k.note('m', 'Puede salir el aviso «¡Evaluación Disponible!» por unos segundos.', S(4, 0) + 1.0, null, { kind: 'ok', y: 560 });
    k.show('m', 0).show('d', tPC);
    d.shot(YA).zoom(YA, ['menu', 'tarjeta'], 1.15, 0.01, 0.01).hl(YA, 'm-ya', tPC + 0.4, T.dur, { pad: 1 }).hl(YA, 'entrar', tPC + 0.9, T.dur, { pad: 3 });
    k.lab('d', 'En la computadora', bb('ok', 'play', '«Ya Disponibles»'), tPC + 0.3, null);
    return k.done();
  });

  // ===== 7: ACEPTAR Y COMENZAR =====
  scene(7, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const DI = 'm-disp', TE = 'm-terms', CH = 'm-check', LI = 'm-lib', TU = 'm-turno', DD = 'd-disp', DC = 'd-check', DL = 'd-lib';
    const tScr = S(1, 1) + 0.2, tChk = S(2, 0) + 1.1, tIni = S(3, 0) + 1.4, tPC = S(4, 0) - 0.3, tDc = S(4, 0) + 1.2, tDi = S(4, 0) + 2.4, tTu = S(5, 0) - 0.3;
    m.shot(DI).shot(TE, tScr, 1.0, { scroll: { dy: 990, y0: 174 } }).shot(CH, tChk + 0.1, 0.05).shot(LI, tIni + 0.25, 0.1).shot(TU, tTu, 0.35);
    m.hl(DI, 'hero', S(0, 0) + 0.4, S(1, 0), { pad: 3, cls: 'ok' });
    k.lab('m', 'Verá', bb('ok', 'check', '¡Evaluación Disponible!') + desc('«¡Puedes iniciar tu evaluación ahora!»'), S(0, 0), S(1, 0) - 0.1, { icon: IC.info });
    m.swipe(DI, 585, 2100, 1200, tScr, 1.0);
    k.note('m', 'Los términos y el botón están más abajo: deslice hacia arriba.', S(1, 0), S(2, 0) - 0.1, { kind: 'info', icon: IC.up, y: 220 });
    m.hl(TE, 'terminos', tScr + 1.1, S(2, 0), { pad: 3 });
    m.zoom(TE, 'casilla', 1.1, S(2, 0) - 0.3, 0.7).hl(TE, 'caja', S(2, 0) + 0.2, tChk, { pad: 3 }).tap(TE, 'caja', tChk, 0.6);
    k.lab('m', 'Marque la casilla', `<div class="bb wh sm" style="display:flex;gap:14px;align-items:center"><span style="width:44px;height:44px;border-radius:10px;background:#2e7d32;color:#fff;display:flex;align-items:center;justify-content:center;flex:none">${IC.tick}</span>He leído completamente y acepto los Términos y Condiciones</div>`
      + desc('Si no la marca, el botón no funciona.'), S(2, 0), S(3, 0) - 0.1, { icon: IC.check });
    m.zoom(CH, ['casilla', 'iniciar'], 1.15, S(3, 0) - 0.2, 0.6).hl(CH, 'iniciar', S(3, 0), tIni + 0.2, { pad: 3 }).tap(CH, 'iniciar', tIni, 0.6);
    k.lab('m', 'Después toque', bb('ok', 'play', 'Iniciar Evaluación') + `<div class="lib" style="margin-top:14px">${bb('ok', 'play', 'Liberando Preguntas...')}</div>`, S(3, 0), tPC);
    k.show('m', 0).show('d', tPC);
    d.shot(DD).shot(DC, tDc + 0.1, 0.05).shot(DL, tDi + 0.2, 0.1);
    d.zoom(DD, ['hero', 'terminos'], 1.1, 0.01, 0.01).hl(DD, 'terminos', tPC + 0.4, tDc, { pad: 4 }).tap(DD, 'caja', tDc, 0.7).tap(DC, 'iniciar', tDi, 0.6);
    k.lab('d', 'Caja a la derecha', desc('Marque la casilla y haga clic en:') + bb('ok', 'play', 'Iniciar Evaluación'), tPC + 0.3, tTu - 0.1, { icon: IC.check });
    k.show('m', tTu);
    m.zoom(TU, ['turno', 'iniciar'], 1.12, tTu + 0.1, 0.01).hl(TU, 'turno', tTu + 0.4, T.dur, { pad: 3 });
    k.note('m', 'Si aparece «Su turno de ingreso se habilita en … s», espere esos segundos sin salir.', S(5, 0), null, { kind: 'warn', icon: IC.clock, y: 220 });
    k.note('m', 'El ingreso es por turnos para que el sistema responda rápido.', S(5, 1) + 0.6, null, { kind: 'info', y: 430 });
    const f = k.done();
    const lib = root.querySelector('.lib');
    return (t) => { f(t); lib.style.opacity = P(t, tIni + 0.25, 0.2); };
  });

  // ===== 8: RESPONDER =====
  scene(8, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const PG = 'm-preg', RS = 'm-resp', R2 = 'm-resp2', P6 = 'm-preg6', MA = 'm-mapa', TA = 'm-tapa', DR = 'd-resp';
    const tOp = S(0, 1) + 1.4, tOp2 = S(1, 0) + 1.2, tP6 = S(3, 0) - 0.4, tScr = S(3, 0) + 0.3, tPC = S(3, 1) - 0.2, tTa = S(4, 0) - 0.3, tSa = S(5, 0) - 0.2, tPC2 = S(5, 1) - 0.2;
    m.shot(PG).shot(RS, tOp + 0.1, 0.1).shot(R2, tOp2 + 0.1, 0.1).shot(P6, tP6, 0.3).shot(MA, tScr, 0.9, { scroll: { dy: 1410, y0: 450 } }).shot(TA, tTa, 0.35).shot(PG, tSa, 0.35);
    // barra de arriba
    m.zoom(PG, 'xtop', 1.25, 0.01, 0.01).hl(PG, 'xreloj', 0.3, S(0, 0), { pad: 2 }).hl(PG, 'xavance', 0.6, S(0, 0), { pad: 2 }).hl(PG, 'xsalir', 0.9, S(0, 0), { pad: 2, cls: 'bad' }).hl(PG, 'xenviar', 1.2, S(0, 0), { pad: 2, cls: 'ok' });
    k.lab('m', 'Arriba', `<div class="mini"><div>${IC.clock}Reloj</div><div>${IC.check}Avance</div><div class="r">${IC.out}«Salir»</div><div class="gr">${IC.send}«Enviar»</div></div>`, 0.2, S(0, 0) + 0.2, { icon: IC.info });
    m.zoom(PG, 'pregunta', 1.15, S(0, 0) - 0.1, 0.7).hl(PG, 'xtag', S(0, 0) + 0.3, tOp, { pad: 2 }).tap(PG, 'op1', tOp, 0.7).hl(RS, 'xtag', tOp + 0.3, S(1, 0), { pad: 2, cls: 'ok' });
    k.lab('m', 'Toque una opción', bb('wh', '', 'De acuerdo') + desc('La etiqueta cambia de «Pendiente» a «Respondida».'), S(0, 0), S(1, 0) - 0.1);
    m.tap(RS, 'op0', tOp2, 0.6);
    k.note('m', 'Puede cambiarla tocando otra.', S(1, 0), S(2, 0) - 0.1, { kind: 'ok', y: 220 });
    // flechas
    m.zoom(R2, 'xnav', 1.25, S(2, 0) - 0.2, 0.7).hl(R2, 'xsig', S(2, 0) + 0.2, S(3, 0) - 0.4, { pad: 2 }).hl(R2, 'xant', S(2, 0) + 1.6, S(3, 0) - 0.4, { pad: 2 }).hl(R2, 'xnum', S(2, 1), S(3, 0) - 0.4, { pad: 2 });
    k.lab('m', 'En el celular solo hay flechas', `<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">${bb('', 'left', 'Anterior')}${bb('wh', '', '1 / 90')}<div class="bb">Siguiente${IC.right}</div></div>`, S(2, 0), S(3, 0) - 0.3, { icon: IC.info });
    // mapa
    m.home(tP6, 0.5).swipe(P6, 585, 2100, 1300, tScr, 0.9).zoom(MA, 'mapa', 1.12, tScr + 1.0, 0.6).hl(MA, 'mapa', tScr + 1.0, tPC + 0.3, { pad: 3 });
    k.lab('m', 'Mapa de preguntas: abajo', desc('Los números <b style="color:#2e7d32">verdes</b> ya están respondidos. Toque un número para ir a esa pregunta.'), S(3, 0), tPC, { icon: IC.grid });
    k.show('m', 0).show('d', tPC);
    d.shot(DR).hl(DR, 'columna', tPC + 0.4, tTa, { pad: 4 }).hl(DR, 'xnav', tPC + 1.0, tTa, { pad: 4 });
    k.lab('d', 'A la derecha', desc('Tiempo, avance y mapa de preguntas.') + `<div style="display:flex;gap:10px;flex-wrap:wrap">${bb('out', 'left', 'Anterior')}${bb('', 'right', 'Siguiente')}</div>`, tPC + 0.3, tTa, { icon: IC.grid });
    // advertencias
    k.show('m', tTa);
    m.zoom(TA, 'tapa', 1.0, tTa, 0.01).hl(TA, 'continuar', S(4, 1), tSa, { pad: 3 }).tap(TA, 'continuar', S(4, 1) + 3.0, 0.7);
    k.note('m', 'No cambie de aplicación ni conteste llamadas: las preguntas se tapan y cada salida queda registrada.', S(4, 0), tSa - 0.1, { kind: 'stop', small: 'Alto', y: 220 });
    k.lab('m', 'Si pasa, toque', bb('gold', 'hand', 'Toque para continuar'), S(4, 1), tSa - 0.1, { y: 470 });
    m.zoom(PG, 'xsalir', 1.7, tSa + 0.1, 0.01).bad(PG, 'xsalir', tSa + 0.3, T.dur, { pad: 3 });
    k.note('m', 'No toque «Salir»: se pierde el intento.', S(5, 0), null, { kind: 'stop', small: 'Alto', y: 220 });
    k.show('d', tPC2);
    d.zoom(DR, 'xtop', 2.6, tPC2, 0.01).home(S(6, 0) - 0.3, 0.7).bad(DR, 'xabandonar', tPC2 + 0.4, S(6, 0), { pad: 3 }).hl(DR, 'xreloj', S(6, 0), T.dur, { pad: 4 });
    k.note('d', 'No haga clic en «Abandonar»: se pierde el intento.', tPC2 + 0.3, null, { kind: 'stop', small: 'Alto', y: 215 });
    k.note('d', 'Vigile el reloj.', S(6, 0), null, { kind: 'warn', icon: IC.clock, y: 470 });
    return k.done();
  });

  // ===== 9: ENVIAR =====
  scene(9, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const UL = 'm-ultima', FA = 'm-faltan', LS = 'm-listo', EV = 'm-enviando', EN = 'm-enviado', ER = 'm-error', AG = 'm-agotado', DE = 'd-enviado';
    const tFa = S(1, 0) - 0.4, tLs = S(3, 0) - 0.3, tSend = S(5, 0) + 2.3, tEn = S(6, 1) - 0.4, tPC = S(6, 2) - 0.2, tEr = S(7, 0) - 0.3, tAg = S(7, 1) - 0.3;
    m.shot(UL).shot(FA, tFa + 0.3, 0.3).shot(LS, tLs, 0.35).shot(EV, tSend + 0.3, 0.3).shot(EN, tEn, 0.4).shot(ER, tEr, 0.35).shot(AG, tAg, 0.35);
    m.zoom(UL, 'xnav', 1.25, 0.01, 0.01).hl(UL, 'xenvex', S(0, 0) + 0.3, S(0, 1), { pad: 3 }).arrow(UL, 'xenvex', S(0, 0) + 0.5, S(0, 1), { size: 34 });
    k.lab('m', 'En la última pregunta', bb('ok', 'send', 'Enviar evaluación'), S(0, 0), S(1, 0) - 0.1);
    m.zoom(UL, 'xenviar', 1.7, S(0, 1) - 0.2, 0.6).hl(UL, 'xenviar', S(0, 1) + 0.2, tFa + 0.3, { pad: 3 }).tap(UL, 'xenviar', tFa, 0.6);
    k.lab('m', 'O arriba', bb('green', 'send', 'Enviar'), S(0, 1), tFa + 0.2, { y: 420 });
    m.home(tFa + 0.4, 0.6).hl(FA, 'noenviada', S(1, 1), S(2, 0), { pad: 3 });
    k.lab('m', 'Aviso amarillo', bb('yel', 'alert', 'Su evaluación todavía NO fue enviada'), S(1, 0), S(2, 0) - 0.1, { icon: IC.alert });
    m.zoom(FA, ['faltan', 'responder'], 1.15, S(2, 0) - 0.2, 0.6).hl(FA, 'chips', S(2, 1) - 0.5, S(2, 2), { pad: 3 }).tap(FA, 'chip1', S(2, 1) + 0.9, 0.6).hl(FA, 'responder', S(2, 2), tLs, { pad: 3 });
    k.lab('m', 'Si le faltan', bb('wh', '', 'Le faltan 3 preguntas') + '<br>' + bb('org', 'edit', 'Responder las que faltan'), S(2, 0), tLs - 0.1, { icon: IC.alert });
    m.zoom(LS, 'modal', 1.1, tLs + 0.1, 0.6).hl(LS, 'listo', S(3, 0) + 0.3, S(4, 0), { pad: 3, cls: 'ok' });
    k.lab('m', 'Si respondió todo', bb('wh', 'check', '¡Todo listo! Falta enviar'), S(3, 0), tSend + 0.6, { icon: IC.check });
    m.zoom(LS, 'enviarEx', 1.3, S(4, 0) - 0.1, 0.6).hl(LS, 'enviarEx', S(4, 0) + 0.2, tSend + 0.3, { pad: 3 }).arrow(LS, 'enviarEx', S(4, 0) + 0.3, tSend + 0.2, { size: 30 }).tap(LS, 'enviarEx', tSend, 0.7);
    k.lab('m', 'Para terminar de verdad', bb('ok', '', '✓ Enviar Evaluación'), S(4, 0), tSend + 0.6, { y: 420 });
    k.note('m', 'Si cierra esta ventana, su evaluación <b>NO</b> se envía.', S(5, 0), tSend + 0.6, { kind: 'stop', small: 'Importante', y: 640 });
    m.home(tSend + 0.4, 0.5).hl(EV, 'progreso', tSend + 0.6, tEn, { pad: 4 });
    k.lab('m', 'Espere', desc('«Enviando tu evaluación» · «Progreso del envío»'), S(6, 0), tEn, { icon: IC.clock });
    m.hl(EN, 'exito', tEn + 0.4, tPC + 0.5, { pad: 4, cls: 'ok' });
    k.lab('m', 'Al final', bb('ok', 'check', '¡Evaluación Enviada Exitosamente!'), tEn, tEr - 0.1, { icon: IC.check });
    k.show('m', 0).show('d', tPC).show('m', tEr);
    d.shot(DE).hl(DE, 'volver', tPC + 0.4, tEr, { pad: 4 }).tap(DE, 'volver', tEr - 0.5, 0.6);
    k.lab('d', 'Después', bb('', 'left', 'Volver al Perfil'), tPC + 0.3, null);
    m.hl(ER, 'reintentar', tEr + 0.5, tAg, { pad: 3 });
    k.lab('m', 'Si sale «Error en el envío»', bb('red', 'refresh', 'Reintentar Envío') + desc('No cierre la página. Avise al encargado de la sala.'), tEr + 0.2, tAg - 0.1, { icon: IC.alert });
    m.hl(AG, 'agotado', tAg + 0.4, T.dur, { pad: 4 });
    k.note('m', '«Tiempo Agotado»: la evaluación se envía sola con lo que respondió.', tAg + 0.2, null, { kind: 'warn', icon: IC.clock, y: 220 });
    return k.done();
  });

  // ===== 10: DESPUES DE ENVIAR =====
  scene(10, function (root, T, ctx) {
    const k = kit(root, ctx), S = T.S, m = k.m, d = k.d;
    const EA = 'm-enviada', DC = 'd-calif';
    const tPC = S(1, 2) - 0.2, tM2 = S(2, 0) - 0.2, tPC2 = S(2, 1) - 0.2;
    m.shot(EA).zoom(EA, 'tarjeta', 1.12, 0.01, 0.01).hl(EA, 'enviada', S(0, 0) + 0.2, S(1, 0), { pad: 3, cls: 'ok' }).hl(EA, 'bloq', S(0, 0) + 1.0, S(1, 0), { pad: 3 });
    k.lab('m', 'Listo', `<div style="display:flex;gap:12px;flex-wrap:wrap">${bb('stamp sm', 'tick', '✓ EVALUACIÓN ENVIADA')}${bb('blue sm', '', 'YA ENVIASTE')}</div>` + bb('gray sm', 'lock', 'Evaluación enviada'), S(0, 0), S(1, 0) - 0.1, { icon: IC.check });
    m.zoom(EA, ['b-calif', 'b-res'], 1.7, S(1, 0) - 0.2, 0.6).hl(EA, 'b-calif', S(1, 0), tPC + 0.3, { pad: 0 }).hl(EA, 'b-res', S(1, 1), tPC + 0.3, { pad: 0 });
    k.lab('m', 'Más adelante', `<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">${bb('wh', 'hour', '«Calificación»')}<span class="ar">${IC.arrowR}</span>${bb('wh', 'star', '«Resultados»')}</div>`, S(1, 0), tM2, { icon: IC.info });
    k.show('m', 0).show('d', tPC).show('m', tM2).show('d', tPC2);
    d.shot(DC).zoom(DC, ['menu', 'tarjeta'], 1.15, 0.01, 0.01).hl(DC, 'm-calif', tPC + 0.4, tM2, { pad: 1 }).hl(DC, 'm-cal', tPC + 0.9, tM2, { pad: 1 });
    k.lab('d', 'En la computadora', bb('wh sm', 'hour', '«En Calificación»') + '<br>' + bb('wh sm', 'star', '«Ya Calificados»'), tPC + 0.3, tM2);
    m.zoom(EA, 'perfil', 1.15, tM2 + 0.1, 0.01).hl(EA, 'salir', tM2 + 0.3, tPC2 + 0.4, { pad: 3, cls: 'bad' }).tap(EA, 'salir', tPC2 - 0.4, 0.6);
    k.lab('m', 'Para salir', bb('red', 'out', 'Salir'), tM2 + 0.1, null, { y: 220 });
    d.zoom(DC, ['cerrar', 'actualizar'], 2.2, tPC2, 0.01).hl(DC, 'cerrar', tPC2 + 0.4, T.dur, { pad: 3 }).tap(DC, 'cerrar', T.dur - 0.9, 0.7);
    k.lab('d', 'Para salir', bb('red', 'out', 'Cerrar Sesión'), tPC2 + 0.3, null, { y: 520 });
    return k.done();
  });

  // ===== 11: RESUMEN =====
  scene(11, function (root, T, ctx) {
    const S = T.S, gb = greenBg(root);
    const card = el('sumcard', '<h3>RESUMEN</h3>', root);
    place(card, 210, 60, 1500);
    const ITEMS = ['<q>minerva.policia.bo</q> → tarjeta <q>Policía</q>.', 'Carnet + escalafón → <q>Ingresar al Sistema</q>.',
      'Mire la barra de abajo (celular) o el menú de la izquierda (computadora).', '<q>Próximas</q>/<q>Pendientes</q> → <q>Entrar al Lobby</q> y espere.',
      'Marque la casilla → <q>Iniciar Evaluación</q>.', 'Responda con las flechas o con el mapa de preguntas.',
      '<q>Enviar</q> → <q>✓ Enviar Evaluación</q> → <q>¡Evaluación Enviada Exitosamente!</q>'];
    const rows = ITEMS.map((x, i) => el('srow', `<div class="ic">${i + 1}</div><div>${x}</div>`, card));
    const at = ITEMS.map((_, i) => S(0, 0) + 0.6 + i * 1.05);
    at.forEach((x) => ev(ctx, x, 'pop'));
    const bye = el('bye', '<div class="a">Si tiene dudas, pida ayuda al encargado de la sala.</div><div class="b">¡Éxitos en su evaluación!</div>', root);
    place(bye, 0, 300);
    ev(ctx, S(2, 0), 'chime');
    return function (t) {
      gb(t);
      const out = S(1, 0) - 0.3;
      card.style.opacity = P(t, 0.1, 0.3) * (1 - P(t, out, 0.4));
      card.style.transform = `translateY(${(1 - backOut(P(t, 0.1, 0.6))) * 50 - P(t, out, 0.4) * 40}px)`;
      rows.forEach((r, i) => {
        const p = backOut(P(t, at[i], 0.45));
        r.style.opacity = P(t, at[i], 0.15);
        r.style.transform = `translateX(${(1 - Math.min(1, p)) * -30}px)`;
        r.querySelector('.ic').style.transform = `scale(${Math.max(0, p)})`;
      });
      bye.style.opacity = P(t, S(1, 0), 0.4);
      const b = bye.querySelector('.b');
      b.style.opacity = P(t, S(2, 0), 0.3);
      b.style.transform = `scale(${lerp(0.7, 1, backOut(P(t, S(2, 0), 0.6)))})`;
    };
  });

  // ---------- capa global ----------
  const stepb = el('stepb', '<div class="n"></div><div><div class="k"></div><div class="t"></div></div>', stage);
  const sN = stepb.querySelector('.n'), sK = stepb.querySelector('.k'), sT = stepb.querySelector('.t');
  const brand = el('brandbar', `<span class="bem"><img src="${EMB}"></span><div>MINERVA<small>POLICÍA BOLIVIANA</small></div>`, stage);
  const pd = el('pdots', Array.from({ length: NST }, () => '<i></i>').join(''), stage);
  place(pd, 120, 112);
  const pdi = [...pd.children];
  const subs = el('', '<div class="box"></div>', stage); subs.id = 'subs';
  subs.style.bottom = px(14);
  const fade = el('', '', stage, { position: 'absolute', inset: 0, background: '#000', zIndex: 80 });

  const TRANS = ['mask', 'push', 'wipe', 'push', 'wipe', 'push', 'wipe', 'push', 'wipe', 'push', 'mask'];
  const DT = 0.3;
  TL.scenes.slice(1).forEach((s) => EVENTS.push({ t: s.start - 0.22, type: 'whoosh' }));
  SCENES.forEach((s) => s.events.forEach((e) => EVENTS.push({ t: s.T.start + e.t, type: e.type })));
  EVENTS.sort((x, y) => x.t - y.t);
  window.EVENTS = EVENTS;

  function styleScene(sc, role, kind, p) {
    const r = sc.root.style;
    r.display = 'block'; r.transform = ''; r.filter = ''; r.clipPath = ''; r.opacity = 1; r.zIndex = role === 'in' ? 2 : 1;
    if (!kind) return;
    const e = inOut(p);
    if (kind === 'wipe') {
      if (role === 'in') { const X = lerp(-0.35 * W, 1.35 * W, e); r.clipPath = `polygon(0 0, ${X}px 0, ${X - 0.35 * W}px ${H}px, 0 ${H}px)`; }
    } else if (kind === 'mask') {
      if (role === 'in') r.clipPath = `circle(${e * Math.hypot(W, H) * 0.6}px at 50% 50%)`;
    } else if (kind === 'push') {
      r.transform = role === 'out' ? `translateX(${-e * W * 0.3}px)` : `translateX(${(1 - e) * W}px)`;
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
    if (idx > 0 && t - b0 < DT) pair = [idx - 1, idx, (t - (b0 - DT)) / (2 * DT), TRANS[idx - 1]];
    else if (b1 - t < DT) pair = [idx, idx + 1, (t - (b1 - DT)) / (2 * DT), TRANS[idx]];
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
    // paso fijo en la esquina
    const sid = TL.scenes[idx].id, lt = t - TL.scenes[idx].start;
    const inStep = sid >= 1 && sid <= NST;
    const po = inStep ? 1 : 0;
    stepb.style.opacity = po; pd.style.opacity = po; brand.style.opacity = inStep ? 1 : 0;
    if (inStep) {
      sN.textContent = String(sid); sK.textContent = `PASO ${sid} DE ${NST}`; sT.textContent = STEPS[sid - 1];
      sN.style.transform = `scale(${1 + 0.25 * backOut(P(lt, 0.1, 0.5)) * (1 - P(lt, 0.7, 0.5))})`;
      pdi.forEach((d, i) => { d.className = i + 1 < sid ? 'done' : i + 1 === sid ? 'cur' : ''; });
    }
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
