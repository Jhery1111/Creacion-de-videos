/* Guia corta de navegadores: para que sirve cada cosa y como hacerlo (~1 min, ambos formatos).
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
  // aviso dentro de la ventana (se mueve con ella al hacer zoom)
  const recreado = (wrap) => {
    const n = el('recreado', 'Pantalla recreada con fines ilustrativos', wrap, { zIndex: 19, padding: '4px 10px', borderRadius: '6px', background: 'rgba(255,255,255,.85)' });
    place(n, BR.BW - 360, BR.BH - 34);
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
    recreado(wrap);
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
  //                 ESCENAS (mismo guion en ambos formatos)
  // =====================================================================
  const KY = V ? 380 : 720;
  const TOP2 = (y) => y + BR.TOP;
  const chipAt = (n, x, y) => place(n, x, y);
  const CH = V ? { x: 60, y: WY - 140 } : { x: WX + 30, y: WY + 90 };
  const shopOpt = { tabTitle: 'Mi Tienda — Ofertas', url: urlOf('mitienda.ejemplo.com', '/ofertas'), favColor: '#7c3aed' };
  const Z = V ? 1.3 : 1;
  const base = () => (V ? focus({ x: 700, y: 430 }, 1.3) : CAM0);

  // 0: pagina rota -> Ctrl + Shift + R
  scene(0, function (root, T, ctx) {
    const hk = hookScene(root, T, ctx, T.S(1, 0) + 0.3, KY, T.E(1) - 0.1);
    return function (t) { hk.update(t); };
  });

  // 1: historial: para que sirve + borrar una pagina
  scene(1, function (root, T, ctx) {
    const { cam, wrap, B } = stageWin(root, 'chrome', shopOpt);
    const shop = BR.shopPage(B.page, false);
    const H2 = BR.historyPage(B.page, 'chrome');
    const cur = pointer(wrap);
    const why = chip(root, '<small>Para qué sirve</small>🔒 Privacidad'); why.style.borderColor = '#22c55e'; chipAt(why, CH.x, CH.y);
    const keys = keysEl(root, ['Ctrl', 'H'], 'Historial'); placeKeys(keys, KY);
    recreado(wrap);
    const k0 = T.S(1, 0) + 0.1, hold = k0 + 0.16 + 0.8;
    keyEvents(ctx, k0, 2);
    const row = H2.rows[2];
    const u1b = T.S(1, 1);
    const tHover = u1b + 0.1, tAct = u1b + 1.0, tPick = u1b + 2.0;
    [tAct, tPick].forEach((x) => ev(ctx, x, 'click'));
    ev(ctx, 0.9, 'pop');
    const ptr = [{ t: hold, x: 900, y: 600 }, { t: tHover, x: row.x + 300, y: row.y, d: 0.6 }, { t: tAct, x: row.act.x, y: TOP2(row.act.y), d: 0.6, click: true },
      { t: tPick, x: row.act.x - 120, y: TOP2(row.act.y) + 76, d: 0.5, click: true }];
    return function (t) {
      const c = camApply(cam, camAt([{ t: 0, ...base() }, { t: tHover, ...focus({ x: row.act.x - (V ? 330 : 250), y: TOP2(row.act.y) + 20 }, V ? 1.45 : 1.3), d: 0.8 }], t));
      pop(why, t, 0.9, k0 - 0.2);
      drawKeys(keys, t, k0, hold);
      const on = t >= hold - 0.5;
      H2.el.style.opacity = on ? 1 : 0; shop.style.opacity = on ? 0 : 1;
      B.setTab(on ? 'Historial' : 'Mi Tienda — Ofertas');
      B.setUrl(on ? urlOf('chrome://', 'history') : urlOf('mitienda.ejemplo.com', '/ofertas'));
      deleteRowBeats(t, H2, 2, tHover, tAct, tAct + 0.05, tPick, tPick + 0.15, true);
      drawPtr(cur, ptr, t, c);
    };
  });

  // 2: borrar todo con Ctrl + Shift + Supr
  scene(2, function (root, T, ctx) {
    const { cam, wrap, B } = stageWin(root, 'chrome', shopOpt);
    BR.shopPage(B.page, false);
    const shade = el('abs', '', B.page, { inset: 0, background: 'rgba(0,0,0,.38)', zIndex: 17 });
    const dlg = BR.clearDialog(B.page, 'chrome');
    ['hist', 'cookies', 'cache'].forEach((k) => dlg.setCheck(k, true));
    const cur = pointer(wrap);
    const keys = keysEl(root, ['Ctrl', 'Shift', 'Supr'], 'Borrar todo'); placeKeys(keys, KY);
    const done = chip(root, '<small>Listo</small>✓ Datos borrados'); done.style.borderColor = '#22c55e'; chipAt(done, CH.x, CH.y);
    const cCache = chip(root, '<small>Caché</small>Arregla páginas que fallan'); cCache.style.borderColor = '#22c55e';
    const cCook = chip(root, '<small>Cookies</small>⚠ Cierran tus sesiones'); cCook.style.borderColor = '#f59e0b';
    if (V) { chipAt(cCache, 60, WY - 140); chipAt(cCook, 560, WY - 140); } else { chipAt(cCache, WX + 30, WY + 190); chipAt(cCook, WX + 30, WY + 290); }
    recreado(wrap);
    const k0 = T.S(0, 0) + 2.0, hold = k0 + 0.32 + 0.8;
    keyEvents(ctx, k0, 3);
    const u1 = T.S(1, 0), u2 = T.S(2, 0);
    const tSel = u1 + 0.4, tAll = u1 + 1.5, tBtn = Math.min(u2 - 0.2, T.E(1) + 0.1);
    [tSel, tAll, tBtn].forEach((x) => ev(ctx, x, 'click'));
    ev(ctx, tBtn + 0.4, 'chime'); ev(ctx, u2 + 0.2, 'pop'); ev(ctx, u2 + 2.0, 'pop');
    let ptr = null;
    return function (t) {
      const r = (n) => BR.rel(n, B.el);
      const selR = r(dlg.el.querySelector('.dl-select'));
      if (!ptr) ptr = [{ t: hold, x: 900, y: 720 }, { t: tSel, ...center(selR), d: 0.6, click: true },
        { t: tAll, x: selR.x + 120, y: selR.y + selR.h + 12 + 4 * 34 + 17, d: 0.5, click: true }, { t: tBtn, ...center(r(dlg.el.querySelector('.b1'))), d: 0.7, click: true }];
      const c = camApply(cam, camAt([{ t: 0, ...base() }, { t: hold + 0.2, ...focus(center(r(dlg.el)), V ? 1.4 : 1.3), d: 0.6 }, { t: tBtn + 0.5, ...base(), d: 0.5 }], t));
      drawKeys(keys, t, k0, hold);
      const pd = backOut(P(t, hold - 0.5, 0.4)), gone = P(t, tBtn + 0.25, 0.25);
      dlg.el.style.opacity = (t >= hold - 0.5 ? 1 : 0) * (1 - gone);
      dlg.el.style.transform = `scale(${lerp(0.85, 1, Math.min(1, pd))})`;
      shade.style.opacity = dlg.el.style.opacity;
      dlg.el.querySelector('.dl-select').classList.toggle('act', t >= tSel && t < tAll + 0.1);
      dlg.opts.style.top = px(selR.y - dlg.Y + selR.h + 4);
      menuShow(dlg.opts, t, tSel + 0.05, tAll + 0.05);
      [...dlg.opts.children].forEach((o, i) => o.classList.toggle('hov', t > tAll - 0.4 && i === 4));
      dlg.setRange(t >= tAll ? 'Desde siempre' : 'Últimas 24 horas');
      dlg.el.querySelector('.b1').classList.toggle('press', t >= tBtn && t < tBtn + 0.2);
      pop(done, t, tBtn + 0.4, u2 - 0.1);
      pop(cCache, t, u2 + 0.2, T.dur - 0.3); pop(cCook, t, u2 + 2.0, T.dur - 0.3);
      drawPtr(cur, ptr, t, c, tBtn + 0.5);
    };
  });

  // 3: ventana privada
  scene(3, function (root, T, ctx) {
    const { cam, wrap, B } = stageWin(root, 'chrome', shopOpt);
    BR.shopPage(B.page, false);
    const inc = BR.incognitoPage(B.page);
    const keys = keysEl(root, ['Ctrl', 'Shift', 'N'], 'Ventana privada'); placeKeys(keys, KY);
    recreado(wrap);
    const k0 = T.S(0, 0) + 2.3, hold = k0 + 0.32 + 0.9;
    keyEvents(ctx, k0, 3);
    return function (t) {
      camApply(cam, base());
      drawKeys(keys, t, k0, hold);
      const dark = t >= hold - 0.5;
      B.el.classList.toggle('dark', dark); inc.style.opacity = dark ? 1 : 0;
      B.setTab(dark ? 'Nueva pestaña de incógnito' : 'Mi Tienda — Ofertas');
      B.setUrl(dark ? '' : urlOf('mitienda.ejemplo.com', '/ofertas'));
    };
  });

  // 4: igual en los demas navegadores; Firefox con Ctrl + Shift + H
  scene(4, function (root, T, ctx) {
    const wins = ['edge', 'brave', 'opera'].map((kind) => {
      const w = stageWin(root, kind, { tabTitle: 'Historial', url: urlOf(kind + '://', 'history'), favColor: '#7c3aed' });
      recreado(w.wrap);
      BR.historyPage(w.B.page, kind);
      const name = chip(root, `<small>Navegador</small>${BR.THEME[kind].name}`); chipAt(name, CH.x, CH.y);
      return { ...w, name };
    });
    const ff = stageWin(root, 'firefox', shopOpt);
    recreado(ff.wrap);
    BR.shopPage(ff.B.page, false);
    const lib = BR.firefoxLibrary(ff.B.el);
    const ffName = chip(root, '<small>Navegador</small>Firefox'); chipAt(ffName, CH.x, CH.y);
    const keys = keysEl(root, ['Ctrl', 'Shift', 'H'], 'Historial en Firefox'); placeKeys(keys, KY);
    const u0 = T.S(0, 0), u1 = T.S(1, 0);
    const slot = (u1 - u0) / 3;
    const k0 = u1 + 1.6, hold = k0 + 0.32 + 1.0;
    keyEvents(ctx, k0, 3);
    [0, 1, 2].forEach((i) => ev(ctx, u0 + i * slot, 'whoosh'));
    return function (t) {
      const cur = t < u1 - 0.1 ? clamp(Math.floor((t - u0) / slot), 0, 2) : 3;
      wins.forEach((w, i) => {
        const on = i === cur;
        w.cam.style.opacity = on ? 1 : 0;
        const p = ease(P(t, u0 + i * slot, 0.3));
        camApply(w.cam, base());
        w.cam.style.transform += ` translateX(${(1 - p) * 120}px)`;
        w.name.style.opacity = on ? 1 : 0;
        w.name.style.transform = `scale(${lerp(0.7, 1, backOut(P(t, u0 + i * slot, 0.4)))})`;
      });
      ff.cam.style.opacity = cur === 3 ? 1 : 0;
      camApply(ff.cam, base());
      ffName.style.opacity = cur === 3 ? 1 : 0;
      drawKeys(keys, t, k0, hold);
      const pl = backOut(P(t, hold - 0.5, 0.4));
      lib.el.style.opacity = t >= hold - 0.5 ? 1 : 0;
      lib.el.style.transform = `scale(${lerp(0.9, 1, Math.min(1, pl))})`;
    };
  });

  // 5: cuidado + cierre
  scene(5, function (root, T, ctx) {
    root.classList.add('dark-bg');
    const warn = el('abs', '⚠ No marques contraseñas<br>ni autocompletado', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: `900 ${V ? 58 : 56}px/1.15 'Inter'` });
    place(warn, 0, V ? 300 : 120);
    const combos = [[['Ctrl', 'Shift', 'R'], 'Arreglar página'], [['Ctrl', 'H'], 'Ver historial'], [['Ctrl', 'Shift', 'Supr'], 'Borrar datos'], [['Ctrl', 'Shift', 'N'], 'Ventana privada']]
      .map((r, i) => {
        const n = el('abs', `<div style="display:flex;gap:10px;align-items:center;${V ? 'justify-content:center' : 'width:400px;justify-content:flex-end'}">${r[0].map((k) => `<span style="min-width:60px;height:56px;padding:0 14px;border-radius:12px;background:#fff;color:#1e1b4b;border-bottom:6px solid #a5b4fc;display:inline-flex;align-items:center;justify-content:center;font:800 26px 'Inter'">${k}</span>`).join('<b style="color:#a5b4fc;font-size:26px">+</b>')}</div>
          <div style="font:700 30px 'Inter';color:#fff;${V ? 'text-align:center;margin-top:10px' : ''}">${r[1]}</div>`, root, V ? { width: W + 'px', left: 0 } : { display: 'flex', gap: '34px', alignItems: 'center' });
        if (V) place(n, 0, 560 + i * 150); else place(n, 480, 340 + i * 90);
        return n;
      });
    const save = el('abs', '💾 Guarda este video', root, { padding: '16px 34px', borderRadius: '999px', background: 'linear-gradient(135deg,#14b8a6,#4f46e5)', color: '#fff', font: `900 ${V ? 42 : 32}px 'Inter'` });
    place(save, W / 2 - (V ? 230 : 180), V ? 1200 : 740);
    combos.forEach((_, i) => ev(ctx, 0.4 + i * 0.35, 'pop'));
    ev(ctx, T.S(1, 0), 'chime');
    return function (t) {
      pop(warn, t, 0.2, null, 0.85);
      combos.forEach((c, i) => pop(c, t, 0.9 + i * 0.35, null, 0.9));
      pop(save, t, T.S(1, 0));
    };
  });

  // ---------- capa global ----------
  // sin barra de pasos: la version corta va directo al grano
  const STEPS = {};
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
  const pdots = [0].map((id, i) => { const d = el('dot', String(i + 1), prog); place(d, PX0 + (PX1 - PX0) * i / (stepIds.length - 1), PY); return d; });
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
