/* Motor de la Oficina Virtual 2.0 (prototipo web): estado, rutas, plantilla, componentes y capas.
   Misma idea que E.PhoneApp del prototipo móvil: cada módulo registra sus pantallas con W.route(). */
(function () {
  'use strict';
  const W = window.W = {};
  const store = { get(k) { try { return localStorage.getItem('ov2.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('ov2.' + k, v); } catch (e) { /* sin almacenamiento */ } } };
  /* Barra lateral: abierta o retraída. Se recuerda en el navegador; la primera vez depende del ancho (abierta desde 1280 px). */
  W.s = { logged: false, theme: store.get('theme') || 'system', maint: { notice: false, global: false, module: null }, demo: false, pop: null, mobile: false, prefs: { faceId: true, twoStep: false, remember: true },
    side: store.get('side') || 'full', cts: 'varios', tele: true };
  /* Datos de la demostración. "uno" deja la cuenta con un solo contrato, que es el caso de la mayoría de los clientes. */
  W.SINGLE_NIC = '6100245';
  W.setContracts = mode => {
    const d = JSON.parse(JSON.stringify(window.EDS_DATA)), nic = W.SINGLE_NIC;
    if (mode === 'uno') {
      d.contracts = d.contracts.filter(x => x.nic === nic); d.payments = d.payments.filter(x => x.nic === nic); d.recurring = d.recurring.filter(x => x.nic === nic);
      d.recharges = d.recharges.filter(x => x.nic === nic); d.maintenances = d.maintenances.filter(x => x.nic === nic);
      Object.keys(d.requests).forEach(k => { d.requests[k] = d.requests[k].filter(x => x.nic === nic); });
      d.notifications = d.notifications.filter(n => !n.nic || n.nic === nic);
    }
    /* Telemedición: con un solo contrato se elige en el panel de demostración; con varios, Casa de campo es telemedido y Casa Alcarrizo no. */
    d.contracts.forEach(x => { x.tele = mode === 'uno' ? !!W.s.tele : !!x.tele; });
    document.getElementById('al-live')?.remove();
    W.s.cts = mode; W.data = d;
  };
  W.setContracts('varios');
  /* El diseño de un solo contrato depende de los datos, no de una bandera: si el cliente desasocia hasta quedar con uno, también aplica. */
  W.single = () => W.data.contracts.length === 1;
  W.railForced = () => window.innerWidth >= 900 && window.innerWidth < 1280;
  /* Fases: cada función se muestra solo si su fase (fases.js) ya está incluida. Sin fases.js, todo visible. */
  W.on = id => !window.FASES || window.FASES.on(id);
  W.embedded = () => !!(window.FASES && window.FASES.embedded);
  W.routes = {}; W.actions = {}; W.inputs = {}; W.p = {}; W.q = {}; W.path = '';

  /* ---------- utilidades ---------- */
  W.ic = (n, cls) => `<svg class="ic ${cls || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  W.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  W.fmt = (n, d = 2) => { const p = Number(n).toFixed(d).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p[1] ? '.' + p[1] : ''); };
  W.money = n => 'RD$ ' + W.fmt(n);
  W.num = s => parseFloat(String(s == null ? '' : s).replace(/[^0-9.]/g, '')) || 0;
  W.j = o => W.esc(JSON.stringify(o));
  W.contract = nic => W.data.contracts.find(c => c.nic === nic);
  W.debt = c => (c.invoices || []).reduce((a, i) => a + i.amount, 0);
  /* El estado "en mantenimiento" del circuito necesita el programa de mantenimientos (fase 3): en V1 se muestra como energizado. */
  W.circ = c => ({ on: ['Energizado', 'on', 'zap', 'p-ok'], off: ['No energizado', 'off', 'zap-off', 'p-ghost'], maint: !W.on('man-estado') ? ['Energizado', 'on', 'zap', 'p-ok'] : ['En mantenimiento', 'maint', 'zap', 'p-brand'] }[c.circuit] || ['—', 'off', 'zap-off', 'p-ghost']);
  W.later = (fn, ms) => setTimeout(fn, ms);
  W._charts = {}; W._chN = 0;
  W.fitCharts = () => document.querySelectorAll('svg.chart[data-ch]').forEach(svg => {
    const a = W._charts[svg.dataset.ch], w = Math.round(svg.getBoundingClientRect().width); if (!a || !w || +svg.dataset.w === w) return;
    const t = document.createElement('div'); t.innerHTML = W.c.chartSvg(a[0], a[1], a[2], w); const n = t.firstElementChild;
    svg.setAttribute('viewBox', n.getAttribute('viewBox')); svg.innerHTML = n.innerHTML; svg.dataset.w = w;
  });
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- navegación ---------- */
  /* Una pantalla por trámite, con los mismos grupos y nombres que la app. Solo dos pantallas reúnen dos cosas:
     Facturas (pendientes y anteriores) e Historial de pagos (pagos y transacciones en línea).
     [ruta, nombre, ícono, función de fases que la habilita, descripción para el menú del grupo en el celular] */
  W.SECTIONS = [
    { id: 'inicio', label: 'Inicio', icon: 'home', hub: 'inicio', items: [['inicio', 'Inicio', 'home'], ['contratos', 'Mis contratos', 'file-text', null, 'Detalle de cada contrato']] },
    { id: 'pagos', label: 'Pagos', icon: 'wallet', hub: 'menu/pagos', items: [
      ['pagos', 'Pagar facturas', 'wallet', null, 'Una, varias o todas las facturas'], ['pagos/expreso', 'Pago expreso', 'send', null, 'Paga el contrato de otra persona'],
      ['pagos/facturas', 'Facturas', 'receipt', null, 'Pendientes y anteriores en PDF'], ['pagos/historial', 'Historial de pagos', 'history', null, 'Pagos y transacciones en línea'],
      ['pagos/tarjetas', 'Tarjetas registradas', 'credit-card', null, 'Agrega, valida o elimina (máximo 5)'], ['pagos/recurrentes', 'Pagos recurrentes', 'repeat', null, 'Pagos automáticos antes del corte']] },
    { id: 'recargas', label: 'Recargas', icon: 'zap', hub: 'menu/recargas', items: [
      ['recargas', 'Recargar', 'zap', null, 'Recarga un contrato prepago'], ['recargas/balance', 'Consultar balance', 'gauge', null, 'Balance estimado del medidor'],
      ['recargas/historial', 'Historial de recargas', 'history', null, 'Recargas de un contrato prepago']] },
    { id: 'servicios', label: 'Servicios', icon: 'wrench', hub: 'menu/servicios', items: [
      ['servicios/averia', 'Reportar avería', 'zap-off', null, 'Falta de energía o riesgo de vida'], ['servicios/reclamo', 'Reclamación', 'alert-circle', null, 'Sobre el monto de una factura'],
      ['servicios/nuevo-contrato', 'Nuevo contrato', 'file-plus', null, 'Solicita el servicio para un inmueble'], ['servicios/solicitudes', 'Mis solicitudes', 'clipboard-list', null, 'Averías, reclamaciones y solicitudes'],
      ['servicios/consumo', 'Consumo', 'bar-chart', null, 'Mensual y teleconsumo diario'], ['servicios/mantenimientos', 'Mantenimientos', 'calendar-clock', 'man-programados', 'Trabajos programados en tu circuito']] },
    { id: 'perfil', label: 'Perfil', icon: 'user', hub: 'perfil', items: [['perfil', 'Mi cuenta', 'user']] }
  ];
  /* Con un solo contrato, Inicio ya es el contrato: "Mis contratos" no aparece en el menú. */
  W.navItems = () => W.SECTIONS.map(s => ({ s, items: s.items.filter(it => (!it[3] || W.on(it[3])) && !(it[0] === 'contratos' && W.single())) }));
  /* Funciones que encuentra el buscador de la cabecera (Ctrl+K): [nombre, ruta, consulta, ícono, palabras clave] */
  W.FUNCS = () => [
    ['Pagar facturas', 'pagos', { todo: 1 }, 'wallet', 'pagar pago factura deuda abono'],
    ['Pago expreso (contrato de otra persona)', 'pagos/expreso', null, 'send', 'expreso otro tercero'],
    ['Facturas y duplicados en PDF', 'pagos/facturas', null, 'receipt', 'duplicado factura pdf imprimir'],
    ['Historial de pagos', 'pagos/historial', null, 'history', 'historial pagos comprobante excel'],
    ['Transacciones en línea', 'pagos/historial', { tab: 'tx' }, 'folder', 'transacciones'],
    ['Tarjetas registradas', 'pagos/tarjetas', null, 'credit-card', 'tarjeta registrar validar'],
    ['Pagos recurrentes', 'pagos/recurrentes', null, 'repeat', 'recurrente automatico'],
    ['Recargar un contrato prepago', 'recargas', null, 'zap', 'recarga prepago'],
    ['Consultar balance prepago', 'recargas/balance', null, 'gauge', 'balance kwh prepago'],
    ['Historial de recargas', 'recargas/historial', null, 'history', 'recargas historial'],
    ['Reportar avería', 'servicios/averia', null, 'zap-off', 'averia luz apagon falta energia'],
    ['Hacer una reclamación', 'servicios/reclamo', null, 'alert-circle', 'reclamo reclamacion factura'],
    ['Solicitar un nuevo contrato', 'servicios/nuevo-contrato', null, 'file-plus', 'nuevo contrato solicitud'],
    ['Mis solicitudes', 'servicios/solicitudes', null, 'clipboard-list', 'seguimiento solicitudes averias reclamos'],
    ['Consumo de energía', 'servicios/consumo', null, 'bar-chart', 'consumo kwh teleconsumo grafica'],
    ['Asociar otro contrato', 'perfil/contratos', { add: 1 }, 'plus', 'asociar agregar contrato'],
    ['Mis datos', 'perfil/datos', null, 'user', 'correo telefono datos'],
    ['Cambiar contraseña', 'perfil/seguridad', null, 'key', 'contrasena clave seguridad'],
    ['Notificaciones', 'perfil/notificaciones', null, 'bell', 'avisos notificaciones'],
    ['Modo claro u oscuro', 'perfil/apariencia', null, 'moon', 'tema oscuro claro apariencia'],
    ['Ayuda y canales de atención', 'ayuda', null, 'help-circle', 'ayuda whatsapp oficinas telefono'],
    ...(W.on('man-programados') ? [['Mantenimientos programados', 'servicios/mantenimientos', null, 'calendar-clock', 'mantenimiento']] : [])
  ];
  W.route = (path, def) => { W.routes[path] = def; };
  /* Rutas anteriores: siguen funcionando y llevan a su lugar nuevo (enlaces de correos y favoritos). */
  W.redirect = (path, fn) => { W.routes[path] = { redirect: fn }; };
  const parse = () => {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [path, qs] = h.split('?');
    const q = {}; (qs || '').split('&').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); q[k] = v; });
    return { path: path || '', q };
  };
  const qstr = q => { const e = Object.entries(q || {}).filter(([, v]) => v != null && v !== ''); return e.length ? '?' + e.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&') : ''; };
  W.go = (path, q) => {
    const next = '#/' + path + qstr(q);
    if (location.hash === next) { W.p = {}; W.render(); } else location.hash = next;
  };
  W.norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  window.addEventListener('hashchange', () => { W.p = {}; W.s.pop = null; closeSide(); W.render(); window.scrollTo(0, 0); });

  /* ---------- tema ---------- */
  W.applyTheme = () => {
    const t = W.s.theme;
    if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
    store.set('theme', t);
  };

  /* ---------- plantilla ---------- */
  const secOf = path => (W.routes[path] && W.routes[path].sec) || path.split('/')[0];
  const navOf = path => (W.routes[path] && W.routes[path].nav) || path;
  W.pendingInvoices = () => W.data.contracts.reduce((a, x) => a + (x.invoices || []).length, 0);
  /* Menú lateral.
     - Abierto (desde 1280 px): los 5 grupos con todas sus pantallas. Si la ventana es baja (menos de 820 px, como 1366×768),
       solo queda abierto el grupo de la pantalla actual; los demás se abren con un clic y muestran cuántas opciones tienen.
     - Riel (retraído, o entre 900 y 1279 px como un iPad horizontal): un ícono por grupo. Al pulsar un grupo, el menú completo
       se abre por encima del contenido, sin empujarlo ni apretarlo.
     - Menos de 900 px: como la app, barra inferior con los 5 grupos (W.tabbar). */
  W.s.grp = {};
  const short = () => window.innerHeight < 820;
  const side = cur => {
    const on = navOf(cur), min = W.s.side === 'min', curSec = secOf(cur), nav = W.navItems();
    const isOpen = s => s.items.length <= 2 || !short() || s.id === curSec || W.s.grp[s.id];
    const item = (s, it, i) => `<button class="it ${on === it[0] ? 'on' : ''}" data-go="${it[0]}" ${on === it[0] ? 'aria-current="page"' : ''}>${W.ic(it[2])}<span class="lbl">${it[1]}</span>${W.s.maint.module === s.id && i === 0 ? `<span class="pill p-brand mt" title="En mantenimiento">${W.ic('wrench')}</span>` : ''}</button>`;
    const full = nav.map(({ s, items }) => isOpen(s)
      ? `<div class="grp" role="group" aria-label="${s.label}">${short() && items.length > 2 && s.id !== curSec ? `<button class="g gbtn" data-a="grpT" data-g="${s.id}" aria-expanded="true">${s.label}${W.ic('chevron-down', 'sm')}</button>` : `<span class="g" aria-hidden="true">${s.label}</span>`}${items.map((it, i) => item(s, it, i)).join('')}</div>`
      : `<div class="grp"><button class="it gh" data-a="grpT" data-g="${s.id}" aria-expanded="false">${W.ic(s.icon)}<span class="lbl">${s.label}</span><span class="n">${items.length}</span>${W.ic('chevron-right', 'sm')}</button></div>`).join('');
    const railBtn = (icon, label, act, ds, isOn) => `<button class="ri ${isOn ? 'on' : ''}" ${act} ${ds || ''} data-tip="${label}" aria-label="${label}" ${isOn ? 'aria-current="page"' : ''}>${W.ic(icon)}</button>`;
    const rail = `<div class="w-rail">${nav.map(({ s, items }) => s.id === 'inicio'
      ? items.map(it => railBtn(it[2], it[1], `data-go="${it[0]}"`, '', on === it[0])).join('') + '<span class="rsep"></span>'
      : s.id === 'perfil' ? '<span class="rsep"></span>' + railBtn(s.icon, 'Mi cuenta', 'data-go="perfil"', '', curSec === 'perfil')
      : railBtn(s.icon, s.label, 'data-a="sideOpen"', `data-g="${s.id}"`, curSec === s.id)).join('')}</div>`;
    return `<aside class="w-side" id="side" aria-label="Menú principal">
      <div class="w-side-h"><img class="logo" src="img/logo-edesur-blanco.png" alt="Edesur Dominicana"><button class="w-sidebtn" data-a="sideToggle" aria-controls="side" aria-expanded="${!min}" aria-label="${min ? 'Abrir el menú lateral' : 'Retraer el menú lateral'}" data-tip="${min ? 'Abrir el menú' : 'Retraer el menú'} · tecla [">${W.ic(min ? 'chevron-right' : 'chevron-left')}</button></div>
      <nav class="w-nav">${full}</nav>${rail}
      <div class="foot"><button data-go="ayuda" data-tip="Ayuda y canales">${W.ic('help-circle', 'sm')}<span class="lbl">Ayuda y canales</span></button><button data-a="logout" data-tip="Cerrar sesión">${W.ic('log-out', 'sm')}<span class="lbl">Cerrar sesión</span></button>${window.FASES && !W.embedded() ? `<span class="t-xs lbl fz">${FASES.PHASES[FASES.phase - 1].name} · ${FASES.PHASES[FASES.phase - 1].title}</span>` : ''}</div>
    </aside>`;
  };
  /* Pantallas raíz de cada pestaña del celular: llevan el logo. Las demás llevan "atrás" y el título, como en la app. */
  const ROOTS = ['inicio', 'menu/pagos', 'menu/recargas', 'menu/servicios', 'perfil'];
  const backOf = (r, cur) => r.back || (cur.startsWith('perfil/') ? 'perfil' : (W.SECTIONS.find(s => s.id === secOf(cur)) || {}).hub || 'inicio');
  const top = (r, cur) => {
    const sec = W.SECTIONS.find(s => s.id === secOf(cur));
    const unread = W.avisos().filter(n => n.unread).length;
    const u = W.data.user, n = W.data.contracts.length, root = ROOTS.includes(cur);
    const crumb = sec && cur !== 'inicio' && !ROOTS.includes(cur) ? `<span>${sec.id === 'inicio' ? 'Inicio' : sec.label}</span>${W.ic('chevron-right', 'sm')}` : '';
    return `<header class="w-top ${root ? 'is-root' : ''}">
      ${root ? '' : `<button class="w-iconbtn m-back" data-go="${backOf(r, cur)}" aria-label="Atrás">${W.ic('chevron-left')}</button>`}
      <img class="m-logo lt" src="img/logo-edesur.png" alt="Edesur Dominicana"><img class="m-logo dk" src="img/logo-edesur-blanco.png" alt="Edesur Dominicana"><span class="m-title">${W.esc(r.title)}</span>
      <div class="crumbs">${crumb}<b>${W.esc(r.title)}</b></div>
      <div class="w-sbox"><label class="w-search">${W.ic('search', 'sm')}<input id="gsearch" data-in="gsearch" placeholder="${W.single() ? 'Buscar una función' : 'Buscar contrato o función'}" value="${W.esc(W.s.gq || '')}" autocomplete="off" aria-label="Buscar contratos y funciones" aria-keyshortcuts="Control+K" aria-expanded="${W.s.pop === 'search'}"><kbd>Ctrl K</kbd></label>${W.s.pop === 'search' ? popover('search') : ''}</div>
      <button class="w-iconbtn m-bell" data-a="pop" data-k="notif" aria-label="Avisos${unread ? ` (${unread} sin leer)` : ''}">${W.ic('bell')}${unread ? '<span class="dot"></span>' : ''}</button>
      <button class="w-user" data-a="pop" data-k="user" aria-label="Menú de la cuenta"><span class="w-avatar">${u.first[0]}${u.name.split(' ')[1][0]}</span><span><span class="nm">${W.esc(u.first)} ${W.esc(u.name.split(' ')[1])}</span><small>${n} contrato${n === 1 ? '' : 's'}</small></span>${W.ic('chevron-down', 'sm')}</button>
      ${W.s.pop && W.s.pop !== 'search' && W.s.pop !== 'ctsel' ? popover(W.s.pop) : ''}
    </header>`;
  };
  const popover = k => {
    if (k === 'notif') {
      /* V1: avisos calculados con los datos que ya se cargan + los push que lleguen en la sesión. Un historial de avisos necesita backend. */
      const list = !W.on('av-historial') ? [...W.avisos().filter(n => n.live), ...(W.derived ? W.derived() : [])] : [...W.avisos(), ...(W.derived ? W.derived() : [])];
      return `<div class="pop" role="dialog" aria-label="Avisos"><div class="row between" style="padding:10px 0 4px"><b>Avisos</b><button class="btn ter sm" data-a="readAll">Marcar como leídos</button></div>${list.map(n => n.go ? W.c.avisoGo(n) : W.c.aviso(n)).join('') || W.c.empty('bell', 'No tienes avisos')}<button class="btn sec sm block" style="margin-top:10px" data-go="perfil/notificaciones">${W.ic('sliders', 'sm')}Elegir qué avisos recibir</button></div>`;
    }
    if (k === 'user') return `<div class="pop" style="width:280px"><div class="menu">${[['perfil', 'user', 'Mi cuenta', null], ['perfil/seguridad', 'shield', 'Seguridad', null], ['perfil/apariencia', 'moon', 'Apariencia', null], ['ayuda', 'help-circle', 'Ayuda y canales', null]].map(m => `<button data-go="${m[0]}" ${m[3] ? `data-q="${W.j(m[3])}"` : ''}><span class="mi">${W.ic(m[1], 'sm')}</span><b>${m[2]}</b></button>`).join('')}<button data-a="logout"><span class="mi c-bad">${W.ic('log-out', 'sm')}</span><b class="c-bad">Cerrar sesión</b></button></div></div>`;
    if (k === 'search') {
      /* Sin texto: las funciones más usadas. Con texto: funciones y contratos (sin tildes ni mayúsculas). */
      const q = W.norm(W.s.gq).trim();
      const fx = W.FUNCS().filter(f => !q || W.norm(f[0] + ' ' + f[4]).includes(q)).slice(0, q ? 6 : 7);
      const cts = q && !W.single() ? W.data.contracts.filter(c => W.norm(c.nic + ' ' + c.alias + ' ' + c.address).includes(q)).slice(0, 5) : [];
      return `<div class="pop spop" role="dialog" aria-label="Resultados de búsqueda">${fx.length ? `<div class="t-xs" style="padding:8px 0 2px">${q ? 'Funciones' : 'Lo que más se usa'}</div><div class="pick">${fx.map(f => `<button data-go="${f[1]}" ${f[2] ? `data-q="${W.j(f[2])}"` : ''}><span class="bolt sm" style="background:var(--a-brand-soft);color:var(--a-accent)">${W.ic(f[3])}</span><span class="col"><b>${W.c.hl(f[0], W.s.gq && W.s.gq.trim())}</b></span></button>`).join('')}</div>` : ''}${cts.length ? '<div class="t-xs" style="padding:8px 0 2px">Contratos</div>' : ''}<div class="pick">${cts.map(c => `<button data-go="contratos" data-q="${W.j({ nic: c.nic })}">${W.c.bolt(c, true)}<span class="col"><b>${W.c.hl(c.alias, W.s.gq.trim())}</b><small>${W.c.hl(c.nic, W.s.gq.trim())}${W.on('pre-tipo') ? ' · ' + (c.type === 'prepago' ? 'Prepago' : 'Pospago') : ''}</small></span></button>`).join('')}</div>${!cts.length && !fx.length ? W.c.empty('search', 'Sin resultados', 'Prueba con "pagar", "avería" o un NIC.') : ''}</div>`;
    }
    return '';
  };
  const tabbar = cur => `<nav class="w-tabbar" aria-label="Navegación">${W.SECTIONS.map(s => `<button class="${secOf(cur) === s.id ? 'on' : ''}" data-go="${s.hub}" ${secOf(cur) === s.id ? 'aria-current="page"' : ''}>${W.ic(s.icon)}${s.label}</button>`).join('')}</nav>`;
  const banners = () => W.s.maint.notice ? `<div class="w-banners">${W.c.banner({ kind: 'warn', icon: 'calendar-clock', title: 'Mantenimiento programado', body: 'La Oficina Virtual y la app estarán en mantenimiento el sábado 18 de octubre de 10:00 p. m. a 2:00 a. m. Realiza tus pagos antes.', acts: `<button class="btn ter sm" data-a="hideNotice">Entendido</button>` })}</div>` : '';
  const demo = () => W.embedded() ? '' : `<button class="demo-fab no-print" data-a="demo">${W.ic('sliders', 'sm')}Demostración</button>${W.s.demo ? `<div class="demo no-print" role="dialog" aria-label="Panel de demostración">
      <h3>Panel de demostración</h3><span class="t-xs">Controles solo del prototipo. Datos ficticios.</span>
      ${window.FASES ? `<div class="grp"><b>Fase</b><div class="bts">${FASES.PHASES.map(f => `<button class="${FASES.phase === f.n ? 'on' : ''}" data-a="dPhase" data-v="${f.n}">${f.name}</button>`).join('')}</div><span class="t-xs">${FASES.PHASES[FASES.phase - 1].title}: ${FASES.PHASES[FASES.phase - 1].desc}</span></div>` : ''}
      <div class="grp"><b>Sesión</b><div class="bts"><button class="${W.s.logged ? 'on' : ''}" data-a="dLogin">Con sesión</button><button class="${!W.s.logged ? 'on' : ''}" data-a="logout">Sin sesión</button></div></div>
      <div class="grp"><b>Contratos de la cuenta</b><div class="bts"><button class="${W.s.cts === 'uno' ? 'on' : ''}" data-a="dCts" data-v="uno">Uno (la mayoría)</button><button class="${W.s.cts !== 'uno' ? 'on' : ''}" data-a="dCts" data-v="varios">Varios (7)</button></div></div>
      <div class="grp"><b>Cuenta de un contrato: medición</b><div class="bts"><button class="${W.s.tele ? 'on' : ''}" data-a="dTele" data-v="1">Telemedido</button><button class="${!W.s.tele ? 'on' : ''}" data-a="dTele" data-v="0">Sin telemedición</button></div><span class="t-xs">Casa de campo (6100245). Con varios contratos, Casa de campo es telemedido y Casa Alcarrizo no.</span></div>
      <div class="grp"><b>Tema</b><div class="bts">${[['light', 'Claro'], ['dark', 'Oscuro'], ['system', 'Sistema']].map(t => `<button class="${W.s.theme === t[0] ? 'on' : ''}" data-a="setTheme" data-v="${t[0]}">${t[1]}</button>`).join('')}</div></div>
      <div class="grp"><b>Vista</b><div class="bts"><button class="${!W.s.mobile ? 'on' : ''}" data-a="dView" data-v="0">${W.ic('monitor', 'sm')} Escritorio</button><button class="${W.s.mobile ? 'on' : ''}" data-a="dView" data-v="1">${W.ic('smartphone', 'sm')} Teléfono</button></div><span class="t-xs">"Teléfono" angosta la página para ver cómo responde en el navegador del celular.</span></div>
      <div class="grp"><b>Mantenimiento (configuración remota)</b><div class="bts"><button class="${W.s.maint.notice ? 'on' : ''}" data-a="dMaint" data-v="notice">Aviso programado</button><button class="${W.s.maint.module === 'pagos' ? 'on' : ''}" data-a="dMaint" data-v="pagos">Módulo Pagos</button><button class="${W.s.maint.module === 'recargas' ? 'on' : ''}" data-a="dMaint" data-v="recargas">Módulo Recargas</button><button class="${W.s.maint.global ? 'on' : ''}" data-a="dMaint" data-v="global">Global</button><button data-a="dMaint" data-v="open">Todo abierto</button></div></div>
      ${W.controlesAlerta()}
      <div class="grp"><b>Avisos en vivo</b><div class="bts"><button data-a="dPush" data-v="invoice">Factura disponible</button><button data-a="dPush" data-v="outage">Avería en el sector</button><button data-a="dPush" data-v="recharge">Recarga acreditada</button><button data-a="dIdle">Aviso de inactividad</button></div>${!W.on('av-push') ? '<span class="t-xs">Los avisos de averías y recargas llegan en la fase de avisos personalizados.</span>' : ''}</div>
      <div class="grp"><b>Recorridos</b><div class="bts"><button data-a="dTour" data-v="payAll">Pagar varios contratos</button><button data-a="dTour" data-v="abono">Abono</button><button data-a="dTour" data-v="averiaDup">Avería duplicada</button><button data-a="dTour" data-v="register">Registro con contratos</button><button data-a="dTour" data-v="tracking">Seguimiento</button></div></div>
    </div>` : ''}`;

  W.render = () => {
    const { path, q } = parse(); W.path = path; W.q = q;
    const root = $('#app');
    const focus = document.activeElement && document.activeElement.id ? { id: document.activeElement.id, s: document.activeElement.selectionStart, e: document.activeElement.selectionEnd } : null;
    document.body.classList.toggle('frame-mobile', W.s.mobile);
    if (W.s.maint.global) { root.innerHTML = W.c.globalMaint() + demo(); return; }
    let r = W.routes[path];
    if (r && r.redirect) { const t = r.redirect(q); try { history.replaceState(null, '', location.pathname + location.search + '#/' + t[0] + qstr(t[1])); } catch (e) { location.hash = '#/' + t[0] + qstr(t[1]); return; } W.render(); return; }
    if (!r) { W.go(W.s.logged ? 'inicio' : 'acceso'); return; }
    if (!r.public && !W.s.logged) { W.go('acceso'); return; }
    hideTip();
    if (r.public) {
      root.innerHTML = r.render(W.p, q) + demo();
    } else {
      const blocked = W.s.maint.module && W.s.maint.module === r.sec;
      root.innerHTML = `<a class="sr" href="#contenido">Saltar al contenido</a><div class="w-app ${W.s.side === 'min' || W.railForced() ? 'side-min' : ''} ${W.single() ? 'one-ct' : ''}">${side(path)}<div class="w-main">${top(r, path)}${banners()}<main class="w-content ${r.wide ? 'wide' : ''}" id="contenido" tabindex="-1">${blocked ? W.c.moduleMaint(r.sec) : r.render(W.p, q)}</main></div></div>${tabbar(path)}${demo()}`;
    }
    document.title = (r.title ? r.title + ' · ' : '') + 'Oficina Virtual Edesur';
    if (r.mount && !(W.s.maint.module && W.s.maint.module === r.sec)) r.mount(root, W.p, q);
    W._charts = Object.fromEntries(Object.entries(W._charts).filter(([k]) => document.querySelector(`[data-ch="${k}"]`)));
    W.fitCharts();
    if (focus) { const el = document.getElementById(focus.id); if (el) { el.focus(); try { el.setSelectionRange(focus.s, focus.e); } catch (e) { /* campo sin selección */ } } }
  };
  W.set = patch => { Object.assign(W.p, patch); W.render(); };

  /* ---------- eventos ---------- */
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-a],[data-go]');
    if (!el) { if (W.s.pop && !ev.target.closest('.pop,.w-sbox')) { W.s.pop = null; W.render(); } return; }
    if (el.dataset.go != null) { ev.preventDefault(); const q = el.dataset.q ? JSON.parse(el.dataset.q) : undefined; W.s.pop = null; W.s.gq = ''; W.go(el.dataset.go, q); return; }
    const fn = W.actions[el.dataset.a];
    if (fn) { ev.preventDefault(); fn(el.dataset, el, ev); }
  });
  document.addEventListener('input', ev => {
    const el = ev.target; const k = el.dataset && el.dataset.in;
    if (!k) return;
    if (W.inputs[k]) W.inputs[k](el.value, el); else { W.p[el.dataset.k || k] = el.value; if (el.dataset.r != null) W.render(); }
  });
  const typing = el => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  const openSearch = () => { W.s.pop = 'search'; W.render(); const s = $('#gsearch'); if (s) { s.focus(); try { s.setSelectionRange(s.value.length, s.value.length); } catch (e) { /* sin selección */ } } };
  document.addEventListener('keydown', ev => {
    const t = ev.target;
    if ((ev.key === 'Enter' || ev.key === ' ') && t.getAttribute && t.getAttribute('role') === 'link' && t.dataset.go != null) { ev.preventDefault(); t.click(); return; }
    if (ev.key === 'Escape') { if (layerOpen()) closeLayer(); else if (W.s.pop) { W.s.pop = null; W.render(); } }
    if (!W.s.logged || W.routes[W.path] && W.routes[W.path].public) return;
    /* Ctrl+K (o Cmd+K) y "/" abren el buscador de contratos y funciones */
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openSearch(); return; }
    if (ev.key === '/' && !typing(t)) { ev.preventDefault(); openSearch(); return; }
    /* "[" abre o retrae la barra lateral */
    if (ev.key === '[' && !typing(t) && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); W.actions.sideToggle(); return; }
    if (t.id === 'gsearch' && ev.key === 'Enter') { const first = $('.spop [data-go]'); if (first) { ev.preventDefault(); first.click(); } }
    if (t.id === 'gsearch' && ev.key === 'ArrowDown') { const first = $('.spop [data-go]'); if (first) { ev.preventDefault(); first.focus(); } }
  });
  document.addEventListener('focusin', ev => { if (ev.target.id === 'gsearch' && W.s.pop !== 'search') { W.s.pop = 'search'; W.render(); } });
  W.inputs.gsearch = v => { W.s.gq = v; W.s.pop = 'search'; W.render(); };

  /* Globo con el nombre de cada destino cuando la barra lateral está retraída (por mouse o teclado). */
  const tipEl = () => { let t = document.getElementById('sidetip'); if (!t) { t = document.createElement('div'); t.id = 'sidetip'; t.className = 'sidetip'; t.setAttribute('aria-hidden', 'true'); document.body.appendChild(t); } return t; };
  function hideTip() { const t = document.getElementById('sidetip'); if (t) t.classList.remove('in'); }
  const showTip = el => {
    if (!el || !el.closest('.w-app.side-min .w-side') || el.closest('.w-side.open')) { hideTip(); return; }
    const r = el.getBoundingClientRect(), t = tipEl();
    t.textContent = el.dataset.tip; t.style.top = (r.top + r.height / 2) + 'px'; t.style.left = (r.right + 12) + 'px'; t.classList.add('in');
  };
  document.addEventListener('mouseover', ev => showTip(ev.target.closest && ev.target.closest('[data-tip]')));
  document.addEventListener('focusin', ev => showTip(ev.target.closest && ev.target.closest('[data-tip]')));
  document.addEventListener('focusout', hideTip);

  Object.assign(W.actions, {
    theme() { const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (W.s.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); W.s.theme = dark ? 'light' : 'dark'; W.applyTheme(); W.render(); },
    setTheme(ds) { W.s.theme = ds.v; W.applyTheme(); W.render(); },
    pop(ds) { W.s.pop = W.s.pop === ds.k ? null : ds.k; W.render(); },
    readAll() { W.data.notifications.forEach(n => { n.unread = false; }); W.render(); },
    openSide() { const s = $('#side'); if (s) { s.classList.add('open'); openScrim(closeSide); } },
    sideToggle() {
      /* Entre 900 y 1279 px el menú siempre está en riel: el botón lo abre por encima del contenido. */
      if (W.railForced() || document.querySelector('#side.open')) { if (document.querySelector('#side.open')) closeSide(); else W.actions.sideOpen({}); return; }
      W.s.side = W.s.side === 'min' ? 'full' : 'min'; store.set('side', W.s.side); W.render(); const b = $('.w-sidebtn'); if (b) b.focus();
    },
    sideOpen(ds) { W.s.grp = ds.g ? { [ds.g]: true } : {}; W.render(); const s = $('#side'); if (s) { s.classList.add('open'); openScrim(closeSide); const f = s.querySelector('.w-nav .it'); if (f) f.focus(); } },
    grpT(ds) { W.s.grp[ds.g] = !W.s.grp[ds.g]; const open = !!$('#side.open'); W.render(); if (open) { const s = $('#side'); if (s) s.classList.add('open'); } const b = $(`[data-a="grpT"][data-g="${ds.g}"]`); if (b) b.focus(); },
    dTele(ds) { W.s.tele = ds.v === '1'; W.setContracts(W.s.cts); W.p = {}; W.render(); },
    dCts(ds) { W.setContracts(ds.v); W.p = {}; W.s.bal = {}; W.render(); W.toast(ds.v === 'uno' ? 'Cuenta con un solo contrato' : 'Cuenta con 7 contratos', 'file-text'); },
    logout() { W.s.logged = false; W.s.pop = null; W.go('acceso'); },
    demo() { W.s.demo = !W.s.demo; W.render(); },
    dLogin() { W.s.logged = true; W.go('inicio'); },
    dView(ds) { W.s.mobile = ds.v === '1'; W.render(); },
    hideNotice() { W.s.maint.notice = false; W.render(); },
    dMaint(ds) {
      const m = W.s.maint;
      if (ds.v === 'notice') m.notice = !m.notice;
      if (ds.v === 'pagos' || ds.v === 'recargas') { m.module = m.module === ds.v ? null : ds.v; m.global = false; if (m.module) { if (!W.s.logged) W.s.logged = true; W.go(m.module === 'pagos' ? 'pagos' : 'recargas'); return; } }
      if (ds.v === 'global') { m.global = true; m.module = null; }
      if (ds.v === 'open') { m.global = false; m.module = null; m.notice = false; W.toast('Servicio restablecido', 'check-circle'); }
      W.render();
    },
    dPush(ds) { W.pushDemo(ds.v); },
    dPhase(ds) { document.getElementById('al-live')?.remove(); FASES.setPhase(+ds.v); W.p = {}; W.render(); W.toast(FASES.PHASES[+ds.v - 1].name + ' · ' + FASES.PHASES[+ds.v - 1].title, 'layers'); },
    /* WCAG 2.2.1: avisar antes de cerrar la sesión por inactividad (límite remoto Param/InactivityLimit). */
    dIdle() { W.s.demo = false; W.render(); W.dialog({ title: 'Tu sesión está por cerrarse', text: 'Por seguridad cerraremos tu sesión en 60 segundos por inactividad. ¿Quieres seguir conectado?', ok: 'Seguir conectado', cancel: 'Cerrar sesión', onCancel: () => W.actions.logout() }, () => W.toast('Sesión extendida', 'check-circle')); },
    dTour(ds) { W.s.demo = false; (W.tours[ds.v] || (() => {}))(); },
    /* Recharge/GetBalance/{nic}: una consulta solo cuando el cliente la pide. */
    cardBal(ds) { W.s.bal = W.s.bal || {}; W.s.bal[ds.nic] = 'load'; W.render(); setTimeout(() => { W.s.bal[ds.nic] = 'ok'; W.render(); }, 650); }
  });
  W.tours = {};

  /* ---------- capas: panel lateral / inferior, diálogo, toast ---------- */
  const layer = () => $('#layer');
  let onScrimClose = null;
  const openScrim = cb => { onScrimClose = cb; const s = document.createElement('div'); s.className = 'scrim'; s.addEventListener('click', () => (onScrimClose || closeLayer)()); layer().appendChild(s); requestAnimationFrame(() => s.classList.add('in')); };
  const layerOpen = () => !!layer().children.length;
  function closeSide() { const s = $('#side.open'); if (s) s.classList.remove('open'); const sc = layer().querySelector('.scrim'); if (sc && !layer().querySelector('.sheet,.dialog')) { sc.remove(); } }
  /* Foco accesible: al abrir se mueve dentro del panel, Tab no se sale de él y al cerrar vuelve a donde estaba. */
  let opener = null;
  const FOCUSABLE = 'button:not([disabled]),input,textarea,select,[href],[tabindex]:not([tabindex="-1"])';
  const trap = el => el.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab') return;
    const f = [...el.querySelectorAll(FOCUSABLE)]; if (!f.length) return;
    if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
    else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
  });
  const closeLayer = () => {
    const nodes = [...layer().children]; if (!nodes.length) return;
    nodes.forEach(n => { n.classList.remove('in'); }); setTimeout(() => nodes.forEach(n => n.remove()), 220); closeSide();
    if (opener && document.contains(opener)) { const o = opener; setTimeout(() => o.focus(), 0); } opener = null;
  };
  W.closeSheet = closeLayer;
  /* En escritorio se abre como panel lateral; en pantallas pequeñas, como panel inferior: el mismo componente. */
  W.sheet = o => {
    const prev = opener || document.activeElement;
    closeLayer();
    setTimeout(() => {
      opener = prev;
      openScrim(closeLayer);
      const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'sh-title');
      el.innerHTML = `<div class="sh-h"><div class="col"><h2 id="sh-title">${W.esc(o.title)}</h2>${o.sub ? `<p>${o.sub}</p>` : ''}</div><button class="x" data-a="closeSheet" aria-label="Cerrar">${W.ic('x', 'sm')}</button></div>${o.search ? `<div class="sh-s"><label class="inp">${W.ic('search', 'sm')}<input id="sh-q" placeholder="${W.esc(o.searchPh || 'Buscar')}" autocomplete="off" aria-label="${W.esc(o.searchPh || 'Buscar')}"></label></div>` : ''}<div class="sh-b">${o.body || ''}</div>${o.foot ? `<div class="sh-f">${o.foot}</div>` : ''}`;
      layer().appendChild(el); trap(el);
      requestAnimationFrame(() => el.classList.add('in'));
      if (o.search) { const qi = el.querySelector('#sh-q'); qi.addEventListener('input', () => o.onSearch(qi.value, el.querySelector('.sh-b'))); setTimeout(() => qi.focus(), 260); }
      else setTimeout(() => { const f = el.querySelector('.sh-b ' + FOCUSABLE) || el.querySelector('.x'); if (f) f.focus(); }, 260);
      if (o.mount) o.mount(el);
    }, layerOpen() ? 230 : 0);
  };
  W.actions.closeSheet = closeLayer;
  W.pick = (o, cb) => {
    const list = q => {
      const ql = (q || '').toLowerCase();
      const it = o.items.filter(x => !ql || (x.v + ' ' + (x.label || '') + ' ' + (x.sub || '')).toLowerCase().includes(ql));
      return it.length ? `<div class="pick">${it.map(x => `<button data-pick="${W.esc(x.v)}" class="${o.value === x.v ? 'on' : ''}">${x.lead || (x.icon ? `<span class="bolt sm" style="background:var(--a-muted);color:var(--a-t1)">${W.ic(x.icon)}</span>` : '')}<span class="col grow"><b>${W.c.hl(x.label || x.v, ql)}</b>${x.sub ? `<small>${W.c.hl(x.sub, ql)}</small>` : ''}</span>${o.value === x.v ? W.ic('check', 'c-brand') : ''}</button>`).join('')}</div>` : W.c.empty('search', 'Sin resultados para esa búsqueda');
    };
    W.sheet({ title: o.title, sub: o.sub, search: o.search !== false && o.items.length > 6, searchPh: o.searchPh, body: list(''), onSearch: (q, b) => { b.innerHTML = list(q); }, foot: o.foot,
      mount: el => el.addEventListener('click', ev => { const b = ev.target.closest('[data-pick]'); if (b) { closeLayer(); cb(b.dataset.pick); } }) });
  };
  W.pickContract = (o, cb) => {
    const only = W.data.contracts.filter(o.filter || (() => true));
    if (only.length === 1 && !o.all) { cb(only[0].nic); return; }
    const items = only.map(c => ({ v: c.nic, label: c.alias, sub: `${c.nic} · ${W.on('pre-tipo') ? (c.type === 'prepago' ? 'Prepago' : 'Pospago') + ' · ' : ''}${c.address}`, lead: W.c.bolt(c, true) }));
    if (o.all) items.unshift({ v: 'all', label: 'Todos los contratos', icon: 'layers' });
    W.pick({ title: o.title || 'Elige un contrato', sub: o.sub, value: o.value, items, searchPh: 'Buscar por NIC, alias o dirección', search: true, foot: o.add ? `<button class="btn sec" data-a="go" data-to="perfil/contratos" data-q="${W.j({ add: 1 })}">${W.ic('plus', 'sm')}Asociar otro contrato</button>` : '' }, cb);
  };
  W.actions.go = ds => { closeLayer(); W.go(ds.to, ds.q ? JSON.parse(ds.q) : undefined); };
  W.dialog = (o, ok) => {
    const prev = opener || document.activeElement;
    closeLayer();
    setTimeout(() => {
      opener = prev;
      openScrim(closeLayer);
      const el = document.createElement('div'); el.className = 'dialog'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'dlg-title'); el.setAttribute('aria-describedby', 'dlg-text');
      el.innerHTML = `<h2 id="dlg-title">${W.esc(o.title)}</h2><p id="dlg-text">${o.text}</p><div class="acts"><button class="btn sec" id="dlg-no">${o.cancel || 'Cancelar'}</button><button class="btn ${o.okKind === 'danger' ? 'navy' : 'pri'}" id="dlg-ok" style="${o.okKind === 'danger' ? 'background:var(--a-bad)' : ''}">${o.ok || 'Aceptar'}</button></div>`;
      layer().appendChild(el); trap(el); requestAnimationFrame(() => el.classList.add('in'));
      el.querySelector('#dlg-ok').addEventListener('click', () => { closeLayer(); ok && ok(); });
      el.querySelector('#dlg-no').addEventListener('click', () => { closeLayer(); o.onCancel && o.onCancel(); });
      setTimeout(() => el.querySelector('#dlg-ok').focus(), 200);
    }, layerOpen() ? 230 : 0);
  };
  W.toast = (msg, icon) => { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${W.ic(icon || 'check-circle')}${msg}`; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3200); };
  W.busy = (msg, ms) => new Promise(res => { const b = document.createElement('div'); b.className = 'busy'; b.innerHTML = `<div class="box"><span class="spin"></span>${msg}</div>`; document.body.appendChild(b); setTimeout(() => { b.remove(); res(); }, ms || 900); });
  W.pushDemo = (kind, nic) => {
    if (Alertas.opciones.some(x => x[0] === kind)) return W.demoAlerta(kind, nic);
    const map = {
      maint: { kind: 'maint', title: 'Mantenimiento en tu zona', body: 'Casa de campo · NIC 6100245 · Mañana de 9:00 a. m. a 1:00 p. m.', nic: '6100245' },
      invoice: { kind: 'invoice', title: 'Factura disponible', body: 'Local Bella Vista · RD$ 3,214.60, vence el 28 de noviembre.', nic: '6100611' },
      outage: { kind: 'outage', title: 'Se ha reportado una avería', body: 'Hay una avería en el sector de tu contrato 6100427 (Apartamento de mamá). Ya hay una brigada asignada.', nic: '6100427' },
      recharge: { kind: 'recharge', title: 'Recarga acreditada', body: 'Tu recarga de RD$ 500.00 al contrato 6100427 fue aplicada al medidor.', nic: '6100427' }
    };
    const n = Object.assign({ id: 'n' + Date.now(), ago: 'Ahora', unread: true, live: true }, map[kind]);
    W.data.notifications.unshift(n); W.render(); W.toast(n.title, 'bell');
  };

  /* ---------- componentes compartidos ---------- */
  /* Campos que eligen un contrato: con un solo contrato se muestran fijos, sin selector. */
  const CT_PICK = new Set(['avCt', 'rcCt', 'hpCt', 'csCt', 'dupCt', 'hSel', 'rcPick', 'blPick', 'rhCt']);
  const NK = { outage: ['zap-off', 'var(--a-bad-soft)', 'var(--a-bad)'], maint: ['calendar-clock', 'var(--a-brand-soft)', 'var(--a-brand-text)'], resolved: ['check-circle', 'var(--a-ok-soft)', 'var(--a-ok)'], invoice: ['file-text', 'var(--a-navy-soft)', 'var(--a-navy)'], cut: ['alert-triangle', 'var(--a-warn-soft)', 'var(--a-warn)'], recharge: ['zap', 'var(--a-ok-soft)', 'var(--a-ok)'], low: ['battery-low', 'var(--a-warn-soft)', 'var(--a-warn)'] };
  W.NK = NK;
  const c = W.c = {
    hl: (s, q) => { s = W.esc(s); if (!q) return s; const i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? s : s.slice(0, i) + '<mark>' + s.slice(i, i + q.length) + '</mark>' + s.slice(i + q.length); },
    /* Encabezado de página. Dentro de una pantalla compuesta (W._noPh) no se repite. */
    ph: (title, sub, acts) => W._noPh ? '' : `<div class="w-ph"><div><h1>${W.esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`,
    pill: (t, k, i) => `<span class="pill ${k || ''}">${i ? W.ic(i) : ''}${t}</span>`,
    typePill: ct => !W.on('pre-tipo') ? '' : ct.type === 'prepago' ? c.pill('Prepago', 'p-navy') : c.pill('Pospago', 'p-ghost'),
    /* Rayito de cada contrato: energizado o no energizado desde la fase 1; "En mantenimiento" desde la fase 4 (W.circ). */
    bolt: (ct, sm) => { const x = W.circ(ct); return `<span class="bolt ${x[1]} ${sm ? 'sm' : ''}" title="${x[0]}">${W.ic(x[2])}</span>`; },
    circuit: ct => { const x = W.circ(ct); return `<div class="row" style="gap:12px">${c.bolt(ct)}<span class="col"><b>Circuito ${ct.circuitCode[0]} · ${x[0]}</b><span class="t-sm">${W.on('man-estado') && ct.circuit === 'maint' && ct.maint ? `${ct.maint.when}, de ${ct.maint.from} a ${ct.maint.to}` : W.on('av-sector') ? (ct.outage ? 'Hay una avería reportada en tu sector' : 'Sin incidencias reportadas') : 'CT ' + ct.circuitCode[1]}</span></span></div>`; },
    btn: (label, o = {}) => `<button class="btn ${o.kind || 'pri'} ${o.sm ? 'sm' : ''} ${o.block ? 'block' : ''}" ${o.go ? `data-go="${o.go}"` : `data-a="${o.a}"`} ${o.q ? `data-q="${W.j(o.q)}"` : ''} ${o.ds || ''} ${o.disabled ? 'disabled' : ''}>${o.icon ? W.ic(o.icon, 'sm') : ''}${label}</button>`,
    field: o => W.single() && CT_PICK.has(o.a) && o.value ? `<div class="field ${o.cls || ''}">${o.label ? `<span class="lbl">${W.esc(o.label)}</span>` : ''}<div class="inp static">${o.lead || ''}<span class="grow">${o.value}</span></div>${o.hint ? `<span class="hint ${o.hintKind || ''}">${o.hint}</span>` : ''}</div>` : `<div class="field ${o.cls || ''}">${o.label ? `<span class="lbl">${W.esc(o.label)}</span>` : ''}<button class="inp" data-a="${o.a}" ${o.ds || ''} aria-haspopup="dialog" aria-label="${W.esc((o.label ? o.label + ': ' : '') + String(o.value || o.ph || 'Selecciona').replace(/<[^>]+>/g, ''))}" ${o.disabled ? 'disabled' : ''}>${o.lead || ''}<span class="grow ${o.value ? '' : 'ph'}">${o.value || W.esc(o.ph || 'Selecciona')}</span>${W.ic(o.icon || 'chevron-down', 'sm c-t2')}</button>${o.hint ? `<span class="hint ${o.hintKind || ''}">${o.hint}</span>` : ''}</div>`,
    input: o => `<div class="field ${o.cls || ''}">${o.label ? `<label for="${o.id}">${W.esc(o.label)}</label>` : ''}<span class="inp ${o.state || ''}">${o.pre ? `<span class="pre">${o.pre}</span>` : ''}<input id="${o.id}" data-in="${o.in || 'f'}" data-k="${o.k || o.id}" ${o.r ? 'data-r' : ''} value="${W.esc(o.value == null ? '' : o.value)}" placeholder="${W.esc(o.ph || '')}" ${o.type ? `type="${o.type}"` : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} autocomplete="${o.ac || 'off'}">${o.after || ''}</span>${o.hint ? `<span class="hint ${o.hintKind || ''}">${o.hint}</span>` : ''}</div>`,
    area: o => `<div class="field ${o.cls || ''}">${o.label ? `<label for="${o.id}">${W.esc(o.label)}</label>` : ''}<span class="inp area"><textarea id="${o.id}" data-in="f" data-k="${o.k || o.id}" placeholder="${W.esc(o.ph || '')}">${W.esc(o.value || '')}</textarea></span></div>`,
    banner: o => `<div class="banner ${o.kind || ''}">${W.ic(o.icon || 'info')}<div class="grow"><b>${o.title}</b>${o.body ? `<p>${o.body}</p>` : ''}</div>${o.acts ? `<div class="acts">${o.acts}</div>` : ''}</div>`,
    kv: (rows, cls) => `<dl class="kv ${cls || ''}">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`,
    steps: (cur, labels) => `<div class="steps">${labels.map((l, i) => `<div class="st ${i + 1 < cur ? 'done' : i + 1 === cur ? 'on' : ''}"><span class="n">${i + 1 < cur ? W.ic('check', 'sm') : i + 1}</span><span>${l}</span></div>`).join('')}</div>`,
    tl: items => `<div class="tl">${items.map(it => `<div class="it ${it.done ? 'done' : it.cur ? 'cur' : ''}"><span class="dotc">${it.done ? W.ic('check') : ''}</span><span class="col"><b>${it.t}</b><small>${it.d || ''}</small></span></div>`).join('')}</div>`,
    empty: (i, t, sub) => `<div class="empty">${W.ic(i)}<b>${t}</b>${sub ? `<span class="t-sm">${sub}</span>` : ''}</div>`,
    check: on => `<span class="check ${on ? 'on' : ''}">${on ? W.ic('check') : ''}</span>`,
    toggle: (on, a, ds, label) => `<button class="toggle ${on ? 'on' : ''}" data-a="${a}" ${ds || ''} role="switch" aria-checked="${!!on}" aria-label="${W.esc(label || '')}"></button>`,
    seg: (opts, val, a) => `<div class="seg">${opts.map(o => `<button class="${val === o[0] ? 'on' : ''}" data-a="${a}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`,
    avisoGo: a => { const k = NK[a.kind] || NK.invoice; return `<button class="av" data-go="${a.go[0]}" data-q="${W.j(a.go[1])}"><span class="ai" style="background:${k[1]};color:${k[2]}">${W.ic(k[0], 'sm')}</span><span class="col grow"><b>${W.esc(a.title)}</b><p>${W.esc(a.body)}</p></span></button>`; },
    aviso: n => { const k = NK[n.kind] || NK.invoice; return `<button class="av ${n.unread ? 'unread' : ''}" data-a="openAviso" data-id="${n.id}"><span class="ai" style="background:${k[1]};color:${k[2]}">${W.ic(k[0], 'sm')}</span><span class="col grow"><b>${W.esc(n.title)}</b><p>${W.esc(n.body)}</p></span><span class="ago">${n.ago}</span></button>`; },
    /* La gráfica se dibuja primero a 640 de ancho y, ya en pantalla, se vuelve a dibujar con su ancho real (W.fitCharts):
       así las barras se adaptan al espacio sin estirar los textos de los ejes. */
    chart: (vals, labels, o = {}) => {
      const id = 'ch' + (++W._chN); W._charts[id] = [vals, labels, o];
      return c.chartSvg(vals, labels, o, 640).replace('<svg class="chart"', `<svg class="chart" data-ch="${id}"`);
    },
    chartSvg: (vals, labels, o, w) => {
      const h = 220, pl = 36, pb = 24, max = Math.max(...vals) * 1.15, bw = (w - pl) / vals.length;
      const y = v => h - pb - (v / max) * (h - pb - 10);
      const grid = [0, .5, 1].map(f => { const v = max * f; return `<line class="gl" x1="${pl}" x2="${w}" y1="${y(v)}" y2="${y(v)}"/><text x="0" y="${y(v) + 4}">${o.money ? (v / 1000).toFixed(1) + 'k' : Math.round(v)}</text>`; }).join('');
      const xs = labels.map((l, i) => `<text x="${pl + i * bw + bw / 2}" y="${h - 6}" text-anchor="middle">${l}</text>`).join('');
      const body = o.line
        ? `<polyline class="line" points="${vals.map((v, i) => `${pl + i * bw + bw / 2},${y(v)}`).join(' ')}"/>${vals.map((v, i) => `<circle class="dot" cx="${pl + i * bw + bw / 2}" cy="${y(v)}" r="4"><title>${labels[i]}: ${o.money ? W.money(v) : W.fmt(v, 0) + ' kWh'}</title></circle>`).join('')}`
        : vals.map((v, i) => `<rect class="bar ${i === vals.length - 1 ? 'last' : ''}" x="${pl + i * bw + bw / 2 - Math.min(bw * .64, 44) / 2}" y="${y(v)}" width="${Math.min(bw * .64, 44)}" height="${h - pb - y(v)}" rx="5"><title>${labels[i]}: ${o.money ? W.money(v) : W.fmt(v, 0) + ' kWh'}</title></rect>`).join('');
      return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${W.esc(o.label || 'Gráfica de consumo')}">${grid}${body}${xs}</svg>`;
    },
    /* Fases 1 y 2: lista de contratos más el circuito de cada uno (energizado o no), sin distinguir prepago.
       Fase 3: tipo y balance de cada contrato. */
    contractCard: (ct, o = {}) => {
      const d = W.debt(ct), x = W.circ(ct), info = W.on('pre-info'), pre = ct.type === 'prepago' && W.on('pre-tipo'), shown = W.s.bal && W.s.bal[ct.nic];
      const bal = !pre ? '' : info || shown === 'ok'
        ? `<div><span class="t-sm">Balance estimado</span><div class="amt ${ct.balance < 1 ? 'c-bad' : ''}">${W.fmt(ct.balance)} <small class="t-sm" style="font-size:14px">kWh</small></div></div>`
        : shown === 'load' ? '<div><span class="t-sm">Balance estimado</span><div class="sk" style="height:28px;width:120px;margin-top:4px"></div></div>'
        : `<div><span class="t-sm">Balance estimado</span><div><button class="btn sec sm" data-a="cardBal" data-nic="${ct.nic}">${W.ic('gauge', 'sm')}Consultar balance</button></div></div>`;
      const debtPill = d ? c.pill(`${ct.invoices.length} pendiente${ct.invoices.length > 1 ? 's' : ''}`, ct.invoices.length >= 3 ? 'p-warn' : 'p-brand') : c.pill('Al día', 'p-ok');
      const meta = info
        ? `<span class="row" style="gap:6px">${c.pill(x[0], x[3])}</span><span>${pre ? 'Estimado ' + ct.estimated : d ? 'Vence ' + ct.due : 'Sin deuda'}</span>`
        : `<span>${pre ? c.pill('Prepago', 'p-navy') : debtPill}</span><span>${pre ? (shown === 'ok' ? 'Estimado ' + ct.estimated : '') : d ? 'Vence ' + ct.due : 'Sin deuda'}</span>`;
      return `<article class="card ct ${pre ? 't-pre' : 't-post'} ${o.sel ? 'sel' : ''}" role="link" tabindex="0" data-go="contratos" data-q="${W.j({ nic: ct.nic })}" aria-label="${W.esc(ct.alias)}, contrato ${ct.nic}, ${x[0]}">
        <div class="top">${c.bolt(ct)}<span class="col grow"><span class="row between"><span class="alias">${W.esc(ct.alias)}</span>${c.typePill(ct)}</span><span class="t-sm num">NIC ${ct.nic}</span><span class="addr">${W.esc(ct.address)}</span></span></div>
        ${pre ? bal : `<div><span class="t-sm">${d ? `${ct.invoices.length} factura${ct.invoices.length > 1 ? 's' : ''} pendiente${ct.invoices.length > 1 ? 's' : ''}` : 'Al día'}</span><div class="amt">${W.money(d)}</div></div>`}
        <div class="meta">${meta}</div>
        ${o.acts ? c.ctActs(ct, true) : ''}
      </article>`;
    },
    moduleMaint: sec => `<div class="modmaint"><div><span class="mi">${W.ic('wrench')}</span><h2 class="w-h2">${({ pagos: 'Pagos', recargas: 'Recargas', servicios: 'Servicios' })[sec] || 'Este módulo'} está en mantenimiento</h2><p class="t-body" style="max-width:440px;margin:8px auto 18px">Estamos mejorando este servicio. El resto de la Oficina Virtual funciona con normalidad. Vuelve a intentarlo en unos minutos.</p>${c.btn('Ir al inicio', { go: 'inicio', kind: 'sec' })}</div></div>`,
    globalMaint: () => `<div class="gmaint"><div class="box"><img src="img/logo-edesur-blanco.png" alt="Edesur" style="height:44px;margin-bottom:28px"><span class="mi">${W.ic('wrench')}</span><h1>La Oficina Virtual está en mantenimiento</h1><p>Estamos haciendo mejoras para servirte mejor. Volvemos hoy a las 2:00 a. m.</p><p style="margin-top:22px">¿Una emergencia o avería? Llama al <b style="color:var(--a-on)">809-683-9393</b> (24/7) o escríbenos por WhatsApp.</p></div></div>`
  };

  W.actions.openAviso = ds => {
    const n = W.data.notifications.find(x => x.id === ds.id); if (!n) return;
    n.unread = false; W.s.pop = null;
    if (n.caso) return W.abrirAlerta(n.caso);
    if (n.kind === 'outage' || n.kind === 'resolved') W.go('servicios/solicitudes', { nic: n.nic });
    else if (n.kind === 'maint') W.go('contratos', { nic: n.nic });
    else if (n.kind === 'recharge') W.go('recargas', { nic: n.nic });
    else if (n.kind === 'invoice' || n.kind === 'cut') W.go('pagos', { nic: n.nic });
    else W.render();
  };

  /* ---------- control desde el comparativo (misma interfaz que la app: refresh, goto, maint, push, theme) ---------- */
  W.PROTO = {
    refresh() { document.getElementById('al-live')?.remove(); W.closeSheet(); W.s.pop = null; W.p = {}; W.render(); },
    goto(t) {
      W.closeSheet(); W.s.pop = null; W.s.demo = false;
      W.s.maint.global = false; W.s.maint.module = t.maint || null;
      W.s.logged = !t.pub;
      W.go(t.route, t.q);
      setTimeout(() => {
        if (t.p) W.set(Object.assign({}, t.p));
        if (t.pop) { W.s.pop = t.pop; W.render(); }
        if (t.act === 'info') W.info('canales');
        if (t.act === 'sgDet' && W.data.requests.averias.length) W.actions.sgDet({ t: 'averias', i: '0' });
        window.scrollTo(0, 0);
      }, 80);
    },
    maint(kind) {
      const m = W.s.maint; m.notice = kind === 'notice'; m.global = kind === 'global'; m.module = kind === 'pagos' || kind === 'recargas' ? kind : null;
      if (m.module) { W.s.logged = true; W.go(m.module === 'pagos' ? 'pagos' : 'recargas'); } else W.render();
    },
    /* Cuenta con un solo contrato o con varios (igual que en la app) */
    contracts(mode) { W.setContracts(mode === 'uno' ? 'uno' : 'varios'); W.closeSheet(); W.p = {}; W.s.bal = {}; W.render(); },
    tele(on) { W.s.tele = !!on; W.setContracts(W.s.cts); W.p = {}; W.render(); },
    push(kind, nic) { W.pushDemo(kind, nic); },
    openAlert(nic) { const x = W.data.casos?.[nic]; if (x) W.go('servicios/alerta', { id: x.id }); },
    theme(t) { W.s.theme = t; W.applyTheme(); W.render(); }
  };

  /* ---------- arranque ---------- */
  W.start = () => {
    fetch('icons.svg').then(r => r.text()).then(t => { document.getElementById('sprite').innerHTML = t; }).catch(() => {});
    W.applyTheme();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (W.s.theme === 'system') W.render(); });
    if (!location.hash) location.hash = '#/acceso';
    W.render();
    /* La altura de la ventana decide si los grupos del menú se pliegan: se vuelve a dibujar solo al cruzar el límite. */
    /* También al cruzar los 900 y 1280 px de ancho (el menú pasa a riel o a barra inferior). */
    let fitT; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(W.fitCharts, 120); });
    let wasShort = short(), wasRail = W.railForced();
    window.addEventListener('resize', () => { if (short() !== wasShort || W.railForced() !== wasRail) { wasShort = short(); wasRail = W.railForced(); if (W.s.logged) W.render(); } });
  };
})();
