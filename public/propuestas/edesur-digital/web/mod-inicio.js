/* Inicio y contratos, con la misma estructura que la app.
   - Inicio con varios contratos: resumen de todos (total, facturas, próximo vencimiento), los 5 accesos rápidos de la app,
     los contratos (rayito, NIC, alias y lo que deben, sin botones) y los avisos. Sin consumo.
   - Inicio con un contrato: el contrato llega cargado (datos, monto, circuito), sus 4 accesos, el consumo, los avisos
     y el teleconsumo si el contrato es telemedido.
   - Detalle del contrato: selector "Cambiar contrato" arriba; datos, 4 accesos que llevan a su pantalla con el contrato ya
     elegido, consumo y teleconsumo (se consulta a pedido).
   - Menús de cada grupo (Pagos, Recargas, Servicios): la pantalla de cada pestaña en el celular, como en la app. */
(function () {
  'use strict';
  const { c, ic, esc } = W;
  const D = () => W.data;
  const hasState = t => t !== 'averias' || W.on('av-linea');
  const isPre = ct => ct.type === 'prepago' && W.on('pre-tipo');
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  /* "24 de octubre" → "24 oct" */
  const dueShort = s => { const m = /(\d+) de (\w+)/.exec(s || ''); return m ? `${+m[1]} ${m[2].slice(0, 3)}` : (s || ''); };
  const dueKey = s => { const m = /(\d+) de (\w+)/.exec(s || ''); return m ? MONTHS.indexOf(m[2]) * 100 + +m[1] : 9999; };

  /* ---------- Consumo ---------- */
  const chartCard = (p, ct, o = {}) => {
    const mode = p.cm || 'kwh', n = +(p.cn || o.n || 12), line = p.cl === 'line';
    const vals = ct.usage.slice(-n).map(v => mode === 'rd' ? v * D().rdPerKwh : v), labels = D().months.slice(-n);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length, last = vals[vals.length - 1], prev = vals[vals.length - 2], ch = (last - prev) / prev * 100;
    const f = v => mode === 'rd' ? W.money(v) : W.fmt(v, 0) + ' kWh';
    return `<div class="card use"><div class="card-h wrap"><div class="col"><h2 class="w-h2">${o.title || 'Consumo de energía'}</h2><span class="t-sm">${mode === 'rd' ? 'Monto facturado por mes' : 'Energía consumida por mes'} · últimos ${n} meses</span></div>
      <div class="row wrap segs">${c.seg([['6', '6 meses'], ['12', '12 meses']], String(n), 'cN')}${c.seg([['kwh', 'kWh'], ['rd', 'RD$']], mode, 'cMode')}</div></div>
      ${c.chart(vals, labels, { money: mode === 'rd', line })}
      <div class="use-kpis"><div><span>Este mes</span><b>${f(last)}</b></div><div><span>Promedio</span><b>${f(avg)}</b></div><div><span>Frente al mes anterior</span><b class="${ch > 0 ? 'c-bad' : 'c-ok'}">${ch > 0 ? '+' : '−'}${W.fmt(Math.abs(ch), 1)} %</b></div></div></div>`;
  };
  W.chartCard = chartCard;
  Object.assign(W.actions, { cMode(ds) { W.set({ cm: ds.v }); }, cN(ds) { W.set({ cn: ds.v }); }, cLine(ds) { W.set({ cl: ds.v }); } });

  /* Teleconsumo: solo en contratos telemedidos. El consumo diario se pide al servicio cuando el cliente lo solicita. */
  const daily = ct => Array.from({ length: 30 }, (_, i) => Math.round((ct.usage[11] / 30) + 4 * Math.sin(i / 2.3) + (i % 7 === 5 ? 3 : 0)));
  W.teleCard = (p, ct) => {
    if (!ct.tele) return '';
    const st = (W.s.teleSt || {})[ct.nic];
    if (st === 'ok') {
      const v = daily(ct), tot = v.reduce((a, b) => a + b, 0);
      return `<div class="card tele"><div class="card-h wrap"><div class="row" style="gap:12px"><span class="qi">${ic('line-chart')}</span><div class="col"><h2 class="w-h2">Teleconsumo · últimos 30 días</h2><span class="t-sm">Consumo diario que reporta el medidor telemedido</span></div></div>
        <div class="row wrap">${c.btn('Descargar', { a: 'dlPdf', kind: 'sec', sm: true, icon: 'download' })}${c.btn('Ocultar', { a: 'teleHide', kind: 'ter', sm: true, ds: `data-nic="${ct.nic}"` })}</div></div>
        ${c.chart(v, v.map((_, i) => (i % 5 === 0 ? String(i + 1) : '')), { line: true, label: 'Consumo diario de los últimos 30 días' })}
        <div class="use-kpis"><div><span>Total del período</span><b>${W.fmt(tot, 0)} kWh</b></div><div><span>Promedio diario</span><b>${W.fmt(tot / 30, 1)} kWh</b></div><div><span>Día de mayor consumo</span><b>${W.fmt(Math.max(...v), 0)} kWh</b></div></div></div>`;
    }
    return `<div class="card tele-bar"><span class="qi">${ic('line-chart')}</span><div class="col grow"><b>Teleconsumo</b><span class="t-sm">Tu contrato tiene medición diaria. Consulta el consumo por día de los últimos 30 días.</span></div>
      ${st === 'load' ? `<span class="btn sec" aria-live="polite"><span class="spin sm"></span>Consultando…</span>` : c.btn('Consultar teleconsumo', { a: 'teleGo', kind: 'sec', icon: 'line-chart', ds: `data-nic="${ct.nic}"` })}</div>`;
  };
  Object.assign(W.actions, {
    teleGo(ds) { W.s.teleSt = W.s.teleSt || {}; W.s.teleSt[ds.nic] = 'load'; W.render(); setTimeout(() => { W.s.teleSt[ds.nic] = 'ok'; W.render(); }, 700); },
    teleHide(ds) { delete W.s.teleSt[ds.nic]; W.render(); }
  });

  /* ---------- Avisos calculados con los datos que ya se cargan ---------- */
  const derived = W.derived = () => {
    const out = [];
    D().contracts.forEach(ct => {
      if ((ct.invoices || []).length && (ct.invoices || []).length < 3) out.push({ kind: 'invoice', title: `Factura de ${ct.alias} vence el ${ct.due}`, body: `${W.money(W.debt(ct))} pendientes. Puedes pagarla ahora.`, go: ['pagos', { nic: ct.nic }] });
      if ((ct.invoices || []).length >= 3) out.push({ kind: 'cut', title: `${ct.invoices.length} facturas pendientes en ${ct.alias}`, body: 'Págalas a tiempo para evitar la suspensión del servicio.', go: ['pagos', { nic: ct.nic }] });
      if (W.on('pre-info') && ct.type === 'prepago' && ct.balance < 15) out.push({ kind: 'low', title: `Balance ${ct.balance < 1 ? 'agotado' : 'bajo'} en ${ct.alias}`, body: `Quedan ${W.fmt(ct.balance)} kWh estimados.`, go: ['recargas', { nic: ct.nic }] });
      if (W.on('man-programados') && ct.circuit === 'maint' && ct.maint) out.push({ kind: 'maint', title: `Mantenimiento en ${ct.alias}`, body: `${ct.maint.when}, de ${ct.maint.from} a ${ct.maint.to}.`, go: ['contratos', { nic: ct.nic }] });
    });
    return out.slice(0, 4);
  };
  const avisosCard = () => {
    const dv = derived(), live = !W.on('av-historial') ? W.avisos().filter(n => n.live) : W.avisos().slice(0, 2);
    return `<div class="card avisos"><div class="card-h"><h2 class="w-h2">Avisos</h2><button class="btn ter sm" data-a="pop" data-k="notif">Ver todos</button></div>
      <div class="avisos-l">${live.filter(n => n.caso).map(n => c.aviso(n)).join('')}${dv.map(a => c.avisoGo(a)).join('')}${live.filter(n => !n.caso).map(n => c.aviso(n)).join('')}${!dv.length && !live.length ? c.empty('bell', 'No tienes avisos', 'Te avisamos cuando se emita una factura o esté por vencer.') : ''}</div></div>`;
  };
  const openReq = nic => {
    const R = D().requests, f = x => (!nic || x.nic === nic) && (!x.inspeccion || Alertas.habilitada(W.on));
    return (hasState('averias') ? R.averias.filter(r => f(r) && r.status !== 'Resuelta').length : R.averias.filter(f).length) + R.reclamos.filter(r => f(r) && r.status !== 'Resuelta' && r.status !== 'Cerrada').length + R.solicitudes.filter(r => f(r) && r.status !== 'Completada').length;
  };
  /* Accesos rápidos: botones que dicen exactamente qué hacen y llevan a su pantalla. El primero es la acción principal. */
  const quick = items => `<div class="qa4${items.length === 5 ? ' qa-cinco' : ''}" role="group" aria-label="Accesos rápidos">${items.map((x, i) => `<button class="qa ${i === 0 ? 'pri' : ''}" data-go="${x[0]}" ${x[4] ? `data-q="${W.j(x[4])}"` : ''}><span class="qi">${ic(x[1])}</span><span class="col grow"><b>${x[2]}</b><small>${x[3]}</small></span>${ic('chevron-right', 'sm chev')}</button>`).join('')}</div>`;

  /* ---------- Bloques del contrato (Inicio de un contrato y detalle) ---------- */
  /* Un solo panel con tres zonas de la misma altura: así nada queda desalineado ni con espacio vacío. */
  W.ctPanel = ct => {
    const d = W.debt(ct), n = (ct.invoices || []).length, x = W.circ(ct), pre = ct.type === 'prepago' && W.on('pre-info');
    const amt = pre
      ? `<span class="lbl">Balance estimado</span><b class="big ${ct.balance < 1 ? 'c-bad' : ''}">${W.fmt(ct.balance)}<small> kWh</small></b><span class="t-sm">${W.fmt(ct.transit)} kWh en tránsito · estimado el ${esc(ct.estimated)}</span>`
      : `<span class="lbl">Monto adeudado</span><b class="big ${n ? '' : 'c-ok'}">${W.money(d)}</b><span class="t-sm">${n ? `${n} factura${n > 1 ? 's' : ''} pendiente${n > 1 ? 's' : ''} · vence el ${esc(ct.due)}` : 'Estás al día. ¡Gracias por pagar a tiempo!'}</span>`;
    return `<section class="ctp" aria-label="Contrato ${ct.nic}">
      <div class="ctp-id"><span class="ey">${W.single() ? 'Mi contrato' : 'Contrato seleccionado'}</span><div class="nm"><b>${ct.nic}</b><span>${esc(ct.alias)}</span>${c.typePill(ct)}</div>
        <dl><dt>Titular</dt><dd>${esc(ct.holder)}</dd><dt>Dirección</dt><dd>${esc(ct.address)}</dd></dl></div>
      <div class="ctp-amt">${amt}</div>
      <div class="ctp-circ"><span class="lbl">Circuito</span><div class="row" style="gap:12px">${c.bolt(ct)}<span class="col"><b class="st-${x[1]}">${x[0]}</b><span class="t-sm">${ct.circuitCode[0]} · CT ${ct.circuitCode[1]}</span></span></div></div>
    </section>`;
  };
  const ctBanners = ct => {
    const b = [];
    const aviso = W.avisoCaso(ct); if (aviso) b.push(aviso);
    if (W.on('man-estado') && ct.circuit === 'maint' && ct.maint) b.push(c.banner({ kind: 'brand', icon: 'calendar-clock', title: 'Mantenimiento programado en tu circuito', body: `${ct.maint.when}, de ${ct.maint.from} a ${ct.maint.to}. Es un trabajo planificado, no una avería.` }));
    if (ct.outage && W.on('av-sector')) b.push(c.banner({ kind: 'bad', icon: 'zap-off', title: 'Hay una avería reportada en tu sector', body: 'Una brigada está trabajando. No necesitas reportarla otra vez.', acts: c.btn('Ver mis solicitudes', { go: 'servicios/solicitudes', q: { nic: ct.nic }, kind: 'sec', sm: true }) }));
    if (ct.type === 'prepago' && W.on('pre-info') && ct.balance < 1) b.push(c.banner({ kind: 'bad', icon: 'battery-low', title: 'Balance agotado', body: 'Recarga tu contrato para que se restablezca el servicio.', acts: c.btn('Recargar', { go: 'recargas', q: { nic: ct.nic }, sm: true }) }));
    return b.length ? `<div class="stack8">${b.join('')}</div>` : '';
  };
  W.ctAccess = ct => {
    const d = W.debt(ct), n = (ct.invoices || []).length, pre = isPre(ct), open = openReq(ct.nic);
    return quick([
      pre ? ['recargas', 'zap', 'Recargar', 'Recarga este contrato', { nic: ct.nic }] : ['pagos', 'wallet', 'Pagar', d ? `${W.money(d)} · ${n} factura${n > 1 ? 's' : ''}` : 'Estás al día', { nic: ct.nic }],
      pre ? ['recargas/historial', 'history', 'Historial de recargas', 'Recargas de este contrato', { nic: ct.nic }] : ['pagos/facturas', 'receipt', 'Facturas', 'Pendientes y PDF', { nic: ct.nic }],
      ['servicios/averia', 'zap-off', 'Reportar avería', 'Falta de energía o riesgo', { nic: ct.nic }],
      ['servicios/solicitudes', 'clipboard-list', 'Mis solicitudes', open ? `${open} en proceso` : 'Ninguna en proceso', { nic: ct.nic }]
    ]);
  };

  /* ---------- Inicio ---------- */
  W.route('inicio', {
    sec: 'inicio', title: 'Inicio', wide: true,
    render(p) { return W.single() ? homeOne(p) : homeMany(p); }
  });
  const hello = () => `<div class="hello"><div class="col"><span class="t-sm">Bienvenida</span><h1>${esc(D().user.name)}</h1></div></div>`;
  function homeMany() {
    const cts = D().contracts, debt = cts.filter(x => W.debt(x)), total = debt.reduce((a, x) => a + W.debt(x), 0), pend = W.pendingInvoices();
    const next = debt.slice().sort((a, b) => dueKey(a.due) - dueKey(b.due))[0], onN = cts.filter(x => W.circ(x)[1] === 'on').length, pre = cts.filter(x => x.type === 'prepago');
    const open = openReq();
    return `${hello()}
      <section class="sumband" aria-label="Resumen de todos tus contratos">
        <div><span>Total adeudado</span><b class="xl">${W.money(total)}</b><small>de todos tus contratos</small></div>
        <div><span>Facturas pendientes</span><b>${pend}</b><small>en ${debt.length} contrato${debt.length === 1 ? '' : 's'}</small></div>
        <div><span>Próximo vencimiento</span><b>${next ? esc(next.due) : '—'}</b><small>${next ? esc(next.alias) : 'Sin facturas pendientes'}</small></div>
        <div><span>Contratos</span><b>${cts.length}</b><small>${onN} energizado${onN === 1 ? '' : 's'}</small></div>
      </section>
      ${quick([
        ['pagos', 'credit-card', 'Pago rápido', pend ? `${pend} facturas · ${W.money(total).replace(' ', '\u00a0')}` : 'No tienes facturas pendientes', { todo: 1 }],
        ['recargas', 'zap', 'Realizar una recarga', W.on('pre-guardados') ? `${pre.length} contratos prepago` : 'Escribe el NIC y recarga'],
        ['servicios/averia', 'zap-off', 'Reportar avería', 'Falta de energía o riesgo'],
        ['pagos/historial', 'history', 'Historial de pagos', 'Pagos de tus contratos'],
        ['servicios/solicitudes', 'clipboard-list', 'Mis solicitudes', open ? `${open} en proceso` : 'Ninguna en proceso']
      ])}
      <div class="home-grid">
        <section class="col" aria-labelledby="h-cts"><div class="sec-h"><h2 class="w-h2" id="h-cts">Mis contratos</h2><span class="t-sm">${cts.length} contratos</span></div>
          <div class="ccards">${cts.map(ctMini).join('')}<button class="cmini add" data-go="perfil/contratos" data-q="${W.j({ add: 1 })}"><span class="qi">${ic('plus')}</span><b>Añadir contrato</b><small>Con el NIC y la referencia de pago</small></button></div></section>
        <aside class="col side-col">${avisosCard()}</aside>
      </div>`;
  }
  /* Tarjeta de un contrato, igual que en la app (rayito, NIC y alias) más lo que debe. Sin botones: toda la tarjeta abre el contrato. */
  function ctMini(ct) {
    const d = W.debt(ct), n = (ct.invoices || []).length, pre = ct.type === 'prepago' && W.on('pre-info'), x = W.circ(ct);
    return `<button class="cmini" data-go="contratos" data-q="${W.j({ nic: ct.nic })}" aria-label="${esc(ct.alias)}, contrato ${ct.nic}, ${x[0]}${d ? ', debe ' + W.money(d) : ', al día'}">
      <span class="top">${c.bolt(ct)}<span class="col grow"><b>${ct.nic}</b><span class="alias-ct">${esc(ct.alias)}</span></span>${c.typePill(ct)}</span>
      <span class="bot">${pre ? `<b class="${ct.balance < 1 ? 'c-bad' : ''}">${W.fmt(ct.balance)} kWh</b><small>balance estimado</small>` : d ? `<b>${W.money(d)}</b><small>${n} factura${n > 1 ? 's' : ''} · vence el ${dueShort(ct.due)}</small>` : `${c.pill('Al día', 'p-ok')}<small>Sin facturas pendientes</small>`}</span>
    </button>`;
  }
  function homeOne(p) {
    const ct = D().contracts[0];
    return `${hello()}
      ${W.ctPanel(ct)}${ctBanners(ct)}
      ${W.ctAccess(ct)}
      <div class="home-grid">
        <div class="col">${chartCard(p, ct, { n: 6 })}</div>
        <aside class="col side-col">${avisosCard()}
          <div class="card addct"><span class="qi">${ic('plus')}</span><div class="col grow"><b>¿Tienes otro contrato?</b><span class="t-sm">Añádelo para pagar y consultar todo desde la misma cuenta.</span></div>${c.btn('Añadir', { go: 'perfil/contratos', q: { add: 1 }, kind: 'sec', sm: true })}</div></aside>
      </div>
      ${W.teleCard(p, ct)}`;
  }

  /* ---------- Detalle del contrato ---------- */
  W.route('contratos', {
    sec: 'inicio', get title() { return W.single() ? 'Mi contrato' : 'Detalle del contrato'; }, wide: true,
    render(p, q) {
      const ct = W.contract(q.nic) || W.contract(W.s.lastNic) || D().contracts[0];
      W.s.lastNic = ct.nic;
      return `<div class="ct-bar"><h1>${W.single() ? 'Mi contrato' : 'Contrato'}</h1>${W.single() ? '' : selector(ct)}</div>
        ${W.ctPanel(ct)}${ctBanners(ct)}
        ${W.ctAccess(ct)}
        ${chartCard(p, ct)}
        ${W.teleCard(p, ct)}`;
    }
  });
  W.redirect('contrato', q => ['contratos', { nic: q.nic }]);
  /* Selector "Cambiar contrato": desplegable en escritorio; en el celular, panel inferior como en la app. */
  function selector(ct) {
    const open = W.s.pop === 'ctsel', qq = W.norm(W.s.ctq || '').trim();
    const list = D().contracts.filter(x => !qq || W.norm(x.nic + ' ' + x.alias + ' ' + x.address).includes(qq));
    const amt = x => { const d = W.debt(x), pre = x.type === 'prepago' && W.on('pre-info'); return pre ? `<b>${W.fmt(x.balance)} kWh</b>` : d ? `<b>${W.money(d)}</b>` : c.pill('Al día', 'p-ok'); };
    return `<div class="ctsel"><button class="ctsel-b" data-a="ctSel" aria-haspopup="listbox" aria-expanded="${open}">${c.bolt(ct, true)}<span class="col"><b>${esc(ct.alias)}</b><span class="t-xs">NIC ${ct.nic}</span></span><span class="ch">Cambiar contrato${ic('chevron-down', 'sm')}</span></button>
      ${open ? `<div class="pop ctdd" role="dialog" aria-label="Cambiar contrato">${D().contracts.length > 6 ? `<label class="inp">${ic('search', 'sm')}<input id="ctdq" data-in="ctdq" value="${esc(W.s.ctq || '')}" placeholder="Buscar por NIC, alias o dirección" autocomplete="off" aria-label="Buscar contrato"></label>` : ''}
        <div class="ctdd-l" role="listbox">${list.map(x => `<button role="option" aria-selected="${x.nic === ct.nic}" class="${x.nic === ct.nic ? 'on' : ''}" data-go="contratos" data-q="${W.j({ nic: x.nic })}">${c.bolt(x, true)}<span class="col grow"><b>${c.hl(x.alias, W.s.ctq)}</b><span class="t-xs">NIC ${c.hl(x.nic, W.s.ctq)}</span></span>${amt(x)}</button>`).join('') || c.empty('search', 'Sin resultados', 'Prueba con otro NIC, alias o dirección.')}</div>
        <button class="ctdd-add" data-go="perfil/contratos" data-q="${W.j({ add: 1 })}">${ic('plus', 'sm')}Añadir otro contrato</button></div>` : ''}</div>`;
  }
  W.actions.ctSel = () => {
    if (window.innerWidth < 900) { W.pickContract({ title: 'Cambiar contrato', value: W.s.lastNic, add: true }, v => W.go('contratos', { nic: v })); return; }
    W.s.ctq = ''; W.s.pop = W.s.pop === 'ctsel' ? null : 'ctsel'; W.render();
    if (W.s.pop === 'ctsel') { const i = document.getElementById('ctdq') || document.querySelector('.ctdd-l button'); if (i) i.focus(); }
  };
  W.inputs.ctdq = v => { W.s.ctq = v; W.render(); };

  /* ---------- Menú de cada grupo (pantalla de la pestaña en el celular, igual que en la app) ---------- */
  W.hubRows = rows => `<div class="card hub">${rows.map(r => `<button class="hub-r" data-go="${r[0]}" ${r[4] ? `data-q="${W.j(r[4])}"` : ''}><span class="qi ${r[5] || ''}">${ic(r[2])}</span><span class="col grow"><b>${r[1]}</b><small>${r[3]}</small></span>${ic('chevron-right', 'sm chev')}</button>`).join('')}</div>`;
  ['pagos', 'recargas', 'servicios'].forEach(id => W.route('menu/' + id, {
    get title() { return W.SECTIONS.find(s => s.id === id).label; }, sec: id,
    render() { const s = W.navItems().find(x => x.s.id === id); return `<h1 class="pg-h">${s.s.label}</h1><div class="narrow">${W.hubRows(s.items.map(it => [it[0], it[1], it[2], it[4] || '']))}</div>`; }
  }));

  /* ---------- Facturas: tabla compartida y vista previa ---------- */
  W.invTable = ct => `<table class="tbl resp"><thead><tr><th>Factura</th><th>Concepto</th><th>Emitida</th><th>Vence</th><th class="r">Monto</th><th></th></tr></thead><tbody>${(ct.invoices || []).map(i => `<tr><td data-l="Factura" class="num">${i.n}</td><td data-l="Concepto">${c.pill(i.kind, i.kind === 'Consumo' ? 'p-navy' : 'p-ghost')}</td><td data-l="Emitida">${i.issued}</td><td data-l="Vence">${i.dueShort}</td><td data-l="Monto" class="r amt">${W.money(i.amount)}</td><td class="r"><button class="btn ter sm" data-a="viewBill" data-n="${i.n}">${ic('file-text', 'sm')}Ver</button></td></tr>`).join('')}</tbody></table>`;
  W.actions.viewBill = ds => W.sheet({ title: 'Factura ' + ds.n, sub: 'Vista previa del duplicado', body: `<div class="card flat" style="background:var(--a-muted)"><img src="img/logo-edesur.png" alt="" style="height:30px"><div class="t-sm" style="margin:12px 0">Factura de consumo · Período septiembre 2026</div>${c.kv([['Factura', `<span class="num">${ds.n}</span>`], ['Consumo', '397 kWh'], ['Monto', 'RD$ 4,762.70'], ['Vence', '24 oct 2026']])}</div>`, foot: `<button class="btn sec" data-a="closeSheet">${ic('printer', 'sm')}Imprimir</button><button class="btn pri" data-a="dlPdf">${ic('download', 'sm')}Descargar PDF</button>` });
  W.actions.dlPdf = () => { W.closeSheet(); W.toast('Archivo descargado (PDF)', 'download'); };
  W.actions.dupM = () => W.pick({ title: 'Mes de facturación', value: W.p.m || 'Septiembre', items: ['Septiembre', 'Agosto', 'Julio', 'Junio', 'Mayo', 'Abril'].map(v => ({ v, sub: '2026', icon: 'calendar' })) }, v => W.set({ m: v }));
})();
