/* Presentación de la app móvil por fases. */
(function () {
  'use strict';
  const FA = window.FASES;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const store = { get(k) { try { return localStorage.getItem('cmp.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('cmp.' + k, v); } catch (e) { /* sin almacenamiento */ } } };
  const SMALL = 980;
  const S = { sel: store.get('sel') || 'ini-resumen', q: '', filter: 'all', theme: store.get('theme') || 'light', maint: 'open', big: null, fs: false, cts: store.get('cts') || 'varios' };
  let presentationEntry = false, closingPresentationEntry = false, swipeStart = null;
  const P = n => FA.PHASES[n - 1];
  const isSmall = () => window.innerWidth < SMALL;

  /* Enlace directo: ?fase=2 abre en esa fase y ?ver=app|web abre ese prototipo en pantalla grande. */
  const QS = new URLSearchParams(location.search);
  if (+QS.get('fase') >= 1 && +QS.get('fase') <= FA.PHASES.length) FA.setPhase(+QS.get('fase'));
  /* ?contratos=1 abre con una cuenta de un solo contrato (el caso de la mayoría); ?contratos=7, con varios */
  if (QS.get('contratos')) S.cts = QS.get('contratos') === '1' ? 'uno' : 'varios';
  fetch('icons.svg').then(r => r.text()).then(t => { $('#sprite').innerHTML = t; });

  const phone = $('#fMovil');
  let app;
  const each = fn => { if (app) fn(app); };
  const fit = () => {
    const native = document.body.classList.contains('immersive');
    phone.toggleAttribute('data-presentation', native);
    phone.contentDocument?.documentElement?.classList.toggle('presentation', native);
    document.body.classList.toggle('small', isSmall());
    const dev = $('#devices'), box = $('#phoneBox');
    const height = S.big ? dev.clientHeight : isSmall() ? innerHeight - 70 : dev.clientHeight - 30;
    const scale = Math.max(0, Math.min(S.big ? 1.5 : 1, height / 874, dev.clientWidth / 415));
    box.style.width = native ? '100%' : Math.floor(415 * scale) + 'px';
    box.style.height = native ? '100%' : Math.floor(874 * scale) + 'px';
    phone.style.transform = native ? 'none' : 'scale(' + scale + ')';
  };
  phone.addEventListener('load', () => {
    fit();
    app = phone.contentWindow.PROTO;
    if (!app) return;
    app.theme(S.theme);
    if (S.cts === 'uno') app.contracts('uno');
    goto();
  });
  window.addEventListener('resize', fit);

  /* ---------- fases ---------- */
  const counts = n => ({ nuevas: FA.F.filter(f => FA.phaseOf(f.id) === n).length, total: FA.F.filter(f => FA.phaseOf(f.id) <= n).length });
  const steps = () => FA.PHASES.map((p, i) => {
    const st = p.n === FA.phase ? 'on inc' : p.n < FA.phase ? 'inc' : 'fut';
    const line = i ? `<span class="c-line ${p.n <= FA.phase ? 'inc' : ''}" style="--a:${FA.PHASES[i - 1].color};--b:${p.color}"></span>` : '';
    return `${line}<button class="c-step ${st}" style="--ph:${p.color}" data-ph="${p.n}" aria-pressed="${p.n === FA.phase}" title="${esc(p.name + ' · ' + p.desc)}"><i>${p.n < FA.phase ? ic('check') : p.n}</i><span><small>${esc(p.name)}</small><b>${esc(p.title)}</b></span></button>`;
  }).join('');
  const drawPhases = () => {
    $('#phases').innerHTML = steps();
    if (S.big) drawBar();
    const p = P(FA.phase), k = counts(FA.phase);
    $('#phinfo').style.setProperty('--ph', p.color);
    $('#phinfo').innerHTML = `<div class="t"><b>${esc(p.name)} · ${esc(p.title)}</b><span class="tag">${esc(p.dep)}</span></div><p>${esc(p.desc)}</p>
      <div class="cnt"><span class="tag ph" style="--ph:${p.color}">${k.nuevas} funciones nuevas</span><span class="tag">${k.total} de ${FA.F.length} en total</span></div>`;
  };
  const setPhase = n => { FA.setPhase(n); drawAll(); each(x => x.refresh()); goto(); };
  $('#phases').addEventListener('click', e => { const b = e.target.closest('[data-ph]'); if (b) setPhase(+b.dataset.ph); });

  /* ---------- catálogo ---------- */
  const visible = () => {
    const q = S.q.toLowerCase().trim();
    return FA.F.filter(f => (!q || (f.name + ' ' + f.desc + ' ' + FA.MODS[f.mod]).toLowerCase().includes(q)) &&
      (S.filter === 'all' || (S.filter === 'new' ? FA.phaseOf(f.id) === FA.phase : S.filter === 'inc' ? FA.phaseOf(f.id) <= FA.phase : FA.phaseOf(f.id) > FA.phase)));
  };
  const drawFilter = () => {
    $('#filter').innerHTML = [['all', 'Todas'], ['inc', 'Incluidas'], ['new', 'Nuevas en esta fase'], ['fut', 'Próximas']].map(x => `<button class="${S.filter === x[0] ? 'on' : ''}" data-f="${x[0]}" aria-pressed="${S.filter === x[0]}">${x[1]}</button>`).join('');
  };
  const drawList = () => {
    const list = visible(), mods = [...new Set(list.map(f => f.mod))];
    $('#list').innerHTML = mods.map(m => `<div class="c-grp">${esc(FA.MODS[m])}</div>` + list.filter(f => f.mod === m).map(f => {
      const ph = FA.phaseOf(f.id), fut = ph > FA.phase;
      return `<button class="c-it ${fut ? 'fut' : ''} ${S.sel === f.id ? 'sel' : ''}" style="--ph:${P(ph).color}" data-id="${f.id}" aria-current="${S.sel === f.id}"><span class="st">${fut ? ph : ic('check')}</span><span><b>${esc(f.name)}</b><small>${fut ? 'Llega en la ' + P(ph).name.toLowerCase() + ' · ' + esc(P(ph).title) : P(ph).name + ' · ' + esc(P(ph).title)}</small></span></button>`;
    }).join('')).join('') || '<p style="padding:14px;color:var(--ink-3)">No hay funciones que coincidan.</p>';
    const sel = $('#list .sel'); if (sel) sel.scrollIntoView({ block: 'nearest' });
  };
  $('#list').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) select(b.dataset.id); });
  $('#filter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { S.filter = b.dataset.f; drawFilter(); drawList(); } });
  $('#q').addEventListener('input', e => { S.q = e.target.value; drawList(); });

  /* ---------- detalle de la función ---------- */
  const cur = () => FA.F.find(f => f.id === S.sel) || FA.F[0];
  const drawDetail = () => {
    const f = cur(), ph = FA.phaseOf(f.id), p = P(ph), fut = ph > FA.phase, moved = FA.over[f.id];
    $('#detail').innerHTML = `<div class="meta"><span class="tag">${esc(FA.MODS[f.mod])}</span><span class="tag ph" style="--ph:${p.color}">${esc(p.name)} · ${esc(p.title)}</span>${moved ? '<span class="tag" style="background:var(--soft)">Reasignada</span>' : ''}</div>
      <h2>${esc(f.name)}</h2><p class="d" title="${esc(f.desc)}">${esc(f.desc)}</p>
      ${fut ? `<div class="c-note">${ic('info')}<span>En la ${esc(P(FA.phase).name.toLowerCase())} esta función todavía no aparece. Así se ve la pantalla sin ella.</span><button class="c-btn sm on" data-goph="${ph}">Ver en ${esc(p.name)}</button></div>` : ''}
      <div class="row"><label for="phSel">Fase</label><select id="phSel" aria-label="Fase de esta función">${FA.PHASES.map(x => `<option value="${x.n}" ${x.n === ph ? 'selected' : ''}>${esc(x.name)} · ${esc(x.title)}</option>`).join('')}</select>
        <span class="nav"><button class="c-btn sm" data-nav="-1" aria-label="Función anterior">${ic('chevron-left')}</button><button class="c-btn sm" data-nav="1" aria-label="Función siguiente">${ic('chevron-right')}</button></span></div>`;
  };
  $('#detail').addEventListener('change', e => { if (e.target.id === 'phSel') { FA.setOver(cur().id, +e.target.value); drawAll(); each(x => x.refresh()); goto(); } });
  $('#detail').addEventListener('click', e => {
    const n = e.target.closest('[data-nav]'); if (n) { step(+n.dataset.nav); return; }
    const g = e.target.closest('[data-goph]'); if (g) setPhase(+g.dataset.goph);
  });
  const step = d => { const list = visible(); const i = list.findIndex(f => f.id === S.sel); const nx = list[(i + d + list.length) % list.length]; if (nx) select(nx.id); };

  /* ---------- herramientas: vista, mantenimiento y avisos ---------- */
  let nicAlerta = '6100245';
  const controles = () => {
    const mensual = nicAlerta === '6100536' && S.cts === 'varios';
    const grupo = S.cts === 'uno' ? '' : '<select class="c-btn sm" aria-label="Contrato de las alertas" data-al-nic><option value="6100245">Casa de campo</option><option value="6100536" ' + (mensual ? 'selected' : '') + '>Casa Alcarrizo</option></select>';
    return grupo + Alertas.opciones.map(([v, t]) =>
      (v === 'bajo' ? '<b>' + (mensual ? 'Próxima lectura' : 'Resultado a los 7 días') + '</b>' : '') +
      '<button class="c-btn sm" data-alerta="' + v + '">' + esc(t) + '</button>').join('');
  };
  document.addEventListener('change', e => {
    if (!e.target.matches('[data-al-nic]')) return;
    nicAlerta = e.target.value;
    drawTools(); if (S.big) drawBar();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-alerta]');
    if (!e.target.closest('#fbAlertas') || b) $('#fbAlertas details')?.removeAttribute('open');
    if (!b) return;
    const accion = b.dataset.alerta, fase = Alertas.fase(accion, FA);
    if (fase !== FA.phase) { FA.setPhase(fase); drawAll(); }
    if (S.maint !== 'open') { S.maint = 'open'; each(p => p.maint('open')); drawTools(); }
    each(p => p.push(accion, S.cts === 'uno' ? '6100245' : nicAlerta));
  });
  const drawTools = () => {
    const pushOk = k => k === 'invoice' || FA.on('av-push');
    $('#tools').innerHTML = `<div class="grp"><span>Contratos</span>${[['uno', 'Uno'], ['varios', 'Varios']].map(x => `<button class="c-btn sm ${S.cts === x[0] ? 'on' : ''}" data-cts="${x[0]}" aria-pressed="${S.cts === x[0]}" title="${x[0] === 'uno' ? 'Cuenta con un solo contrato, como la mayoría de los clientes' : 'Cuenta con 7 contratos'}">${x[1]}</button>`).join('')}</div>
      <div class="grp"><span>Mantenimiento</span>${[['open', 'Normal'], ['notice', 'Aviso programado'], ['pagos', 'Módulo Pagos'], ['global', 'Global']].map(x => `<button class="c-btn sm ${S.maint === x[0] ? 'on' : ''}" data-maint="${x[0]}" aria-pressed="${S.maint === x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="grp"><span>Avisos</span>${[['invoice', 'Factura emitida'], ['outage', 'Avería en el sector'], ['recharge', 'Recarga acreditada'], ['maint', 'Mantenimiento en la zona']].map(x => `<button class="c-btn sm" data-push="${x[0]}" ${pushOk(x[0]) ? '' : `disabled title="Llega en la ${esc(P(FA.phaseOf('av-push')).name.toLowerCase())}"`}>${x[1]}</button>`).join('')}</div>
      <div class="grp"><span>Alertas de consumo</span>${controles()}</div>`;
  };
  $('#tools').addEventListener('click', e => {
    const k = e.target.closest('[data-cts]'); if (k) { S.cts = k.dataset.cts; store.set('cts', S.cts); each(p => p.contracts && p.contracts(S.cts)); drawTools(); goto(); setUrl(); return; }
    const m = e.target.closest('[data-maint]'); if (m) { S.maint = m.dataset.maint; each(p => p.maint(S.maint)); drawTools(); return; }
    const p = e.target.closest('[data-push]'); if (p && !p.disabled) { if (S.maint === 'global') { S.maint = 'open'; each(x => x.maint('open')); drawTools(); } each(x => x.push(p.dataset.push)); }
  });

  /* ---------- pantalla grande ---------- */
  const link = n => location.href.split(/[?#]/)[0] + `?ver=app&fase=${n}`;
  const setUrl = () => { try { history.replaceState(null, '', S.big ? `?ver=${S.big}&fase=${FA.phase}${S.cts === 'uno' ? '&contratos=1' : ''}` : location.pathname); } catch (e) { /* sin historial */ } };
  const lockPresentationHistory = () => { if (presentationEntry) return; try { history.pushState({ edesurPresentation: true }, '', location.href); presentationEntry = true; } catch (e) { /* sin historial */ } };
  const unlockPresentationHistory = () => { if (!presentationEntry) return; closingPresentationEntry = true; presentationEntry = false; try { history.back(); } catch (e) { closingPresentationEntry = false; } };
  const drawBar = () => {
    $('#fbAlertas').innerHTML = '<details><summary class="c-btn" aria-label="Alertas de consumo" title="Alertas de consumo">' + ic('bell') + '<span>Alertas</span></summary><div class="c-al-menu"><strong>Alertas de consumo</strong>' + controles() + '</div></details>';
    $('#fbPh').innerHTML = steps();
    $('#fbTheme').innerHTML = ic(S.theme === 'dark' ? 'sun' : 'moon');
    $('#fbCts').innerHTML = [['uno', 'Un contrato'], ['varios', 'Varios']].map(x => `<button class="${S.cts === x[0] ? 'on' : ''}" data-cts="${x[0]}" aria-pressed="${S.cts === x[0]}"><span class="l">${x[1]}</span></button>`).join('');
    setUrl();
    drawPilot();
  };
  /* En modo presentación los controles viven en una burbuja discreta para que el prototipo se vea como una app real. */
  const drawPilot = () => {
    $('#pilotPh').innerHTML = FA.PHASES.map(p => `<button class="${FA.phase === p.n ? 'on' : ''}" style="--ph:${p.color}" data-pph="${p.n}">${p.n} · ${esc(p.name)}</button>`).join('');
    $('#pilotCts').innerHTML = [['uno', 'Uno'], ['varios', 'Varios']].map(x => `<button class="${S.cts === x[0] ? 'on' : ''}" data-pcts="${x[0]}">${x[1]}</button>`).join('');
    const push = [['invoice', 'Factura'], ['outage', 'Avería'], ['recharge', 'Recarga'], ['maint', 'Mantenimiento']];
    $('#pilotPush').innerHTML = push.map(x => `<button data-ppush="${x[0]}" ${x[0] !== 'invoice' && !FA.on('av-push') ? 'disabled title="Disponible en la fase de avisos"' : ''}>${x[1]}</button>`).join('');
    $('#pilotAlerts').innerHTML = '<button data-alerta="usage">1 · Me llegó un consumo alto</button><button data-alerta="tariff">1 · Me llegó cambio de tarifa</button><button data-alerta="bajo">2 · Después de 7 días: bajó</button><button data-alerta="estable">2 · Después de 7 días: se mantuvo</button><button data-alerta="aumento">2 · Después de 7 días: aumentó</button><button data-alert-open>3 · Abrir caso para reportarlo</button><button data-alerta="reset">Reiniciar flujo</button>';
    $('#pilotTheme').innerHTML = ic(S.theme === 'dark' ? 'sun' : 'moon'); $('#pilotTheme').title = S.theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  };
  const openBig = (n, full, automatic = false) => {
    S.big = 'app'; closeLauncher(true);
    if (n && n !== FA.phase) setPhase(n);
    document.body.classList.add('big');
    document.body.classList.toggle('immersive', full);
    drawBar(); fit();
    S.fs = full && !automatic;
    /* En iPhone Safari no siempre expone Fullscreen API: la presentación visual se activa igual,
       para que desaparezcan fases/marcos y la app ocupe el viewport. */
    if (full) lockPresentationHistory();
    const requestFull = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
    if (S.fs && requestFull && !document.fullscreenElement) {
      try { Promise.resolve(requestFull.call(document.documentElement)).then(fit).catch(() => { S.fs = false; }); }
      catch { S.fs = false; }
    }
    $('#pilot').hidden = false; drawPilot();
    if (!automatic) (full ? $('#pilotToggle') : $('#fbExit')).focus({ preventScroll: true });
  };
  const closeBig = () => {
    if (!S.big) return;
    const was = S.big; S.big = null; document.body.classList.remove('big');
    unlockPresentationHistory();
    document.body.classList.remove('immersive');
    const exitFull = document.exitFullscreen || document.webkitExitFullscreen;
    if (document.fullscreenElement && exitFull) { S.fs = false; Promise.resolve(exitFull.call(document)).catch(() => { /* ya salió */ }); }
    S.fs = false; $('#pilot').hidden = true; $('#pilotPanel').hidden = true; $('#pilotToggle').setAttribute('aria-expanded', 'false');
    setUrl(); drawTools(); fit();
    const b = $(`.c-cap[data-big="${was}"]`); (b && b.offsetParent ? b : $('#bigBtn')).focus();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.fs) { S.fs = false; document.body.classList.add('immersive'); fit(); } });
  window.addEventListener('popstate', () => {
    if (closingPresentationEntry) { closingPresentationEntry = false; return; }
    if (S.big && document.body.classList.contains('immersive')) {
      try { history.pushState({ edesurPresentation: true }, '', location.href); presentationEntry = true; } catch (e) { /* sin historial */ }
    }
  });
  document.addEventListener('touchstart', e => { if (S.big && document.body.classList.contains('immersive') && e.touches.length === 1) swipeStart = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!swipeStart || !S.big || !document.body.classList.contains('immersive') || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - swipeStart[0], dy = e.touches[0].clientY - swipeStart[1];
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 1.15) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', () => { swipeStart = null; }, { passive: true });
  const pilotDrag = { on: false, moved: false, x: 0, y: 0, left: 0, top: 0 };
  $('#pilotToggle').addEventListener('pointerdown', e => { pilotDrag.on = true; pilotDrag.moved = false; pilotDrag.x = e.clientX; pilotDrag.y = e.clientY; const r = $('#pilot').getBoundingClientRect(); pilotDrag.left = r.left; pilotDrag.top = r.top; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } });
  $('#pilotToggle').addEventListener('pointermove', e => { if (!pilotDrag.on) return; if (Math.abs(e.clientX - pilotDrag.x) + Math.abs(e.clientY - pilotDrag.y) > 8) pilotDrag.moved = true; if (!pilotDrag.moved) return; const x = Math.max(8, Math.min(window.innerWidth - 62, pilotDrag.left + e.clientX - pilotDrag.x)); const y = Math.max(8, Math.min(window.innerHeight - 62, pilotDrag.top + e.clientY - pilotDrag.y)); $('#pilot').style.left = x + 'px'; $('#pilot').style.top = y + 'px'; $('#pilot').style.right = 'auto'; $('#pilot').style.bottom = 'auto'; $('#pilot').classList.toggle('left', x < window.innerWidth / 2); });
  $('#pilotToggle').addEventListener('pointerup', () => { pilotDrag.on = false; });
  $('#pilotToggle').addEventListener('pointercancel', () => { pilotDrag.on = pilotDrag.moved = false; });
  window.addEventListener('resize', () => {
    const pilot = $('#pilot');
    if (!pilot.style.left || pilot.hidden) return;
    pilot.style.left = Math.min(pilot.offsetLeft, innerWidth - 62) + 'px';
    pilot.style.top = Math.min(pilot.offsetTop, document.body.clientHeight - 62) + 'px';
  });
  $('#pilotToggle').addEventListener('click', () => { if (pilotDrag.moved) { pilotDrag.moved = false; return; } const open = $('#pilotPanel').hidden; $('#pilot').classList.toggle('left', $('#pilotToggle').getBoundingClientRect().left < window.innerWidth / 2); $('#pilotPanel').hidden = !open; $('#pilotToggle').setAttribute('aria-expanded', String(open)); });
  $('#pilotClose').addEventListener('click', () => { $('#pilotPanel').hidden = true; $('#pilotToggle').setAttribute('aria-expanded', 'false'); $('#pilotToggle').focus(); });
  const closeInstall = () => { $('#installHelp').hidden = true; };
  $('#pilotInstall').addEventListener('click', () => { $('#installHelp').hidden = false; closeLauncher(true); });
  $('#installClose').addEventListener('click', closeInstall);
  $('#installDone').addEventListener('click', closeInstall);
  $('#installHelp').addEventListener('click', e => { if (e.target === $('#installHelp')) closeInstall(); });
  $('#pilot').addEventListener('click', e => {
    if (e.target.closest('[data-alerta],[data-alert-open],[data-ppush]')) $('#pilotClose').click();
    const p = e.target.closest('[data-pph]'); if (p) { setPhase(+p.dataset.pph); drawBar(); return; }
    const c = e.target.closest('[data-pcts]'); if (c) { S.cts = c.dataset.pcts; store.set('cts', S.cts); each(x => x.contracts && x.contracts(S.cts)); drawBar(); drawTools(); goto(); return; }
    const n = e.target.closest('[data-ppush]'); if (n && !n.disabled) { if (S.maint === 'global') { S.maint = 'open'; each(x => x.maint('open')); } each(x => x.push(n.dataset.ppush)); return; }
    if (e.target.closest('[data-alert-open]')) { each(x => x.openAlert && x.openAlert(S.cts === 'uno' ? '6100245' : nicAlerta)); return; }
    if (e.target.closest('#pilotTheme')) { toggleTheme(); drawBar(); return; }
    if (e.target.closest('#pilotExit')) closeBig();
  });
  $('#fbar').addEventListener('click', e => {
    const p = e.target.closest('[data-ph]'); if (p) { setPhase(+p.dataset.ph); return; }
    if (e.target.closest('#fbTheme')) { toggleTheme(); drawBar(); return; }
    const k = e.target.closest('[data-cts]'); if (k) { S.cts = k.dataset.cts; store.set('cts', S.cts); each(x => x.contracts && x.contracts(S.cts)); drawBar(); drawTools(); goto(); return; }
    if (e.target.closest('#fbExit')) closeBig();
  });
  $('#devices').addEventListener('click', e => { const b = e.target.closest('[data-big]'); if (b) openBig(null, true); });

  /* Selector: fase inicial. */
  const L = { ph: 1, from: null };
  const drawLauncher = () => {
    $('#bigPh').innerHTML = FA.PHASES.map(p => `<button class="c-opt ph ${L.ph === p.n ? 'on' : ''}" style="--ph:${p.color}" data-lph="${p.n}" aria-pressed="${L.ph === p.n}"><i>${p.n}</i><span class="tx"><b>${esc(p.name)} · ${esc(p.title)}</b><small>${counts(p.n).total} de ${FA.F.length} funciones · ${esc(p.dep)}</small></span></button>`).join('');
    $('#bigUrl').textContent = link(L.ph); $('#bigCopy').textContent = 'Copiar enlace';
  };
  const openLauncher = () => {
    L.ph = FA.phase; L.from = document.activeElement;
    drawLauncher(); $('#big').hidden = false; $('#big .c-opt.on').focus();
  };
  const closeLauncher = quiet => { if ($('#big').hidden) return; $('#big').hidden = true; if (!quiet && L.from && L.from.focus) L.from.focus(); };
  $('#bigBtn').addEventListener('click', openLauncher);
  $('#big').addEventListener('click', e => {
    if (e.target === $('#big') || e.target.closest('#bigX,#bigCancel')) { closeLauncher(); return; }
    const p = e.target.closest('[data-lph]'); if (p) { L.ph = +p.dataset.lph; drawLauncher(); $(`[data-lph="${L.ph}"]`).focus(); return; }
    if (e.target.closest('#bigCopy')) {
      const t = link(L.ph), done = () => { $('#bigCopy').textContent = 'Copiado'; };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => { getSelection().selectAllChildren($('#bigUrl')); }); else getSelection().selectAllChildren($('#bigUrl'));
      return;
    }
    if (e.target.closest('#bigGo')) openBig(L.ph, $('#bigFs').checked);
  });
  /* El foco no sale del selector mientras está abierto. */
  $('#big').addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...$('#big').querySelectorAll('button,input')].filter(x => !x.disabled && x.offsetParent);
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  /* ---------- tema ---------- */
  const applyTheme = () => { document.documentElement.setAttribute('data-theme', S.theme); $('#themeBtn').innerHTML = ic(S.theme === 'dark' ? 'sun' : 'moon'); store.set('theme', S.theme); };
  const toggleTheme = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); each(p => p.theme(S.theme)); };
  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#resetBtn').addEventListener('click', () => { FA.resetOver(); drawAll(); each(p => p.refresh()); goto(); });

  const goto = () => {
    if (S.maint !== 'open') { S.maint = 'open'; drawTools(); }
    each(p => p.goto(cur().m));
  };
  const select = id => { S.sel = id; store.set('sel', id); drawList(); drawDetail(); goto(); };
  const drawAll = () => { drawPhases(); drawFilter(); drawList(); drawDetail(); drawTools(); };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (document.body.classList.contains('immersive') && S.big) { e.preventDefault(); return; } if (!$('#installHelp').hidden) closeInstall(); else if (!$('#big').hidden) closeLauncher(); else closeBig(); return; }
    if (!$('#big').hidden) return;
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    if (/^[1-4]$/.test(e.key)) setPhase(+e.key);
  });

  const mobileViewport = matchMedia('(max-width:699px), (max-width:899px) and (orientation:portrait), (max-height:500px) and (max-width:980px)').matches;
  if (mobileViewport) S.sel = 'ini-resumen';
  applyTheme(); drawAll();
  if (mobileViewport) openBig(null, true, true);
  else if (QS.get('ver') === 'app' || QS.get('ver') === 'web') openBig(null, false);
  else { fit(); }
  new ResizeObserver(fit).observe($('#devices'));
  window.addEventListener('pageshow', fit);
})();
