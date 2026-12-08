/* Recreaciones de navegadores (Chrome, Edge, Firefox, Brave, Opera) en HTML/CSS.
 * Todo usa coordenadas fijas dentro de una ventana de 1400x860, asi el video puede
 * apuntar el cursor a cada boton sin medir el DOM. Sin logos oficiales: solo nombres
 * e iconos genericos. Son recreaciones ilustrativas, no capturas.
 */
(function () {
  'use strict';
  const BW = 1400, BH = 860, STRIP = 42, TOOL = 46, TOP = STRIP + TOOL;

  const h = (tag, cls, html, parent, style) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    if (style) Object.assign(n.style, style);
    if (parent) parent.appendChild(n);
    return n;
  };
  const at = (n, x, y, w, hh) => {
    n.style.left = x + 'px'; n.style.top = y + 'px';
    if (w != null) n.style.width = w + 'px';
    if (hh != null) n.style.height = hh + 'px';
    return n;
  };

  const SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    reload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    tune: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 4h6l-1 5 3 3H7l3-3z"/><path d="M12 15v5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    glasses: '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M6 10h52"/><path d="M14 10l4-8h28l4 8"/><circle cx="18" cy="28" r="8"/><circle cx="46" cy="28" r="8"/><path d="M26 28c2-3 10-3 12 0"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  };
  const MENU_ICON = {
    chrome: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
    edge: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    lines: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };

  const THEME = {
    chrome: { name: 'Chrome', strip: '#dfe4ec', tab: '#ffffff', tool: '#ffffff', omni: '#eef1f6', omniBorder: 'transparent', accent: '#1a73e8', menu: 'chrome', radius: 20 },
    edge: { name: 'Edge', strip: '#ececec', tab: '#f7f7f7', tool: '#f7f7f7', omni: '#ffffff', omniBorder: '#d6d6d6', accent: '#0f6cbd', menu: 'edge', radius: 8 },
    firefox: { name: 'Firefox', strip: '#f0f0f4', tab: '#ffffff', tool: '#f9f9fb', omni: '#f0f0f4', omniBorder: 'transparent', accent: '#0061e0', menu: 'lines', radius: 6 },
    brave: { name: 'Brave', strip: '#e8e8ef', tab: '#ffffff', tool: '#ffffff', omni: '#f1f1f6', omniBorder: 'transparent', accent: '#fb542b', menu: 'lines', radius: 10 },
    opera: { name: 'Opera', strip: '#eef0f3', tab: '#ffffff', tool: '#ffffff', omni: '#f2f3f6', omniBorder: 'transparent', accent: '#ff1b2d', menu: 'tune', radius: 10 },
  };

  // historial de ejemplo (sitios ficticios)
  const HISTORY = [
    ['10:42', 'Recetas fáciles de pollo al horno', 'recetas.ejemplo.com', '#f97316'],
    ['10:31', 'Pronóstico del clima para mañana', 'clima.ejemplo.com', '#0ea5e9'],
    ['10:15', 'Ofertas de zapatillas deportivas', 'mitienda.ejemplo.com', '#8b5cf6'],
    ['09:58', 'Noticias del día', 'noticias.ejemplo.com', '#ef4444'],
    ['09:40', 'Cómo hacer un currículum', 'aprende.ejemplo.com', '#22c55e'],
    ['09:12', 'Horarios del cine esta semana', 'cine.ejemplo.com', '#eab308'],
  ];
  const fav = (c, size) => `<span class="fav" style="background:${c};width:${size || 16}px;height:${size || 16}px"></span>`;

  // ---------------- ventana ----------------
  function browser(kind, opt) {
    opt = opt || {};
    const th = THEME[kind];
    const side = kind === 'opera' ? 52 : 0;
    const win = h('div', 'bw bw-' + kind, null, null, { width: BW + 'px', height: BH + 'px' });
    const strip = at(h('div', 'bw-strip', null, win, { background: th.strip }), 0, 0, BW, STRIP);
    if (kind === 'opera') h('span', 'op-mark', null, strip);
    const tab = at(h('div', 'bw-tab', `${fav(opt.favColor || '#94a3b8')}<span class="tt"></span><span class="tx">${SVG.x}</span>`, strip,
      { background: th.tab, borderRadius: kind === 'firefox' ? '6px' : '10px 10px 0 0' }), side + 10, kind === 'firefox' ? 5 : 6, 250, kind === 'firefox' ? 32 : 36);
    if (kind === 'firefox') tab.style.boxShadow = '0 1px 4px rgba(0,0,0,.18)';
    at(h('div', 'bw-plus', '+', strip), side + 270, 8, 28, 28);
    h('div', 'bw-ctrl', '<span>&#8212;</span><span>&#9744;</span><span>&#10005;</span>', strip);
    const tool = at(h('div', 'bw-tool', null, win, { background: th.tool }), 0, STRIP, BW, TOOL);
    h('div', 'bw-nav', `<i>${SVG.back}</i><i>${SVG.fwd}</i><i class="rl">${SVG.reload}</i>`, tool, { left: side + 10 + 'px' });
    const omni = at(h('div', 'bw-omni', `<i>${kind === 'brave' ? SVG.shield : SVG.lock}</i><span class="url"></span><i class="st">${SVG.star}</i>`, tool,
      { background: th.omni, borderRadius: th.radius + 'px', border: `1px solid ${th.omniBorder}` }), side + 132, 7, BW - side - 132 - 150, 32);
    h('div', 'bw-right', `<i>${SVG.user}</i><i class="menu">${kind === 'opera' ? SVG.tune : MENU_ICON[th.menu]}</i>`, tool);
    const load = at(h('div', 'bw-load', null, tool, { background: th.accent }), 0, TOOL - 3, 0, 3);
    const page = at(h('div', 'bw-page', null, win), side, TOP, BW - side, BH - TOP);
    let sidebar = null;
    if (kind === 'opera') {
      sidebar = at(h('div', 'op-side', `<i>${SVG.home}</i><i>${SVG.grid}</i><i>${SVG.chat}</i><i class="hist">${SVG.clock}</i><i>${SVG.gear}</i>`, win), 0, STRIP, side, BH - STRIP);
    }
    const B = {
      kind, el: win, page, tab, load, sidebar, theme: th, side,
      setTab(text, color) { tab.querySelector('.tt').textContent = text; if (color) tab.querySelector('.fav').style.background = color; },
      setUrl(text) { omni.querySelector('.url').innerHTML = text; },
      // centros de controles (coordenadas de ventana)
      menuBtn: { x: BW - 28, y: STRIP + TOOL / 2 },
      reloadBtn: { x: side + 10 + 76, y: STRIP + TOOL / 2 },
      historyIcon: kind === 'opera' ? { x: 26, y: STRIP + 18 + 3 * 46 + 16 } : null,
    };
    B.setTab(opt.tabTitle || 'Nueva pestaña');
    B.setUrl(opt.url || '');
    return B;
  }

  // ---------------- paginas de ejemplo ----------------
  function shopPage(parent, broken) {
    const p = h('div', 'shop' + (broken ? ' broken' : ''), null, parent);
    if (broken) {
      p.innerHTML = `<div class="b-head">Mi Tienda Online<br><a>Inicio</a> <a>Ofertas</a> <a>Contacto</a></div>
        <div class="b-grid">${[1, 2, 3, 4].map((i) => `<div class="b-card"><span class="b-img">&#128444;&#xFE0E; imagen_${i}.jpg</span><br>Producto ${i}<br>Bs ${i * 80}</div>`).join('')}</div>
        <div class="b-err">&#9888; No se pudo cargar estilos.css</div>`;
    } else {
      p.innerHTML = `<div class="s-head"><b>Mi Tienda</b><span>Inicio</span><span>Ofertas</span><span>Contacto</span><div class="s-cart">Carrito (0)</div></div>
        <div class="s-hero"><div><div class="s-h1">Ofertas de diciembre</div><div class="s-h2">Hasta 40% de descuento en zapatillas</div><div class="s-btn">Ver ofertas</div></div></div>
        <div class="s-grid">${['#8b5cf6', '#06b6d4', '#f97316', '#22c55e'].map((c, i) => `<div class="s-card"><div class="s-img" style="background:linear-gradient(135deg, ${c}, ${c}88)"></div>
        <div class="s-name">Zapatilla modelo ${['Run', 'Urban', 'Trail', 'Flex'][i]}</div><div class="s-price">Bs ${[349, 289, 410, 260][i]}</div></div>`).join('')}</div>`;
    }
    return p;
  }

  function incognitoPage(parent) {
    return h('div', 'incog', `<div class="ig-icon">${SVG.glasses}</div><div class="ig-t">Estás en modo incógnito</div>
      <div class="ig-d">Las páginas que veas en esta ventana no aparecerán en el historial del navegador, y las cookies se borran al cerrar todas las ventanas de incógnito.</div>`, parent);
  }

  // pagina de historial (Chrome / Brave / Edge / Opera). Devuelve filas con su centro vertical.
  function historyPage(parent, kind) {
    const th = THEME[kind];
    const W = BW - (kind === 'opera' ? 52 : 0);
    const p = h('div', 'hist hist-' + kind, null, parent);
    const head = at(h('div', 'h-head', `<div class="h-title">${kind === 'edge' ? 'Historial' : 'Historial'}</div>
      <div class="h-search"><i>${SVG.search}</i>Buscar en el historial</div>`, p), 0, 0, W, 64);
    if (kind === 'opera') h('div', 'h-clear', 'Borrar datos de navegación', head);
    const nav = at(h('div', 'h-nav', null, p), 0, 64, 250, BH - TOP - 64);
    const navItems = kind === 'edge' ? ['Todo', 'Recientemente cerradas', 'Pestañas de otros dispositivos']
      : kind === 'opera' ? ['Historial', 'Pestañas cerradas recientemente', 'Borrar datos de navegación']
        : [`Historial de ${th.name}`, 'Pestañas de otros dispositivos', 'Borrar datos de navegación'];
    navItems.forEach((t, i) => at(h('div', 'h-navi' + (i === 0 ? ' on' : ''), t + (i === 2 && kind !== 'edge' ? ` <i>${SVG.ext}</i>` : ''), nav,
      i === 0 ? { background: th.accent + '1f', color: th.accent } : null), 12, 10 + i * 44, 226, 38));
    const cx = 290, cw = W - cx - 60;
    const card = at(h('div', 'h-card', null, p), cx, 88, cw, 58 + HISTORY.length * 50);
    at(h('div', 'h-day', 'Hoy - martes, 8 de diciembre de 2026', card), 0, 0, cw, 52);
    const rows = HISTORY.map((r, i) => {
      const y = 52 + i * 50;
      const row = at(h('div', 'h-row', `<span class="h-cb"></span><span class="h-time">${r[0]}</span>${fav(r[3])}
        <span class="h-tt">${r[1]}</span><span class="h-dom">${r[2]}</span>
        <span class="h-act">${kind === 'edge' || kind === 'opera' ? SVG.x : MENU_ICON.chrome}</span>`, card), 0, y, cw, 50);
      return { el: row, x: cx, y: TOP + 88 + y + 25, act: { x: cx + cw - 34, y: 88 + y + 25 } };
    });
    // menu de cada fila (Chrome / Brave)
    const rowMenu = at(h('div', 'popup', `<div class="pi">Más del mismo sitio</div><div class="pi">Quitar del historial</div>`, p), cx + cw - 250, 0, 236, null);
    rowMenu.style.opacity = 0;
    return { el: p, card, rows, rowMenu, cx, cw, cardTop: 88 };
  }

  // menu principal (Chrome / Brave) con submenu Historial
  function mainMenu(parent, kind) {
    const items = [
      ['Nueva pestaña', 'Ctrl+T'], ['Nueva ventana', 'Ctrl+N'], [kind === 'brave' ? 'Nueva ventana privada' : 'Nueva ventana de incógnito', 'Ctrl+Mayús+N'], '-',
      ['Contraseñas y autocompletar', '›'], ['Historial', '›'], ['Descargas', 'Ctrl+J'], ['Favoritos y listas', '›'], ['Extensiones', '›'],
      ['Borrar datos de navegación...', 'Ctrl+Mayús+Supr'], '-', ['Imprimir...', 'Ctrl+P'], ['Buscar y editar', '›'], ['Configuración', ''], ['Ayuda', '›'],
    ];
    const W = 330, X = BW - W - 12, Y = TOP - 4;
    const m = at(h('div', 'popup menu', null, parent), X, Y, W, null);
    let y = 8;
    const pos = {};
    items.forEach((it) => {
      if (it === '-') { h('div', 'sep', null, m); y += 9; return; }
      h('div', 'pi', `<span>${it[0]}</span><span class="sc">${it[1]}</span>`, m);
      pos[it[0]] = { x: X + 30 + it[0].length * 4, y: Y + y + 17 };
      y += 34;
    });
    const sub = at(h('div', 'popup', `<div class="pi"><span>Historial</span><span class="sc">Ctrl+H</span></div>
      <div class="pi"><span>Pestañas cerradas recientemente</span><span class="sc"></span></div>`, parent), X - 300, pos.Historial.y - 25, 296, null);
    const subPos = { Historial: { x: X - 240, y: pos.Historial.y - 25 + 8 + 17 } };
    return { el: m, sub, pos, subPos };
  }

  // panel lateral de historial de Edge + su menu "..."
  function edgeFlyout(parent) {
    const X = BW - 390, Y = TOP + 4, W = 376;
    const f = at(h('div', 'popup edge-fly', null, parent), X, Y, W, 520);
    h('div', 'ef-head', `<b>Historial</b><span class="ef-ic"><i>${SVG.search}</i><i class="dots">${MENU_ICON.edge}</i><i>${SVG.pin}</i></span>`, f);
    h('div', 'ef-tabs', '<span class="on">Todo</span><span>Recientemente cerradas</span>', f);
    h('div', 'ef-day', 'Hoy', f);
    HISTORY.slice(0, 5).forEach((r) => h('div', 'ef-row', `${fav(r[3], 18)}<div><div class="ef-t">${r[1]}</div><div class="ef-d">${r[2]} · ${r[0]}</div></div>`, f));
    const dots = { x: X + W - 70, y: Y + 26 };
    const menu = at(h('div', 'popup', `<div class="pi">Abrir página del historial</div><div class="pi">Borrar datos de exploración</div><div class="pi">Ocultar el botón Historial</div>`, parent), X + W - 300, Y + 48, 290, null);
    return { el: f, menu, dots, openPage: { x: X + W - 200, y: Y + 48 + 8 + 17 } };
  }

  // ventana "Biblioteca" de Firefox + menu contextual
  function firefoxLibrary(parent) {
    const X = 250, Y = 150, W = 900, H = 500;
    const lib = at(h('div', 'ff-lib', null, parent), X, Y, W, H);
    h('div', 'fl-bar', '<span>Biblioteca</span><span class="fl-ctl">&#8212; &#9744; &#10005;</span>', lib);
    h('div', 'fl-tools', `<span>Organizar &#9662;</span><span>Vistas &#9662;</span><span class="fl-search"><i>${SVG.search}</i>Buscar en el historial</span>`, lib);
    h('div', 'fl-tree', `<div class="on">&#9662; ${SVG.clock.replace('<svg', '<svg width="14" height="14"')} Historial</div><div class="in">Hoy</div><div class="in">Últimos 7 días</div><div class="in">Este mes</div><div>Descargas</div><div>Etiquetas</div><div>Todos los marcadores</div>`, lib);
    const table = h('div', 'fl-table', '<div class="fl-th"><span>Nombre</span><span>Ubicación</span><span>Visitado por última vez</span></div>', lib);
    const rows = HISTORY.map((r, i) => {
      const row = h('div', 'fl-row', `<span>${fav(r[3], 14)} ${r[1]}</span><span>https://${r[2]}/</span><span>Hoy ${r[0]}</span>`, table);
      return { el: row, x: X + 240 + 160, y: Y + 34 + 40 + 30 + i * 30 + 15 };
    });
    const ctx = h('div', 'popup ctx', ['Abrir', 'Abrir en una nueva pestaña', 'Abrir en una nueva ventana', 'Abrir en una nueva ventana privada', '-', 'Eliminar página', 'Olvidar este sitio', '-', 'Copiar']
      .map((t) => (t === '-' ? '<div class="sep"></div>' : `<div class="pi">${t}</div>`)).join(''), parent);
    ctx.style.opacity = 0;
    return { el: lib, rows, ctx };
  }

  // ventana de borrado. kind: chrome | edge | firefox | adv (Brave/Opera con pestanas Basico/Avanzada)
  function clearDialog(parent, kind) {
    const W = kind === 'firefox' ? 540 : 560, X = (BW - W) / 2, Y = 120;
    const d = at(h('div', 'dlg dlg-' + kind, null, parent), X, Y, W, null);
    const titles = { chrome: 'Borrar datos de navegación', adv: 'Borrar datos de navegación', edge: 'Borrar datos de exploración', firefox: 'Borrar datos de navegación' };
    h('div', 'dl-title', titles[kind], d);
    let tabs = null;
    if (kind === 'adv') tabs = h('div', 'dl-tabs', '<span class="on">Básico</span><span>Configuración avanzada</span>', d);
    const sel = h('div', 'dl-field', `<label>${kind === 'firefox' ? 'Rango de tiempo a borrar' : 'Intervalo de tiempo'}</label><div class="dl-select"><span class="v">Últimas 24 horas</span><span>&#9662;</span></div>`, d);
    const rowsDef = {
      chrome: [['hist', 'Historial de navegación', 'Borra el historial y las búsquedas del cuadro de direcciones'],
        ['cookies', 'Cookies y otros datos de sitios', 'Cierra la sesión de la mayoría de los sitios'],
        ['cache', 'Archivos e imágenes almacenados en caché', 'Libera espacio. Algunos sitios pueden cargar más lento la próxima vez']],
      edge: [['hist', 'Historial de exploración', 'Elimina el historial de los dispositivos con sesión iniciada'],
        ['down', 'Historial de descargas', ''], ['cookies', 'Cookies y otros datos del sitio', 'Cierra la sesión de la mayoría de los sitios'],
        ['cache', 'Imágenes y archivos almacenados en caché', 'Libera espacio. Algunos sitios pueden cargar más lento']],
      firefox: [['hist', 'Historial', ''], ['cookies', 'Cookies y datos del sitio', 'Puede cerrar tu sesión en los sitios'],
        ['cache', 'Imágenes y archivos temporales en caché', ''], ['site', 'Configuraciones del sitio', '']],
      adv: [['hist', 'Historial de navegación', ''], ['down', 'Historial de descargas', ''], ['cookies', 'Cookies y otros datos de sitios', ''],
        ['cache', 'Archivos e imágenes almacenados en caché', ''], ['pass', 'Contraseñas y otros datos de inicio de sesión', ''],
        ['autofill', 'Datos de Autocompletar formularios', ''], ['site', 'Configuración de sitios', '']],
    }[kind];
    const list = h('div', 'dl-list', null, d);
    const checks = {};
    rowsDef.forEach((r, i) => {
      const row = h('div', 'dl-row' + (r[2] ? '' : ' slim'), `<span class="cb">${SVG.check}</span><div><div class="dl-rt">${r[1]}</div>${r[2] ? `<div class="dl-rd">${r[2]}</div>` : ''}</div>`, list);
      checks[r[0]] = { row, cb: row.querySelector('.cb'), i };
      if (kind === 'adv' && i > 3) row.style.display = 'none';
    });
    if (kind === 'chrome') h('div', 'dl-more', 'Más opciones', d);
    const btnText = { chrome: 'Eliminar datos', adv: 'Borrar datos', edge: 'Borrar ahora', firefox: 'Limpiar' }[kind];
    const btns = h('div', 'dl-btns', `<span class="b2">Cancelar</span><span class="b1">${btnText}</span>`, d);
    const opts = h('div', 'popup dl-opts', ['Última hora', 'Últimas 24 horas', 'Últimos 7 días', 'Últimas 4 semanas', kind === 'firefox' ? 'Todo' : 'Desde siempre']
      .map((t) => `<div class="pi">${t}</div>`).join(''), d);
    opts.style.opacity = 0;
    const D = {
      el: d, X, Y, W, checks, tabs, opts,
      setRange(text) { sel.querySelector('.v').textContent = text; },
      setCheck(key, on) { const c = checks[key]; if (c) c.cb.classList.toggle('on', !!on); },
      showAdvanced(on) {
        if (!tabs) return;
        tabs.children[0].classList.toggle('on', !on); tabs.children[1].classList.toggle('on', on);
        Object.values(checks).forEach((c) => { c.row.style.display = on || c.i <= 3 ? '' : 'none'; });
      },
      accent(color) { btns.querySelector('.b1').style.background = color; d.style.setProperty('--acc', color); },
    };
    return D;
  }
  // posiciones dentro del dialogo (medidas en el primer cuadro, tras cargar fuentes)
  function rel(el, root) {
    const a = el.getBoundingClientRect(), b = root.getBoundingClientRect();
    const s = b.width / root.offsetWidth || 1;
    return { x: (a.left - b.left) / s, y: (a.top - b.top) / s, w: a.width / s, h: a.height / s };
  }

  window.BROWSERS = { BW, BH, TOP, STRIP, TOOL, THEME, HISTORY, SVG, browser, shopPage, incognitoPage, historyPage, mainMenu, edgeFlyout, firefoxLibrary, clearDialog, rel, h, at };
})();
