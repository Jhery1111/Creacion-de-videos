/* Guia de navegadores: historial, cache, cookies y atajos (horizontal completa y vertical corta).
 * Motor: ../tutorial/core.js. Navegadores recreados: browsers.js.
 * Estilo dinamico (skill motion-design): rotulos con resorte, teclas que se presionan, zoom
 * hacia la accion, cursor con halo, transiciones variadas.
 */
(function () {
  'use strict';
  const { bez, ease, easeIn, clamp, P, lerp, el, px, place, reveal, TL, cursor, drawCursor, camAt, applyCam,
    VIEW, scene, ev, SCENES, EVENTS } = window.CORE;
  const BR = window.BROWSERS;
  const backOut = bez(0.34, 1.56, 0.64, 1);
  const inOut = bez(0.65, 0, 0.35, 1);
  const V = window.FORMAT === 'v';
  const W = TL.width, H = TL.height;
  const stage = document.getElementById('stage');

  // ventana del navegador dentro del cuadro
  const WS = V ? 0.72 : 0.93;
  const WX = Math.round((W - BR.BW * WS) / 2), WY = V ? 600 : 128;
  const REG = { x: WX, y: WY, w: BR.BW * WS, h: BR.BH * WS };
  VIEW.cx = REG.x + REG.w / 2; VIEW.cy = REG.y + REG.h / 2;
  const CAM0 = { x: VIEW.cx, y: VIEW.cy, s: 1 };
  const sp = (p) => ({ x: WX + p.x * WS, y: WY + p.y * WS });
  const focus = (p, s) => ({ ...sp(p), s });
  function camApply(node, c) {
    if (c.s > 1) {
      const mx = (REG.w / 2) * (1 - 1 / c.s), my = (REG.h / 2) * (1 - 1 / c.s);
      c = { x: clamp(c.x, VIEW.cx - mx, VIEW.cx + mx), y: clamp(c.y, VIEW.cy - my, VIEW.cy + my), s: c.s };
    }
    applyCam(node, c);
    return c;
  }

  // ---------- piezas comunes ----------
  function stageWin(root, kind, opt) {
    const cam = el('cam', '', root);
    const wrap = el('win-wrap', '', cam);
    place(wrap, WX, WY, BR.BW, BR.BH);
    wrap.style.transform = `scale(${WS})`;
    el('win-shadow', '', wrap);
    const B = BR.browser(kind, opt);
    wrap.appendChild(B.el);
    return { cam, wrap, B };
  }
  function pointer(wrap) {
    const c = cursor(wrap, false);
    const halo = document.createElement('div');
    halo.className = 'halo';
    c.insertBefore(halo, c.firstChild);
    return c;
  }
  const drawPtr = (node, keys, t, c, hide) => drawCursor(node, keys, t, (c ? c.s : 1) * WS, hide, false);

  // teclas grandes: parts = ['Ctrl', 'Shift', 'R']; alt = texto alternativo (p.ej. 'o Ctrl + R')
  function keysEl(parent, parts, cap, alt) {
    const n = el('keys', parts.map((p) => `<div class="key">${p}</div>`).join('<span class="plus">+</span>') + (alt ? `<span class="alt">${alt}</span>` : '') +
      (cap ? `<div class="cap">${cap}</div>` : ''), parent);
    return n;
  }
  function placeKeys(n, y) {
    n.style.visibility = 'hidden'; n.style.opacity = 1;
    const w = n.offsetWidth;
    n.style.visibility = ''; n.style.opacity = 0;
    place(n, (W - w) / 2, y);
  }
  // aparece en a-0.3, presiona cada tecla en a + i*0.16, suelta en hold, se va en hold+0.35
  function drawKeys(n, t, a, hold, stay) {
    const p = backOut(P(t, a - 0.3, 0.35));
    const out = easeIn(P(t, (stay == null ? hold : stay) + 0.35, 0.3));
    n.style.opacity = P(t, a - 0.3, 0.1) * (1 - out);
    n.style.transform = `translateY(${(1 - Math.min(1, p)) * 30 + out * 20}px) scale(${lerp(0.8, 1, Math.min(1.05, p))})`;
    [...n.querySelectorAll('.key')].forEach((k, i) => k.classList.toggle('down', t >= a + i * 0.16 && t < hold));
  }
  function keyEvents(ctx, a, count) { for (let i = 0; i < count; i++) ev(ctx, a + i * 0.16, 'click'); }

  function chip(parent, html, cls) { return el('chip' + (cls ? ' ' + cls : ''), html, parent); }
  function pop(n, t, a, out, from) {
    const p = backOut(P(t, a, 0.5));
    n.style.opacity = P(t, a, 0.12) * (out != null ? 1 - P(t, out, 0.3) : 1);
    n.style.transform = `translateY(${(1 - Math.min(1, p)) * 24}px) scale(${lerp(from == null ? 0.6 : from, 1, p)})`;
  }
  const fadeTo = (n, t, a, d) => { n.style.opacity = ease(P(t, a, d || 0.3)); };
  function loadBar(B, t, a, d) {
    const p = P(t, a, d || 0.8);
    B.load.style.width = px(BR.BW * ease(p));
    B.load.style.opacity = p > 0 && p < 1 ? 1 : 1 - P(t, a + (d || 0.8), 0.2);
  }
  function spin(B, t, a, d) {
    const r = B.el.querySelector('.rl svg');
    r.style.transform = `rotate(${360 * ease(P(t, a, d || 0.7))}deg)`;
  }
  function rowRemove(rows, idx, t, a, hgt) {
    const p = ease(P(t, a, 0.45));
    rows[idx].el.style.opacity = 1 - p;
    rows[idx].el.style.transform = `translateX(${-60 * p}px)`;
    rows.forEach((r, j) => { if (j > idx) r.el.style.transform = `translateY(${-hgt * ease(P(t, a + 0.2, 0.4))}px)`; });
  }
  function menuShow(n, t, a, out) {
    const p = ease(P(t, a, 0.18));
    n.style.opacity = p * (out != null ? 1 - P(t, out, 0.15) : 1);
    n.style.transform = `translateY(${(1 - p) * -6}px)`;
    n.style.visibility = n.style.opacity > 0.01 ? 'visible' : 'hidden';
  }
  const hov = (node, on) => node.classList.toggle('hov', !!on);
  const recreado = (root) => {
    const n = el('recreado', 'Pantallas recreadas con fines ilustrativos', root);
    if (V) place(n, WX + 4, WY + REG.h + 150); else place(n, WX + 4, WY - 26);
    return n;
  };
  const urlOf = (dom, path) => `<b>${dom}</b><s>${path || ''}</s>`;

  // fondo animado global
  const bgfx = el('bgfx', '', stage);
  let seed = 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const blobs = Array.from({ length: 5 }, () => ({ x: rnd() * W, y: rnd() * H, r: 280 + rnd() * 260, ph: rnd() * 6.28, sp: 0.05 + rnd() * 0.05 }));
  const dots = Array.from({ length: 40 }, () => ({ x: rnd() * W, y: rnd() * H, r: 2 + rnd() * 3, vy: -6 - rnd() * 10, ph: rnd() * 6.28 }));
  bgfx.innerHTML = `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0"><defs><radialGradient id="bl"><stop offset="0" stop-color="#818cf8" stop-opacity=".22"/>
    <stop offset="1" stop-color="#818cf8" stop-opacity="0"/></radialGradient></defs><g class="b">${blobs.map(() => '<circle fill="url(#bl)"/>').join('')}</g>
    <g fill="#6366f1" class="d">${dots.map(() => '<circle/>').join('')}</g></svg>`;
  const blobEls = [...bgfx.querySelectorAll('.b circle')], dotEls = [...bgfx.querySelectorAll('.d circle')];
  function drawBg(t) {
    blobs.forEach((b, i) => { blobEls[i].setAttribute('cx', b.x + Math.sin(t * b.sp + b.ph) * 120); blobEls[i].setAttribute('cy', b.y + Math.cos(t * b.sp * 1.3 + b.ph) * 90); blobEls[i].setAttribute('r', b.r); });
    dots.forEach((d, i) => { dotEls[i].setAttribute('cx', d.x + Math.sin(t * 0.4 + d.ph) * 14); dotEls[i].setAttribute('cy', ((d.y + d.vy * t) % H + H) % H); dotEls[i].setAttribute('r', d.r);
      dotEls[i].style.opacity = 0.14 + 0.1 * Math.sin(t * 1.5 + d.ph); });
  }

  // posiciones medidas en el primer uso (tras cargar fuentes)
  function lazy(fn) { let v = null; return () => v || (v = fn()); }
  const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

  // ---------- escenas reutilizables ----------
  // demostracion: pagina rota -> atajo -> pagina arreglada
  function hookScene(root, T, ctx, keysAt, keysY, stayUntil) {
    const { cam, wrap, B } = stageWin(root, 'chrome', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
    const broken = BR.shopPage(B.page, true), fixed = BR.shopPage(B.page, false);
    const bad = chip(root, '<small>Ejemplo</small>La página se ve rota', '');
    bad.style.borderColor = '#ef4444';
    const good = chip(root, '<small>Recarga forzada</small>¡Página arreglada!', '');
    good.style.borderColor = '#22c55e';
    const cp = V ? { x: 60, y: WY - 120 } : { x: WX + REG.w - 380, y: WY + 70 };
    place(bad, cp.x, cp.y); place(good, cp.x, cp.y);
    const keys = keysEl(root, ['Ctrl', 'Shift', 'R']);
    placeKeys(keys, keysY);
    recreado(root);
    const hold = keysAt + 0.16 * 2 + 0.6;
    const stay = Math.max(hold, stayUntil);
    keyEvents(ctx, keysAt, 3);
    const tFix = hold - 0.1;
    ev(ctx, tFix + 0.9, 'pop');
    return {
      cam, B, update(t, extra) {
        const c = camApply(cam, camAt([{ t: 0, ...(V ? focus({ x: 700, y: 420 }, 1.3) : CAM0) }, { t: keysAt - 0.2, ...focus({ x: 700, y: 400 }, V ? 1.38 : 1.06), d: keysAt - 0.4 }], t));
        fixed.style.opacity = t > tFix + 0.75 ? 1 : 0;
        broken.style.opacity = 1 - (t > tFix + 0.75 ? 1 : 0);
        spin(B, t, tFix, 0.8); loadBar(B, t, tFix, 0.8);
        pop(bad, t, 0.9, tFix + 0.5);
        pop(good, t, tFix + 0.9, extra != null ? extra : T.dur - 0.3);
        drawKeys(keys, t, keysAt, hold, stay);
        return c;
      },
    };
  }

  // pagina de historial y borrado de una fila (Chrome / Brave / Edge / Opera)
  function deleteRowBeats(t, H2, rowIdx, tHover, tAct, tMenu, tPick, tRemove, useMenu) {
    const row = H2.rows[rowIdx];
    hov(row.el, t >= tHover && t < tRemove);
    const act = row.el.querySelector('.h-act');
    act.classList.toggle('act', t >= tAct && t < tRemove);
    if (useMenu) {
      const m = H2.rowMenu;
      m.style.top = px(H2.cardTop + 52 + rowIdx * 50 + 40);
      menuShow(m, t, tMenu, tRemove - 0.05);
      m.children[1].classList.toggle('hov', t >= tPick - 0.25 && t < tRemove);
    }
    rowRemove(H2.rows, rowIdx, t, tRemove, 50);
  }

  // =====================================================================
  //                           HORIZONTAL
  // =====================================================================
  if (!V) {
    const KY = 720; // altura de las teclas en pantalla

    // 0: gancho
    scene(0, function (root, T, ctx) {
      const hk = hookScene(root, T, ctx, T.E(0) + 0.4, KY, T.E(1) - 0.2);
      // mini historial con una entrada que se borra
      const mini = el('card2', `<div style="font:800 20px 'Inter';color:#4f46e5;margin-bottom:12px">Tu historial</div>${BR.HISTORY.slice(0, 3).map((r) => `
        <div class="mrow" style="display:flex;gap:10px;align-items:center;padding:8px 0;font:500 16px 'Inter'"><span class="fav" style="background:${r[3]};width:16px;height:16px"></span>${r[1]}</div>`).join('')}`, root, { padding: '22px 26px' });
      place(mini, WX + 40, WY + 90, 420);
      const mrows = [...mini.querySelectorAll('.mrow')];
      const a2 = T.S(2, 0);
      return function (t) {
        hk.update(t, a2 - 0.2);
        pop(mini, t, a2 + 0.1, T.dur - 0.3);
        const p = ease(P(t, a2 + 1.4, 0.4));
        mrows[1].style.opacity = 1 - p; mrows[1].style.transform = `translateX(${-40 * p}px)`;
        mrows[2].style.transform = `translateY(${-38 * ease(P(t, a2 + 1.6, 0.35))}px)`;
      };
    });

    // 1: que vas a aprender
    scene(1, function (root, T, ctx) {
      root.classList.add('dark-bg');
      const title = el('abs', 'Historial, caché y cookies', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 78px 'Inter'" });
      place(title, 0, 250);
      const sub = el('abs', 'GUÍA RÁPIDA · ATAJOS DE TECLADO', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#a5b4fc', font: "800 28px 'Inter'", letterSpacing: '.22em' });
      place(sub, 0, 360);
      const row = el('abs', '', root, { left: 0, width: W + 'px', display: 'flex', justifyContent: 'center', gap: '28px' });
      place(row, 0, 480);
      const items = ['⌨  Atajos de teclado', '🕘  Ver y borrar tu historial', '🧹  Caché y cookies'].map((txt) =>
        el('', txt, row, { padding: '18px 30px', borderRadius: '18px', background: 'rgba(255,255,255,.1)', border: '2px solid rgba(165,180,252,.45)', color: '#fff', font: "800 32px 'Inter'", whiteSpace: 'nowrap' }));
      const names = ['Chrome', 'Edge', 'Firefox', 'Brave', 'Opera'].map((n, i) => {
        const c = el('abs', n, root, { padding: '12px 28px', borderRadius: '999px', background: '#fff', color: '#312e81', font: "800 28px 'Inter'" });
        place(c, 430 + i * 220, 640);
        return c;
      });
      const at = [T.S(0, 0), T.S(0, 1), T.S(0, 2)];
      at.forEach((x) => ev(ctx, x, 'pop'));
      return function (t) {
        pop(title, t, 0.1, null, 0.85); pop(sub, t, 0.4);
        items.forEach((c, i) => pop(c, t, at[i]));
        names.forEach((c, i) => pop(c, t, at[2] + 2.0 + i * 0.25));
      };
    });

    // 2: que borrar segun el objetivo
    scene(2, function (root, T, ctx) {
      const head = el('abs', '¿Qué borrar según lo que quieres?', root, { left: 0, width: W + 'px', textAlign: 'center', font: "900 50px 'Inter'", color: '#1e1b4b' });
      place(head, 0, 140);
      const defs = [
        ['🕘', 'Historial', 'Privacidad', 'ok', 'No cierra sesiones', `${BR.HISTORY.slice(0, 3).map((r) => `<div class="mr"><span class="fav" style="background:${r[3]};width:14px;height:14px"></span>${r[1]}</div>`).join('')}`],
        ['🗂', 'Caché', 'Arreglar páginas', 'ok', 'No cierra sesiones', `<div class="mini-shop"><div class="ms-b">imagen.jpg ✕</div><div class="ms-g"></div></div>`],
        ['🍪', 'Cookies', 'Empezar de cero', 'warn', 'Cierra tus sesiones', `<div class="mini-login"><b>Iniciar sesión</b><div class="ml-f">correo@ejemplo.com</div><div class="ml-f">••••••••</div></div>`],
      ];
      const cards = defs.map((d, i) => {
        const c = el('card2', `<div style="display:flex;gap:16px;align-items:center"><div style="width:70px;height:70px;border-radius:18px;background:#eef2ff;display:flex;align-items:center;justify-content:center;font-size:38px">${d[0]}</div>
          <div><div style="font:900 34px 'Inter'">${d[1]}</div><div style="font:700 20px 'Inter';color:#6366f1">${d[2]}</div></div></div>
          <div style="margin:18px 0 16px"><span class="ptag ${d[3]}">${d[3] === 'ok' ? '✓' : '⚠'} ${d[4]}</span></div><div class="ex">${d[5]}</div>`, root, { padding: '28px' });
        place(c, 110 + i * 580, 260, 540, 540);
        return c;
      });
      const style = el('', '', root);
      style.innerHTML = `<style>.mr{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:#f6f7fb;margin-bottom:8px;font:500 17px 'Inter'}
        .mini-shop{position:relative;height:210px;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb}.ms-b{position:absolute;inset:0;font:15px 'Times New Roman';padding:12px;color:#555}
        .ms-g{position:absolute;inset:0;background:linear-gradient(120deg,#4f46e5,#7c3aed 55%,#ec4899)}
        .mini-login{border-radius:14px;border:1px solid #e5e7eb;padding:20px;font:500 16px 'Inter'}.mini-login b{font:800 20px 'Inter'}.ml-f{margin-top:12px;height:42px;border-radius:10px;border:1px solid #cbd5e1;display:flex;align-items:center;padding:0 12px;color:#64748b}</style>`;
      const shopG = cards[1].querySelector('.ms-g');
      const at = [T.S(1, 0), T.S(2, 0), T.S(3, 0)];
      at.forEach((x) => ev(ctx, x, 'pop'));
      return function (t) {
        pop(head, t, 0.2, null, 0.9);
        cards.forEach((c, i) => {
          pop(c, t, at[i] - 0.1, null, 0.85);
          const active = t >= at[i] && (i === 2 || t < at[i + 1]);
          if (t >= at[i] + 0.4) {
            c.style.transform += ` scale(${active ? 1.03 : 0.97})`;
            c.style.opacity = active ? 1 : 0.6;
          }
        });
        shopG.style.opacity = Math.floor((t - at[1]) / 1.2) % 2 === 1 && t > at[1] ? 1 : 0;
      };
    });

    // 3: los cinco atajos con su demostracion
    scene(3, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'chrome', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      BR.shopPage(B.page, false);
      const hist = BR.historyPage(B.page, 'chrome');
      const dlg = BR.clearDialog(B.page, 'chrome');
      const inc = BR.incognitoPage(B.page);
      ['hist', 'cookies', 'cache'].forEach((k) => dlg.setCheck(k, true));
      recreado(root);
      const a = [1, 2, 3, 4, 5].map((u) => T.S(u, 0) + 0.2);
      const defs = [[['F5'], 'Recarga normal', 'o Ctrl + R'], [['Ctrl', 'Shift', 'R'], 'Recarga forzada', 'o Ctrl + F5'], [['Ctrl', 'H'], 'Historial'],
        [['Ctrl', 'Shift', 'Supr'], 'Ventana de borrado'], [['Ctrl', 'Shift', 'N'], 'Ventana privada']];
      const keys = defs.map((d) => { const k = keysEl(root, d[0], d[1], d[2]); placeKeys(k, KY); return k; });
      const holds = a.map((x, i) => x + 0.16 * (defs[i][0].length - 1) + 1.1);
      defs.forEach((d, i) => keyEvents(ctx, a[i], d[0].length));
      const count = chip(root, '');
      place(count, WX + REG.w - 260, WY + 70);
      const ff1 = chip(root, '<small>En Firefox</small>Ctrl + Shift + H'); place(ff1, WX + 40, WY + 90);
      const ff2 = chip(root, '<small>En Firefox</small>Ctrl + Shift + P'); place(ff2, WX + 40, WY + 90);
      const tFF1 = T.S(3, 1), tFF2 = T.S(5, 1);
      [tFF1, tFF2].forEach((x) => ev(ctx, x, 'pop'));
      return function (t) {
        camApply(cam, CAM0);
        keys.forEach((k, i) => drawKeys(k, t, a[i], holds[i]));
        const idx = a.filter((x) => t >= x - 0.3).length;
        count.innerHTML = `<small>Atajo</small>${Math.max(1, idx)} de 5`;
        pop(count, t, 0.4, T.dur - 0.3);
        // 1: recarga normal
        spin(B, t, holds[0] - 0.6, 0.7);
        // 2: recarga forzada (barra completa)
        loadBar(B, t, holds[1] - 0.6, 1.1);
        if (t < a[1]) loadBar(B, t, holds[0] - 0.6, 0.6);
        // 3: historial
        hist.el.style.opacity = t >= holds[2] - 0.6 ? 1 : 0;
        B.setTab(t >= holds[4] - 0.6 ? 'Nueva pestaña de incógnito' : t >= holds[2] - 0.6 ? 'Historial' : 'Mi Tienda — Ofertas');
        B.setUrl(t >= holds[4] - 0.6 ? '' : t >= holds[2] - 0.6 ? urlOf('chrome://', 'history') : urlOf('mitienda.ejemplo.com', '/ofertas'));
        // 4: ventana de borrado
        const pd = backOut(P(t, holds[3] - 0.6, 0.4));
        dlg.el.style.opacity = t >= holds[3] - 0.6 && t < holds[4] - 0.6 ? 1 : 0;
        dlg.el.style.transform = `scale(${lerp(0.85, 1, Math.min(1, pd))})`;
        // 5: ventana privada (oscura)
        const dark = t >= holds[4] - 0.6;
        B.el.classList.toggle('dark', dark);
        inc.style.opacity = dark ? 1 : 0;
        pop(ff1, t, tFF1, a[3] - 0.4); pop(ff2, t, tFF2, T.dur - 0.3);
      };
    });

    // 4: la ventana de borrado, explicada una vez
    scene(4, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'chrome', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      BR.shopPage(B.page, false);
      const shade = el('abs', '', B.page, { inset: 0, background: 'rgba(0,0,0,.38)', zIndex: 17 });
      const dlg = BR.clearDialog(B.page, 'chrome');
      ['hist', 'cookies', 'cache'].forEach((k) => dlg.setCheck(k, true));
      const cur = pointer(wrap);
      const keys = keysEl(root, ['Ctrl', 'Shift', 'Supr']); placeKeys(keys, KY);
      recreado(root);
      const k0 = T.S(0, 0) + 0.5, hold = k0 + 0.32 + 1.0;
      keyEvents(ctx, k0, 3);
      const u1 = T.S(1, 0), u2 = T.S(2, 0), u3 = T.S(3, 0), u4 = T.S(4, 0), u5 = T.S(5, 0), u5b = T.S(5, 1);
      const recipes = [['Solo privacidad', '☑ Historial', 'No cierra sesiones', '#22c55e'], ['Página que falla', '☑ Caché', 'No cierra sesiones', '#22c55e'],
        ['Empezar de cero', '☑ Cookies', 'Cierra tus sesiones', '#f59e0b']].map((r) => {
        const c = chip(root, `<small>${r[0]}</small>${r[1]}<div style="font:700 15px 'Inter';color:${r[3]};margin-top:4px">${r[2]}</div>`);
        c.style.borderColor = r[3];
        place(c, WX + 30, WY + 120);
        return c;
      });
      const done = chip(root, '<small>Listo</small>✓ Datos borrados'); done.style.borderColor = '#22c55e'; place(done, W / 2 - 140, WY + 330);
      const G = lazy(() => {
        const r = (n) => BR.rel(n, B.el);
        const sel = r(dlg.el.querySelector('.dl-select'));
        const optEls = [...dlg.opts.children];
        return {
          sel: center(sel), selR: sel,
          opt: (i) => ({ x: sel.x + 120, y: sel.y + sel.h + 8 + 8 + i * 34 + 17 }),
          cb: (k) => center(r(dlg.checks[k].cb)), btn: center(r(dlg.el.querySelector('.b1'))), dlgC: center(r(dlg.el)), optCount: optEls.length,
        };
      });
      // tiempos de cada clic
      const tSel = u1 + 0.5, tAll = u1 + 3.2;
      const tUn = [u2 + 0.3, u2 + 0.75, u2 + 1.2];
      const tHist = u3 + 1.3, tHistOff = u4 + 0.2, tCache = u4 + 0.9, tCookie = u5 + 1.2, tBtn = u5b + 1.0;
      [tSel, tAll, ...tUn, tHist, tHistOff, tCache, tCookie, tBtn].forEach((x) => ev(ctx, x, 'click'));
      ev(ctx, tBtn + 0.5, 'chime');
      let keysCur = null;
      return function (t) {
        const g = G();
        if (!keysCur) {
          keysCur = [{ t: hold, x: 900, y: 720 }, { t: tSel, ...g.sel, d: 0.8, click: true }, { t: tAll, ...g.opt(4), d: 0.6, click: true },
            { t: tUn[0], ...g.cb('hist'), d: 0.5, click: true }, { t: tUn[1], ...g.cb('cookies'), d: 0.3, click: true }, { t: tUn[2], ...g.cb('cache'), d: 0.3, click: true },
            { t: tHist, ...g.cb('hist'), d: 0.6, click: true }, { t: tHistOff, ...g.cb('hist'), d: 0.3, click: true }, { t: tCache, ...g.cb('cache'), d: 0.5, click: true },
            { t: tCookie, ...g.cb('cookies'), d: 0.6, click: true }, { t: tBtn, ...g.btn, d: 0.8, click: true }];
        }
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: hold + 0.3, ...focus(g.dlgC, 1.3), d: 0.8 }, { t: tBtn + 0.6, ...CAM0, d: 0.6 }], t));
        drawKeys(keys, t, k0, hold);
        const pd = backOut(P(t, hold - 0.6, 0.4)), gone = P(t, tBtn + 0.25, 0.25);
        dlg.el.style.opacity = (t >= hold - 0.6 ? 1 : 0) * (1 - gone);
        dlg.el.style.transform = `scale(${lerp(0.85, 1, Math.min(1, pd))})`;
        shade.style.opacity = dlg.el.style.opacity;
        // periodo
        dlg.el.querySelector('.dl-select').classList.toggle('act', t >= tSel && t < tAll + 0.1);
        dlg.opts.style.top = px(g.selR.y - dlg.Y + g.selR.h + 4);
        menuShow(dlg.opts, t, tSel + 0.05, tAll + 0.05);
        const hi = t < tAll - 1.6 ? 0 : t < tAll - 0.8 ? 1 : 4;
        [...dlg.opts.children].forEach((o, i) => o.classList.toggle('hov', t > tSel + 0.4 && i === hi));
        dlg.setRange(t >= tAll ? 'Desde siempre' : 'Últimas 24 horas');
        // casillas
        const on = (k) => {
          const clicks = { hist: [tUn[0], tHist, tHistOff], cookies: [tUn[1], tCookie], cache: [tUn[2], tCache] }[k];
          return clicks.filter((x) => t >= x).length % 2 === 0;
        };
        ['hist', 'cookies', 'cache'].forEach((k) => dlg.setCheck(k, on(k)));
        dlg.el.querySelector('.b1').classList.toggle('press', t >= tBtn && t < tBtn + 0.2);
        pop(recipes[0], t, tHist + 0.2, tHistOff); pop(recipes[1], t, tCache + 0.2, tCookie - 0.1); pop(recipes[2], t, tCookie + 0.2, tBtn);
        pop(done, t, tBtn + 0.5, T.dur - 0.3);
        drawPtr(cur, keysCur, t, c, tBtn + 0.4);
      };
    });

    // cartel inferior con los atajos de cada navegador
    function shortcutBar(root, text) {
      const n = chip(root, `<small>Atajos</small>${text}`);
      place(n, WX + REG.w - 470, WY + REG.h - 110);
      return n;
    }

    // 5: Chrome
    scene(5, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'chrome', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      const shop = BR.shopPage(B.page, false);
      const H2 = BR.historyPage(B.page, 'chrome');
      const menu = BR.mainMenu(B.el, 'chrome');
      const cur = pointer(wrap);
      const bar = shortcutBar(root, 'Ctrl + H · Ctrl + Shift + Supr');
      recreado(root);
      const u0 = T.S(0, 0), u1 = T.S(1, 0), u1b = T.S(1, 1);
      const tMenu = u0 + 1.4, tHistItem = u0 + 2.6, tSub = u0 + 3.6;
      const row = H2.rows[2];
      const tHover = u1 + 0.6, tAct = u1b + 0.2, tPick = u1b + 1.6, tRemove = tPick + 0.15;
      [tMenu, tSub, tAct, tPick].forEach((x) => ev(ctx, x, 'click'));
      const keys = [{ t: 0.6, x: 900, y: 500 }, { t: tMenu, ...B.menuBtn, d: 0.8, click: true }, { t: tHistItem, ...menu.pos.Historial, d: 0.7 },
        { t: tSub, ...menu.subPos.Historial, d: 0.6, click: true }, { t: tHover, x: row.x + 300, y: row.y, d: 0.8 },
        { t: tAct, x: row.act.x + 0, y: TOP2(row.act.y), d: 0.6, click: true }, { t: tPick, x: row.act.x - 120, y: TOP2(row.act.y) + 40 + 36 + 17 - 25 + 8, d: 0.5, click: true }];
      return function (t) {
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: tMenu + 0.2, ...focus({ x: 1150, y: 280 }, 1.35), d: 0.8 }, { t: tSub + 0.6, ...CAM0, d: 0.6 },
          { t: tAct + 0.1, ...focus({ x: row.act.x - 150, y: TOP2(row.act.y) + 30 }, 1.35), d: 0.8 }], t));
        B.el.querySelector('.menu').classList.toggle('act', t >= tMenu && t < tSub);
        menuShow(menu.el, t, tMenu + 0.05, tSub + 0.1);
        menu.el.children[5].classList.toggle('hov', t >= tHistItem - 0.2 && t < tSub);
        menuShow(menu.sub, t, tHistItem, tSub + 0.1);
        menu.sub.children[0].classList.toggle('hov', t >= tSub - 0.3 && t < tSub + 0.1);
        const onHist = t >= tSub + 0.15;
        H2.el.style.opacity = onHist ? 1 : 0;
        shop.style.opacity = onHist ? 0 : 1;
        B.setTab(onHist ? 'Historial' : 'Mi Tienda — Ofertas');
        B.setUrl(onHist ? urlOf('chrome://', 'history') : urlOf('mitienda.ejemplo.com', '/ofertas'));
        deleteRowBeats(t, H2, 2, tHover, tAct, tAct + 0.05, tPick, tRemove, true);
        pop(bar, t, 0.8, T.dur - 0.3);
        drawPtr(cur, keys, t, c);
      };
    });
    function TOP2(y) { return y + BR.TOP; }

    // 6: Edge
    scene(6, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'edge', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      const shop = BR.shopPage(B.page, false);
      const H2 = BR.historyPage(B.page, 'edge');
      const fly = BR.edgeFlyout(B.el);
      const cur = pointer(wrap);
      const keys = keysEl(root, ['Ctrl', 'H']); placeKeys(keys, KY);
      const bar = shortcutBar(root, 'Ctrl + H · Ctrl + Shift + Supr');
      recreado(root);
      const u0 = T.S(0, 0), u1 = T.S(1, 0), u2 = T.S(2, 0);
      const k0 = u0 + 0.8, hold = k0 + 0.16 + 0.9;
      keyEvents(ctx, k0, 2);
      const tDots = u1 + 1.6, tOpen = u1 + 3.4, tHover = u2 + 0.8, tX = u2 + 2.4;
      [tDots, tOpen, tX].forEach((x) => ev(ctx, x, 'click'));
      const row = H2.rows[2];
      const ptr = [{ t: hold, x: 900, y: 500 }, { t: tDots, ...fly.dots, d: 0.9, click: true }, { t: tOpen, ...fly.openPage, d: 0.6, click: true },
        { t: tHover, x: row.x + 300, y: row.y, d: 0.8 }, { t: tX, x: row.act.x, y: TOP2(row.act.y), d: 0.8, click: true }];
      return function (t) {
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: hold, ...focus({ x: 1180, y: 330 }, 1.3), d: 0.8 }, { t: tOpen + 0.5, ...CAM0, d: 0.6 },
          { t: tX - 0.4, ...focus({ x: row.act.x - 200, y: TOP2(row.act.y) }, 1.3), d: 0.8 }], t));
        drawKeys(keys, t, k0, hold);
        menuShow(fly.el, t, hold - 0.6, tOpen + 0.1);
        fly.el.querySelector('.dots').classList.toggle('act', t >= tDots && t < tOpen);
        menuShow(fly.menu, t, tDots + 0.05, tOpen + 0.1);
        fly.menu.children[0].classList.toggle('hov', t >= tOpen - 0.3 && t < tOpen + 0.1);
        const onHist = t >= tOpen + 0.15;
        H2.el.style.opacity = onHist ? 1 : 0; shop.style.opacity = onHist ? 0 : 1;
        B.setTab(onHist ? 'Historial' : 'Mi Tienda — Ofertas');
        B.setUrl(onHist ? urlOf('edge://', 'history/all') : urlOf('mitienda.ejemplo.com', '/ofertas'));
        deleteRowBeats(t, H2, 2, tHover, tX, 0, 0, tX + 0.15, false);
        pop(bar, t, 0.8, T.dur - 0.3);
        drawPtr(cur, ptr, t, c);
      };
    });

    // 7: Firefox
    scene(7, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'firefox', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      BR.shopPage(B.page, false);
      const lib = BR.firefoxLibrary(B.el);
      const cur = pointer(wrap);
      const keys = keysEl(root, ['Ctrl', 'Shift', 'H']); placeKeys(keys, KY);
      const bar = shortcutBar(root, 'Ctrl + Shift + H · Ctrl + Shift + Supr');
      recreado(root);
      const u0 = T.S(0, 0), u1 = T.S(1, 0);
      const k0 = u0 + 1.4, hold = k0 + 0.32 + 0.9;
      keyEvents(ctx, k0, 3);
      const row = lib.rows[2];
      const tRight = u1 + 1.6, tPick = u1 + 3.4;
      [tRight, tPick].forEach((x) => ev(ctx, x, 'click'));
      const ctxPos = { x: row.x + 10, y: row.y + 6 };
      lib.ctx.style.left = px(ctxPos.x); lib.ctx.style.top = px(ctxPos.y);
      const pickY = ctxPos.y + 8 + 4 * 34 + 9 + 17;
      const ptr = [{ t: hold, x: 900, y: 600 }, { t: tRight, ...row, d: 0.9, click: true }, { t: tPick, x: ctxPos.x + 90, y: pickY, d: 0.6, click: true }];
      return function (t) {
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: tRight, ...focus({ x: 700, y: 330 }, 1.25), d: 0.9 }], t));
        drawKeys(keys, t, k0, hold);
        const pl = backOut(P(t, hold - 0.6, 0.4));
        lib.el.style.opacity = t >= hold - 0.6 ? 1 : 0;
        lib.el.style.transform = `scale(${lerp(0.9, 1, Math.min(1, pl))})`;
        lib.rows.forEach((r, i) => hov(r.el, i === 2 && t >= tRight - 0.1 && t < tPick + 0.15));
        menuShow(lib.ctx, t, tRight + 0.05, tPick + 0.1);
        lib.ctx.children[5].classList.toggle('hov', t >= tPick - 0.3 && t < tPick + 0.1);
        rowRemove(lib.rows, 2, t, tPick + 0.15, 30);
        pop(bar, t, 0.8, T.dur - 0.3);
        drawPtr(cur, ptr, t, c);
      };
    });

    // 8: Brave
    scene(8, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'brave', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      const shop = BR.shopPage(B.page, false);
      const H2 = BR.historyPage(B.page, 'brave');
      const menu = BR.mainMenu(B.el, 'brave');
      const cur = pointer(wrap);
      const bar = shortcutBar(root, 'Ctrl + H · Ctrl + Shift + Supr');
      recreado(root);
      const u0 = T.S(0, 0), u0b = T.S(0, 1), u1 = T.S(1, 0);
      const tMenu = u0 + 1.0, tHistItem = u0b + 0.2, tSub = u0b + 1.1;
      const row = H2.rows[2];
      const tHover = tSub + 0.9, tAct = u1 + 0.6, tPick = u1 + 2.0;
      [tMenu, tSub, tAct, tPick].forEach((x) => ev(ctx, x, 'click'));
      const ptr = [{ t: 0.5, x: 900, y: 500 }, { t: tMenu, ...B.menuBtn, d: 0.8, click: true }, { t: tHistItem, ...menu.pos.Historial, d: 0.6 },
        { t: tSub, ...menu.subPos.Historial, d: 0.5, click: true }, { t: tHover, x: row.x + 300, y: row.y, d: 0.6 },
        { t: tAct, x: row.act.x, y: TOP2(row.act.y), d: 0.5, click: true }, { t: tPick, x: row.act.x - 120, y: TOP2(row.act.y) + 40 + 36 + 17 - 25 + 8, d: 0.5, click: true }];
      return function (t) {
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: tMenu + 0.2, ...focus({ x: 1150, y: 280 }, 1.3), d: 0.7 }, { t: tSub + 0.5, ...CAM0, d: 0.5 },
          { t: tAct + 0.1, ...focus({ x: row.act.x - 150, y: TOP2(row.act.y) + 30 }, 1.3), d: 0.7 }], t));
        B.el.querySelector('.menu').classList.toggle('act', t >= tMenu && t < tSub);
        menuShow(menu.el, t, tMenu + 0.05, tSub + 0.1);
        menu.el.children[5].classList.toggle('hov', t >= tHistItem - 0.2 && t < tSub);
        menuShow(menu.sub, t, tHistItem, tSub + 0.1);
        menu.sub.children[0].classList.toggle('hov', t >= tSub - 0.3 && t < tSub + 0.1);
        const onHist = t >= tSub + 0.15;
        H2.el.style.opacity = onHist ? 1 : 0; shop.style.opacity = onHist ? 0 : 1;
        B.setTab(onHist ? 'Historial' : 'Mi Tienda — Ofertas');
        B.setUrl(onHist ? urlOf('brave://', 'history') : urlOf('mitienda.ejemplo.com', '/ofertas'));
        deleteRowBeats(t, H2, 2, tHover, tAct, tAct + 0.05, tPick, tPick + 0.15, true);
        pop(bar, t, 0.8, T.dur - 0.3);
        drawPtr(cur, ptr, t, c);
      };
    });

    // 9: Opera
    scene(9, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'opera', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      const shop = BR.shopPage(B.page, false);
      const H2 = BR.historyPage(B.page, 'opera');
      const cur = pointer(wrap);
      const bar = shortcutBar(root, 'Ctrl + H · Ctrl + Shift + Supr');
      recreado(root);
      const u0 = T.S(0, 0), u1 = T.S(1, 0);
      const tClock = u0 + 3.0, row = H2.rows[2];
      const rowX = row.act.x + B.side, rowY = TOP2(row.act.y);
      const tHover = tClock + 1.0, tX = u1 + 1.0;
      [tClock, tX].forEach((x) => ev(ctx, x, 'click'));
      const ptr = [{ t: 0.5, x: 700, y: 500 }, { t: tClock, ...B.historyIcon, d: 1.0, click: true }, { t: tHover, x: row.x + B.side + 300, y: row.y, d: 0.7 },
        { t: tX, x: rowX, y: rowY, d: 0.7, click: true }];
      return function (t) {
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: tClock - 0.2, ...focus({ x: 200, y: 260 }, 1.3), d: 0.9 }, { t: tClock + 0.6, ...CAM0, d: 0.5 },
          { t: tX - 0.3, ...focus({ x: rowX - 200, y: rowY }, 1.3), d: 0.7 }], t));
        B.sidebar.querySelector('.hist').classList.toggle('act', t >= tClock);
        const onHist = t >= tClock + 0.15;
        H2.el.style.opacity = onHist ? 1 : 0; shop.style.opacity = onHist ? 0 : 1;
        B.setTab(onHist ? 'Historial' : 'Mi Tienda — Ofertas');
        B.setUrl(onHist ? urlOf('opera://', 'history') : urlOf('mitienda.ejemplo.com', '/ofertas'));
        deleteRowBeats(t, H2, 2, tHover, tX, 0, 0, tX + 0.15, false);
        pop(bar, t, 0.8, T.dur - 0.3);
        drawPtr(cur, ptr, t, c);
      };
    });

    // 10: advertencia y orden de solucion
    scene(10, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'brave', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      BR.shopPage(B.page, false);
      const shade = el('abs', '', B.page, { inset: 0, background: 'rgba(0,0,0,.38)', zIndex: 17 });
      const dlg = BR.clearDialog(B.page, 'adv');
      dlg.accent('#fb542b');
      ['hist', 'cookies', 'cache', 'pass', 'autofill'].forEach((k) => dlg.setCheck(k, true));
      const cur = pointer(wrap);
      const rings = [el('ring-red', '', wrap), el('ring-red', '', wrap)];
      const no = chip(root, '<small>Déjalas sin marcar</small>✕ Contraseñas · Autocompletar'); no.style.borderColor = '#ef4444'; place(no, WX + 30, WY + 110);
      recreado(root);
      const u0 = T.S(0, 0), u1 = T.S(1, 0), u2 = T.S(2, 0);
      const tTab = u0 + 2.2, tP = u1 + 0.9, tA = u1 + 1.6;
      [tTab, tP, tA].forEach((x) => ev(ctx, x, 'click'));
      // escalera: orden de solucion
      const steps = [['1', 'Recarga forzada', 'Ctrl + Shift + R', '#22c55e'], ['2', 'Solo la caché', 'Ventana de borrado', '#4f46e5'], ['3', 'Cookies', 'Último recurso: cierra sesiones', '#f59e0b']]
        .map((s, i) => {
          const c = el('card2', `<div style="display:flex;gap:18px;align-items:center"><div style="width:64px;height:64px;border-radius:50%;background:${s[3]};color:#fff;display:flex;align-items:center;justify-content:center;font:900 32px 'Inter'">${s[0]}</div>
          <div><div style="font:900 32px 'Inter'">${s[1]}</div><div style="font:600 20px 'Inter';color:#555">${s[2]}</div></div></div>`, root, { padding: '24px 30px', zIndex: 42 });
          place(c, 380 + i * 300, 640 - i * 150, 620);
          return c;
        });
      const stairsTitle = el('abs', 'Si una página falla, en este orden:', root, { left: 0, width: W + 'px', textAlign: 'center', font: "900 44px 'Inter'", color: '#1e1b4b', zIndex: 42 });
      place(stairsTitle, 0, 140);
      const veil = el('abs', '', root, { left: 0, top: 0, width: W + 'px', height: H + 'px', background: 'rgba(244,245,251,.94)', zIndex: 41 });
      const sAt = [T.S(2, 1), T.S(2, 1) + 1.6, T.S(2, 2)];
      sAt.forEach((x) => ev(ctx, x, 'pop'));
      const G = lazy(() => {
        const r = (n) => BR.rel(n, B.el);
        return { tab: center(r(dlg.tabs.children[1])), pass: r(dlg.checks.pass.row), auto: r(dlg.checks.autofill.row), dlgC: center(r(dlg.el)) };
      });
      let ptr = null;
      return function (t) {
        const g0 = G();
        dlg.showAdvanced(t >= tTab);
        const g = { ...g0, pass: BR.rel(dlg.checks.pass.row, B.el), auto: BR.rel(dlg.checks.autofill.row, B.el), pcb: center(BR.rel(dlg.checks.pass.cb, B.el)), acb: center(BR.rel(dlg.checks.autofill.cb, B.el)) };
        if (!ptr && t >= tTab) ptr = [{ t: 0.5, x: 900, y: 600 }, { t: tTab, ...g.tab, d: 0.9, click: true }, { t: tP, ...g.pcb, d: 0.7, click: true }, { t: tA, ...g.acb, d: 0.5, click: true }];
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: tTab + 0.4, ...focus(g0.dlgC, 1.22), d: 0.8 }], t));
        const pd = backOut(P(t, 0.4, 0.4));
        dlg.el.style.opacity = P(t, 0.3, 0.1); shade.style.opacity = dlg.el.style.opacity;
        dlg.el.style.transform = `scale(${lerp(0.85, 1, Math.min(1, pd))})`;
        dlg.setCheck('pass', t < tP); dlg.setCheck('autofill', t < tA);
        [g.pass, g.auto].forEach((r, i) => {
          place(rings[i], r.x - 6, r.y - 4, r.w + 12, r.h + 8);
          const p = backOut(P(t, u1 + 0.2 + i * 0.15, 0.4));
          rings[i].style.opacity = t >= tTab + 0.2 ? P(t, u1 + 0.2, 0.15) * (1 - P(t, u2 - 0.3, 0.3)) : 0;
          rings[i].style.transform = `scale(${lerp(1.2, 1, Math.min(1, p))})`;
        });
        pop(no, t, u1 + 0.4, u2 - 0.3);
        if (ptr) drawPtr(cur, ptr, t, c); else cur.style.opacity = 0;
        const sv = ease(P(t, u2 - 0.2, 0.5));
        veil.style.opacity = sv;
        pop(stairsTitle, t, u2, null, 0.9);
        steps.forEach((s, i) => pop(s, t, sAt[i], null, 0.8));
        [stairsTitle, ...steps].forEach((n) => { if (sv === 0) n.style.opacity = 0; });
      };
    });

    // 11: cierre con resumen
    scene(11, function (root, T, ctx) {
      root.classList.add('dark-bg');
      const title = el('abs', 'Resumen de atajos', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 56px 'Inter'" });
      place(title, 0, 120);
      const rows = [[['F5'], 'Recarga normal'], [['Ctrl', 'Shift', 'R'], 'Recarga forzada'], [['Ctrl', 'H'], 'Historial (Firefox: Ctrl + Shift + H)'],
        [['Ctrl', 'Shift', 'Supr'], 'Ventana de borrado'], [['Ctrl', 'Shift', 'N'], 'Ventana privada (Firefox: Ctrl + Shift + P)']].map((r, i) => {
        const n = el('abs', `<div style="display:flex;gap:10px;align-items:center;width:420px;justify-content:flex-end">${r[0].map((k) => `<span style="min-width:60px;height:56px;padding:0 14px;border-radius:12px;background:#fff;color:#1e1b4b;border-bottom:6px solid #a5b4fc;display:inline-flex;align-items:center;justify-content:center;font:800 24px 'Inter'">${k}</span>`).join('<b style="color:#a5b4fc;font-size:26px">+</b>')}</div>
          <div style="font:700 30px 'Inter';color:#fff">${r[1]}</div>`, root, { display: 'flex', gap: '34px', alignItems: 'center' });
        place(n, 300, 230 + i * 92);
        return n;
      });
      const mac = el('abs', 'En Mac: recarga forzada ⌘ + Shift + R · borrado ⌘ + Shift + ⌫ (Delete) · historial ⌘ + Y (Chrome) / ⌘ + Shift + H (Firefox)', root,
        { left: 0, width: W + 'px', textAlign: 'center', color: '#a5b4fc', font: "600 22px 'Inter'" });
      place(mac, 0, 720);
      const save = el('abs', '💾 Guarda este video para tenerlo a mano', root, { padding: '16px 34px', borderRadius: '999px', background: 'linear-gradient(135deg,#14b8a6,#4f46e5)', color: '#fff', font: "800 30px 'Inter'" });
      place(save, W / 2 - 330, 790);
      rows.forEach((_, i) => ev(ctx, 0.6 + i * 0.4, 'pop'));
      ev(ctx, T.S(1, 0), 'chime');
      return function (t) {
        pop(title, t, 0.1, null, 0.85);
        rows.forEach((r, i) => pop(r, t, 0.6 + i * 0.4, null, 0.9));
        pop(mac, t, 2.8, null, 0.95);
        pop(save, t, T.S(1, 0));
      };
    });
  }

  // =====================================================================
  //                           VERTICAL (corta)
  // =====================================================================
  if (V) {
    const KY = 380;
    scene(0, function (root, T, ctx) {
      const hk = hookScene(root, T, ctx, T.S(0, 0) + 1.6, KY, T.E(0) - 0.2);
      return function (t) { hk.update(t); };
    });

    scene(1, function (root, T, ctx) {
      const defs = [['🕘', 'Historial', 'Privacidad', 'ok', 'No cierra sesiones'], ['🗂', 'Caché', 'Arregla páginas que se ven mal', 'ok', 'No cierra sesiones'],
        ['🍪', 'Cookies', 'Empezar de cero', 'warn', 'Cierra tus sesiones']];
      const cards = defs.map((d, i) => {
        const c = el('card2', `<div style="display:flex;gap:22px;align-items:center"><div style="width:96px;height:96px;border-radius:24px;background:#eef2ff;display:flex;align-items:center;justify-content:center;font-size:52px">${d[0]}</div>
          <div><div style="font:900 46px 'Inter'">${d[1]}</div><div style="font:700 26px 'Inter';color:#6366f1">${d[2]}</div><div style="margin-top:12px"><span class="ptag ${d[3]}" style="font-size:22px">${d[3] === 'ok' ? '✓' : '⚠'} ${d[4]}</span></div></div></div>`, root, { padding: '34px' });
        place(c, 60, 330 + i * 360, 960, 320);
        return c;
      });
      const at = [T.S(0, 0), T.S(1, 0), T.S(2, 0)];
      at.forEach((x) => ev(ctx, x, 'pop'));
      return function (t) { cards.forEach((c, i) => pop(c, t, at[i] - 0.1, null, 0.85)); };
    });

    scene(2, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'chrome', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      BR.shopPage(B.page, false);
      const hist = BR.historyPage(B.page, 'chrome');
      const dlg = BR.clearDialog(B.page, 'chrome');
      ['hist', 'cookies', 'cache'].forEach((k) => dlg.setCheck(k, true));
      const inc = BR.incognitoPage(B.page);
      recreado(root);
      const a = [1, 2, 3].map((u) => T.S(u, 0) + 0.1);
      const defs = [[['Ctrl', 'H'], 'Historial'], [['Ctrl', 'Shift', 'Supr'], 'Ventana de borrado'], [['Ctrl', 'Shift', 'N'], 'Ventana privada']];
      const keys = defs.map((d) => { const k = keysEl(root, d[0], d[1]); placeKeys(k, KY); return k; });
      const holds = a.map((x, i) => x + 0.16 * (defs[i][0].length - 1) + 1.0);
      defs.forEach((d, i) => keyEvents(ctx, a[i], d[0].length));
      return function (t) {
        camApply(cam, focus({ x: 700, y: 430 }, 1.3));
        keys.forEach((k, i) => drawKeys(k, t, a[i], holds[i]));
        hist.el.style.opacity = t >= holds[0] - 0.5 ? 1 : 0;
        dlg.el.style.opacity = t >= holds[1] - 0.5 && t < holds[2] - 0.5 ? 1 : 0;
        const dark = t >= holds[2] - 0.5;
        B.el.classList.toggle('dark', dark); inc.style.opacity = dark ? 1 : 0;
        B.setTab(dark ? 'Nueva pestaña de incógnito' : t >= holds[0] - 0.5 ? 'Historial' : 'Mi Tienda — Ofertas');
        B.setUrl(dark ? '' : t >= holds[0] - 0.5 ? urlOf('chrome://', 'history') : urlOf('mitienda.ejemplo.com', '/ofertas'));
      };
    });

    scene(3, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'brave', { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' });
      BR.shopPage(B.page, false);
      el('abs', '', B.page, { inset: 0, background: 'rgba(0,0,0,.38)', zIndex: 17 });
      const dlg = BR.clearDialog(B.page, 'adv');
      dlg.accent('#fb542b');
      ['hist', 'cookies', 'cache', 'pass', 'autofill'].forEach((k) => dlg.setCheck(k, true));
      const cur = pointer(wrap);
      const rings = [el('ring-red', '', wrap), el('ring-red', '', wrap)];
      const ok = chip(root, '<small>Solo privacidad</small>☑ Historial'); ok.style.borderColor = '#22c55e'; place(ok, 60, WY - 130);
      const no = chip(root, '<small>Déjalas sin marcar</small>✕ Contraseñas · Autocompletar'); no.style.borderColor = '#ef4444'; place(no, 60, WY - 130);
      recreado(root);
      const u0 = T.S(0, 0), u0b = T.S(0, 1), u1 = T.S(1, 0);
      const tSel = u0 + 0.9, tAll = u0 + 2.1, tC = u0b + 0.5, tK = u0b + 1.0, tTab = u1 - 0.1, tP = u1 + 0.8, tA = u1 + 1.3;
      [tSel, tAll, tC, tK, tTab, tP, tA].forEach((x) => ev(ctx, x, 'click'));
      let ptr = null;
      return function (t) {
        dlg.showAdvanced(t >= tTab);
        const r = (n) => BR.rel(n, B.el);
        const g = { sel: center(r(dlg.el.querySelector('.dl-select'))), selR: r(dlg.el.querySelector('.dl-select')), ck: center(r(dlg.checks.cookies.cb)), ca: center(r(dlg.checks.cache.cb)),
          tab: center(r(dlg.tabs.children[1])), dlgC: center(r(dlg.el)) };
        if (!ptr) ptr = [{ t: 0.4, x: 900, y: 600 }, { t: tSel, ...g.sel, d: 0.6, click: true }, { t: tAll, x: g.sel.x, y: g.selR.y + g.selR.h + 12 + 4 * 34 + 17, d: 0.5, click: true },
          { t: tC, ...g.ck, d: 0.5, click: true }, { t: tK, ...g.ca, d: 0.3, click: true }, { t: tTab, ...g.tab, d: 0.6, click: true }];
        if (ptr.length === 6 && t >= tTab + 0.05) {
          ptr.push({ t: tP, ...center(r(dlg.checks.pass.cb)), d: 0.5, click: true }, { t: tA, ...center(r(dlg.checks.autofill.cb)), d: 0.4, click: true });
        }
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: 0.8, ...focus(g.dlgC, 1.38), d: 0.6 }], t));
        dlg.el.style.opacity = P(t, 0.2, 0.1);
        dlg.opts.style.top = px(g.selR.y - dlg.Y + g.selR.h + 4);
        menuShow(dlg.opts, t, tSel + 0.05, tAll + 0.05);
        [...dlg.opts.children].forEach((o, i) => o.classList.toggle('hov', t > tAll - 0.4 && i === 4));
        dlg.setRange(t >= tAll ? 'Desde siempre' : 'Últimas 24 horas');
        dlg.setCheck('cookies', t < tC); dlg.setCheck('cache', t < tK);
        dlg.setCheck('pass', t < tP); dlg.setCheck('autofill', t < tA);
        if (t >= tTab) {
          [dlg.checks.pass.row, dlg.checks.autofill.row].forEach((row, i) => {
            const rr = r(row); place(rings[i], rr.x - 6, rr.y - 4, rr.w + 12, rr.h + 8);
            rings[i].style.opacity = P(t, tTab + 0.3, 0.15);
          });
        } else rings.forEach((x) => (x.style.opacity = 0));
        pop(ok, t, tK + 0.2, tTab - 0.1); pop(no, t, tTab + 0.3, T.dur - 0.3);
        drawPtr(cur, ptr, t, c);
      };
    });

    scene(4, function (root, T, ctx) {
      const { cam, wrap, B } = stageWin(root, 'chrome', { tabTitle: 'Historial', url: urlOf('chrome://', 'history'), favColor: '#7c3aed' });
      const H2 = BR.historyPage(B.page, 'chrome');
      const cur = pointer(wrap);
      const keys = keysEl(root, ['Ctrl', 'H'], 'Abre tu historial'); placeKeys(keys, KY);
      recreado(root);
      const u0 = T.S(0, 0), u0b = T.S(0, 1);
      const k0 = u0 + 0.3, hold = k0 + 0.16 + 0.9;
      keyEvents(ctx, k0, 2);
      const row = H2.rows[2];
      const tHover = u0b + 0.1, tAct = u0b + 1.1, tPick = u0b + 2.2;
      [tAct, tPick].forEach((x) => ev(ctx, x, 'click'));
      const ptr = [{ t: 0.5, x: 900, y: 600 }, { t: tHover, x: row.x + 300, y: row.y, d: 0.6 }, { t: tAct, x: row.act.x, y: TOP2(row.act.y), d: 0.6, click: true },
        { t: tPick, x: row.act.x - 120, y: TOP2(row.act.y) + 40 + 36 + 17 - 25 + 8, d: 0.5, click: true }];
      function TOP2(y) { return y + BR.TOP; }
      return function (t) {
        const c = camApply(cam, camAt([{ t: 0, ...CAM0 }, { t: tHover, ...focus({ x: row.act.x - 330, y: TOP2(row.act.y) + 20 }, 1.45), d: 0.8 }], t));
        drawKeys(keys, t, k0, hold);
        deleteRowBeats(t, H2, 2, tHover, tAct, tAct + 0.05, tPick, tPick + 0.15, true);
        drawPtr(cur, ptr, t, c);
      };
    });

    scene(5, function (root, T, ctx) {
      root.classList.add('dark-bg');
      const names = ['Chrome', 'Edge', 'Firefox', 'Brave', 'Opera'].map((n, i) => {
        const c = el('abs', n, root, { padding: '16px 34px', borderRadius: '999px', background: '#fff', color: '#312e81', font: "800 40px 'Inter'" });
        place(c, i % 2 === 0 ? 140 : 560, 420 + Math.floor(i / 2) * 120);
        if (i === 4) place(c, 350, 660);
        return c;
      });
      const title = el('abs', 'Funciona en los<br>5 navegadores', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 66px/1.1 'Inter'" });
      place(title, 0, 220);
      const keysSum = el('abs', 'Ctrl + Shift + R · Ctrl + H<br>Ctrl + Shift + Supr · Ctrl + Shift + N', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#c7d2fe', font: "800 34px/1.5 'Inter'" });
      place(keysSum, 0, 850);
      const save = el('abs', '💾 Guarda este video', root, { padding: '20px 40px', borderRadius: '999px', background: 'linear-gradient(135deg,#14b8a6,#4f46e5)', color: '#fff', font: "900 44px 'Inter'" });
      place(save, W / 2 - 250, 1040);
      names.forEach((_, i) => ev(ctx, 0.3 + i * 0.25, 'pop'));
      ev(ctx, T.S(1, 0), 'chime');
      return function (t) {
        pop(title, t, 0.1, null, 0.85);
        names.forEach((c, i) => pop(c, t, 0.3 + i * 0.25));
        pop(keysSum, t, 1.8, null, 0.9);
        pop(save, t, T.S(1, 0));
      };
    });
  }

  // ---------- capa global ----------
  const STEPS_H = { 2: 'QUÉ BORRAR', 3: 'ATAJOS', 4: 'VENTANA DE BORRADO', 5: 'CHROME', 6: 'EDGE', 7: 'FIREFOX', 8: 'BRAVE', 9: 'OPERA', 10: 'CUIDADO' };
  const STEPS_V = { 1: 'QUÉ BORRAR', 2: 'ATAJOS', 3: 'VENTANA DE BORRADO', 4: 'UNA SOLA PÁGINA' };
  const STEPS = V ? STEPS_V : STEPS_H;
  const stepIds = Object.keys(STEPS).map(Number);
  const strip = el('', '', stage, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: (V ? 200 : 104) + 'px', zIndex: 39,
    background: 'linear-gradient(rgba(244,245,251,.98) 80%, rgba(244,245,251,0))' });
  const brand = el('brandbar', `<div class="em">${BR.SVG.clock}</div>GUÍA RÁPIDA · NAVEGADORES`, stage);
  if (V) { place(brand, 0, 56); brand.style.width = W + 'px'; brand.style.justifyContent = 'center'; } else place(brand, 40, 40);
  const prog = el('progress', '', stage);
  const PX0 = V ? 160 : 760, PX1 = V ? 920 : 1840, PY = V ? 150 : 62;
  place(prog, 0, 0, W, 1);
  const pl = el('line', '', prog); place(pl, PX0, PY - 2, PX1 - PX0);
  const pf = el('fill', '', prog); place(pf, PX0, PY - 2, 0);
  const pdots = stepIds.map((id, i) => { const d = el('dot', String(i + 1), prog); place(d, PX0 + (PX1 - PX0) * i / (stepIds.length - 1), PY); return d; });
  const plab = el('lab', '', prog); place(plab, 0, PY + 22);
  const stitle = el('steptitle', '<div class="n"></div><div><div class="k"></div><div class="t"></div></div>', stage);
  place(stitle, V ? 40 : 300, V ? 205 : 150);
  const subs = el('', '<div class="box"></div>', stage); subs.id = 'subs';
  subs.style.bottom = px(V ? 330 : 22);
  if (V) { subs.firstChild.style.maxWidth = '960px'; subs.firstChild.style.fontSize = '38px'; } else subs.firstChild.style.maxWidth = '1500px';
  const fade = el('', '', stage, { position: 'absolute', inset: 0, background: '#000', zIndex: 80 });

  const TRANS = ['mask', 'whip', 'punch', 'wipe', 'push', 'whip', 'punch', 'mask', 'whip', 'wipe', 'punch', 'push'];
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
    if (kind === 'whip') { r.transform = `translateX(${role === 'out' ? -e * W : (1 - e) * W}px)`; r.filter = `blur(${Math.sin(Math.PI * p) * 14}px)`; }
    else if (kind === 'punch') { if (role === 'out') { r.transform = `scale(${1 + 0.22 * e})`; r.opacity = 1 - e; } else { r.transform = `scale(${lerp(0.82, 1, backOut(p))})`; r.opacity = Math.min(1, p * 2); } }
    else if (kind === 'wipe') { if (role === 'in') { const X = lerp(-0.35 * W, 1.35 * W, e); r.clipPath = `polygon(0 0, ${X}px 0, ${X - 0.35 * W}px ${H}px, 0 ${H}px)`; } }
    else if (kind === 'mask') { if (role === 'in') r.clipPath = `circle(${e * Math.hypot(W, H) * 0.6}px at 50% 50%)`; }
    else if (kind === 'push') { r.transform = role === 'out' ? `translateY(${-e * H * 0.35}px)` : `translateY(${(1 - e) * H}px)`; if (role === 'out') r.opacity = 1 - 0.5 * e; }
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
    SCENES.forEach((s, i) => { if (!(pair ? (i === pair[0] || i === pair[1]) : i === idx)) s.root.style.display = 'none'; });
    if (pair) {
      const [o, n, p, kind] = pair;
      styleScene(SCENES[o], 'out', kind, p); SCENES[o].update(t - TL.scenes[o].start);
      styleScene(SCENES[n], 'in', kind, p); SCENES[n].update(t - TL.scenes[n].start);
    } else { styleScene(SCENES[idx], 'solo'); SCENES[idx].update(t - TL.scenes[idx].start); }

    const sid = TL.scenes[idx].id, lt = t - TL.scenes[idx].start;
    const k = stepIds.indexOf(sid);
    const show = k >= 0;
    const po = show ? ease(P(lt, 0, 0.4)) : 0;
    prog.style.opacity = po; strip.style.opacity = show ? 1 : 0; brand.style.opacity = show ? 1 : 0;
    pf.style.width = px(show ? (PX1 - PX0) * k / (stepIds.length - 1) : 0);
    pdots.forEach((d, i) => { d.className = 'dot' + (i < k ? ' done' : i === k ? ' cur' : ''); });
    if (show) {
      plab.textContent = `PASO ${k + 1} · ${STEPS[sid]}`;
      plab.style.left = px(clamp(PX0 + (PX1 - PX0) * k / (stepIds.length - 1), PX0 + 110, PX1 - 110));
      stitle.querySelector('.n').textContent = String(k + 1).padStart(2, '0');
      stitle.querySelector('.k').textContent = `PASO ${k + 1} DE ${stepIds.length}`;
      stitle.querySelector('.t').textContent = STEPS[sid];
      const pin = backOut(P(lt, 0.05, 0.5)), pout = easeIn(P(lt, 1.8, 0.35));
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
