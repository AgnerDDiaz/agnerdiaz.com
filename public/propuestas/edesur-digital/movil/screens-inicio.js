/* Inicio: contratos deslizables, accesos rápidos, avisos, notificaciones, detalle de contrato y facturas. */
(function () {
  'use strict';
  const E = window.EDS, c = E.c, ic = E.ic, esc = E.esc;
  const S = E.screens;

  const NK = {
    outage: { icon: 'zap-off', bg: 'var(--a-bad-soft)', fg: 'var(--a-bad)' },
    maint: { icon: 'wrench', bg: 'var(--a-warn-soft)', fg: 'var(--a-warn)' },
    invoice: { icon: 'file-text', bg: 'var(--a-navy-fill)', fg: 'var(--a-on)' },
    resolved: { icon: 'zap', bg: 'var(--a-ok-soft)', fg: 'var(--a-ok)' },
    cut: { icon: 'lightbulb', bg: 'var(--a-brand-soft)', fg: 'var(--a-accent)' },
    low: { icon: 'battery-low', bg: 'var(--a-brand-soft)', fg: 'var(--a-accent)' },
    app: { icon: 'smartphone', bg: 'var(--a-navy-soft)', fg: 'var(--a-navy)' },
    recharge: { icon: 'zap', bg: 'var(--a-ok-soft)', fg: 'var(--a-ok)' }
  };
  E.NK = NK;

  /* where a notification takes you */
  E.openNotif = (app, n) => {
    if (n.caso) return E.abrirAlerta(app, n.caso);
    const ct = n.nic && E.contract(app, n.nic);
    if (n.kind === 'invoice' || n.kind === 'cut') return app.goTab('inicio', 'invoices', { nic: n.nic });
    if (n.kind === 'low') return app.goTab('recargas', 'recharge', { nic: n.nic });
    if (n.kind === 'app') return app.goTab('inicio', 'notifications', {});
    if (ct) return app.goTab('inicio', 'contract', { nic: n.nic });
  };

  /* Informaciones shown on Inicio, derived from the contracts' live state */
  E.homeInfos = app => {
    const out = [];
    if (app.s.maint.notice) out.push(c.banner({ kind: 'navy', icon: 'smartphone', title: 'Mantenimiento de la app', body: 'Martes 20 de octubre, de 10:00 p.m. a 2:00 a.m. Durante ese horario no podrás pagar ni recargar.', a: 'showNotice' }));
    app.data.contracts.forEach(ct => {
      if (E.on('man-estado') && ct.circuit === 'maint' && ct.maint) out.push(c.banner({ kind: 'warn', icon: 'alert-triangle', title: 'Mantenimiento programado', body: `${esc(ct.maint.when)}, de ${ct.maint.from} a ${ct.maint.to}, en su contrato ${ct.nic} (${esc(ct.alias)}).`, a: 'openContract', ds: `data-nic="${ct.nic}"` }));
      if (E.on('av-sector') && ct.outage) out.push(c.banner({ kind: 'bad', icon: 'zap-off', title: 'Se ha reportado una avería', body: `Se ha reportado una avería en el sector de su contrato ${ct.nic} (${esc(ct.alias)}).`, a: 'openContract', ds: `data-nic="${ct.nic}"` }));
    });
    const low = E.on('pre-info') && app.data.contracts.find(ct => ct.type === 'prepago' && ct.balance < 1);
    if (low) out.push(c.banner({ kind: 'brand', icon: 'battery-low', title: 'Balance agotado', body: `Su contrato ${low.nic} (${esc(low.alias)}) no tiene balance. Recargue para restablecer la energía.`, a: 'quickRecharge', ds: `data-nic="${low.nic}"`, act: 'Recargar ahora' }));
    return out.join('');
  };

  S.home = {
    tab: 'inicio',
    render(app) {
      if (E.single(app)) return homeOne(app);
      const u = app.data.user, all = app.data.contracts, cts = all.slice(0, 5), more = all.length - cts.length;
      return `${c.topBrand(app)}<div class="m-body">
        <div class="m-hello"><small>Bienvenida</small><b>${esc(u.name)}</b></div>
        <div class="sec-title">Mis contratos <button class="link" data-a="go" data-to="contracts">Ver todos (${all.length}) ${ic('chevron-right')}</button></div>
        <div><div class="m-carousel" data-keep="car">${cts.map(ct => c.chip(ct)).join('')}${more > 0
          ? `<button class="m-cchip add" data-a="go" data-to="contracts">${ic('search')}<span>Ver los ${all.length}<br>contratos</span></button>`
          : `<button class="m-cchip add" data-a="go" data-to="addContract">${ic('plus')}Agregar</button>`}</div>
          <div class="m-dots">${cts.map((x, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div></div>
        <div class="sec-title">Accesos rápidos</div>
        ${E.quickList(app)}
      </div>`;
    },
    actions: {
      showNotice(app) { E.showNotice(app); }
    }
  };

  /* Inicio con un solo contrato: el contrato en grande, su deuda y "Pagar" a la vista, y accesos que ya saben de qué contrato hablas. */
  function homeOne(app) {
    const u = app.data.user, ct = app.data.contracts[0], m = E.circ(ct), d = E.debt(ct), n = (ct.invoices || []).length, pre = ct.type === 'prepago' && E.on('pre-tipo');
    const open = (E.on('av-linea') ? app.data.requests.averias.filter(r => r.status !== 'Resuelta').length : 0) + app.data.requests.solicitudes.filter(r => r.status !== 'Resuelta').length;
    const row = (a, icon, title, sub, extra) => `<button class="m-qrow" data-a="${a}" ${extra || ''}><span class="qi">${ic(icon)}</span><span class="col"><b>${title}</b><small>${sub}</small></span>${ic('chevron-right', 'chev')}</button>`;
    return `${c.topBrand(app)}<div class="m-body">
      <div class="m-hello"><small>Bienvenida</small><b>${esc(u.name)}</b></div>
      <div class="sec-title">Mi contrato</div>
      <div class="m-one">
        <button class="m-one-top" data-a="openContract" data-nic="${ct.nic}" aria-label="Ver el detalle de ${esc(ct.alias)}">${c.bolt(ct)}<span class="col grow"><b>${esc(ct.alias)}</b><small>NIC ${ct.nic} · ${m.label}</small></span>${ic('chevron-right', 'chev')}</button>
        ${pre && E.on('pre-info') ? `<div class="m-one-amt"><span>Balance estimado</span><b>${E.fmt(ct.balance)} kWh</b><small>Estimado el ${esc(ct.estimated)}</small></div><div class="m-pair"><button class="m-btn pri" data-a="quickRecharge">Recargar</button><button class="m-btn sec" data-a="openContract" data-nic="${ct.nic}">Ver detalle</button></div>`
          : `<div class="m-one-amt"><span>${n ? `${n} factura${n > 1 ? 's' : ''} pendiente${n > 1 ? 's' : ''}` : 'Estás al día'}</span><b>${E.money(d)}</b><small>${n ? 'Vence el ' + esc(ct.due) : '¡Gracias por pagar a tiempo!'}</small></div><div class="m-pair">${n ? `<button class="m-btn pri" data-a="quickPay">Pagar ${E.money(d)}</button>` : ''}<button class="m-btn sec" data-a="openContract" data-nic="${ct.nic}">Ver detalle</button></div>`}
      </div>
      <div class="sec-title">Accesos rápidos</div>
      <div class="m-qlist">
        ${row('goTab', 'download', 'Factura en PDF', 'Duplicado de cualquier mes', 'data-tab="pagos" data-to="duplicates"')}
        ${row('goTab', 'zap-off', 'Reportar una avería', 'Falta de energía o riesgo de vida', `data-tab="servicios" data-to="averia" data-p='${JSON.stringify({ nic: ct.nic })}'`)}
        ${row('goTab', 'file-text', 'Ver historial de pagos', 'Pagos realizados en tu contrato', 'data-tab="pagos" data-to="paymentHistory"')}
        ${row('goTab', 'clipboard-list', 'Dar seguimiento a mis solicitudes', open ? `${open} en proceso` : 'Averías, reclamaciones y solicitudes', 'data-tab="servicios" data-to="tracking"')}
      </div>
      <button class="m-link" data-a="go" data-to="addContract" style="margin:6px auto 0">${ic('plus')}¿Tienes otro contrato? Asócialo</button>
    </div>`;
  }

  /* Accesos rápidos: botones largos que dicen exactamente qué hacen */
  const pendingPost = app => app.data.contracts.filter(x => x.type === 'pospago' && (x.invoices || []).length);
  E.quickList = app => {
    const pend = pendingPost(app), nInv = pend.reduce((a, x) => a + x.invoices.length, 0), total = pend.reduce((a, x) => a + E.debt(x), 0);
    const open = (E.on('av-linea') ? app.data.requests.averias.filter(r => r.status !== 'Resuelta').length : 0) + app.data.requests.solicitudes.filter(r => r.status !== 'Resuelta').length;
    const row = (a, icon, title, sub, extra) => `<button class="m-qrow" data-a="${a}" ${extra || ''}><span class="qi">${ic(icon)}</span><span class="col"><b>${title}</b><small>${sub}</small></span>${ic('chevron-right', 'chev')}</button>`;
    return `<div class="m-qlist">
      ${row('quickPay', 'credit-card', 'Pago rápido', nInv ? `Todas las facturas pendientes: ${nInv} en ${pend.length} contrato${pend.length === 1 ? '' : 's'} · ${E.money(total)}` : 'No tienes facturas pendientes')}
      ${row('quickRecharge', 'zap', 'Realizar una recarga', E.on('pre-guardados') ? 'Elige el contrato prepago y recarga' : 'Escribe el NIC y recarga')}
      ${row('goTab', 'zap-off', 'Reportar una avería', 'Falta de energía o riesgo de vida', 'data-tab="servicios" data-to="averia"')}
      ${row('goTab', 'file-text', 'Ver historial de pagos', 'Pagos realizados en tus contratos', 'data-tab="pagos" data-to="paymentHistory"')}
      ${row('goTab', 'clipboard-list', 'Dar seguimiento a mis solicitudes', open ? `${open} en proceso: averías, reclamaciones y solicitudes` : 'Averías, reclamaciones y solicitudes', 'data-tab="servicios" data-to="tracking"')}
    </div>`;
  };
  Object.assign(E.actions, {
    /* Pago rápido: todos los contratos con facturas y todas sus facturas pendientes */
    quickPay(app) {
      const pend = pendingPost(app);
      if (!pend.length) { app.toast('No tienes facturas pendientes', 'check-circle'); return; }
      app.goTab('pagos', 'payAccount', { quick: true, nics: pend.map(x => x.nic), sel: pend.flatMap(x => x.invoices.map(i => i.n)) });
    },
    /* Recarga: empieza con el selector de contrato abierto */
    quickRecharge(app, ds) {
      if (ds && ds.nic) { app.goTab('recargas', 'recharge', { nic: ds.nic }); return; }
      app.goTab('recargas', 'recharge', { pick: true });
    }
  });

  S.notifications = {
    render(app) {
      const list = E.visibleNotifs(app);
      return `${c.topTitle('Notificaciones')}<div class="m-body">
        <div class="row between"><span class="t-sm">${list.filter(n => n.unread).length} sin leer</span><button class="c-brand" style="font-weight:600;font-size:14px" data-a="readAll">Marcar todo como leído</button></div>
        ${list.map(n => { const k = NK[n.kind] || NK.app; return `<button class="m-row" data-a="openN" data-id="${n.id}" style="align-items:flex-start">
          <span class="bolt" style="background:${k.bg};color:${k.fg};${n.kind === 'resolved' ? 'box-shadow:var(--a-glow-ok)' : ''}">${ic(k.icon)}</span>
          <span class="col"><b>${esc(n.title)}</b><small style="font-size:14px">${esc(n.body)}</small><small class="c-t3">${esc(n.ago)}</small></span>
          ${n.unread ? '<span style="width:9px;height:9px;border-radius:50%;background:var(--a-accent);flex:none;margin-top:6px"></span>' : ''}</button>`; }).join('')}
      </div>`;
    },
    actions: {
      readAll(app) { app.data.notifications.forEach(n => { n.unread = false; }); app.render(null); },
      openN(app, ds) { const n = app.data.notifications.find(x => x.id === ds.id); if (!n) return; n.unread = false; E.openNotif(app, n); }
    }
  };

  S.contracts = {
    render(app, p) {
      const f = p.f || 'all', q = (p.q || '').trim();
      const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const list = app.data.contracts.filter(ct => (f === 'all' || ct.type === f) && (!q || norm(`${ct.nic} ${ct.alias} ${ct.address}`).includes(norm(q))));
      const manage = !!p.manage;
      return `${c.topTitle(manage ? 'Contratos asociados' : 'Mis contratos', { right: { icon: 'plus', a: 'go', ds: 'data-to="addContract"', brand: true, label: 'Asociar contrato' } })}<div class="m-body">
        <label class="m-search">${ic('search')}<input id="ct-q" data-in="ctQ" value="${esc(p.q || '')}" placeholder="Buscar por NIC, alias o dirección" autocomplete="off"></label>
        ${E.on('pre-tipo') ? c.seg([['all', 'Todos'], ['pospago', 'Pospago'], ['prepago', 'Prepago']], f, 'seg', 'f') : ''}
        <span class="t-sm">${list.length} de ${app.data.contracts.length} contratos${manage ? ' · toca uno para editarlo' : ''}</span>
        ${list.length ? '' : c.empty('search', `No hay contratos que coincidan con “${esc(q)}”`)}
        ${manage ? list.map(ct => `<button class="m-row" data-a="go" data-to="contractEdit" data-p="${E.j({ nic: ct.nic })}">${c.bolt(ct, true)}
            <span class="col"><b class="trunc">${esc(ct.alias)}</b><small>${ct.nic} · Factura a ${esc(ct.email || app.data.user.email)}</small></span>
            <span class="amt">${E.typePill(ct)}<span class="c-brand" style="font-size:13px;font-weight:600">Editar</span></span></button>`).join('') : list.map(ct => {
          const pre = ct.type === 'prepago' && E.on('pre-info'), debt = E.debt(ct), n = (ct.invoices || []).length;
          return `<button class="m-row" data-a="openContract" data-nic="${ct.nic}">${c.bolt(ct, true)}
            <span class="col"><b class="trunc">${esc(ct.alias)}</b><small>${ct.nic} · ${pre ? `${E.fmt(ct.transit)} kWh en tránsito` : n ? `${n} factura${n > 1 ? 's' : ''} pendiente${n > 1 ? 's' : ''}` : 'Al día'}</small></span>
            <span class="amt"><b class="${pre && ct.balance < 1 ? 'c-bad' : ''}">${pre ? E.fmt(ct.balance) + ' kWh' : E.money(debt)}</b><small>${pre ? 'Estimado ' + esc(ct.estimated.replace(' de ', ' ')) : n ? 'vence ' + esc(ct.due) : ''}</small></span></button>`;
        }).join('')}
      </div>`;
    },
    actions: { ctQ(app, ds, t) { app.set({ q: t.value }); } }
  };

  /* ---------- Consumption card (shared by contract detail and Consultas) ---------- */
  E.usageCard = (app, ct, p) => {
    const unit = p.unit || 'kWh', period = +(p.period || 6), type = p.type || 'bar';
    const months = app.data.months.slice(-period), kwh = ct.usage.slice(-period);
    const rate = app.data.rdPerKwh;
    const vals = unit === 'kWh' ? kwh : kwh.map(v => Math.round(v * rate * 100) / 100);
    if (unit === 'RD$' && ct.nic === '6100245' && period) vals[vals.length - 1] = 4762.70;
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const last = vals[vals.length - 1], prev = vals[vals.length - 2];
    const ch = (last - prev) / prev * 100;
    const fmtv = v => unit === 'kWh' ? E.fmt(v, 0) : E.fmt(v / 1000, 1) + 'k';
    const big = v => unit === 'kWh' ? `${E.fmt(v, 0)} <small style="font-size:13px;color:var(--a-t2);font-weight:500">kWh</small>` : `RD$ ${E.fmt(v, 0)}`;
    return `<div class="m-card stack" style="gap:14px">
      <div class="row between" style="align-items:flex-start"><span class="col"><b class="t-h3">Consumo de energía</b><span class="t-sm">Promedio ${unit === 'kWh' ? E.fmt(avg, 0) + ' kWh' : 'RD$ ' + E.fmt(avg, 0)} · últimos ${period} meses</span></span>
        <div class="m-seg sm" style="width:112px">${[['kWh', 'kWh'], ['RD$', 'RD$']].map(o => `<button class="${o[0] === unit ? 'on' : ''}" data-a="uSet" data-k="unit" data-v="${o[0]}">${o[1]}</button>`).join('')}</div></div>
      <div class="row between">
        <div class="m-seg sm" style="width:150px">${[['6', '6 meses'], ['12', '12 meses']].map(o => `<button class="${+o[0] === period ? 'on' : ''}" data-a="uSet" data-k="period" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>
        <div class="m-seg sm" style="width:84px">${[['bar', 'bar-chart'], ['line', 'line-chart']].map(o => `<button class="${o[0] === type ? 'on' : ''}" data-a="uSet" data-k="type" data-v="${o[0]}" aria-label="${o[0] === 'bar' ? 'Barras' : 'Línea'}">${ic(o[1])}</button>`).join('')}</div></div>
      ${E.chart(vals, months, { unit, type, fmt: fmtv, label: `Consumo de ${period} meses en ${unit}` })}
      <div class="m-legend"><span><i style="background:var(--a-bar-prev)"></i>Meses anteriores</span><span><i style="background:var(--a-accent)"></i>Mes actual</span></div>
      <div class="m-hr"></div>
      <div class="m-kv" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
        <div><span>Este mes</span><b class="num">${big(last)}</b></div><div><span>Promedio</span><b class="num">${big(avg)}</b></div>
        <div><span>vs. mes anterior</span><b class="num ${ch > 0 ? 'c-bad' : 'c-ok'}">${ch > 0 ? '+' : ''}${E.fmt(ch, 1)}%</b></div></div>
    </div>`;
  };
  E.actions.uSet = (app, ds) => app.set({ [ds.k]: ds.v });

  S.contract = {
    render(app, p) {
      const ct = E.contract(app, p.nic) || app.data.contracts[0];
      const loading = !p.loaded && !app.still;
      const pre = ct.type === 'prepago' && E.on('pre-info');
      let main = '';
      if (loading) {
        main = `<div class="sk" style="height:168px;border-radius:16px"></div><div class="sk" style="height:78px;border-radius:16px"></div><div class="sk" style="height:240px;border-radius:16px"></div>`;
      } else {
        const debt = E.debt(ct), n = (ct.invoices || []).length;
        const balCard = pre
          ? `<div class="m-card stack" style="gap:8px"><span class="t-body">Balance estimado</span>
              <span class="m-amount ${ct.balance < 1 ? 'c-bad' : 'c-brand'}">${E.fmt(ct.balance)}<small>kWh</small></span>
              <span class="t-body">Estimado el ${esc(ct.estimated)}</span>
              <span class="row t-sm" style="gap:6px">${ic('clock')}${E.fmt(ct.transit)} kWh en tránsito</span>
              <div class="m-pair" style="margin-top:6px"><button class="m-btn pri" data-a="cRecharge">Recargar</button><button class="m-btn sec" data-a="cRHist">Historial</button></div></div>`
          : `<div class="m-card stack" style="gap:8px"><span class="t-body">Monto adeudado</span>
              <span class="m-amount ${n ? '' : 'c-ok'}">${E.money(debt)}</span>
              <span class="t-body">${n ? `${n} factura${n > 1 ? 's' : ''} pendiente${n > 1 ? 's' : ''} · vence ${esc(ct.due)}` : 'Estás al día. ¡Gracias por pagar a tiempo!'}</span>
              <div class="m-pair" style="margin-top:6px">${n ? `<button class="m-btn pri" data-a="cPay">Pagar ahora</button>` : `<button class="m-btn sec" data-a="cHist">Historial</button>`}<button class="m-btn sec" data-a="cInvoice">Ver factura</button></div></div>`;
        const banners = [E.avisoCaso(app, ct)];
        if (E.on('man-estado') && ct.circuit === 'maint' && ct.maint) banners.push(c.banner({ kind: 'warn', icon: 'alert-triangle', title: 'Mantenimiento programado', body: `Su circuito tendrá un mantenimiento programado ${esc(ct.maint.when.toLowerCase())}, de ${ct.maint.from} a ${ct.maint.to}. Te avisaremos al terminar.` }));
        if (ct.outage && E.on('av-sector')) banners.push(c.banner({ kind: 'bad', icon: 'zap-off', title: 'Avería en tu sector', body: 'Ya fue reportada y hay una brigada asignada. No necesitas reportarla de nuevo.', a: 'goTab', ds: 'data-tab="servicios" data-to="tracking"', act: 'Ver seguimiento' }));
        if (pre && ct.balance < 1) banners.push(c.banner({ kind: 'bad', icon: 'battery-low', title: 'Balance agotado', body: 'Por favor, recargue su contrato para que su energía eléctrica sea restablecida.', a: 'cRecharge', act: 'Recargar ahora' }));
        main = `${balCard}${c.circuit(ct)}${banners.join('')}
          <div class="sec-title">Consumos</div>
          ${E.usageCard(app, ct, p)}
          ${c.menu([
            pre ? { icon: 'history', title: 'Historial de recargas', sub: 'Fecha, código y estado de cada recarga', a: 'cRHist' } : { icon: 'receipt', title: 'Facturas pendientes', sub: `${(ct.invoices || []).length} factura(s) de este contrato`, a: 'cInvoices' },
            { icon: 'zap-off', title: 'Reportar una avería', sub: 'En este contrato', a: 'cAveria' }
          ])}`;
      }
      return `${c.topTitle(ct.nic)}<div class="m-body">${c.hero(ct)}${main}</div>`;
    },
    mount(app, view, p) {
      if (!p.loaded && !app.still && !p._ld) { p._ld = true; app.later(() => { if (app.cur.p === p) app.set({ loaded: true }); }, 520); }
    },
    actions: {
      cPay(app) { app.goTab('pagos', 'payAccount', { nic: app.cur.p.nic }); },
      cInvoice(app) { const ct = E.contract(app, app.cur.p.nic); app.go('invoiceView', { nic: ct.nic, n: (ct.invoices && ct.invoices[0] || {}).n }); },
      cInvoices(app) { app.go('invoices', { nic: app.cur.p.nic }); },
      cHist(app) { app.goTab('pagos', 'paymentHistory', { nic: app.cur.p.nic }); },
      cRecharge(app) { app.goTab('recargas', 'recharge', { nic: app.cur.p.nic }); },
      cRHist(app) { app.goTab('recargas', 'rechargeHistory', { nic: app.cur.p.nic }); },
      cAveria(app) { app.goTab('servicios', 'averia', { nic: app.cur.p.nic }); }
    }
  };

  const tagKind = k => k === 'Consumo' ? 'p-brand' : k === 'Acuerdo de pago' ? 'p-warn' : 'p-bad';
  E.tagKind = tagKind;
  S.invoices = {
    render(app, p) {
      const ct = E.contract(app, p.nic) || app.data.contracts[3];
      const inv = ct.invoices || [];
      return `${c.topTitle('Facturas pendientes')}<div class="m-body ${inv.length ? 'has-foot' : ''}">
        <div class="m-card stack"><div class="row between"><b class="t-h3">Contrato (NIC) ${ct.nic}</b>${c.pill(ct.status || 'Situación correcta', 'p-ok')}</div>
          ${c.kv([['Alias', esc(ct.alias)], ['Fecha vencimiento', esc(ct.due || '—')], ['Facturas pendientes', inv.length], ['Deuda pendiente', E.money(E.debt(ct))]])}</div>
        <div class="sec-title">Facturas pendientes</div>
        ${inv.length ? inv.map(i => `<button class="m-row" data-a="go" data-to="invoiceView" data-p="${E.j({ nic: ct.nic, n: i.n })}"><span class="col"><b class="num">${i.n}</b><small>factura de ${i.issued} · vence ${i.dueShort}</small></span>
          <span class="amt"><b>${E.money(i.amount)}</b>${c.pill(i.kind, tagKind(i.kind))}</span></button>`).join('') : c.empty('check-circle', 'Este contrato no tiene facturas pendientes')}
      </div>${inv.length ? `<div class="m-foot flat"><button class="m-btn pri" data-a="goTab" data-tab="pagos" data-to="payAccount" data-p="${E.j({ nic: ct.nic })}">Pago a cuenta</button></div>` : ''}`;
    }
  };

  S.invoiceView = {
    render(app, p) {
      const ct = E.contract(app, p.nic) || app.data.contracts[0];
      const i = (ct.invoices || []).find(x => x.n === p.n) || { n: ct.nic + '0136', amount: 4598.15, issued: '24 ago', dueShort: '24 sep', kind: 'Consumo', paid: true };
      const kwh = Math.round(i.amount / app.data.rdPerKwh);
      const fixed = 137.25, energy = i.amount - fixed - 42.10;
      return `${c.topTitle('Factura')}<div class="m-body">
        <div class="m-invoice"><header><img src="img/logo-edesur-blanco.png" alt="Edesur"><span style="text-align:right;font-size:12.5px;opacity:.85">Factura<br><b style="font-size:15px;opacity:1">${i.n}</b></span></header>
          <div class="ln"><span>Contrato</span><b>${ct.nic} · ${esc(ct.alias)}</b></div>
          <div class="ln"><span>Emitida</span><b>${i.issued} 2026</b></div>
          <div class="ln"><span>Vence</span><b>${i.dueShort} 2026</b></div>
          <div class="ln"><span>Concepto</span><b>${esc(i.kind)}</b></div>
          <div class="ln"><span>Energía consumida</span><b>${kwh} kWh</b></div>
          <div class="ln"><span>Cargo por energía</span><b>${E.money(energy)}</b></div>
          <div class="ln"><span>Cargo fijo</span><b>${E.money(fixed)}</b></div>
          <div class="ln"><span>Alumbrado público</span><b>${E.money(42.10)}</b></div>
          <div class="ln tot"><span>Total</span><b>${E.money(i.amount)}</b></div></div>
        <div class="m-pair"><button class="m-btn sec" data-a="toast" data-msg="En la app real se descarga el PDF">${ic('download')}PDF</button><button class="m-btn sec" data-a="toast" data-msg="En la app real se abre el menú para compartir" data-icon="share">${ic('share')}Compartir</button></div>
        ${i.paid ? '' : `<button class="m-btn pri" data-a="goTab" data-tab="pagos" data-to="payAccount" data-p="${E.j({ nic: ct.nic, sel: [i.n] })}">Pagar esta factura</button>`}
        <p class="t-xs" style="text-align:center">Montos de ejemplo para la demostración.</p></div>`;
    }
  };

  /* ---------- Asociar contrato: NIC + referencia de pago + alias ---------- */
  E.assocReady = p => !!(String(p.anic || '').replace(/\D/g, '').length >= 7 && String(p.aref || '').replace(/\D/g, '').length >= 10 && String(p.alias || '').trim());
  E.assocForm = (app, p) => `
    <div class="m-refhelp" aria-label="Dónde encontrar la referencia de pago en la factura">
      <div class="doc"><span class="r">RNC: 1-01-82124-8</span>
        <span>PUNTO DE EMISIÓN: 1120 · R. BETANCOURT</span><span>TELÉFONO: 809-683-9393</span>
        <span class="hl"><b>REFERENCIA DE PAGO:</b><b class="num">6165039066 14</b></span><span>FECHA DE EMISIÓN: 01/10/2026</span></div>
      <span class="tag">${ic('arrow-right')}Referencia<br>de pago</span>
    </div>
    <p class="t-xs" style="margin-top:-4px">La referencia de pago está en la parte superior de tu factura.</p>
    ${c.input({ label: 'Contrato (NIC)', id: 'as-nic', in: 'asIn', k: 'anic', value: p.anic || '', ph: 'Ej.: 6100649', mode: 'numeric', fill: p.anic ? null : { label: 'Usar datos de prueba', a: 'asFill' } })}
    ${c.input({ label: 'Referencia de pago', id: 'as-ref', in: 'asIn', k: 'aref', value: p.aref || '', ph: 'Ej.: 6165039066 14', mode: 'numeric' })}
    ${c.input({ label: 'Alias del contrato', id: 'as-alias', in: 'asIn', k: 'alias', value: p.alias || '', ph: 'Ej.: Casa, Negocio', hint: 'Ponle un nombre que te permita identificar rápidamente el contrato.' })}`;
  E.newAssocContract = (app, p) => ({ nic: String(p.anic).replace(/\D/g, '').slice(0, 7), alias: String(p.alias).trim(), type: 'prepago', holder: app.data.user.name, email: app.data.user.email, extra: true,
    address: 'C/ SÓCRATES NOLASCO #9, NACO. ZONA URBANA', circuit: 'on', circuitCode: ['MVIE104', '51090'], balance: 21.40, transit: 0, estimated: '14 de octubre', usage: [120, 118, 131, 125, 140, 152, 149, 160, 158, 147, 139, 141] });
  Object.assign(E.actions, {
    asIn(app, ds, t) { app.set({ [ds.k]: t.value }); },
    asFill(app) { app.set({ anic: '6100649', aref: '6165039066 14', alias: app.cur.p.alias || 'Casa de la playa 2' }); }
  });
  S.addContract = {
    render(app, p) {
      const ok = E.assocReady(p);
      return `${c.topTitle('Asociar contrato')}<div class="m-body has-foot ${app.s.logged ? '' : 'no-tabs'}">
        <p class="t-body">Para asociar un contrato a tu cuenta necesitas el NIC, la referencia de pago de una factura y un alias.</p>
        ${E.assocForm(app, p)}
      </div><div class="m-foot flat"><button class="m-btn pri" data-a="aSave" ${ok ? '' : 'disabled'}>Asociar</button></div>`;
    },
    actions: {
      aSave(app) {
        const p = app.cur.p;
        app.busy('Validando NIC y referencia de pago…', 1100).then(() => {
          const ct = E.newAssocContract(app, p);
          if (E.contract(app, ct.nic)) { app.dialog({ icon: 'info', title: 'Este contrato ya está asociado', text: `El contrato ${ct.nic} ya forma parte de tu cuenta.`, ok: 'Entendido', cancel: false }); return; }
          app.data.contracts.push(ct);
          if (p.fromRegister) { const prev = app.stack[app.stack.length - 2]; if (prev && prev.p.sel) prev.p.sel.push(ct.nic); }
          app.back(); app.toast('Contrato asociado');
        });
      }
    }
  };

  /* ---------- Editar contrato asociado (desde Perfil) ---------- */
  S.contractEdit = {
    render(app, p) {
      const ct = E.contract(app, p.nic) || app.data.contracts[0];
      if (p.alias === undefined) Object.assign(p, { alias: ct.alias, email: ct.email || app.data.user.email, ebill: ct.ebill !== false });
      const changed = p.alias.trim() !== ct.alias || p.email.trim() !== (ct.email || app.data.user.email) || p.ebill !== (ct.ebill !== false);
      const mailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email.trim());
      return `${c.topTitle('Editar contrato')}<div class="m-body has-foot">
        <div class="m-card stack" style="gap:10px"><div class="row between"><span class="row" style="gap:10px">${c.bolt(ct, true)}<b class="t-h3">${ct.nic}</b></span>${E.typePill(ct)}</div>
          ${c.kv([['Titular', esc(ct.holder)], ['Circuito', E.circ(ct).label], ['Dirección', esc(ct.address), 1]])}</div>
        ${c.input({ label: 'Alias del contrato', id: 'ce-alias', in: 'ceIn', k: 'alias', value: p.alias, ph: 'Ej.: Casa, Negocio', hint: 'Ponle un nombre que te permita identificar rápidamente el contrato.' })}
        ${c.input({ label: 'Correo donde se notifica la factura', id: 'ce-mail', in: 'ceIn', k: 'email', value: p.email, ph: 'correo@ejemplo.com', mode: 'email', cls: mailOk ? '' : 'bad', hint: mailOk ? 'Aquí te enviaremos la factura de este contrato cada mes.' : 'Escribe un correo válido.', hintKind: mailOk ? '' : 'bad', hintIcon: mailOk ? 'mail' : 'alert-circle' })}
        <div class="m-card row between"><span class="col"><b class="t-sub">Recibir la factura por correo</b><span class="t-sm">Factura digital en lugar de papel</span></span><button class="m-toggle ${p.ebill ? 'on' : ''}" data-a="ceBill" aria-label="Recibir la factura por correo"></button></div>
        <button class="m-btn ghost" data-a="ceRemove" style="color:var(--a-bad)">${ic('trash')}Desasociar contrato</button>
      </div><div class="m-foot flat"><button class="m-btn pri" data-a="ceSave" ${changed && mailOk && p.alias.trim() ? '' : 'disabled'}>Guardar cambios</button></div>`;
    },
    actions: {
      ceIn(app, ds, t) { app.set({ [ds.k]: t.value }); },
      ceBill(app) { app.set({ ebill: !app.cur.p.ebill }); },
      ceSave(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic);
        app.busy('Guardando cambios…', 700).then(() => { ct.alias = p.alias.trim(); ct.email = p.email.trim(); ct.ebill = p.ebill; app.back(); app.toast('Contrato actualizado'); });
      },
      ceRemove(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic);
        if (app.data.contracts.length <= 1) { app.dialog({ icon: 'info', title: 'No puedes desasociarlo', text: 'Tu cuenta debe tener al menos un contrato asociado. Asocia otro antes de quitar este.', ok: 'Entendido', cancel: false }); return; }
        app.dialog({ title: '¿Desasociar este contrato?', text: `${esc(ct.alias)} (${ct.nic}) dejará de aparecer en tu cuenta. Podrás asociarlo de nuevo con su NIC y referencia de pago.`, ok: 'Desasociar', okKind: 'danger' }, () => {
          app.data.contracts = app.data.contracts.filter(x => x.nic !== ct.nic); app.back(); app.toast('Contrato desasociado', 'trash');
        });
      }
    }
  };
})();
