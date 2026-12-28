/* MINERVA – Cómo prerregistrarse (vertical 9:16 para WhatsApp).
 * Para policías de todas las edades: una acción por escena, letra grande, movimiento lento.
 * Motor: ../tutorial/core.js. Pantallas de MINERVA recreadas (representación ilustrativa).
 */
(function () {
  'use strict';
  const { bez, ease, easeIn, clamp, P, lerp, el, px, place, TL, cursor, drawCursor, drawTyping, camAt, applyCam, VIEW, scene, ev,
    typingEvents, SCENES, EVENTS } = window.CORE;
  const soft = bez(0.25, 0.1, 0.25, 1);
  const W = TL.width, H = TL.height;
  const stage = document.getElementById('stage');

  // telefono grande al centro
  const FR = { x: 190, y: 240, w: 700, h: 1300 };
  const SC = { x: 210, y: 260, w: 660, h: 1260 };
  const K = SC.w / 360, DPH = SC.h / K;
  VIEW.cx = SC.x + SC.w / 2; VIEW.cy = SC.y + SC.h / 2;
  const CAM0 = { x: VIEW.cx, y: VIEW.cy, s: 1 };
  const focus = (x, y, s) => ({ x: SC.x + x * K, y: SC.y + y * K, s });
  function camApply(node, c) {
    if (c.s > 1) {
      const mx = (SC.w / 2) * (1 - 1 / c.s), my = (SC.h / 2) * (1 - 1 / c.s);
      c = { x: clamp(c.x, VIEW.cx - mx, VIEW.cx + mx), y: clamp(c.y, VIEW.cy - my, VIEW.cy + my), s: c.s };
    }
    applyCam(node, c);
    return c;
  }
  const show = (n, t, a, out, d) => { n.style.opacity = soft(P(t, a, d || 0.5)) * (out != null ? 1 - P(t, out, 0.4) : 1); };
  function rise(n, t, a, out) {
    const p = soft(P(t, a, 0.7));
    n.style.opacity = p * (out != null ? 1 - P(t, out, 0.4) : 1);
    n.style.transform = `translateY(${(1 - p) * 40}px)`;
  }

  // ---------- piezas ----------
  function stepHead(root, k, title, n) {
    el('brandline', 'MINERVA · PRERREGISTRO', root);
    el('stephead', `<div class="n">${n}</div><div><div class="k">${k}</div><div class="t">${title}</div></div>`, root);
  }
  function phone(root, url) {
    const cam = el('cam', '', root);
    const fr = el('phone', '', cam); place(fr, FR.x, FR.y, FR.w, FR.h);
    const sc = el('screen', '', cam); place(sc, SC.x, SC.y, SC.w, SC.h);
    const dp = el('dp', '', sc); dp.style.transform = `scale(${K})`; dp.style.height = px(DPH);
    el('sbar', '<span>10:00</span><span>▮▮▮ ◔ 87%</span>', dp);
    const cbar = el('cbar', `<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg></span>
      <div class="omni"><span class="ic" style="width:16px;height:16px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><span class="u"></span></div>
      <span class="tabs">1</span><span class="ic"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></span>`, dp);
    const page = el('page', '', dp);
    const load = el('', '', dp, { position: 'absolute', left: 0, top: '78px', height: '3px', background: '#1a73e8', width: 0, zIndex: 7 });
    const ilus = el('ilus', 'Representación ilustrativa', root); place(ilus, W / 2 - 190, H - 52);
    const P0 = { cam, dp, page, omni: cbar.querySelector('.omni'), url: cbar.querySelector('.u'), load };
    P0.url.textContent = url || '';
    return P0;
  }
  const touch = (dp) => cursor(dp, true);
  const drawTouch = (n, keys, t, c) => drawCursor(n, keys, t, K * c.s, null, true);
  function ring(parent, x, y, w, h) { const r = el('hlring', '', parent); place(r, x, y, w, h); return r; }
  function drawRing(r, t, a, out) {
    const p = soft(P(t, a, 0.4));
    r.style.opacity = p * (out != null ? 1 - P(t, out, 0.3) : 1);
    r.style.transform = `scale(${lerp(1.1, 1, p) * (1 + 0.025 * Math.sin((t - a) * 4) * P(t, a + 0.4, 0.3))})`;
  }

  function portal(page) {
    const p = el('portal', `<div class="pe"></div><div class="pt">MINERVA</div>
      <div class="ps">Sistema de Evaluación Psicológica — Policía Boliviana</div><div class="pa">Selecciona tu tipo de acceso</div>
      <div class="pcard new"><div class="pi">📝</div><div><div class="pn">Prerregistro</div><div class="pd">Inscríbase al examen de ascenso</div></div><div class="pg">Ingresar ›</div></div>
      <div class="pcard"><div class="pi">🛡</div><div><div class="pn">Policía</div><div class="pd">Oficiales en evaluación para ascenso</div></div><div class="pg">Ingresar ›</div></div>
      <div class="pcard"><div class="pi">👤</div><div><div class="pn">Postulante</div><div class="pd">Aspirantes de pregrado</div></div><div class="pg">Ingresar ›</div></div>
      <div class="pcard"><div class="pi">⚙</div><div><div class="pn">Administrador</div><div class="pd">Personal del sistema</div></div><div class="pg">Ingresar ›</div></div>`, page);
    return p;
  }

  const FIELDS = [
    ['ci', 'Cédula de identidad', '1234567', 'Sin complemento ni espacios'],
    ['comp', 'Complemento', '', 'Solo si tiene'],
    ['nom', 'Nombres', 'JUAN CARLOS', ''],
    ['pat', 'Apellido paterno', 'PÉREZ', 'Al menos un apellido'],
    ['mat', 'Apellido materno', 'LÓPEZ', ''],
    ['esc', 'Escalafón', '12345-PC', '🔑 Será su contraseña el día del examen'],
    ['sexo', 'Sexo', 'Masculino', '', true],
    ['cel', 'Celular', '70000000', ''],
    ['grado', 'Su grado actual', 'SGTO. MY.', '', true],
    ['dep', 'Departamento', 'La Paz', '', true],
    ['ses', 'Sesión en la que rendirá el examen', 'ASCENSOS · GRUPO 2 · 08:00', 'Se muestra según su grado', true],
  ];
  function form(page) {
    const f = el('form', `<div class="fhead"><div class="fe"></div><div><b>Prerregistro MINERVA</b><span>Examen de ascenso · Policía Boliviana</span></div></div><div class="fbody"></div>`, page);
    const body = f.querySelector('.fbody');
    const fl = {};
    FIELDS.forEach(([id, label, val, hint, sel]) => {
      const d = el('fld', `<div class="fl">${label}</div><div class="fi${sel ? ' sel' : ''}"><span class="v"></span></div>${hint ? `<div class="fh${id === 'esc' ? ' key' : ''}">${hint}</div>` : ''}`, body);
      fl[id] = { box: d.querySelector('.fi'), v: d.querySelector('.v'), val, sel: !!sel, label };
    });
    const btn = el('fbtn', 'Revisar mis datos', body);
    return { el: f, fl, btn };
  }
  // y (dp, coordenadas del telefono) del centro de un campo, con el desplazamiento dado
  const fieldY = (F, id, scroll) => 80 + scroll + F.fl[id].box.offsetTop + 22;
  const scrollFor = (F, id) => clamp(-(F.fl[id].box.offsetTop - 210), -(F.el.offsetHeight - (DPH - 80)), 0);
  function setField(F, id, text, on, placeholder) {
    const f = F.fl[id];
    f.box.classList.toggle('focus', !!on);
    if (text == null || text === '') { f.v.textContent = placeholder || (f.sel ? 'Seleccione' : ''); f.box.classList.add('ph'); } else { f.box.classList.remove('ph'); }
  }

  // ===== 0: titulo =====
  scene(0, function (root, T, ctx) {
    root.classList.add('olive-bg');
    el('grid-o', '', root);
    const em = el('abs', '<img src="assets/minerva_emblem.png" style="height:330px;display:block">', root); place(em, W / 2 - 144, 230);
    const wd = el('abs', '<img src="assets/minerva_word.png" style="width:560px;display:block">', root); place(wd, W / 2 - 280, 600);
    const t1 = el('abs', 'Cómo prerregistrarse<br>para el examen de ascenso', root, { left: 0, width: W + 'px', textAlign: 'center', color: '#fff', font: "900 66px/1.15 'Inter'" });
    place(t1, 0, 760);
    const card = el('abs', `<div style="font:800 40px/1.35 'Inter'">📅 Examen: <b>domingo 4 de enero</b></div>
      <div style="font:800 40px/1.35 'Inter';margin-top:14px">⏰ Prerregistro hasta el <b>3 de enero a las 23:59</b></div>`, root,
      { left: '70px', right: '70px', padding: '34px 38px', borderRadius: '30px', background: '#F2F0E8', color: '#22301f', boxShadow: '0 24px 60px rgba(0,0,0,.3)' });
    place(card, 70, 1000);
    const a1 = T.S(1, 0);
    ev(ctx, 0.5, 'chime'); ev(ctx, a1, 'pop');
    return function (t) {
      const pe = soft(P(t, 0.2, 1.0));
      em.style.opacity = pe; em.style.transform = `scale(${lerp(0.85, 1, pe)})`;
      wd.style.clipPath = `inset(0 ${100 - soft(P(t, 0.8, 0.9)) * 100}% 0 0)`;
      rise(t1, t, 1.0);
      rise(card, t, a1 - 0.2);
    };
  });

  // ===== 1: entrar =====
  scene(1, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'PASO 1', 'Entrar', '1');
    const Ph = phone(root, '');
    el('', '<div style="position:absolute;left:24px;right:24px;top:140px;height:48px;border-radius:24px;background:#f1f3f4;display:flex;align-items:center;padding:0 18px;color:#5f6368;font:400 15px Inter">Buscar o escribir una dirección web</div>', Ph.page, { position: 'absolute', inset: 0, background: '#fff' });
    const kb = el('kbd', ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm.'].map((r) => `<div class="row">${[...r].map((c) => `<span class="k">${c}</span>`).join('')}</div>`).join('') +
      '<div class="row"><span class="k w">123</span><span class="k sp">espacio</span><span class="k w">.bo</span><span class="k go">Ir</span></div>', Ph.dp);
    const portalEl = portal(Ph.page); portalEl.style.opacity = 0;
    const tch = touch(Ph.dp);
    const a = T.S(0, 0);
    const tTap = a + 0.7;
    const spec = { node: Ph.url, text: 'minerva.policia.bo', t0: a + 1.4, cps: 6.5, caretH: 16 };
    const tEnd = spec.t0 + spec.text.length / spec.cps;
    const tGo = tEnd + 0.4;
    spec.blur = tGo;
    const goKey = { x: 360 - 4 - 32, y: DPH - 10 - 21 };
    const keys = [{ t: tTap, x: 150, y: 53, d: 0.5, click: true }, { t: tGo, ...goKey, d: 0.7, click: true }];
    ev(ctx, tTap, 'tap'); ev(ctx, tGo, 'tap'); typingEvents(ctx, spec);
    return function (t) {
      const c = camApply(Ph.cam, camAt([{ t: 0, ...CAM0 }, { t: tTap + 0.2, ...focus(180, 120, 1.3), d: 0.8 }, { t: tGo + 0.6, ...CAM0, d: 0.7 }], t));
      Ph.omni.classList.toggle('focus', t >= tTap && t < tGo);
      if (t < tTap) Ph.url.textContent = ''; else drawTyping(spec, t);
      const kp = soft(P(t, tTap + 0.1, 0.4)) * (1 - soft(P(t, tGo + 0.1, 0.35)));
      kb.style.transform = `translateY(${(1 - kp) * 240}px)`;
      const last = spec.text[Math.min(spec.text.length - 1, Math.floor((t - spec.t0) * spec.cps))];
      kb.querySelectorAll('.k').forEach((k) => k.classList.toggle('on', t >= spec.t0 && t < tEnd && k.textContent === last || (k.classList.contains('go') && t >= tGo && t < tGo + 0.25)));
      Ph.load.style.width = px(360 * soft(P(t, tGo + 0.1, 0.8))); Ph.load.style.opacity = 1 - P(t, tGo + 0.9, 0.2);
      portalEl.style.opacity = soft(P(t, tGo + 0.5, 0.5));
      drawTouch(tch, keys, t, c);
    };
  });

  // ===== 2: elegir prerregistro =====
  scene(2, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'PASO 2', 'Elegir «Prerregistro»', '2');
    const Ph = phone(root, 'minerva.policia.bo');
    const portalEl = portal(Ph.page);
    const card = portalEl.querySelector('.pcard.new');
    const tch = touch(Ph.dp);
    const note = el('note', '<small>IMPORTANTE</small>Si le aparece «Postulante» en vez de «Prerregistro», abra la página en una <b>pestaña de incógnito</b>.', root);
    place(note, 60, 1010, 960);
    const a = T.S(0, 0), b = T.S(1, 0);
    let rg = null, keys = null;
    ev(ctx, b, 'pop');
    const tTap = a + 1.5;
    ev(ctx, tTap, 'tap');
    return function (t) {
      if (!rg) {
        const y = 80 + card.offsetTop, h = card.offsetHeight;
        rg = ring(Ph.dp, 12, y - 4, 336, h + 8);
        keys = [{ t: tTap, x: 180, y: y + h / 2, d: 0.6, click: true }];
      }
      const c = camApply(Ph.cam, camAt([{ t: 0, ...CAM0 }, { t: a + 0.6, ...focus(180, 260, 1.2), d: 0.8 }, { t: b, ...CAM0, d: 0.6 }], t));
      drawRing(rg, t, a + 0.2);
      card.style.background = t >= tTap && t < tTap + 0.3 ? 'rgba(102,187,106,.4)' : '';
      rise(note, t, b - 0.1);
      drawTouch(tch, keys, t, c);
    };
  });

  // ===== 3: llenar sus datos =====
  scene(3, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'PASO 3', 'Llenar sus datos', '3');
    const Ph = phone(root, 'minerva.policia.bo/prerregistro');
    const F = form(Ph.page);
    const tch = touch(Ph.dp);
    const order = ['ci', 'comp', 'nom', 'pat', 'mat', 'esc', 'sexo', 'cel'];
    const t0 = 0.6, step = (T.dur - 1.6 - t0) / order.length;
    const specs = order.map((id, i) => ({ id, t: t0 + i * step }));
    const typing = specs.filter((s) => !F.fl[s.id].sel && F.fl[s.id].val).map((s) => ({ id: s.id, spec: { node: F.fl[s.id].v, text: F.fl[s.id].val, t0: s.t + 0.25, cps: 9, caretH: 16, blur: s.t + step - 0.05 } }));
    typing.forEach((x) => typingEvents(ctx, x.spec));
    specs.forEach((s) => ev(ctx, s.t, 'tap'));
    let keys = null;
    const escHint = F.el.querySelector('.fh.key');
    return function (t) {
      const cur = specs.filter((s) => t >= s.t).length - 1;
      // desplazamiento suave hacia el campo activo
      let sy = 0;
      specs.forEach((s, i) => { const p = soft(P(t, s.t - 0.35, 0.4)); sy = lerp(sy, scrollFor(F, s.id), i === 0 ? 1 : p); });
      if (t < t0 - 0.35) sy = 0;
      F.el.style.transform = `translateY(${sy}px)`;
      if (!keys) keys = specs.map((s) => ({ t: s.t, x: 200, y: fieldY(F, s.id, scrollFor(F, s.id)), d: 0.4, click: true }));
      order.forEach((fid, i) => {
        const f = F.fl[fid];
        const on = i === cur && t >= specs[i].t;
        if (fid === 'comp') { f.v.textContent = 'Opcional'; f.box.classList.add('ph'); }
        else if (f.sel) { if (t >= specs[i].t + 0.4) { f.v.textContent = f.val; f.box.classList.remove('ph'); } else { f.v.textContent = 'Seleccione'; f.box.classList.add('ph'); } }
        else {
          const ty = typing.find((x) => x.id === fid);
          if (t >= ty.spec.t0) { drawTyping(ty.spec, t); f.box.classList.remove('ph'); } else { f.v.textContent = ''; }
        }
        f.box.classList.toggle('focus', on);
      });
      ['grado', 'dep', 'ses'].forEach((fid) => { F.fl[fid].v.textContent = 'Seleccione'; F.fl[fid].box.classList.add('ph'); });
      const k = T.S(1, 0);
      escHint.style.background = t >= k && t < T.dur ? 'rgba(224,177,0,.3)' : '';
      escHint.style.padding = '2px 6px'; escHint.style.borderRadius = '6px';
      drawTouch(tch, keys, t, { s: 1 });
    };
  });

  // ===== 4: elegir la sesion =====
  scene(4, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'PASO 4', 'Elegir la sesión', '4');
    const Ph = phone(root, 'minerva.policia.bo/prerregistro');
    const F = form(Ph.page);
    FIELDS.forEach(([id, , val]) => { if (!['grado', 'dep', 'ses', 'comp'].includes(id)) { F.fl[id].v.textContent = val; F.fl[id].box.classList.remove('ph'); } });
    F.fl.comp.v.textContent = 'Opcional'; F.fl.comp.box.classList.add('ph');
    const dd = el('dropdown', ['SOF. MY.', 'SGTO. MY.', 'SGTO. 1RO.', 'SGTO. 2DO.', 'SGTO.'].map((g) => `<div>${g}</div>`).join(''), F.el);
    const tch = touch(Ph.dp);
    const ref = el('refcard', `<div class="rt">LAS 4 SESIONES</div>
      <div class="rr">GRUPO 1 · 08:00<small>Oficiales y personal de servicio</small></div>
      <div class="rr on">GRUPO 2 · 08:00<small>Suboficiales y Sargentos Mayores</small></div>
      <div class="rr">GRUPO 3 · 09:00<small>Sargentos Primeros</small></div>
      <div class="rr">GRUPO 4 · 10:00<small>Sargentos Segundos y Sargentos</small></div>`, root);
    place(ref, 70, 230, 940);
    const a = T.S(0, 0), b = T.S(0, 1);
    const tOpen = a + 0.5, tPick = a + 1.5;
    let G = null;
    ev(ctx, tOpen, 'tap'); ev(ctx, tPick, 'tap'); ev(ctx, b + 0.3, 'pop');
    return function (t) {
      if (!G) {
        const sy = scrollFor(F, 'grado');
        dd.style.top = px(F.fl.grado.box.offsetTop + 48);
        G = { sy, keys: [{ t: tOpen, x: 200, y: fieldY(F, 'grado', sy), d: 0.6, click: true }, { t: tPick, x: 160, y: 80 + sy + F.fl.grado.box.offsetTop + 48 + 6 + 38 + 19, d: 0.5, click: true }],
          rg: ring(Ph.dp, 12, 80 + sy + F.fl.ses.box.offsetTop - 26, 336, 44 + 44) };
      }
      F.el.style.transform = `translateY(${G.sy}px)`;
      const picked = t >= tPick + 0.15;
      F.fl.grado.v.textContent = picked ? 'SGTO. MY.' : 'Seleccione'; F.fl.grado.box.classList.toggle('ph', !picked);
      F.fl.grado.box.classList.toggle('focus', t >= tOpen && t < tPick + 0.3);
      dd.style.opacity = t >= tOpen + 0.1 && t < tPick + 0.15 ? 1 : 0;
      dd.children[1].classList.toggle('on', t >= tPick - 0.4);
      const sesOn = t >= tPick + 0.6;
      F.fl.ses.v.textContent = sesOn ? 'ASCENSOS · GRUPO 2 · 08:00' : 'Seleccione'; F.fl.ses.box.classList.toggle('ph', !sesOn);
      F.fl.dep.v.textContent = 'Seleccione'; F.fl.dep.box.classList.add('ph');
      drawRing(G.rg, t, tPick + 0.6, T.dur - 0.3);
      rise(ref, t, b + 0.2);
      drawTouch(tch, G.keys, t, { s: 1 });
    };
  });

  // ===== 5: revisar y confirmar =====
  scene(5, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'PASO 5', 'Revisar y confirmar', '5');
    const Ph = phone(root, 'minerva.policia.bo/prerregistro');
    const F = form(Ph.page);
    FIELDS.forEach(([id, , val]) => { if (id !== 'comp') { F.fl[id].v.textContent = val; F.fl[id].box.classList.remove('ph'); } });
    F.fl.comp.v.textContent = 'Opcional'; F.fl.comp.box.classList.add('ph');
    const veil = el('sheet-veil', '', Ph.page);
    const sheet = el('sheet', `<h3>Revise sus datos antes de inscribirse</h3>
      <div class="srow"><span>Cédula</span><b>1234567</b></div><div class="srow"><span>Nombre</span><b>JUAN CARLOS PÉREZ LÓPEZ</b></div>
      <div class="srow"><span>Escalafón</span><b>12345-PC</b></div><div class="srow"><span>Grado</span><b>SGTO. MY.</b></div>
      <div class="srow"><span>Departamento</span><b>La Paz</b></div><div class="srow"><span>Sesión</span><b>ASCENSOS · GRUPO 2 · 08:00</b></div>
      <div class="scheck"><span class="cb"></span><span>Confirmo que mis datos y la sesión elegida son correctos</span></div>
      <div class="sbtns"><span class="b2">Corregir</span><span class="b1 off">Confirmar prerregistro</span></div>`, Ph.page);
    const cb = sheet.querySelector('.cb'), b1 = sheet.querySelector('.b1'), b2 = sheet.querySelector('.b2');
    const tch = touch(Ph.dp);
    const a = T.S(0, 0), b = T.S(1, 0), c2 = T.S(2, 0);
    const tRev = a + 0.6, tCheck = c2 + 0.6, tOk = c2 + 1.7;
    [tRev, tCheck, tOk].forEach((x) => ev(ctx, x, 'tap')); ev(ctx, tOk + 0.3, 'chime');
    let G = null;
    return function (t) {
      if (!G) {
        const sy = clamp(-(F.btn.offsetTop - 420), -(F.el.offsetHeight - (DPH - 80)), 0);
        const top = (DPH - 80) - sheet.offsetHeight;
        const sp = (n) => ({ x: n.offsetLeft + n.offsetWidth / 2, y: 80 + top + n.offsetTop + n.offsetHeight / 2 });
        G = { sy, top, keys: [{ t: tRev, x: 180, y: 80 + sy + F.btn.offsetTop + 24, d: 0.6, click: true }, { t: tCheck, ...sp(cb.parentNode), x: 16 + 11 + 16, d: 0.8, click: true },
          { t: tOk, ...sp(b1), d: 0.6, click: true }], rg: ring(Ph.dp, b2.offsetLeft + 16 - 4, 80 + top + b2.offsetTop - 4, b2.offsetWidth + 8, b2.offsetHeight + 8) };
      }
      F.el.style.transform = `translateY(${G.sy}px)`;
      const sp = soft(P(t, tRev + 0.15, 0.5));
      sheet.style.transform = `translateY(${(1 - sp) * 520}px)`;
      veil.style.opacity = sp;
      const on = t >= tCheck;
      cb.classList.toggle('on', on); cb.textContent = on ? '✓' : '';
      b1.classList.toggle('off', !on);
      b1.style.filter = t >= tOk && t < tOk + 0.25 ? 'brightness(.8)' : '';
      drawRing(G.rg, t, b + 0.1, c2 - 0.1);
      drawTouch(tch, G.keys, t, { s: 1 });
    };
  });

  // ===== 6: si ya esta registrado =====
  scene(6, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'AVISO', 'Si ya está registrado', 'i');
    const Ph = phone(root, 'minerva.policia.bo/prerregistro');
    el('', `<div class="fhead"><div class="fe"></div><div><b>Prerregistro MINERVA</b><span>Examen de ascenso · Policía Boliviana</span></div></div>
      <div class="alert-blue"><b>ℹ Ya está registrado en MINERVA</b>Sus datos se actualizarán y su inscripción quedará en la sesión elegida.</div>
      <div style="margin:0 16px" class="fbtn">Continuar</div>`, Ph.page, { position: 'absolute', inset: 0, background: '#f4f7f5' });
    const tch = touch(Ph.dp);
    const alert = Ph.page.querySelector('.alert-blue');
    const tCont = T.S(0, 1) + 2.0;
    ev(ctx, tCont, 'tap'); ev(ctx, 0.4, 'pop');
    let keys = null, rg = null;
    return function (t) {
      if (!keys) {
        const btn = Ph.page.querySelector('.fbtn');
        keys = [{ t: tCont, x: 180, y: 80 + btn.offsetTop + 24, d: 0.7, click: true }];
        rg = ring(Ph.dp, 12, 80 + alert.offsetTop - 4, 336, alert.offsetHeight + 8);
      }
      const c = camApply(Ph.cam, camAt([{ t: 0, ...focus(180, 200, 1.25) }], t));
      alert.style.opacity = soft(P(t, 0.3, 0.5));
      drawRing(rg, t, 0.8, tCont - 0.3);
      drawTouch(tch, keys, t, c);
    };
  });

  // ===== 7: despues del prerregistro =====
  scene(7, function (root, T, ctx) {
    root.classList.add('bg-light');
    stepHead(root, 'PASO 6', 'Después del prerregistro', '6');
    const item = (html, y) => { const n = el('abs', html, root, { left: '90px', right: '90px', textAlign: 'center' }); place(n, 90, y); return n; };
    const pend = item(`<span style="display:inline-block;padding:28px 60px;border-radius:999px;background:#fff3d6;border:5px solid #d39a00;color:#8a5a00;font:900 72px 'Inter'">⏳ PENDIENTE</span>`, 290);
    const arr1 = item(`<div style="font:900 90px 'Inter';color:#71815E">↓</div>`, 450);
    const box = (ic, txt) => `<div style="width:300px;height:300px;border-radius:44px;background:#fff;box-shadow:0 18px 44px rgba(48,60,46,.22);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font:900 42px 'Inter';color:#22301f"><span style="font-size:130px;line-height:1">${ic}</span>${txt}</div>`;
    const fac = item(`<div style="display:flex;gap:30px;justify-content:center;align-items:center">${box('🧾', 'Factura')}<div style="font:900 80px 'Inter';color:#71815E">→</div>${box('👮', 'Habilitador')}</div>
      <div style="font:800 44px 'Inter';color:#465638;margin-top:22px">de su departamento</div>`, 580);
    const arr2 = item(`<div style="font:900 90px 'Inter';color:#71815E">↓</div>`, 1010);
    const hab = item(`<span style="display:inline-block;padding:28px 60px;border-radius:999px;background:#e5ead9;border:5px solid #465638;color:#303C2E;font:900 72px 'Inter'">✅ HABILITADO</span>`, 1170);
    const a = T.S(0, 0), b = T.S(1, 0), b2 = T.S(1, 1);
    ev(ctx, a + 0.2, 'pop'); ev(ctx, b + 0.4, 'pop'); ev(ctx, b2 + 0.1, 'chime');
    return function (t) {
      rise(pend, t, a + 0.2); rise(arr1, t, b); rise(fac, t, b + 0.3); rise(arr2, t, b2 - 0.3); rise(hab, t, b2);
    };
  });

  // ===== 8: cierre =====
  scene(8, function (root, T, ctx) {
    root.classList.add('olive-bg');
    el('grid-o', '', root);
    const em = el('abs', '<img src="assets/minerva_emblem.png" style="height:260px;display:block">', root); place(em, W / 2 - 114, 170);
    const wd = el('abs', '<img src="assets/minerva_word.png" style="width:460px;display:block">', root); place(wd, W / 2 - 230, 460);
    const box = (html, y) => { const n = el('abs', html, root, { left: '60px', right: '60px', padding: '28px 30px', borderRadius: '28px', background: '#F2F0E8', color: '#22301f', textAlign: 'center', font: "900 50px/1.2 'Inter'" }); place(n, 60, y); return n; };
    const l1 = box('Prerregistro hasta el<br>3 de enero, 23:59', 640);
    const l2 = box('Examen el 4 de enero', 900);
    const l3 = box('🌐 minerva.policia.bo', 1060);
    const a = T.S(0, 0), b = T.S(1, 0), b2 = T.S(1, 1);
    [a, b, b2].forEach((x) => ev(ctx, x, 'pop'));
    return function (t) {
      const pe = soft(P(t, 0.1, 0.8));
      em.style.opacity = pe; wd.style.opacity = pe;
      rise(l1, t, a); rise(l2, t, b); rise(l3, t, b2);
    };
  });

  // ---------- capa global: subtitulos y fundidos suaves ----------
  const subs = el('', '<div class="box"></div>', stage); subs.id = 'subs';
  subs.style.bottom = '70px';
  const fade = el('', '', stage, { position: 'absolute', inset: 0, background: '#000', zIndex: 80 });
  SCENES.forEach((s) => s.events.forEach((e) => EVENTS.push({ t: s.T.start + e.t, type: e.type })));
  EVENTS.sort((x, y) => x.t - y.t);
  window.EVENTS = EVENTS;
  const D = 0.35;

  window.seek = function (t) {
    const N = TL.scenes.length;
    let idx = TL.scenes.findIndex((s) => t >= s.start && t < s.start + s.dur);
    if (idx < 0) idx = N - 1;
    const b0 = TL.scenes[idx].start, b1 = idx < N - 1 ? TL.scenes[idx + 1].start : Infinity;
    let pair = null;
    if (idx > 0 && t - b0 < D) pair = [idx - 1, idx, (t - (b0 - D)) / (2 * D)];
    else if (b1 - t < D) pair = [idx, idx + 1, (t - (b1 - D)) / (2 * D)];
    SCENES.forEach((s, i) => { s.root.style.display = (pair ? i === pair[0] || i === pair[1] : i === idx) ? 'block' : 'none'; s.root.style.opacity = 1; s.root.style.zIndex = 1; });
    if (pair) {
      const [o, n, p] = pair;
      SCENES[o].update(t - TL.scenes[o].start); SCENES[n].update(t - TL.scenes[n].start);
      SCENES[n].root.style.zIndex = 2; SCENES[n].root.style.opacity = soft(p);
    } else SCENES[idx].update(t - TL.scenes[idx].start);
    const cue = TL.cues.find((c) => t >= c.start && t < c.end);
    if (cue) { subs.firstChild.textContent = cue.text; subs.style.opacity = P(t, cue.start, 0.12) * (1 - P(t, cue.end - 0.12, 0.12)); } else subs.style.opacity = 0;
    fade.style.opacity = Math.max(1 - P(t, 0, 0.6), P(t, TL.duration - 1.2, 1.1));
  };

  window.ready = (async function () {
    await document.fonts.ready;
    await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))));
    window.seek(0);
    return true;
  })();
})();
