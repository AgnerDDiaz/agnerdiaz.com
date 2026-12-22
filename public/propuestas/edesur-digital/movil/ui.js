/* Motor del prototipo: estado, navegación por pestaña, sheets, toasts, push, modales. */
(function () {
  'use strict';
  const E = window.EDS = window.EDS || {};
  E.screens = E.screens || {};
  E.sheets = E.sheets || {};
  E.actions = E.actions || {};
  E.scenarios = E.scenarios || {};

  /* ---------- helpers ---------- */
  E.ic = (n, cls) => `<svg class="ic ${cls || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  E.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  E.fmt = (n, d = 2) => { const s = Number(n).toFixed(d); const parts = s.split('.'); return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (parts[1] ? '.' + parts[1] : ''); };
  E.money = n => 'RD$ ' + E.fmt(n);
  E.j = o => E.esc(JSON.stringify(o));
  E.clone = o => JSON.parse(JSON.stringify(o));
  /* Cuenta con un solo contrato (la mayoría de los clientes) o con varios: mismo filtro que la web (W.setContracts). */
  E.contractsMode = 'varios'; E.SINGLE_NIC = '6100245';
  E.applyContracts = d => {
    if (E.contractsMode !== 'uno') return d;
    const nic = E.SINGLE_NIC;
    d.contracts = d.contracts.filter(x => x.nic === nic); d.payments = d.payments.filter(x => x.nic === nic); d.recurring = d.recurring.filter(x => x.nic === nic);
    d.recharges = d.recharges.filter(x => x.nic === nic); d.maintenances = d.maintenances.filter(x => x.nic === nic);
    Object.keys(d.requests).forEach(k => { d.requests[k] = d.requests[k].filter(x => x.nic === nic); });
    d.notifications = d.notifications.filter(n => !n.nic || n.nic === nic);
    return d;
  };
  /* El diseño de un contrato depende de los datos: si el cliente queda con uno, también aplica. */
  E.single = app => app.data.contracts.length === 1;
  /* Pantallas que piden un contrato: con uno solo ya vienen con él elegido. */
  const ONE_NIC = new Set(['averia', 'reclamo', 'duplicates', 'consumption', 'paymentHistory', 'abono', 'contract', 'invoices']);
  /* Fases: una función se muestra solo si su fase (fases.js) ya está incluida. Sin fases.js, todo visible. */
  E.on = id => !window.FASES || window.FASES.on(id);
  /* Fases 1 a 3: solo avisos que se calculan en el frontend (factura emitida, riesgo de corte). Fase 4: todos. */
  E.visibleNotifs = app => app.data.notifications.filter(n => n.caso
    ? Alertas.avisoVisible(app.data, n, E.on)
    : E.on('av-push') || ['invoice', 'cut', 'app'].includes(n.kind));
  E.contract = (app, nic) => app.data.contracts.find(c => c.nic === nic);
  E.debt = c => (c.invoices || []).reduce((a, i) => a + i.amount, 0);
  E.circ = c => ({
    on: { cls: 'on', label: 'Energizado', color: 'c-ok', icon: 'zap' },
    off: { cls: 'off', label: 'No energizado', color: 'c-t2', icon: 'zap-off' },
    maint: { cls: 'maint', label: 'En mantenimiento', color: 'c-brand', icon: 'zap' }
  }[c.circuit === 'maint' && !E.on('man-estado') ? 'on' : c.circuit] || { cls: 'off', label: '—', color: 'c-t2', icon: 'zap-off' });
  E.card = (app, id) => app.data.cards.find(c => c.id === id);
  E.cardLabel = c => `${c.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${c.last4}`;
  E.brandTile = brand => brand === 'visa' ? '<span class="cardb visa">VISA</span>' : brand === 'amex' ? '<span class="cardb amex">AMEX</span>' : brand === 'gen' ? `<span class="cardb gen">${E.ic('credit-card')}</span>` : '<span class="cardb mc"></span>';
  E.logo = (h) => `<img class="m-logo logo-light" src="img/logo-edesur.png" alt="Edesur" style="height:${h || 44}px"><img class="m-logo logo-dark" src="img/logo-edesur-blanco.png" alt="Edesur" style="height:${h || 44}px">`;

  /* ---------- components ---------- */
  const c = E.c = {};
  c.topBrand = app => {
    const unread = E.visibleNotifs(app).filter(n => n.unread).length;
    return `<header class="m-top"><div class="m-top-in">${E.logo(44)}
      <button class="m-circ r m-bell" data-a="notif" aria-label="Notificaciones">${E.ic('bell')}${unread ? '<span class="badge-dot"></span>' : ''}</button></div></header>`;
  };
  c.topTitle = (title, o = {}) => `<header class="m-top"><div class="m-top-in">
      ${o.back === false ? '' : `<button class="m-circ l" data-a="${o.backA || 'back'}" aria-label="Volver">${E.ic('chevron-left')}</button>`}
      <h1>${E.esc(title)}</h1>
      ${o.right ? `<button class="m-circ r ${o.right.brand ? 'brand' : ''}" data-a="${o.right.a}" ${o.right.ds || ''} aria-label="${E.esc(o.right.label || '')}">${E.ic(o.right.icon)}</button>` : ''}
    </div></header>`;
  c.menu = items => `<div class="m-list">${items.map(it => `
    <button class="m-menu ${it.danger ? 'danger' : ''}" data-a="${it.a || 'go'}" ${it.to ? `data-to="${it.to}"` : ''} ${it.p ? `data-p="${E.j(it.p)}"` : ''} ${it.ds || ''}>
      <span class="mi ${it.soft ? 'soft' : ''}">${E.ic(it.icon)}</span>
      <span class="col"><b>${E.esc(it.title)}${it.badge ? ` <span class="m-pill ${it.badgeKind || 'p-brand'} pill-new">${E.esc(it.badge)}</span>` : ''}</b>${it.sub ? `<small>${E.esc(it.sub)}</small>` : ''}</span>
      ${E.ic('chevron-right', 'chev')}
    </button>`).join('')}</div>`;
  c.field = o => `<div class="m-field">${o.label ? `<span class="m-label">${E.esc(o.label)}</span>` : ''}
    <button class="m-inp ${o.cls || ''}" data-a="${o.a}" ${o.ds || ''} ${o.id ? `id="${o.id}"` : ''} ${o.disabled ? 'disabled' : ''}>
      ${o.lead || ''}<span class="grow ${o.value ? '' : 'ph'}">${o.value ? o.value : E.esc(o.ph || 'Seleccione')}</span>${o.noChev ? '' : E.ic(o.icon || 'chevron-down')}
    </button>${o.hint ? `<span class="m-hint ${o.hintKind || ''}">${o.hintIcon ? E.ic(o.hintIcon) : ''}${o.hint}</span>` : ''}</div>`;
  c.input = o => `<div class="m-field">${o.label ? `<span class="m-label">${E.esc(o.label)}</span>` : ''}
    <label class="m-inp ${o.cls || ''}">${o.pre ? `<span class="pre">${o.pre}</span>` : ''}
      <input id="${o.id}" data-in="${o.in || 'field'}" data-k="${o.k || o.id}" value="${E.esc(o.value || '')}" placeholder="${E.esc(o.ph || '')}" ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.type ? `type="${o.type}"` : ''} autocomplete="off">
      ${o.fill ? `<button class="m-fill" data-a="${o.fill.a}" ${o.fill.ds || ''}>${E.esc(o.fill.label)}</button>` : ''}${o.icon ? E.ic(o.icon) : ''}
    </label>${o.hint ? `<span class="m-hint ${o.hintKind || ''}">${o.hintIcon ? E.ic(o.hintIcon) : ''}${o.hint}</span>` : ''}</div>`;
  /* A simulated sensitive field: tap fills a test value, nothing is typed or sent. */
  c.secure = o => `<div class="m-field">${o.label ? `<span class="m-label">${E.esc(o.label)}</span>` : ''}
    <button class="m-inp ${o.value ? 'ok' : ''}" data-a="${o.a}" ${o.ds || ''}>
      <span class="grow ${o.value ? '' : 'ph'}">${o.value ? E.esc(o.value) : E.esc(o.ph || '')}</span>
      ${o.value ? E.ic(o.okIcon || 'check', 'c-ok') : `<span class="m-fill">${E.esc(o.fillLabel || 'Usar dato de prueba')}</span>`}
    </button></div>`;
  c.seg = (opts, val, a, k) => `<div class="m-seg">${opts.map(o => `<button class="${o[0] === val ? 'on' : ''}" data-a="${a}" data-k="${k}" data-v="${E.esc(o[0])}">${E.esc(o[1])}</button>`).join('')}</div>`;
  c.pill = (t, k) => `<span class="m-pill ${k || 'p-neu'}">${E.esc(t)}</span>`;
  c.banner = o => `<${o.a ? 'button' : 'div'} class="m-banner ${o.kind}" ${o.a ? `data-a="${o.a}"` : ''} ${o.ds || ''}>${E.ic(o.icon)}
    <span class="col"><b>${E.esc(o.title)}</b><p>${o.body}</p>${o.act ? `<span class="act">${E.esc(o.act)} ${E.ic('chevron-right')}</span>` : ''}</span></${o.a ? 'button' : 'div'}>`;
  c.bolt = (k, sm) => { const m = E.circ(k); return `<span class="bolt ${m.cls} ${sm ? 'sm' : ''}" title="${m.label}">${E.ic(m.icon)}</span>`; };
  /* Tipo de contrato: es lo primero que el cliente necesita distinguir. El rayo sigue indicando el estado del circuito. */
  E.typePill = ct => !E.on('pre-tipo') ? '' : `<span class="m-pill ctype ${ct.type === 'prepago' ? 'p-brand' : 'p-navy'}">${ct.type === 'prepago' ? 'Prepago' : 'Pospago'}</span>`;
  c.chip = (ct, a) => `<button class="m-cchip" data-a="${a || 'openContract'}" data-nic="${ct.nic}" aria-label="${ct.nic} ${E.esc(ct.alias)}, ${E.circ(ct).label}">${c.bolt(ct)}<span class="col"><b>${ct.nic}</b><small>${E.esc(ct.alias)}</small>${E.typePill(ct)}</span></button>`;
  c.hero = ct => `<div class="m-hero"><span class="t-over">Contrato seleccionado</span>
      <div class="nb"><b>${ct.nic}</b><span>${E.esc(ct.alias)}</span></div>
      ${E.on('pre-tipo') ? `<span class="tp">${ct.type === 'prepago' ? 'Prepago' : 'Pospago'}</span>` : ''}
      <div class="hr"></div>
      <span class="t-over">Titular del contrato</span><span class="v">${E.esc(ct.holder)}</span>
      <span class="t-over">Dirección del contrato</span><span class="v">${E.esc(ct.address)}</span></div>`;
  c.circuit = ct => { const m = E.circ(ct); return `<div class="m-card m-circuit">${c.bolt(ct)}
      <span class="col"><span class="t-over c-t3">Circuito</span><span class="st ${m.color}">${m.label}</span></span>
      <span class="code"><b>${ct.circuitCode[0]}</b>${ct.circuitCode[1]}</span></div>`; };
  c.steps = (n, labels) => `<div class="m-steps">${labels.map((l, i) => `<div class="${i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''}"><i>${i + 1 < n ? E.ic('check') : i + 1}</i>${E.esc(l)}</div>`).join('')}</div>`;
  c.kv = rows => `<div class="m-kv">${rows.map(r => `<div class="${r[2] ? 'full' : ''}"><span>${E.esc(r[0])}</span><b>${r[1]}</b></div>`).join('')}</div>`;
  c.empty = (icon, text) => `<div class="m-empty">${E.ic(icon)}<span>${text}</span></div>`;
  c.cardRow = (cd, o = {}) => `<button class="m-row ${o.sel ? 'sel' : ''} ${o.flat ? 'flat' : ''}" data-a="${o.a || 'noop'}" data-id="${cd.id}">${E.brandTile(cd.brand)}
      <span class="col"><b>•••• ${cd.last4}</b><small>${E.esc(cd.bank)} · ${cd.kind}</small></span>
      ${o.trail || ''}</button>`;

  /* ---------- consumption chart (single series, current month emphasized) ---------- */
  E.chart = (vals, labels, o = {}) => {
    const W = 330, H = o.h || 170, top = 22, bottom = 26, n = vals.length;
    const max = Math.max(...vals) * 1.08;
    const plotH = H - top - bottom, gap = n > 8 ? 6 : 12, bw = (W - gap * (n - 1)) / n;
    const y = v => top + plotH - (v / max) * plotH;
    const fmt = o.fmt || (v => E.fmt(v, 0));
    const showLbl = i => n <= 6 || i === n - 1 || vals[i] === Math.max(...vals);
    let s = `<svg class="m-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${E.esc(o.label || 'Consumo')}">`;
    if (o.type === 'line') {
      const xs = vals.map((v, i) => i * (W - 16) / (n - 1) + 8);
      const pts = vals.map((v, i) => `${xs[i]},${y(v)}`).join(' ');
      s += `<line x1="0" x2="${W}" y1="${top + plotH}" y2="${top + plotH}" stroke="var(--a-border)" stroke-width="1"/>`;
      s += `<polygon points="${xs[0]},${top + plotH} ${pts} ${xs[n - 1]},${top + plotH}" fill="var(--a-brand-soft)"/>`;
      s += `<polyline points="${pts}" fill="none" stroke="var(--a-accent)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
      vals.forEach((v, i) => {
        const last = i === n - 1;
        s += `<circle cx="${xs[i]}" cy="${y(v)}" r="${last ? 5.5 : 3.5}" fill="${last ? 'var(--a-accent)' : 'var(--a-surface)'}" stroke="var(--a-accent)" stroke-width="2"/>`;
        s += `<rect x="${xs[i] - 14}" y="${top}" width="28" height="${plotH}" fill="transparent" data-tip="${E.esc(labels[i] + ' · ' + fmt(v) + ' ' + (o.unit || ''))}"/>`;
        if (showLbl(i)) s += `<text x="${xs[i]}" y="${y(v) - 10}" text-anchor="middle" font-size="12" font-weight="${last ? 700 : 500}" fill="${last ? 'var(--a-t1)' : 'var(--a-t2)'}">${fmt(v)}</text>`;
        s += `<text x="${xs[i]}" y="${H - 6}" text-anchor="middle" font-size="12" font-weight="${last ? 700 : 400}" fill="${last ? 'var(--a-t1)' : 'var(--a-t2)'}">${labels[i]}</text>`;
      });
    } else {
      vals.forEach((v, i) => {
        const x = i * (bw + gap), yy = y(v), h = top + plotH - yy, last = i === n - 1, r = Math.min(6, bw / 3);
        s += `<path d="M${x},${top + plotH} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${top + plotH} Z" fill="${last ? 'var(--a-accent)' : 'var(--a-bar-prev)'}" data-tip="${E.esc(labels[i] + ' · ' + fmt(v) + ' ' + (o.unit || ''))}"/>`;
        if (showLbl(i)) s += `<text x="${x + bw / 2}" y="${yy - 7}" text-anchor="middle" font-size="${n > 8 ? 11 : 12}" font-weight="${last ? 700 : 500}" fill="${last ? 'var(--a-t1)' : 'var(--a-t2)'}">${fmt(v)}</text>`;
        s += `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="${n > 8 ? 11 : 12.5}" font-weight="${last ? 700 : 400}" fill="${last ? 'var(--a-t1)' : 'var(--a-t2)'}">${labels[i]}</text>`;
      });
    }
    return `<div style="position:relative" class="m-chartwrap">${s}</svg></div>`;
  };

  /* ---------- the phone app ---------- */
  const TABS = [['inicio', 'home', 'Inicio', 'home'], ['pagos', 'wallet', 'Pagos', 'pagosHub'], ['recargas', 'zap', 'Recargas', 'rechargeHub'], ['servicios', 'wrench', 'Servicios', 'servicesHub'], ['perfil', 'user', 'Perfil', 'profile']];
  const ROOTS = Object.fromEntries(TABS.map(t => [t[0], t[3]]));
  let seq = 0;

  class PhoneApp {
    constructor(dev, opts = {}) {
      this.dev = dev; this.opts = opts; this.still = !!opts.still;
      dev.classList.add('dev'); if (this.still) dev.classList.add('still');
      if (opts.force) dev.classList.add('force-' + opts.force);
      dev.innerHTML = `<div class="scr">
        <div class="m-sb"><span>9:41</span><span class="m-island"></span><svg class="m-sbi" viewBox="0 0 72 13" aria-hidden="true"><use href="#sb"/></svg></div>
        <div class="m-view"></div><div class="m-tabhost"></div>
        <div class="m-layer"><div class="m-sheethost"></div><div class="m-modalhost"></div><div class="m-ovhost"></div></div>
        <div class="m-pushwrap"></div><div class="m-toasthost"></div><div class="m-home"></div></div>`;
      const q = s => dev.querySelector(s);
      this.el = { view: q('.m-view'), tabs: q('.m-tabhost'), sheet: q('.m-sheethost'), modal: q('.m-modalhost'), ov: q('.m-ovhost'), push: q('.m-pushwrap'), toast: q('.m-toasthost') };
      this.timers = [];
      if (!this.still) this.bind();
      this.reset(opts.logged, true);
    }
    newEntry(id, p) { const q = Object.assign({}, p || {}); if (this.data && this.data.contracts.length === 1 && ONE_NIC.has(id) && !this.data.contracts.some(x => x.nic === q.nic)) q.nic = this.data.contracts[0].nic; return { id, p: q, key: ++seq }; }
    reset(logged, silent) {
      this.timers.forEach(clearTimeout); this.timers = [];
      this.data = E.applyContracts(E.clone(window.EDS_DATA));
      this.s = {
        logged: !!logged, tab: 'inicio', authStack: [this.newEntry('welcome')],
        stacks: Object.fromEntries(TABS.map(t => [t[0], [this.newEntry(t[3])]])),
        sheet: null, modal: null, dialog: null,
        maint: { notice: false, global: false, module: null },
        prefs: { faceId: true, remember: true, twoStep: false, theme: 'system' }
      };
      this.el.sheet.innerHTML = this.el.modal.innerHTML = this.el.ov.innerHTML = this.el.push.innerHTML = this.el.toast.innerHTML = '';
      this.render(silent ? null : 'fade');
    }
    later(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }
    get stack() { return this.s.logged ? this.s.stacks[this.s.tab] : this.s.authStack; }
    get cur() { const st = this.stack; return st[st.length - 1]; }
    get scr() { return E.screens[this.cur.id] || E.screens.missing; }

    /* navigation */
    go(id, p) { this.saveScroll(); this.stack.push(this.newEntry(id, p)); this.render('push'); }
    replace(id, p) { this.stack[this.stack.length - 1] = this.newEntry(id, p); this.render('fade'); }
    back() { if (this.stack.length > 1) { this.stack.pop(); this.render('pop'); } }
    popTo(id) { const st = this.stack; while (st.length > 1 && st[st.length - 1].id !== id) st.pop(); this.render('pop'); }
    tab(t) {
      if (!this.s.logged) return;
      if (this.s.tab === t) { if (this.stack.length > 1) { this.s.stacks[t] = [this.stack[0]]; this.render('pop'); } return; }
      this.saveScroll(); this.s.tab = t; this.render('fade');
    }
    goTab(t, id, p) {
      this.saveScroll(); this.s.tab = t; this.s.stacks[t] = [this.newEntry(ROOTS[t])];
      if (id && id !== ROOTS[t]) this.s.stacks[t].push(this.newEntry(id, p));
      this.render('push');
    }
    set(patch) { Object.assign(this.cur.p, patch); this.render(null); }
    login() {
      this.s.logged = true; this.s.tab = 'inicio';
      this.s.stacks = Object.fromEntries(TABS.map(t => [t[0], [this.newEntry(t[3])]]));
      this.closeSheet(true); this.render('fade');
    }
    logout() { this.s.logged = false; this.s.authStack = [this.newEntry('welcome')]; this.closeSheet(true); this.render('fade'); }
    saveScroll() { const b = this.el.view.querySelector('.m-body'); if (b && this.cur) this.cur.scroll = b.scrollTop; }

    render(anim) {
      if (this.still) anim = null;
      const view = this.el.view, entry = this.cur;
      const sameEntry = this._last === entry.key;
      const keep = {};
      if (sameEntry) view.querySelectorAll('[data-keep]').forEach(n => { keep[n.dataset.keep] = [n.scrollTop, n.scrollLeft]; });
      const body0 = view.querySelector('.m-body'); const top0 = body0 ? body0.scrollTop : 0;
      const focus = this.captureFocus(view);
      const blocked = this.s.logged && this.s.maint.module && this.s.maint.module === this.s.tab;
      const scr = blocked ? E.screens.moduleMaint : this.scr;
      let html = '';
      try { html = scr.render(this, entry.p); } catch (err) { console.error(err); html = `<div class="m-body">${c.empty('alert-triangle', 'Error al dibujar ' + E.esc(entry.id))}</div>`; }
      view.className = 'm-view' + (anim ? ' ' + anim : '');
      view.innerHTML = html;
      const body = view.querySelector('.m-body');
      if (body) {
        if (sameEntry) body.scrollTop = top0;
        else if (entry.scroll && anim !== 'push') body.scrollTop = entry.scroll;
      }
      Object.keys(keep).forEach(k => { const n = view.querySelector(`[data-keep="${k}"]`); if (n) { n.scrollTop = keep[k][0]; n.scrollLeft = keep[k][1]; } });
      this._last = entry.key;
      const hasFoot = html.indexOf('class="m-foot') !== -1;
      this.el.tabs.innerHTML = (this.s.logged && !scr.noTabs && !hasFoot) ? this.tabbar() : '';
      if (scr.mount) scr.mount(this, view, entry.p);
      this.restoreFocus(focus);
      if (this.onRender) this.onRender(this);
    }
    tabbar() {
      return `<nav class="m-tabbar" aria-label="Navegación">${TABS.map(t => `<button class="m-tab ${this.s.tab === t[0] ? 'on' : ''} ${this.s.maint.module === t[0] ? 'locked' : ''}" data-a="tab" data-tab="${t[0]}"><span class="tp">${E.ic(t[1])}</span>${t[2]}</button>`).join('')}</nav>`;
    }
    captureFocus(root) {
      const a = document.activeElement;
      if (!a || !this.dev.contains(a) || !a.id) return null;
      return { id: a.id, s: a.selectionStart, e: a.selectionEnd };
    }
    restoreFocus(f) {
      if (!f) return; const n = this.dev.querySelector('#' + CSS.escape(f.id));
      if (n) { n.focus({ preventScroll: true }); try { if (f.s != null) n.setSelectionRange(f.s, f.e); } catch (e) { /* no selection on this input type */ } }
    }

    /* sheets */
    sheet(id, p, cb) { this.s.sheet = { id, p: Object.assign({}, p || {}), cb }; this.renderSheet(true); }
    sheetSet(patch) { if (!this.s.sheet) return; Object.assign(this.s.sheet.p, patch); this.renderSheet(false); }
    renderSheet(enter) {
      const sh = this.s.sheet; if (!sh) { this.el.sheet.innerHTML = ''; return; }
      const def = E.sheets[sh.id]; const r = def.render(this, sh.p);
      const prev = this.el.sheet.querySelector('.m-sh-body'); const st = prev ? prev.scrollTop : 0;
      const focus = this.captureFocus(this.el.sheet);
      this.el.sheet.innerHTML = `<div class="m-scrim" data-a="closeSheet"></div>
        <div class="m-sheet ${r.tall || def.tall ? 'tall' : ''} ${enter && !this.still ? 'enter' : ''}" role="dialog" aria-label="${E.esc(r.title)}">
          <span class="m-grab" data-grab></span>
          <div class="m-sh-head"><span class="col"><b>${E.esc(r.title)}</b>${r.sub ? `<small>${E.esc(r.sub)}</small>` : ''}</span>
            <button class="m-x" data-a="closeSheet" aria-label="Cerrar">${E.ic('x')}</button></div>
          ${r.top || ''}
          <div class="m-sh-body">${r.body}</div>
          ${r.foot ? `<div class="m-sh-foot">${r.foot}</div>` : ''}
        </div>`;
      const b = this.el.sheet.querySelector('.m-sh-body'); if (b && !enter) b.scrollTop = st;
      this.restoreFocus(focus);
    }
    closeSheet(instant, then) {
      const host = this.el.sheet; this.s.sheet = null;
      if (instant || this.still || !host.firstChild) { host.innerHTML = ''; if (then) then(); return; }
      host.querySelectorAll('.m-sheet,.m-scrim').forEach(n => n.classList.add('closing'));
      setTimeout(() => { if (!this.s.sheet) host.innerHTML = ''; if (then) then(); }, 230);
    }
    pick(v) { const sh = this.s.sheet; const cb = sh && sh.cb; this.closeSheet(false); if (cb) cb(v); }

    /* modals, dialogs, overlays */
    modal(o) {
      this.s.modal = o;
      this.el.modal.innerHTML = `<div class="m-scrim"></div><div class="m-modal" role="alertdialog">
        ${o.closable ? `<button class="m-x" data-a="closeModal" aria-label="Cerrar">${E.ic('x')}</button>` : ''}
        ${o.icon ? `<span class="mi">${E.ic(o.icon)}</span>` : ''}<h3>${o.title}</h3>${o.html}</div>`;
    }
    closeModal() { this.s.modal = null; this.el.modal.innerHTML = ''; }
    dialog(o, onOk) {
      this.s.dialog = { o, onOk };
      this.el.ov.innerHTML = `<div class="m-scrim" data-a="dlgCancel"></div><div class="m-dialog" role="alertdialog">
        <span class="di ${o.kind || ''}">${E.ic(o.icon || 'alert-triangle')}</span><b>${E.esc(o.title)}</b><p>${o.text}</p>
        <button class="m-btn ${o.okKind || 'pri'}" data-a="dlgOk">${E.esc(o.ok || 'Aceptar')}</button>
        ${o.cancel === false ? '' : `<button class="m-btn ghost" data-a="dlgCancel">${E.esc(o.cancel || 'Cancelar')}</button>`}</div>`;
    }
    closeDialog() { this.s.dialog = null; this.el.ov.innerHTML = ''; }
    busy(text, ms) {
      return new Promise(res => {
        if (this.still) { res(); return; }
        this.el.ov.innerHTML = `<div class="m-busy"><div><span class="m-spin"></span>${E.esc(text)}</div></div>`;
        this.later(() => { this.el.ov.innerHTML = ''; res(); }, ms || 1100);
      });
    }
    faceId() {
      return new Promise(res => {
        if (this.still) { res(); return; }
        this.el.ov.innerHTML = `<div class="m-faceid scan"><div>${E.ic('scan-face')}<span>Face ID</span></div></div>`;
        this.later(() => { const f = this.el.ov.querySelector('.m-faceid'); if (f) { f.classList.remove('scan'); f.classList.add('ok'); f.querySelector('div').innerHTML = `${E.ic('check-circle')}<span>Listo</span>`; } }, 1000);
        this.later(() => { this.el.ov.innerHTML = ''; res(); }, 1500);
      });
    }
    toast(msg, icon) {
      if (this.still) return;
      this.el.toast.innerHTML = `<div class="m-toast">${E.ic(icon || 'check-circle')}${E.esc(msg)}</div>`;
      clearTimeout(this._tt); this._tt = setTimeout(() => { this.el.toast.innerHTML = ''; }, 2600);
    }
    push(n) {
      this.data.notifications.unshift({ id: n.id || 'p' + (++seq), caso: n.caso, final: n.final, kind: n.kind, title: n.title, body: n.body, ago: 'Ahora', nic: n.nic, unread: true });
      this._pushTap = n.onTap;
      this.el.push.innerHTML = `<button class="m-push" data-a="pushTap"><img class="ai" src="img/app-icon.png" alt="">
        <span class="col"><span class="meta"><span>EDESUR</span><span>ahora</span></span><b>${E.esc(n.title)}</b><p>${E.esc(n.body)}</p></span></button>`;
      clearTimeout(this._pt);
      this._pt = setTimeout(() => this.hidePush(), 6500);
      if (this.s.logged && this.cur.id === 'home') this.render(null); else this.render(null);
    }
    hidePush() { const p = this.el.push.querySelector('.m-push'); if (!p) return; p.classList.add('out'); setTimeout(() => p.remove(), 300); }

    /* events */
    bind() {
      const d = this.dev;
      d.addEventListener('click', e => {
        const t = e.target.closest('[data-a]');
        if (!t || !d.contains(t) || t.disabled) return;
        e.preventDefault();
        this.dispatch(t.dataset.a, t, e);
      });
      d.addEventListener('input', e => {
        const t = e.target.closest('[data-in]'); if (!t) return;
        this.dispatch(t.dataset.in, t, e);
      });
      d.addEventListener('keydown', e => {
        if (e.key === 'Escape') { if (this.s.sheet) this.closeSheet(); else if (this.s.dialog) this.closeDialog(); }
      });
      d.addEventListener('scroll', e => {
        const t = e.target; if (!(t instanceof Element) || !t.classList.contains('m-carousel')) return;
        const dots = t.parentElement.querySelectorAll('.m-dots i'); if (!dots.length) return;
        const w = t.firstElementChild ? t.firstElementChild.offsetWidth + 12 : 1;
        const idx = Math.min(dots.length - 1, Math.round(t.scrollLeft / w));
        dots.forEach((dd, i) => dd.classList.toggle('on', i === idx));
      }, true);
      d.addEventListener('pointerover', e => {
        const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) return;
        const wrap = t.closest('.m-chartwrap'); if (!wrap) return;
        let tip = wrap.querySelector('.m-tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'm-tip'; wrap.appendChild(tip); }
        const r = t.getBoundingClientRect(), w = wrap.getBoundingClientRect(), s = r.width ? (wrap.offsetWidth / w.width) : 1;
        tip.textContent = t.dataset.tip; tip.style.left = ((r.left + r.width / 2 - w.left) * s) + 'px'; tip.style.top = ((r.top - w.top) * s - 6) + 'px'; tip.hidden = false;
      });
      d.addEventListener('pointerout', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) return; const tip = t.closest('.m-chartwrap')?.querySelector('.m-tip'); if (tip) tip.hidden = true; });
      /* drag the grabber to dismiss a sheet */
      let drag = null;
      d.addEventListener('pointerdown', e => {
        if (!e.target.closest('[data-grab]')) return;
        const sh = d.querySelector('.m-sheet'); if (!sh) return;
        drag = { y: e.clientY, sh, dy: 0, scale: d.getBoundingClientRect().height / d.offsetHeight || 1 };
        sh.style.transition = 'none'; e.target.setPointerCapture(e.pointerId);
      });
      d.addEventListener('pointermove', e => { if (!drag) return; drag.dy = Math.max(0, (e.clientY - drag.y) / drag.scale); drag.sh.style.transform = `translateY(${drag.dy}px)`; });
      const end = () => { if (!drag) return; const { sh, dy } = drag; drag = null; sh.style.transition = ''; if (dy > 110) this.closeSheet(); else sh.style.transform = ''; };
      d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
    }
    dispatch(a, t, e) {
      const ds = t.dataset;
      const inSheet = t.closest('.m-sheet');
      const sh = this.s.sheet && E.sheets[this.s.sheet.id];
      const scr = (this.s.logged && this.s.maint.module === this.s.tab) ? E.screens.moduleMaint : this.scr;
      const fn = (inSheet && sh && sh.actions && sh.actions[a]) || (scr.actions && scr.actions[a]) || E.actions[a];
      if (fn) fn(this, ds, t, e); else console.warn('Acción sin manejar:', a);
      if (this.onInteract) this.onInteract(a);
    }
    /* run a scripted state (tour step) */
    scenario(name) {
      const fn = E.scenarios[name]; if (!fn) return;
      this.closeSheet(true); this.closeDialog(); this.closeModal(); this.el.ov.innerHTML = '';
      fn(this);
    }
  }
  E.PhoneApp = PhoneApp;
  E.TABS = TABS;

  /* ---------- global actions ---------- */
  Object.assign(E.actions, {
    noop() {},
    back(app) { app.back(); },
    go(app, ds) { app.go(ds.to, ds.p ? JSON.parse(ds.p) : {}); },
    tab(app, ds) { app.tab(ds.tab); },
    goTab(app, ds) { app.goTab(ds.tab, ds.to, ds.p ? JSON.parse(ds.p) : {}); },
    notif(app) { app.go('notifications'); },
    closeSheet(app) { app.closeSheet(); },
    closeModal(app) { app.closeModal(); },
    dlgOk(app) { const d = app.s.dialog; app.closeDialog(); if (d && d.onOk) d.onOk(); },
    dlgCancel(app) { app.closeDialog(); },
    toast(app, ds) { app.toast(ds.msg, ds.icon); },
    pushTap(app) { const fn = app._pushTap; app.hidePush(); if (fn) fn(app); },
    openContract(app, ds) { app.goTab('inicio', 'contract', { nic: ds.nic }); },
    field(app, ds, t) { app.cur.p[ds.k] = t.value; },
    sheetQ(app, ds, t) { app.sheetSet({ q: t.value }); },
    seg(app, ds) { app.set({ [ds.k]: ds.v }); }
  });

  /* ---------- generic sheets ---------- */
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  E.sheets.pick = {
    render(app, p) {
      const q = p.q || '';
      const items = p.items.map((it, i) => Object.assign({ i }, typeof it === 'string' ? { v: it } : it));
      const list = q ? items.filter(it => norm((it.label || it.v) + ' ' + (it.sub || '')).includes(norm(q))) : items;
      const sel = p.multi ? (p.selected || []) : [p.value];
      const body = list.length ? list.map(it => {
        const on = sel.includes(it.v);
        return `<button class="m-opt ${on ? 'on' : ''}" data-a="pickOpt" data-i="${it.i}">${it.lead || (it.icon ? `<span class="oi">${E.ic(it.icon)}</span>` : '')}
          <span class="col"><b>${E.esc(it.label || it.v)}</b>${it.sub ? `<small>${E.esc(it.sub)}</small>` : ''}</span>
          ${it.trail || ''}${p.multi ? `<span class="m-check ${on ? 'on' : ''}">${on ? E.ic('check') : ''}</span>` : `<span class="m-radio ${on ? 'on' : ''}"></span>`}</button>`;
      }).join('') : c.empty('search', `No hay resultados para “${E.esc(q)}”`);
      const top = p.search ? `<label class="m-search">${E.ic('search')}<input id="sh-q" data-in="sheetQ" value="${E.esc(q)}" placeholder="${E.esc(p.searchPh || 'Buscar')}" autocomplete="off"></label>` : '';
      let foot = '';
      if (p.multi) {
        const n = sel.length, all = n === items.length;
        foot = `<button class="m-btn sec sm" data-a="pickAll">${all ? 'Quitar todas' : `Seleccionar todas (${items.length})`}</button>
          <button class="m-btn pri" data-a="pickConfirm" ${n ? '' : 'disabled'}>${E.esc(p.confirm || 'Confirmar')}${n ? ` (${n})` : ''}</button>`;
      }
      if (p.footLink) foot += `<button class="m-link" data-a="pickLink">${E.ic('plus')}${E.esc(p.footLink.label)}</button>`;
      return { title: p.title, sub: p.sub, top, body, foot, tall: p.tall };
    },
    actions: {
      pickOpt(app, ds) {
        const p = app.s.sheet.p; const it = p.items[+ds.i]; const v = typeof it === 'string' ? it : it.v;
        if (p.multi) { const s = new Set(p.selected || []); s.has(v) ? s.delete(v) : s.add(v); app.sheetSet({ selected: [...s] }); }
        else app.pick(v);
      },
      pickAll(app) { const p = app.s.sheet.p; const all = p.items.map(it => typeof it === 'string' ? it : it.v); app.sheetSet({ selected: (p.selected || []).length === all.length ? [] : all }); },
      pickConfirm(app) { app.pick(app.s.sheet.p.selected || []); },
      pickLink(app) { const p = app.s.sheet.p; app.closeSheet(false, () => p.footLink.run(app)); }
    }
  };
  /* contracts selector */
  E.pickContract = (app, o, cb) => {
    const list = app.data.contracts.filter(o.filter || (() => true));
    /* Con un solo contrato posible no hay nada que elegir */
    if (list.length === 1) { cb(list[0].nic); return; }
    app.sheet('pick', {
      title: o.title || 'Selecciona un contrato', sub: o.sub || 'Elige el contrato con el que deseas continuar', value: o.value,
      search: list.length > 5, searchPh: 'Buscar por NIC, alias o dirección', tall: list.length > 5,
      items: list.map(ct => ({ v: ct.nic, label: `${ct.nic} · ${ct.alias}`, sub: o.subFn ? o.subFn(ct) : `${E.on('pre-tipo') ? (ct.type === 'prepago' ? 'Prepago' : 'Pospago') + ' · ' : ''}${ct.address.replace(/\.\s*ZONA.*$/, '')}`, lead: c.bolt(ct, true) })),
      footLink: o.noAdd ? null : { label: 'Asociar otro contrato', run: a => a.go('addContract', {}) }
    }, cb);
  };
  E.pickCard = (app, value, cb) => {
    app.sheet('pick', {
      title: 'Selecciona tu tarjeta', sub: 'Elige la tarjeta con la que deseas pagar.', value,
      items: app.data.cards.filter(cd => cd.status === 'ok').map(cd => ({ v: cd.id, label: '•••• ' + cd.last4, sub: `${cd.bank} · ${cd.kind}`, lead: E.brandTile(cd.brand) })),
      footLink: { label: 'Agregar nueva tarjeta', run: a => E.startAddCard(a) }
    }, cb);
  };

  /* date range (calendar) */
  const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  E.MONTHS = MONTHS;
  E.sheets.range = {
    render(app, p) {
      const y = p.y, m = p.m; const first = (new Date(y, m, 1).getDay() + 6) % 7; const days = new Date(y, m + 1, 0).getDate();
      const key = d => y * 10000 + m * 100 + d;
      const today = 20260914;
      let cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="h">${d}</span>`).join('');
      for (let i = 0; i < first; i++) cells += '<span></span>';
      for (let d = 1; d <= days; d++) {
        const k = key(d), s = p.s === k, e = p.e === k, inr = p.s && p.e && k > p.s && k < p.e;
        cells += `<button class="${s ? 's' : ''} ${e ? 'e' : ''} ${inr ? 'in' : ''} ${s && !p.e ? 'e' : ''}" data-a="rDay" data-k="${k}" ${k > today ? 'disabled' : ''}><span>${d}</span></button>`;
      }
      const lab = k => k ? `${k % 100} ${MONTHS[Math.floor(k / 100) % 100].slice(0, 3).toLowerCase()} ${Math.floor(k / 10000)}` : '—';
      return {
        title: p.title || 'Selecciona el período', sub: `${lab(p.s)} – ${lab(p.e)}`,
        body: `<div class="m-calhead"><button data-a="rPrev" aria-label="Mes anterior">${E.ic('chevron-left')}</button><b>${MONTHS[m]} ${y}</b><button data-a="rNext" aria-label="Mes siguiente">${E.ic('chevron-right')}</button></div><div class="m-cal">${cells}</div>`,
        foot: `<div class="m-pair"><button class="m-btn sec" data-a="rClear">Limpiar</button><button class="m-btn pri" data-a="rApply" ${p.s ? '' : 'disabled'}>Aplicar</button></div>`
      };
    },
    actions: {
      rDay(app, ds) { const p = app.s.sheet.p, k = +ds.k; if (!p.s || p.e) app.sheetSet({ s: k, e: null }); else if (k < p.s) app.sheetSet({ s: k }); else app.sheetSet({ e: k }); },
      rPrev(app) { const p = app.s.sheet.p; app.sheetSet(p.m === 0 ? { m: 11, y: p.y - 1 } : { m: p.m - 1 }); },
      rNext(app) { const p = app.s.sheet.p; if (p.y === 2026 && p.m >= 9) return; app.sheetSet(p.m === 11 ? { m: 0, y: p.y + 1 } : { m: p.m + 1 }); },
      rClear(app) { app.sheetSet({ s: null, e: null }); },
      rApply(app) { const p = app.s.sheet.p; app.pick({ s: p.s, e: p.e || p.s }); }
    }
  };
  E.rangeLabel = r => { if (!r) return ''; const f = k => `${k % 100} ${MONTHS[Math.floor(k / 100) % 100].slice(0, 3).toLowerCase()} ${Math.floor(k / 10000)}`; return r.s === r.e ? f(r.s) : `${f(r.s)} – ${f(r.e)}`; };
  E.sheets.month = {
    render(app, p) {
      const btns = MONTHS.map((mm, i) => `<button class="${p.v === i ? 'on' : ''}" data-a="mPick" data-i="${i}" ${p.y === 2026 && i > 9 ? 'disabled' : ''}>${mm.slice(0, 3)}</button>`).join('');
      return {
        title: p.title || 'Mes de facturación', sub: 'Elige el mes de la factura',
        body: `<div class="m-calhead"><button data-a="mPrev" aria-label="Año anterior">${E.ic('chevron-left')}</button><b>${p.y}</b><button data-a="mNext" aria-label="Año siguiente">${E.ic('chevron-right')}</button></div><div class="m-months">${btns}</div>`,
        foot: `<button class="m-btn pri" data-a="mApply" ${p.v == null ? 'disabled' : ''}>Aplicar</button>`
      };
    },
    actions: {
      mPick(app, ds) { app.sheetSet({ v: +ds.i }); },
      mPrev(app) { app.sheetSet({ y: app.s.sheet.p.y - 1, v: null }); },
      mNext(app) { const y = app.s.sheet.p.y; if (y < 2026) app.sheetSet({ y: y + 1, v: null }); },
      mApply(app) { const p = app.s.sheet.p; app.pick({ y: p.y, m: p.v }); }
    }
  };
  /* simple action sheet: list of rows that each run something */
  E.sheets.actions = {
    render(app, p) {
      return {
        title: p.title, sub: p.sub,
        body: p.rows.map((r, i) => `<button class="m-opt" data-a="actRow" data-i="${i}"><span class="oi" ${r.danger ? 'style="background:var(--a-bad-soft);color:var(--a-bad)"' : ''}>${E.ic(r.icon)}</span><span class="col"><b>${E.esc(r.label)}</b>${r.sub ? `<small>${E.esc(r.sub)}</small>` : ''}</span>${E.ic('chevron-right', 'c-t3')}</button>`).join(''),
        foot: p.danger ? `<button class="m-btn danger" data-a="actDanger">${E.esc(p.danger.label)}</button>` : ''
      };
    },
    actions: {
      actRow(app, ds) { const r = app.s.sheet.p.rows[+ds.i]; app.closeSheet(false, () => r.run(app)); },
      actDanger(app) { const d = app.s.sheet.p.danger; app.closeSheet(false, () => d.run(app)); }
    }
  };

  E.screens.missing = { render: (app) => `${c.topTitle('Pantalla')}<div class="m-body">${c.empty('alert-triangle', 'Pantalla no disponible')}</div>` };
  E.screens.moduleMaint = {
    render(app) {
      const m = { pagos: 'Pagos', recargas: 'Recargas', servicios: 'Servicios' }[app.s.maint.module] || 'Este módulo';
      return `${c.topBrand(app)}<div class="m-maint"><span class="mi">${E.ic('wrench')}</span><b>${m} está en mantenimiento</b>
        <p>Estamos actualizando este servicio para que funcione mejor. Vuelve a intentarlo después de las <span style="font-weight:700;color:var(--a-t1)">2:00 a.m.</span></p>
        <p>Mientras tanto puedes seguir usando las demás secciones de la app.</p>
        <button class="m-btn ter" data-a="tab" data-tab="inicio" style="max-width:240px">Ir al inicio</button></div>`;
    }
  };
})();
