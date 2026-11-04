/* Página: escenarios, recorrido, comparador antes/ahora, panel de avisos, calculadora y tema. */
(function () {
  'use strict';
  const E = window.EDS, $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const SC = E.scenarios;

  /* ---------- scenarios (one per tour step / still phone) ---------- */
  const scrollBody = (app, y, ms) => app.later(() => { const b = app.dev.querySelector('.m-body'); if (b) b.scrollTo({ top: y, behavior: app.still ? 'auto' : 'smooth' }); }, ms == null ? 650 : ms);
  Object.assign(SC, {
    welcome: a => a.reset(false),
    faceid: a => { a.reset(false); a.later(() => E.screens.welcome.actions.faceLogin(a), 500); },
    moreInfo: a => { a.reset(false); a.go('moreInfo'); },
    register1: a => { a.reset(false); a.go('register', { step: 1 }); a.later(() => E.screens.register.actions.rCountry(a), a.still ? 0 : 450); },
    otp: a => { a.reset(false); a.go('register', { step: 3, left: 58, otp: '45', mail: 'carolina.pena@ejemplo.com', docType: 'Cédula', country: 'República Dominicana' }); },
    registerWelcome: a => { a.reset(false); a.go('registerContracts', {}); },
    registerNone: a => { a.reset(false); a.go('registerContracts', { none: true }); },
    quickPay: a => { a.reset(true); E.actions.quickPay(a); },
    quickRecharge: a => { a.reset(true); E.actions.quickRecharge(a, {}); },
    contractEdit: a => { a.reset(true); a.goTab('perfil', 'contracts', { manage: true }); a.go('contractEdit', { nic: '6100245' }); },
    assoc: a => { a.reset(true); a.goTab('perfil', 'contracts', { manage: true }); a.go('addContract', {}); },
    home: a => a.reset(true),
    carousel: a => { a.reset(true); a.later(() => { const car = a.dev.querySelector('.m-carousel'); if (car) car.scrollTo({ left: 216, behavior: a.still ? 'auto' : 'smooth' }); }, 600); },
    notifications: a => { a.reset(true); a.go('notifications'); },
    postpaid: a => { a.reset(true); a.go('contract', { nic: '6100245' }); },
    prepaid: a => { a.reset(true); a.go('contract', { nic: '6100427', loaded: true }); },
    chart: a => { a.reset(true); a.go('contract', { nic: '6100245', loaded: true, period: '12', type: 'line' }); scrollBody(a, 470); },
    heroContract: a => { a.reset(true); a.go('contract', { nic: '6100245', loaded: true }); },
    pagosHub: a => { a.reset(true); a.tab('pagos'); },
    payAll: a => { a.reset(true); a.goTab('pagos', 'payAccount', { nics: ['6100536', '6100245', '6100852'] }); a.later(() => E.openInvoiceSheet(a), a.still ? 0 : 500); },
    payAllNow: a => { a.reset(true); a.goTab('pagos', 'payAccount', { nic: '6100536' }); E.openInvoiceSheet(a); },
    abono: a => { a.reset(true); a.goTab('pagos', 'abono', { nic: '6100536', amt: '1,500.00' }); },
    cards: a => { a.reset(true); a.goTab('pagos', 'cards', { tab: 'pending' }); },
    cardValidate: a => { a.reset(true); a.goTab('pagos', 'cardValidate', { id: 'c4' }); },
    addCard: a => { a.reset(true); a.goTab('pagos', 'addCard', { bank: 'Banco Popular', num: true, exp: true, cvv: true, name: true }); scrollBody(a, 260); },
    expressPay: a => { a.reset(true); a.goTab('pagos', 'expressPay', { q: true, found: true, sel: ['61007770044', '61007770045'] }); scrollBody(a, 420); },
    contractsAll: a => { a.reset(true); a.go('contracts', { q: 'casa' }); },
    recharge: a => { a.reset(true); a.goTab('recargas', 'recharge', { nic: '6100427', amt: 500 }); scrollBody(a, 190); },
    rechargeHub: a => { a.reset(true); a.tab('recargas'); },
    rechargeHistory: a => { a.reset(true); a.goTab('recargas', 'rechargeHistory', {}); },
    averiaSheet: a => { a.reset(true); a.goTab('servicios', 'averia', { nic: '6100427', motive: 'Riesgo de vida' }); const open = () => { E.screens.averia.actions.avSub(a); a.sheetSet({ q: 'transf' }); }; a.still ? open() : a.later(open, 500); },
    averiaDup: a => { a.reset(true); a.goTab('servicios', 'averia', { nic: '6100318', motive: 'Falta de energía' }); },
    tracking: a => { a.reset(true); a.goTab('servicios', 'trackingDetail', { kind: 'averias', i: 0 }); },
    servicesHub: a => { a.reset(true); a.tab('servicios'); },
    newContractStreet: a => { a.reset(true); a.goTab('servicios', 'newContract', { step: 2, prov: 'Distrito Nacional', mun: 'Santo Domingo de Guzmán', sec: 'Bella Vista' }); const open = () => { E.screens.newContract.actions.ncStreet(a, { pre: '' }); a.sheetSet({ q: 'av' }); }; a.still ? open() : a.later(open, 500); },
    profile: a => { a.reset(true); a.tab('perfil'); },
    security: a => { a.reset(true); a.goTab('perfil', 'security'); },
    notifPrefs: a => { a.reset(true); a.goTab('perfil', 'notifPrefs'); }
  });

  /* ---------- still phones ---------- */
  const still = (id, sc, force) => { const el = document.getElementById(id); if (!el) return null; const a = new E.PhoneApp(el, { still: true, force }); a.scenario(sc); return a; };
  still('heroA', 'heroContract');
  still('heroB', 'home');
  still('heroC', 'payAllNow', 'dark');
  still('duoL', 'home', 'light');
  still('duoD', 'home', 'dark');

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const sysDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : sysDark();
  const apps = [];
  const paintThemeBtn = () => {
    const d = isDark(), b = $('#themeBtn');
    b.querySelector('use').setAttribute('href', d ? '#i-sun' : '#i-moon');
    b.querySelector('span').textContent = d ? 'Modo claro' : 'Modo oscuro';
  };
  const setTheme = mode => {
    if (mode === 'system') delete root.dataset.theme; else root.dataset.theme = mode;
    try { localStorage.setItem('edesur-theme', mode); } catch (e) { /* storage unavailable */ }
    apps.forEach(a => { a.s.prefs.theme = mode; if (a.cur && a.cur.id === 'appearance') a.render(null); });
    paintThemeBtn();
  };
  E.onTheme = setTheme;
  try { const t = localStorage.getItem('edesur-theme'); if (t === 'dark' || t === 'light') root.dataset.theme = t; } catch (e) { /* storage unavailable */ }
  paintThemeBtn();
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintThemeBtn); } catch (e) { /* older browsers */ }
  $('#themeBtn').addEventListener('click', () => setTheme(isDark() ? 'light' : 'dark'));
  $('#tourTheme').addEventListener('click', () => setTheme(isDark() ? 'light' : 'dark'));

  /* ---------- tour ---------- */
  const GROUPS = [
    { k: 'Bienvenida y acceso', t: 'Entrar ya no es un trámite', d: 'Usuario recordado, Face ID e información pública disponible antes de iniciar sesión.', steps: [
      ['faceid', 'Acceder con Face ID', 'El cliente entra en un segundo, sin escribir usuario ni contraseña.'],
      ['moreInfo', 'Más información sin sesión', 'Centro 24/7, canales de pago, WhatsApp y redes, sin tener cuenta.'],
      ['register1', 'Registro guiado en 4 pasos', 'Selectores tipo panel con buscador y cédula validada con datos precargados.'],
      ['otp', 'Verificación por correo', 'Código de 6 dígitos enviado al correo, en lugar de preguntas de seguridad.', 'Mejora'],
      ['registerWelcome', 'Bienvenida con sus contratos', 'Al crear la cuenta mostramos los contratos a su nombre para asociarlos.'],
      ['registerNone', 'Si no hay contratos a su nombre', 'Asocia el primero con NIC, referencia de pago y alias. Toda cuenta tiene al menos uno.']] },
    { k: 'Inicio', t: 'Todo el contexto del cliente en una pantalla', d: 'Sus contratos con su tipo y el estado del circuito, y accesos rápidos que dicen exactamente qué hacen.', steps: [
      ['home', 'Inicio centrado en el cliente', 'Contratos y accesos rápidos; los avisos llegan a la campana, sin recargar la pantalla.'],
      ['carousel', 'Contratos deslizables', 'Hasta 5 a la vista, cada uno con su tipo: prepago o pospago. El rayo indica el circuito.'],
      ['quickPay', 'Pago rápido', 'Selecciona todos los contratos y trae todas las facturas pendientes en un solo pago.'],
      ['quickRecharge', 'Realizar una recarga', 'Empieza con el selector de contrato abierto.'],
      ['contractsAll', 'Buscar entre todos los contratos', 'Desde el sexto contrato, se buscan por NIC, alias o dirección.'],
      ['notifications', 'Notificaciones útiles', 'Avería en el sector, mantenimiento, factura disponible y riesgo de corte.', 'Mejora']] },
    { k: 'Contratos', t: 'Un solo listado, dos tipos de detalle', d: 'Pospago con deuda y facturas; prepago con balance, energía en tránsito y recarga directa.', steps: [
      ['postpaid', 'Detalle pospago', 'Carga independiente, monto adeudado, pagar ahora y ver factura.'],
      ['prepaid', 'Detalle prepago', 'Balance estimado en kWh, energía en tránsito y estado del circuito.'],
      ['chart', 'Gráficas que se adaptan', 'Cambie kWh o RD$, 6 o 12 meses, barras o línea.']] },
    { k: 'Pagos', t: 'Pagar en menos pasos', d: 'Contrato preseleccionado, todas las facturas en un toque, el abono identificado y tarjetas validadas por el cliente.', steps: [
      ['pagosHub', 'Pagos en un solo lugar', 'Pagar arriba; gestionar tarjetas, recurrentes e historial abajo.'],
      ['payAll', 'Varios contratos en un pago', 'Elija los contratos y sus facturas en paneles; el total se actualiza al instante.'],
      ['abono', 'Abono identificado', 'Queda claro que es un pago parcial que no evita la suspensión.'],
      ['expressPay', 'Pago expreso', 'Paga la factura de otra persona; solo con tarjeta ingresada en el momento.'],
      ['addCard', 'Registrar tarjeta', 'Con cédula del titular y cargo de verificación; máximo 5 por cuenta.'],
      ['cardValidate', 'Validar tarjeta', 'El cliente ingresa el monto del cargo; hasta entonces no queda registrada.']] },
    { k: 'Recargas', t: 'Recargar es un paso, no una búsqueda', d: 'Los contratos prepago quedan guardados: se elige el contrato, el monto y la tarjeta. El balance se consulta por contrato, sin cargar todos a la vez.', steps: [
      ['recharge', 'Recarga en un paso', 'Contrato guardado, montos rápidos y tarjeta registrada.'],
      ['rechargeHistory', 'Historial completo', 'Fecha, código de aprobación y estado de cada recarga.']] },
    { k: 'Servicios', t: 'Solicitar y dar seguimiento en el mismo lugar', d: 'Paneles con buscador en lugar de ruedas, y cada solicitud se puede abrir.', steps: [
      ['averiaSheet', 'Selectores con buscador', 'Escriba «transf» y aparecen solo los submotivos que coinciden.'],
      ['averiaDup', 'Evita reportes duplicados', 'Si ya hay una avería en el sector, se lo decimos antes de reportar.', 'Mejora'],
      ['tracking', 'Seguimiento con estados', 'Línea de tiempo de recibida a resuelta, con aviso de cada cambio.'],
      ['newContractStreet', 'Formularios largos sin fricción', 'Provincia, sector y calle en paneles con buscador.']] },
    { k: 'Perfil', t: 'La cuenta bajo control del cliente', d: 'Datos, seguridad, avisos y apariencia en un solo apartado.', steps: [
      ['profile', 'Perfil ordenado', 'Mi cuenta reúne datos, contratos y tarjetas. Eliminar cuenta pasa a Seguridad.'],
      ['contractEdit', 'Editar un contrato asociado', 'Alias y correo donde se notifica la factura.'],
      ['assoc', 'Asociar un contrato', 'Con NIC, referencia de pago y alias, como en la app actual.'],
      ['security', 'Seguridad moderna', 'Face ID, dos pasos y código en lugar de preguntas de seguridad.'],
      ['notifPrefs', 'Avisos a la medida', 'El cliente elige qué avisos recibir y por qué canal.', 'Mejora']] }
  ];
  const stepsEl = $('#tourSteps');
  let n = 0;
  stepsEl.innerHTML = GROUPS.map((g, gi) => `<article class="tgroup" id="tg${gi}" data-g="${gi}"><header><div><span class="kicker">${String(gi + 1).padStart(2, '0')} · ${g.k}</span><h3>${g.t}</h3><p>${g.d}</p></div></header>
    <div class="tsteps">${g.steps.map(s => { n += 1; return `<button class="tstep" type="button" data-sc="${s[0]}" data-g="${gi}"><span class="n">${n}</span><span><b>${s[1]}${s[3] ? ` <span class="tag ${s[3] === 'Fase 2' ? 'f2' : ''}">${s[3]}</span>` : ''}</b><small>${s[2]}</small></span><span class="go">Ver ›</span></button>`; }).join('')}</div></article>`).join('');

  const tour = new E.PhoneApp($('#tourDev'), { logged: false });
  apps.push(tour);
  let lastTouch = 0, curSc = null;
  tour.onInteract = () => { lastTouch = Date.now(); };
  const runStep = (sc, fromScroll) => {
    curSc = sc;
    tour.scenario(sc);
    $$('.tstep').forEach(b => b.setAttribute('aria-current', b.dataset.sc === sc ? 'true' : 'false'));
    const btn = $(`.tstep[data-sc="${sc}"]`), g = btn ? btn.dataset.g : '0';
    $$('.tgroup').forEach(x => x.classList.toggle('active', x.dataset.g === g));
    if (!fromScroll && window.innerWidth <= 1020) $('#tourPhone').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  stepsEl.addEventListener('click', e => { const b = e.target.closest('.tstep'); if (b) { lastTouch = 0; runStep(b.dataset.sc); } });
  $('#tourReset').addEventListener('click', () => { curSc = null; tour.reset(false); $$('.tstep').forEach(b => b.setAttribute('aria-current', 'false')); $$('.tgroup').forEach(x => x.classList.remove('active')); });

  /* sync the sticky phone with the group in view (wide screens only, paused right after the viewer touches the phone) */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting || window.innerWidth <= 1020 || root.classList.contains('am-lock')) return;
        if (Date.now() - lastTouch < 9000) return;
        const gi = en.target.dataset.g, first = gi === '0' ? 'welcome' : GROUPS[gi].steps[0][0];
        const inGroup = curSc === first || GROUPS[gi].steps.some(s => s[0] === curSc);
        if (!inGroup) runStep(first, true);
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    $$('.tgroup').forEach(g => io.observe(g));
  }

  /* fit the phones to the viewport */
  const fit = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const qr = document.querySelector('.tour-qr'), qrH = qr && qr.offsetHeight ? qr.offsetHeight + 12 : 0;
    const tourS = w > 1020 ? Math.max(.6, Math.min(.86, (h - 150 - qrH) / 874)) : Math.max(.5, Math.min(.86, (w - 40) / 415));
    $('#tourPhone').style.setProperty('--s', tourS.toFixed(3));
    const ctlS = w > 1020 ? Math.max(.6, Math.min(.8, (h - 130) / 874)) : Math.max(.5, Math.min(.8, (w - 40) / 415));
    $('#ctlPhone').style.setProperty('--s', ctlS.toFixed(3));
    const cmpS = Math.max(.5, Math.min(.74, (w - 40) / 415));
    $('#cmpStage').style.setProperty('--s', cmpS.toFixed(3));
    $('#cmpStage .cmp-after .phone').style.setProperty('--s', cmpS.toFixed(3));
    $$('.hero-visual .phone').forEach(p => { if (w < 560) p.style.setProperty('--s', '.5'); });
  };
  fit(); window.addEventListener('resize', fit);

  /* ---------- before / after ---------- */
  const PAIRS = [
    { k: 'Acceso', img: 'antes-login.jpg', sc: 'welcome', title: 'Entrar a la app', was: 'Usuario y contraseña en cada ingreso; en iPhone el botón «Recordarme» queda tapado.', pts: ['<b>Face ID</b> y usuario recordado en el dispositivo.', '<b>Más información</b> disponible sin iniciar sesión.', '<b>Registro guiado</b> en cuatro pasos con verificación por código.'] },
    { k: 'Navegación', img: 'antes-menu.jpg', sc: 'pagosHub', title: 'De un menú lateral a cinco apartados', was: 'Más de 20 opciones en un menú lateral; algunas se repiten en varias secciones con acciones distintas.', pts: ['<b>Cinco destinos</b> siempre visibles en la barra inferior.', 'Cada función tiene <b>un solo lugar</b>.', 'Cada apartado <b>conserva su estado</b> al cambiar de pestaña.'] },
    { k: 'Inicio', img: 'antes-inicio.jpg', sc: 'home', title: 'Un inicio centrado en el cliente', was: 'Un contrato a la vez, elegido en un selector tipo rueda, y sin avisos sobre su servicio.', pts: ['<b>Todos los contratos</b> deslizables, cada uno con su tipo: prepago o pospago.', '<b>Pago rápido</b> de todas las facturas pendientes en un toque.', '<b>Avisos</b> en la campana de notificaciones, sin recargar la pantalla.'] },
    { k: 'Pagos', img: 'antes-pago.jpg', sc: 'payAllNow', title: 'Pagar sin buscar entre listas', was: 'Todas las facturas de todos los contratos en una sola lista, con el total al final de la pantalla.', pts: ['<b>Contrato preseleccionado</b> desde el inicio o el detalle.', 'Facturas en un panel con <b>«Seleccionar todas»</b>.', '<b>Total siempre visible</b> junto al botón de pagar.'] },
    { k: 'Averías', img: 'antes-averia.jpg', sc: 'averiaSheet', title: 'Selectores con buscador', was: 'Selectores tipo rueda con listas largas, difíciles de usar y sin buscador.', pts: ['<b>Paneles inferiores</b> con opciones claras y buscador.', '<b>Aviso</b> si ya existe una avería en el sector.', 'Foto opcional y <b>seguimiento</b> del reporte.'] },
    { k: 'Recargas', img: 'antes-recargas.jpg', sc: 'rechargeHistory', title: 'Un historial que sí informa', was: 'Fechas con «Invalid DateTime» y el NIC escrito a mano en cada consulta.', pts: ['<b>Fecha, código de aprobación y estado</b> de cada recarga.', '<b>Recarga expreso</b> para el contrato de un familiar.', 'Contratos prepago <b>guardados</b>, sin escribir el NIC.'] },
    { k: 'Seguimiento', img: 'antes-servicios.jpg', sc: 'tracking', title: 'Cada solicitud se puede abrir', was: 'Una lista de números y estados; nada se puede tocar.', pts: ['<b>Detalle</b> de cada avería, reclamación o solicitud.', '<b>Línea de tiempo</b> de recibida a resuelta.', '<b>Aviso</b> en cada cambio de estado.'] }
  ];
  const cmpApp = new E.PhoneApp($('#cmpDev'), { still: true });
  const tabsEl = $('#cmpTabs');
  tabsEl.innerHTML = PAIRS.map((p, i) => `<button class="chip" type="button" data-i="${i}" aria-pressed="${i === 0}">${p.k}</button>`).join('');
  const showPair = i => {
    const p = PAIRS[i];
    $('#cmpImg').src = 'img/' + p.img;
    cmpApp.scenario(p.sc);
    $('#cmpCopy').innerHTML = `<span class="kicker">${p.k}</span><h3 style="font-size:1.6rem">${p.title}</h3><p class="cmp-was"><b>Hoy:</b> ${p.was}</p>
      <ul>${p.pts.map(t => `<li><svg class="ic"><use href="#i-check-circle"/></svg><span>${t}</span></li>`).join('')}</ul>
      <a class="btn small" href="#recorrido" data-try="${p.sc}" style="justify-self:start"><svg class="ic"><use href="#i-play"/></svg>Probarlo en el recorrido</a>`;
    $$('#cmpTabs .chip').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  };
  tabsEl.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) showPair(+b.dataset.i); });
  $('#cmpCopy').addEventListener('click', e => {
    const a = e.target.closest('[data-try]'); if (!a) return;
    const sc = a.dataset.try === 'payAllNow' ? 'payAll' : a.dataset.try === 'welcome' ? 'faceid' : a.dataset.try;
    lastTouch = Date.now(); setTimeout(() => runStep(sc, true), 500);
  });
  const range = $('#cmpRange'), stage = $('#cmpStage'), hit = $('#cmpHit');
  const setCut = v => { v = Math.max(0, Math.min(100, v)); stage.style.setProperty('--cut', v + '%'); range.value = Math.round(v); };
  range.addEventListener('input', () => setCut(+range.value));
  /* Se arrastra desde cualquier punto de la línea (o de la imagen): el divisor sigue al dedo.
     En el teléfono, un gesto vertical sigue haciendo scroll de la página (touch-action: pan-y). */
  const cutAt = x => { const r = stage.getBoundingClientRect(); return (x - r.left) / r.width * 100; };
  let cmpDrag = null;
  hit.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    cmpDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, live: e.pointerType === 'mouse' };
    if (cmpDrag.live) { e.preventDefault(); stage.classList.add('dragging'); setCut(cutAt(e.clientX)); }
    try { hit.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  hit.addEventListener('pointermove', e => {
    if (!cmpDrag || cmpDrag.id !== e.pointerId) return;
    if (!cmpDrag.live) {
      const dx = Math.abs(e.clientX - cmpDrag.x), dy = Math.abs(e.clientY - cmpDrag.y);
      if (dx < 4 && dy < 4) return;
      if (dy > dx) { cmpDrag = null; return; }
      cmpDrag.live = true; stage.classList.add('dragging');
    }
    setCut(cutAt(e.clientX));
  });
  const cmpEnd = e => {
    if (!cmpDrag || cmpDrag.id !== e.pointerId) return;
    if (!cmpDrag.live && e.type === 'pointerup') setCut(cutAt(e.clientX)); /* un toque mueve la línea ahí */
    cmpDrag = null; stage.classList.remove('dragging');
  };
  hit.addEventListener('pointerup', cmpEnd);
  hit.addEventListener('pointercancel', cmpEnd);
  /* En iOS, un arrastre horizontal no debe convertirse en scroll */
  hit.addEventListener('touchmove', e => { if (cmpDrag && cmpDrag.live) e.preventDefault(); }, { passive: false });
  setCut(50); showPair(0);

  /* ---------- control center ---------- */
  const ctl = new E.PhoneApp($('#ctlDev'), { logged: true });
  apps.push(ctl);
  const casa = () => E.contract(ctl, '6100245');
  const PUSH = {
    maint: { kind: 'maint', icon: 'calendar-clock', title: 'Mantenimiento en tu zona', body: 'Mañana de 9:00 a.m. a 1:00 p.m. en Casa de campo. Es un trabajo programado, no una avería.', nic: '6100245', pre: a => { const c = E.contract(a, '6100245'); c.circuit = 'maint'; c.maint = c.maint || { when: 'Mañana, 15 de octubre', from: '9:00 a.m.', to: '1:00 p.m.' }; }, onTap: a => a.goTab('inicio', 'contract', { nic: '6100245', loaded: true }) },
    outage: { kind: 'outage', icon: 'zap-off', title: 'Avería en tu sector', body: 'Ya está reportada en el sector de Negocio. Una brigada va en camino; no necesitas llamar.', nic: '6100318', pre: a => { const c = E.contract(a, '6100318'); c.outage = true; c.circuit = 'off'; }, onTap: a => a.goTab('inicio', 'contract', { nic: '6100318', loaded: true }) },
    resolved: { kind: 'resolved', icon: 'zap', title: 'Se restableció la energía', body: 'La avería del sector de Negocio fue resuelta.', nic: '6100318', pre: a => { const c = E.contract(a, '6100318'); c.outage = false; c.circuit = 'on'; const av = a.data.requests.averias[0]; if (av) { av.status = 'Resuelta'; av.step = 4; } }, onTap: a => a.goTab('inicio', 'contract', { nic: '6100318', loaded: true }) },
    invoice: { kind: 'invoice', icon: 'file-text', title: 'Factura disponible', body: 'La factura de Casa de campo ya está disponible. Vence el 24 de octubre.', nic: '6100245', onTap: a => a.goTab('inicio', 'invoices', { nic: '6100245' }) },
    cut: { kind: 'cut', icon: 'alert-triangle', title: 'Evita un corte de energía', body: 'Casa Alcarrizo tiene facturas vencidas. Págalas desde la app en un solo pago.', nic: '6100536', onTap: a => a.goTab('pagos', 'payAccount', { nic: '6100536', sel: E.contract(a, '6100536').invoices.map(i => i.n) }) },
    low: { kind: 'low', icon: 'battery-low', title: 'Tu balance está bajo', body: 'A Apartamento de mamá le quedan menos de 10 kWh. Recarga en un paso.', nic: '6100427', pre: a => { E.contract(a, '6100427').balance = 8.42; }, onTap: a => a.goTab('recargas', 'recharge', { nic: '6100427', amt: 500 }) }
  };
  const paintCirc = () => { const s = casa().circuit; $$('#circBtns .pbtn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.circ === s))); };
  const paintMaint = () => { const m = ctl.s.maint; $$('#maintBtns .pbtn').forEach(b => { const k = b.dataset.maint; b.setAttribute('aria-pressed', String(k === 'notice' ? m.notice : k === 'global' ? m.global : k === 'module' ? m.module === 'pagos' : false)); }); };
  ctl.onRender = () => { paintCirc(); paintMaint(); };
  $('#ctlPanel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.push) {
      const p = PUSH[b.dataset.push];
      if (ctl.s.maint.global) { ctl.toast('La app está en mantenimiento global', 'lock'); return; }
      if (!ctl.s.logged) ctl.login();
      if (p.pre) p.pre(ctl);
      ctl.push(p);
    } else if (b.dataset.circ) {
      const c = casa(); c.circuit = b.dataset.circ;
      if (c.circuit === 'maint') c.maint = c.maint || { when: 'Mañana, 15 de octubre', from: '9:00 a.m.', to: '1:00 p.m.' };
      if (!ctl.s.logged) ctl.login();
      if (!(ctl.s.tab === 'inicio' && ['home', 'contract'].includes(ctl.cur.id))) ctl.goTab('inicio', 'contract', { nic: '6100245', loaded: true });
      else ctl.render(null);
    } else if (b.dataset.maint) {
      const k = b.dataset.maint, m = ctl.s.maint;
      if (k === 'notice') { m.notice = true; if (!ctl.s.logged) ctl.login(); else ctl.render(null); E.showNotice(ctl); }
      if (k === 'global') { m.global = true; m.module = null; ctl.logout(); E.showGlobalMaint(ctl); }
      if (k === 'module') { m.module = 'pagos'; m.global = false; ctl.closeModal(); if (!ctl.s.logged) ctl.login(); ctl.goTab('pagos'); }
      if (k === 'open') { const was = m.global || m.module || m.notice; m.notice = false; m.global = false; m.module = null; ctl.closeModal(); if (!ctl.s.logged) ctl.login(); else ctl.render(null); if (was) ctl.toast('Servicio restablecido'); }
      paintMaint();
    }
  });
  $('#ctlReset').addEventListener('click', () => ctl.reset(true));
  paintCirc(); paintMaint();

  /* ---------- pantalla completa ----------
     Usa el mismo teléfono del recorrido (conserva lo que el cliente estaba haciendo).
     Teléfono en vertical: la app ocupa toda la pantalla. Pantalla ancha: modo presentación. */
  const am = $('#appMode'), amStage = $('#amStage'), amDot = $('#amDot'), amMenu = $('#amMenu'), amFab = $('#amFab'), amHint = $('#amHint');
  const tourDev = $('#tourDev'), tourHome = tourDev.parentElement;
  const amPhone = document.createElement('div'); amPhone.className = 'phone'; amStage.appendChild(amPhone);
  const AM_PUSH = ['maint', 'outage', 'invoice', 'low', 'resolved', 'cut'];
  const AM_NAMES = { maint: 'Mantenimiento en la zona', outage: 'Avería en el sector', invoice: 'Factura disponible', low: 'Balance prepago bajo', resolved: 'Avería resuelta', cut: 'Riesgo de corte' };
  let amOpen = false, amHintShown = false, amPushIdx = 0, amHintTimer = 0;
  const amNative = () => window.innerWidth < 600 && window.innerHeight > window.innerWidth;
  const amLayout = () => {
    if (!amOpen) return;
    const native = amNative();
    am.classList.toggle('native', native);
    if (native) amPhone.style.removeProperty('--s');
    else amPhone.style.setProperty('--s', Math.max(.35, Math.min((window.innerHeight - 32) / 874, (window.innerWidth - 140) / 415, 1.15)).toFixed(3));
  };
  const amSetMenu = open => { amMenu.hidden = !open; amDot.setAttribute('aria-expanded', String(open)); };
  /* Bloqueo: mientras el prototipo está abierto, la única salida es el botón flotante.
     - Atrás del navegador / gesto de volver: se queda en el prototipo y actúa como «atrás» de la app.
     - Si el sistema saca la pantalla completa (gesto de Android), se recupera con el siguiente toque.
     - Abierto desde el QR (…#app) muestra «Tocar para comenzar», porque el navegador solo permite
       pantalla completa después de un toque. */
  const amStart = $('#amStart');
  const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) || navigator.standalone === true;
  const isIOS = /iP(hone|od|ad)/.test(navigator.platform) || (navigator.userAgent.includes('Mac') && 'ontouchend' in document);
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFull = !standalone && !!(am.requestFullscreen || am.webkitRequestFullscreen);
  let amWantFull = false;
  const reqFull = () => {
    if (!canFull || fsEl()) return;
    try {
      const req = am.requestFullscreen || am.webkitRequestFullscreen;
      const pr = req.call(am, { navigationUI: 'hide' });
      const lock = () => { try { const o = screen.orientation; if (o && o.lock && amNative()) o.lock('portrait').catch(() => {}); } catch (e) { /* ignore */ } };
      if (pr && pr.then) pr.then(lock, () => {}); else lock();
    } catch (e) { /* fullscreen not available in this view */ }
  };
  const AM_STATE = 'edsApp';
  const guard = () => {
    if (!amOpen || (history.state && history.state[AM_STATE])) return;
    try {
      if (location.hash === '#app') history.replaceState(null, '', location.pathname + location.search);
      history.pushState({ [AM_STATE]: 1 }, '', '#app');
    } catch (e) { /* ignore */ }
  };
  const amShowHint = () => { if (amHintShown) return; amHintShown = true; amHint.hidden = false; clearTimeout(amHintTimer); amHintTimer = setTimeout(() => { amHint.hidden = true; }, 4500); };
  const amBegin = () => { amStart.hidden = true; amWantFull = canFull; reqFull(); guard(); amShowHint(); };
  const openApp = fromGesture => {
    if (amOpen) return;
    amOpen = true; lastTouch = Date.now();
    amPhone.appendChild(tourDev);
    am.hidden = false; root.classList.add('am-lock'); root.classList.remove('am-boot');
    amLayout(); amSetMenu(false);
    if (fromGesture || standalone) amBegin();
    else { amStart.hidden = false; amStart.querySelector('.am-start-ios').hidden = !(isIOS && !standalone); }
  };
  const closeApp = () => {
    if (!amOpen) return;
    amOpen = false; amWantFull = false; amSetMenu(false); amHint.hidden = true; amStart.hidden = true;
    tourHome.appendChild(tourDev);
    am.hidden = true; am.classList.remove('native'); root.classList.remove('am-lock', 'am-boot');
    try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* ignore */ }
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ }
    if (history.state && history.state[AM_STATE]) history.back();
    else if (location.hash === '#app') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
    fit();
  };
  amStart.addEventListener('click', amBegin);
  /* atrás del navegador = atrás dentro de la app, sin salir del prototipo */
  window.addEventListener('popstate', () => {
    if (!amOpen) return;
    try { history.pushState({ [AM_STATE]: 1 }, '', '#app'); } catch (e) { /* ignore */ }
    if (!amStart.hidden) return;
    if (!amMenu.hidden) { amSetMenu(false); return; }
    if (tour.s.dialog) tour.closeDialog();
    else if (tour.s.sheet) tour.closeSheet();
    else if (tour.s.modal && tour.s.modal.closable) tour.closeModal();
    else tour.back();
  });
  /* cada toque vuelve a asegurar el bloqueo (y la pantalla completa si el sistema la quitó) */
  am.addEventListener('pointerup', () => { if (!amOpen || !amStart.hidden) return; guard(); if (amWantFull) reqFull(); }, true);
  /* sin zoom con pellizco ni doble toque dentro del prototipo (iOS) */
  ['gesturestart', 'gesturechange'].forEach(t => am.addEventListener(t, e => e.preventDefault()));
  /* último recurso si intentan cerrar o recargar la pestaña */
  window.addEventListener('beforeunload', e => { if (amOpen && amStart.hidden) { e.preventDefault(); e.returnValue = ''; } });
  $$('[data-full]').forEach(b => b.addEventListener('click', () => openApp(true)));
  window.addEventListener('resize', amLayout);

  /* botón flotante: se toca para abrir el menú y se arrastra para moverlo */
  const amDrag = { on: false, moved: false };
  amDot.addEventListener('pointerdown', e => { amDrag.on = true; amDrag.moved = false; amDrag.y = e.clientY; amDrag.x = e.clientX; amDrag.top = amFab.offsetTop; try { amDot.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } });
  amDot.addEventListener('pointermove', e => {
    if (!amDrag.on) return;
    if (Math.abs(e.clientY - amDrag.y) + Math.abs(e.clientX - amDrag.x) > 8) amDrag.moved = true;
    if (!amDrag.moved) return;
    amSetMenu(false);
    amFab.style.top = Math.max(24, Math.min(am.clientHeight - 80, amDrag.top + e.clientY - amDrag.y)) + 'px';
  });
  amDot.addEventListener('pointerup', e => { if (!amDrag.on) return; amDrag.on = false; if (amDrag.moved) amFab.classList.toggle('left', e.clientX < am.clientWidth / 2); });
  amDot.addEventListener('click', () => { if (amDrag.moved) { amDrag.moved = false; return; } amSetMenu(amMenu.hidden); amHint.hidden = true; });
  am.addEventListener('pointerdown', e => { if (!amMenu.hidden && !amFab.contains(e.target)) amSetMenu(false); });
  amMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-am]'); if (!b) return;
    const k = b.dataset.am;
    if (k === 'exit') { closeApp(); return; }
    amSetMenu(false);
    if (k === 'theme') setTheme(isDark() ? 'light' : 'dark');
    if (k === 'reset') { curSc = null; tour.reset(false); }
    if (k === 'push') {
      const key = AM_PUSH[amPushIdx % AM_PUSH.length]; amPushIdx += 1;
      $('#amPushName').textContent = AM_NAMES[AM_PUSH[amPushIdx % AM_PUSH.length]];
      const p = PUSH[key];
      if (tour.s.maint.global) return;
      if (!tour.s.logged) tour.login();
      if (p.pre) p.pre(tour);
      setTimeout(() => tour.push(p), 300);
    }
  });
  /* Esc sale de pantalla completa, salvo que haya un panel o diálogo abierto en la app */
  document.addEventListener('keydown', e => {
    if (!amOpen || e.key !== 'Escape') return;
    if (!amMenu.hidden) { amSetMenu(false); return; }
    if (tour.s.sheet || tour.s.dialog) return;
    closeApp();
  }, true);
  /* enlace directo: …#app abre la app en pantalla completa */
  const amFromHash = () => { if (location.hash === '#app' && !amOpen) openApp(false); };
  window.addEventListener('hashchange', amFromHash);
  amFromHash();

  /* ---------- impact calculator ---------- */
  const fmtN = v => E.fmt(v, 0);
  const fmtM = v => v >= 1e6 ? 'RD$ ' + E.fmt(v / 1e6, 1) + ' M' : 'RD$ ' + fmtN(v);
  const calc = () => {
    const v = i => +$('#c' + i).value;
    $('#o1').textContent = fmtN(v(1)); $('#o2').textContent = v(2) + ' %'; $('#o3').textContent = 'RD$ ' + v(3);
    $('#o4').textContent = fmtN(v(4)); $('#o5').textContent = v(5) + ' %'; $('#o6').textContent = 'RD$ ' + v(6); $('#o7').textContent = v(7) + ' min';
    const visits = v(1) * v(2) / 100, calls = v(4) * v(5) / 100;
    $('#r1').textContent = fmtN(visits); $('#r2').textContent = fmtN(calls);
    $('#r3').textContent = fmtM(12 * (visits * v(3) + calls * v(6)));
    $('#r4').textContent = fmtN(12 * visits * v(7) / 60);
    $('#lbAv').textContent = fmtN(v(1)); $('#lbBv').textContent = fmtN(v(1) - visits);
    $('#lbB').style.width = (100 - v(2)) + '%';
    $('#loadbar').setAttribute('aria-label', `Gestiones presenciales al mes: hoy ${fmtN(v(1))}, con la app ${fmtN(v(1) - visits)}`);
  };
  $$('.calc-in input').forEach(i => i.addEventListener('input', calc)); calc();

  /* ---------- top nav state + keyboard chapter navigation ---------- */
  const chapters = ['portada', 'por-que', 'antes-ahora', 'recorrido', 'avisos', 'modo-oscuro', 'impacto', 'ruta', 'cierre'];
  if ('IntersectionObserver' in window) {
    const nio = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) $$('.topbar nav a').forEach(a => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + en.target.id))); }), { rootMargin: '-40% 0px -55% 0px' });
    chapters.forEach(id => { const s = document.getElementById(id); if (s) nio.observe(s); });
  }
  document.addEventListener('keydown', e => {
    if (root.classList.contains('am-lock')) return;
    if (e.target.closest && (e.target.closest('.dev') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const y = window.scrollY + 120;
    let idx = 0; chapters.forEach((id, i) => { const s = document.getElementById(id); if (s && s.offsetTop <= y) idx = i; });
    const next = chapters[Math.max(0, Math.min(chapters.length - 1, idx + (e.key === 'ArrowRight' ? 1 : -1)))];
    document.getElementById(next).scrollIntoView({ behavior: 'smooth' }); e.preventDefault();
  });
})();
