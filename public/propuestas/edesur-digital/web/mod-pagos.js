/* Pagos: una pantalla por trámite, igual que en la app.
   - Pagar facturas: de mis contratos (uno, varios, todas o abono), con el resumen fijo a la derecha.
   - Pago expreso: el contrato de otra persona, con tarjeta digitada.
   - Facturas: pendientes y anteriores (duplicados en PDF) del contrato elegido.
   - Historial de pagos: pestañas "Pagos" (todos los canales) y "Transacciones en línea", con los mismos filtros.
   - Tarjetas registradas y Pagos recurrentes, cada una en su pantalla. */
(function () {
  'use strict';
  const { c, ic, esc } = W;
  const D = () => W.data;
  const okCards = () => D().cards.filter(x => x.status === 'ok');
  const cardLbl = cd => `${cd.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${cd.last4}`;
  const withDebt = () => D().contracts.filter(x => (x.invoices || []).length);

  /* Método de pago compartido por pagar facturas y recargas: tarjeta registrada o tarjeta expresa. */
  W.payMethod = (p, o = {}) => {
    p.pm = p.pm || (o.expressOnly ? 'exp' : 'reg');
    const cd = D().cards.find(x => x.id === p.card) || okCards().find(x => x.def) || okCards()[0];
    p.card = cd.id;
    return `<div class="stack8"><span class="lbl t-sm" style="font-weight:600">Método de pago</span>
      ${o.expressOnly ? '' : `<button class="opt ${p.pm === 'reg' ? 'on' : ''}" data-a="pmSet" data-v="reg"><span class="radio ${p.pm === 'reg' ? 'on' : ''}"></span><span class="col grow"><b>Tarjeta registrada</b><small>${cardLbl(cd)} · ${esc(cd.bank)}</small></span>${p.pm === 'reg' ? `<span class="btn ter sm" data-a="pmCard">Cambiar</span>` : ''}</button>`}
      ${o.regOnly ? '' : `<button class="opt ${p.pm === 'exp' ? 'on' : ''}" data-a="pmSet" data-v="exp"><span class="radio ${p.pm === 'exp' ? 'on' : ''}"></span><span class="col grow"><b>${o.expressLabel || 'Tarjeta expresa'}</b><small>Escribe los datos de la tarjeta; no se guarda</small></span></button>`}
      ${p.pm === 'reg'
        /* Edesur no guarda el vencimiento ni el CVV: se escriben en cada pago, igual que en la app. */
        ? `<div class="fgrid">${c.input({ id: 'pm-rexp', k: 'rexp', label: 'Vencimiento', value: p.rexp || '', ph: 'MM/AA', mode: 'numeric', r: true, ac: 'cc-exp' })}${c.input({ id: 'pm-cvv', k: 'cvv', label: 'CVV', value: p.cvv || '', ph: '•••', type: 'password', mode: 'numeric', r: true, ac: 'cc-csc' })}</div><span class="hint">${ic('shield', 'sm')}Por seguridad no guardamos el vencimiento ni el CVV: escríbelos en cada pago.</span><button class="btn ter sm" data-a="pmFillReg" style="align-self:flex-start">${ic('wand', 'sm')}Usar datos de prueba</button>`
        : `<div class="fgrid">${c.input({ id: 'pm-num', k: 'cnum', label: 'Número de tarjeta', value: p.cnum || '', ph: '0000 0000 0000 0000', mode: 'numeric', cls: 'full', r: true, ac: 'cc-number' })}${c.input({ id: 'pm-exp', k: 'cexp', label: 'Vencimiento', value: p.cexp || '', ph: 'MM/AA', mode: 'numeric', r: true, ac: 'cc-exp' })}${c.input({ id: 'pm-cvv2', k: 'cvv', label: 'CVV', value: p.cvv || '', ph: '•••', type: 'password', mode: 'numeric', r: true, ac: 'cc-csc' })}${c.input({ id: 'pm-name', k: 'cname', label: 'Nombre en la tarjeta', value: p.cname || '', cls: 'full', ac: 'cc-name' })}</div><button class="btn ter sm" data-a="pmFill">${ic('wand', 'sm')}Usar tarjeta de prueba</button>`}
    </div>`;
  };
  W.payReady = p => p.pm === 'reg' ? (p.rexp || '').replace(/\D/g, '').length >= 4 && (p.cvv || '').length >= 3 : (p.cnum || '').replace(/\D/g, '').length >= 15 && (p.cexp || '').length >= 4 && (p.cvv || '').length >= 3;
  Object.assign(W.actions, {
    pmSet(ds) { W.set({ pm: ds.v }); },
    pmCard() { W.pick({ title: 'Elige la tarjeta', value: W.p.card, items: okCards().map(x => ({ v: x.id, label: cardLbl(x), sub: `${x.bank} · ${x.kind}`, icon: 'credit-card' })), foot: `<button class="btn sec" data-a="go" data-to="pagos/tarjetas">${ic('plus', 'sm')}Registrar otra tarjeta</button>` }, v => W.set({ card: v, rexp: '', cvv: '' })); },
    pmFill() { W.set({ cnum: '4111 1111 1111 1111', cexp: '12/29', cvv: '123', cname: 'CAROLINA PENA' }); },
    pmFillReg() { W.set({ rexp: '11/26', cvv: '123' }); }
  });

  /* ---------- Pagar facturas (mis contratos u otro contrato) ---------- */
  W.route('pagos', {
    sec: 'pagos', title: 'Pagar facturas',
    render(p, q) {
      if (q.modo === 'expreso') return W.routes['pagos/expreso'].render(p, q);
      const many = withDebt().length > 1;
      return c.ph('Pagar facturas', W.single() ? 'Elige qué facturas pagar. Puedes pagar todo o abonar una parte; el total se actualiza al instante.' : 'Elige uno o varios contratos y sus facturas. Puedes pagar todo o abonar una parte; el total se actualiza al instante.', many ? `<button class="btn sec" data-a="paySelAll">${c.check(withDebt().flatMap(x => x.invoices).every(i => p.sel && p.sel[i.n] != null))}Seleccionar todas</button>` : '') + cuenta(p, q);
    }
  });
  W.route('pagos/expreso', {
    sec: 'pagos', title: 'Pago expreso',
    render(p) { return c.ph('Pago expreso', 'Paga la factura de cualquier contrato sin asociarlo a tu cuenta. Solo con tarjeta digitada en el momento.') + expreso(p); }
  });

  /* ---------- Facturas: pendientes y anteriores (duplicados) del contrato elegido ---------- */
  W.route('pagos/facturas', {
    sec: 'pagos', title: 'Facturas',
    render(p, q) {
      if (!p.nic) p.nic = (W.contract(q.nic) || D().contracts.find(x => x.type === 'pospago') || D().contracts[0]).nic;
      const ct = W.contract(p.nic), d = W.debt(ct), m = p.m || 'Septiembre', inv = ct.invoices || [];
      return c.ph('Facturas', 'Las facturas pendientes del contrato y el duplicado en PDF de cualquier factura de los últimos 12 meses.') + `
        <div class="filters">${c.field({ label: 'Contrato', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'fcCt', lead: c.bolt(ct, true) })}</div>
        <section><div class="sec-h"><h2 class="w-h2">Pendientes</h2>${inv.length ? c.btn(`Pagar ${W.money(d)}`, { go: 'pagos', q: { nic: ct.nic }, icon: 'wallet', sm: true }) : ''}</div>
          ${inv.length ? `<div class="card pad0">${W.invTable(ct)}</div>` : `<div class="card">${c.empty('check-circle', 'Este contrato está al día', 'No tiene facturas pendientes.')}</div>`}</section>
        <section class="w-sec"><div class="sec-h"><div class="col"><h2 class="w-h2">Anteriores</h2><span class="t-sm">Duplicado en PDF de cualquier mes</span></div>${c.field({ value: m + ' 2026', a: 'dupM', icon: 'calendar' }).replace('class="field ', 'class="field fmonth ')}</div>
          <div class="card pad0"><table class="tbl resp"><thead><tr><th>Factura</th><th>Concepto</th><th>Período</th><th class="r">Monto</th><th></th></tr></thead><tbody>${[[ct.nic + '0136', 'Consumo', 'RD$ 4,120.10'], [ct.nic + '0135', 'Cargo por reconexión', 'RD$ 350.00']].map(b => `<tr><td data-l="Factura" class="num">${b[0]}</td><td data-l="Concepto">${b[1]}</td><td data-l="Período">${m} 2026</td><td data-l="Monto" class="r amt">${b[2]}</td><td class="r"><button class="btn ter sm" data-a="dlPdf">${ic('download', 'sm')}PDF</button></td></tr>`).join('')}</tbody></table></div></section>`;
    }
  });
  W.actions.fcCt = () => W.pickContract({ value: W.p.nic, filter: x => x.type === 'pospago' || !W.on('pre-tipo') }, v => W.set({ nic: v }));
  function cuenta(p, q) {
    const list = withDebt();
    if (!list.length) return `<div class="card">${c.empty('check-circle', 'No tienes facturas pendientes', 'Estás al día. Te avisamos cuando se emita la próxima.')}<div class="row" style="justify-content:center;margin-top:10px">${c.btn('Ver historial de pagos', { go: 'pagos/historial', kind: 'sec' })}</div></div>`;
    if (!p.sel) {
      p.sel = {};
      const pickC = q.todo || W.single() ? list : list.filter(x => x.nic === (q.nic || list[0].nic));
      pickC.forEach(ct => ct.invoices.forEach(i => { p.sel[i.n] = q.abono && ct.nic === q.nic && i === ct.invoices[0] ? +(i.amount / 2).toFixed(2) : i.amount; }));
      p.open = {}; list.forEach(ct => { p.open[ct.nic] = !!pickC.find(x => x.nic === ct.nic) || list.length <= 3; });
    }
    const all = list.flatMap(ct => ct.invoices);
    const sel = p.sel, total = Object.values(sel).reduce((a, b) => a + (+b || 0), 0);
    const partial = all.filter(i => sel[i.n] != null && +sel[i.n] < i.amount);
    const byCt = list.map(ct => ({ ct, s: ct.invoices.filter(i => sel[i.n] != null) })).filter(x => x.s.length);
    const ready = total > 0 && W.payReady(p);
    return `<div class="split">
        <div class="card pad0"><table class="tbl resp"><thead><tr><th style="width:44px"></th><th>Factura</th><th>Vence</th><th class="r">Saldo</th><th class="r">A pagar</th></tr></thead><tbody>
          ${list.map(ct => { const s = ct.invoices.filter(i => sel[i.n] != null).length; const full = s === ct.invoices.length; return `<tr class="grp"><td><button data-a="payCt" data-nic="${ct.nic}" aria-label="Seleccionar facturas de ${esc(ct.alias)}">${c.check(full)}</button></td><td colspan="2" data-l=""><button class="row" data-a="payOpen" data-nic="${ct.nic}" style="gap:10px" aria-expanded="${!!p.open[ct.nic]}">${c.bolt(ct, true)}<span class="col"><b>${esc(ct.alias)}</b><span class="t-xs num">NIC ${ct.nic} · ${ct.invoices.length} factura(s)</span></span>${ic(p.open[ct.nic] ? 'chevron-down' : 'chevron-right', 'sm c-t2')}</button></td><td class="r amt" data-l="Saldo">${W.money(W.debt(ct))}</td><td class="r" data-l="Seleccionadas">${s ? c.pill(`${s} de ${ct.invoices.length}`, 'p-brand') : ''}</td></tr>
            ${p.open[ct.nic] ? ct.invoices.map(i => { const on = sel[i.n] != null, ab = on && +sel[i.n] < i.amount; return `<tr class="sub"><td><button data-a="payInv" data-n="${i.n}" aria-label="Seleccionar factura ${i.n}">${c.check(on)}</button></td><td data-l="Factura"><span class="col" style="gap:4px;align-items:flex-start"><span class="num">${i.n}</span>${c.pill(i.kind, i.kind === 'Consumo' ? 'p-navy' : 'p-ghost')}</span></td><td data-l="Vence">${i.dueShort}</td><td data-l="Saldo" class="r">${W.money(i.amount)}</td><td data-l="A pagar" class="r">${on ? `<span class="col" style="align-items:flex-end;gap:4px"><input class="mini" id="amt-${i.n}" data-in="payAmt" data-n="${i.n}" value="${sel[i.n]}" inputmode="decimal" aria-label="Monto a pagar de la factura ${i.n}">${ab ? c.pill('Abono', 'p-warn', 'alert-triangle') : ''}</span>` : '<span class="t-xs">—</span>'}</td></tr>`; }).join('') : ''}`; }).join('')}
        </tbody></table></div>
        <div class="card sticky sum">
          <h2 class="w-h2">Resumen del pago</h2>
          ${byCt.length ? byCt.map(x => `<div class="line"><span>${esc(x.ct.alias)} · ${x.s.length} factura(s)</span><b>${W.money(x.s.reduce((a, i) => a + (+sel[i.n] || 0), 0))}</b></div>`).join('') : '<span class="t-sm">Marca las facturas que quieres pagar.</span>'}
          ${partial.length ? c.banner({ kind: 'warn', icon: 'alert-triangle', title: `Estás haciendo un abono en ${partial.length} factura(s)`, body: 'Un abono es un pago parcial. Reduce tu deuda, pero no evita la suspensión si quedan facturas vencidas.' }) : ''}
          <div class="total"><span>Total a pagar</span><b>${W.money(total)}</b></div>
          ${W.payMethod(p)}
          ${c.btn(`Pagar ${W.money(total)}`, { a: 'payGo', block: true, disabled: !ready, icon: 'lock' })}
          <span class="t-xs" style="text-align:center">${ic('shield', 'sm')} Pago protegido. Recibirás el comprobante por correo.</span>
        </div>
      </div>`;
  }
  W.inputs.payAmt = (v, el) => {
    const inv = withDebt().flatMap(x => x.invoices).find(i => i.n === el.dataset.n);
    let n = W.num(v); if (n > inv.amount) n = inv.amount;
    W.p.sel[inv.n] = v === '' ? '' : (String(v).endsWith('.') ? v : n);
    W.render();
  };
  Object.assign(W.actions, {
    payOpen(ds) { W.p.open[ds.nic] = !W.p.open[ds.nic]; W.render(); },
    payCt(ds) { const ct = W.contract(ds.nic), s = W.p.sel, full = ct.invoices.every(i => s[i.n] != null); ct.invoices.forEach(i => { if (full) delete s[i.n]; else s[i.n] = i.amount; }); W.p.open[ds.nic] = true; W.render(); },
    payInv(ds) { const s = W.p.sel; const inv = withDebt().flatMap(x => x.invoices).find(i => i.n === ds.n); if (s[ds.n] != null) delete s[ds.n]; else s[ds.n] = inv.amount; W.render(); },
    paySelAll() { const all = withDebt().flatMap(x => x.invoices), s = W.p.sel || (W.p.sel = {}); const full = all.every(i => s[i.n] != null); all.forEach(i => { if (full) delete s[i.n]; else s[i.n] = i.amount; }); W.p.open = W.p.open || {}; withDebt().forEach(ct => { W.p.open[ct.nic] = true; }); W.render(); },
    payGo() {
      const p = W.p, lines = withDebt().map(ct => ({ ct, s: ct.invoices.filter(i => p.sel[i.n] != null) })).filter(x => x.s.length);
      W.busy('Procesando el pago…', 1300).then(() => {
        const rec = { id: 'L' + Date.now(), date: '14 oct 2026 · 8:47 p. m.', card: p.pm === 'reg' ? D().cards.find(x => x.id === p.card).last4 : (p.cnum || '').slice(-4), items: lines.map(x => ({ nic: x.ct.nic, alias: x.ct.alias, amount: x.s.reduce((a, i) => a + (+p.sel[i.n] || 0), 0), partial: x.s.some(i => +p.sel[i.n] < i.amount), approval: String(81900000 + Math.floor(Math.random() * 90000)) })) };
        lines.forEach(x => x.s.forEach(i => { const paid = +p.sel[i.n] || 0; if (paid >= i.amount) x.ct.invoices = x.ct.invoices.filter(z => z !== i); else i.amount = +(i.amount - paid).toFixed(2); }));
        rec.items.forEach(it => D().payments.unshift({ date: '14 oct 2026', nic: it.nic, alias: it.alias, amount: it.amount, approval: it.approval, channel: 'Oficina Virtual', card: rec.card, type: 'Pago (tarjeta registrada)', origin: it.partial ? 'Abono' : 'Pago a cuenta' }));
        W.lastReceipt = rec; W.go('pagos/recibo');
      });
    }
  });
  W.tours.payAll = () => { W.s.logged = true; W.go('pagos', { todo: 1 }); };
  W.tours.abono = () => { W.s.logged = true; W.go('pagos', { nic: W.single() ? D().contracts[0].nic : '6100536', abono: 1 }); };

  /* Comprobante: en el mismo lugar del pago, con lo que se puede hacer después. */
  W.route('pagos/recibo', {
    sec: 'pagos', nav: 'pagos', title: 'Comprobante',
    render() {
      const r = W.lastReceipt; if (!r) return c.empty('receipt', 'No hay un pago reciente');
      const total = r.items.reduce((a, x) => a + x.amount, 0);
      return `<div class="card receipt"><div class="donecheck">${ic('check')}</div><h1 class="w-h2" style="font-size:26px">Pago realizado</h1><p class="t-body">Enviamos el comprobante a ${esc(D().user.email)}.</p>
        <div style="text-align:left;margin:22px 0" class="stack">${r.items.map(it => `<div class="opt" style="cursor:default">${ic('file-text')}<span class="col grow"><b>${esc(it.alias)} <span class="t-xs num">${it.nic}</span></b><small>Aprobación <span class="num">${it.approval}</span>${it.partial ? ' · Abono' : ''}</small></span><b>${W.money(it.amount)}</b></div>`).join('')}
        ${c.kv([['Tarjeta', '•••• ' + r.card], ['Fecha', r.date], ['Total', `<b style="font-size:18px">${W.money(total)}</b>`]])}</div>
        <div class="row wrap" style="justify-content:center">${c.btn('Imprimir', { a: 'print', kind: 'sec', icon: 'printer' })}${c.btn('Descargar PDF', { a: 'dlPdf2', kind: 'sec', icon: 'download' })}${c.btn('Ir al inicio', { go: 'inicio' })}</div>
        <div class="next"><span class="t-sm">¿Qué más quieres hacer?</span><div class="row wrap" style="justify-content:center">${c.btn('Ver historial de pagos', { go: 'pagos/historial', kind: 'ter', sm: true })}${c.btn('Activar pago recurrente', { go: 'pagos/recurrentes', kind: 'ter', sm: true })}</div></div></div>`;
    }
  });
  W.actions.print = () => window.print();
  W.actions.dlPdf2 = () => W.toast('Comprobante descargado (PDF)', 'download');

  /* ---------- Pago expreso (otro contrato) ---------- */
  const OTHER = { nic: '6100963', holder: 'L*** G*** P***', address: 'C/ PADRE BILLINI, ZONA COLONIAL', invoices: [{ n: '61009630044', amount: 1850.00, dueShort: '20 oct', kind: 'Consumo' }, { n: '61009630045', amount: 312.40, dueShort: '20 oct', kind: 'Interés de acuerdo' }] };
  function expreso(p) {
    p.by = p.by || 'nic';
    p.ex = p.ex || {};
    const total = OTHER.invoices.filter(i => p.ex[i.n]).reduce((a, i) => a + i.amount, 0);
    return `<div class="split"><div class="stack"><div class="card stack"><div class="row between wrap"><h2 class="w-h2">Busca el contrato</h2>${c.seg([['nic', 'Por NIC'], ['doc', 'Por cédula']], p.by, 'exBy')}</div>
        <div class="row" style="align-items:flex-end">${c.input({ id: 'ex-q', k: 'q', label: p.by === 'nic' ? 'Contrato (NIC)' : 'Cédula del titular', value: p.q || '', ph: p.by === 'nic' ? '0000000' : '000-0000000-0', mode: 'numeric', cls: 'grow' })}${c.btn('Consultar', { a: 'exFind', icon: 'search' })}</div><button class="btn ter sm" data-a="exFill" style="align-self:flex-start">${ic('wand', 'sm')}Usar NIC de prueba</button></div>
        ${p.found ? `<div class="card"><div class="card-h"><div class="col"><h2 class="w-h2">Contrato ${OTHER.nic}</h2><span class="t-sm">Titular ${OTHER.holder} · ${OTHER.address}</span></div>${W.on('pre-tipo') ? c.pill('Pospago', 'p-ghost') : ''}</div><span class="t-xs">Por privacidad solo mostramos parte del nombre del titular.</span>
          <div class="stack8" style="margin-top:14px">${OTHER.invoices.map(i => `<button class="opt ${p.ex[i.n] ? 'on' : ''}" data-a="exInv" data-n="${i.n}">${c.check(p.ex[i.n])}<span class="col grow"><b class="num">${i.n}</b><small>${i.kind} · vence ${i.dueShort}</small></span><b>${W.money(i.amount)}</b></button>`).join('')}</div></div>` : ''}</div>
        <div class="card sticky sum"><h2 class="w-h2">Resumen</h2>${p.found ? `<div class="total"><span>Total a pagar</span><b>${W.money(total)}</b></div>${W.payMethod(p, { expressOnly: true })}${c.input({ id: 'ex-mail', k: 'mail', label: 'Correo para el comprobante', value: p.mail || '', ph: 'correo@ejemplo.com', mode: 'email' })}${c.btn(`Pagar ${W.money(total)}`, { a: 'exPay', block: true, icon: 'lock', disabled: !(total && W.payReady(p)) })}` : '<span class="t-sm">Consulta un contrato para ver sus facturas.</span>'}</div></div>`;
  }
  Object.assign(W.actions, {
    exBy(ds) { W.set({ by: ds.v, q: '', found: false }); },
    exFill() { W.set({ q: OTHER.nic }); },
    exFind() { W.busy('Consultando…', 700).then(() => { const ex = {}; OTHER.invoices.forEach(i => { ex[i.n] = true; }); W.set({ found: true, ex }); }); },
    exInv(ds) { W.p.ex[ds.n] = !W.p.ex[ds.n]; W.render(); },
    exPay() { const p = W.p; const items = OTHER.invoices.filter(i => p.ex[i.n]); W.busy('Procesando el pago…', 1200).then(() => { W.lastReceipt = { date: '14 oct 2026 · 8:52 p. m.', card: (p.cnum || '').slice(-4), items: [{ nic: OTHER.nic, alias: 'Pago expreso', amount: items.reduce((a, i) => a + i.amount, 0), approval: String(81950000 + Math.floor(Math.random() * 9000)) }] }; W.go('pagos/recibo'); }); }
  });

  /* ---------- Historial de pagos: pagos y transacciones en línea ---------- */
  const rangeLbl = p => ({ '30': 'Últimos 30 días', '90': 'Últimos 3 meses', '365': 'Último año' })[p.rg || '90'];
  W.route('pagos/historial', {
    sec: 'pagos', title: 'Historial de pagos',
    render(p, q) {
      const tab = p.tab || q.tab || 'pag';
      const tabs = `<div class="tabs" role="tablist">${[['pag', 'Pagos', 'Todos los canales'], ['tx', 'Transacciones en línea', 'Web y app']].map(t => `<button class="${tab === t[0] ? 'on' : ''}" role="tab" aria-selected="${tab === t[0]}" data-a="hpTab" data-v="${t[0]}">${t[1]}<span class="t-xs" style="margin-left:6px">${t[2]}</span></button>`).join('')}</div>`;
      return c.ph('Historial de pagos', 'Lo que has pagado por cualquier canal y las transacciones hechas desde la Oficina Virtual y la app.', `${c.btn('Excel', { a: 'export', kind: 'sec', icon: 'download', ds: 'data-v="Excel"' })}${c.btn('PDF', { a: 'export', kind: 'sec', icon: 'download', ds: 'data-v="PDF"' })}`) + tabs + (tab === 'tx' ? transacciones(p) : historial(p, q));
    }
  });
  function historial(p, q) {
    /* V1: Contract/GetPaymentHistory es por contrato, así que se elige uno. */
    if (!p.nic) p.nic = (W.contract(q.nic) || D().contracts.find(x => x.type === 'pospago') || D().contracts[0]).nic;
    const list = D().payments.filter(x => x.nic === p.nic);
    const ct = W.contract(p.nic);
    return `<div class="filters">${c.field({ label: 'Contrato', value: ct ? `${esc(ct.alias)} - ${ct.nic}` : 'Contrato', a: 'hpCt', lead: ct ? c.bolt(ct, true) : ic('file-text', 'sm') })}<div class="field"><span class="lbl">Período</span>${c.seg([['30', '30 días'], ['90', '3 meses'], ['365', '1 año']], p.rg || '90', 'hpRg')}</div></div>
      <div class="card pad0"><table class="tbl resp"><thead><tr><th>Fecha</th><th>Contrato</th><th>Canal</th><th>Tipo</th><th>Aprobación</th><th class="r">Monto</th></tr></thead><tbody>${list.map(x => `<tr><td data-l="Fecha">${x.date}</td><td data-l="Contrato"><b>${esc(x.alias)}</b><br><span class="t-xs num">${x.nic}</span></td><td data-l="Canal">${esc(x.channel)}</td><td data-l="Tipo">${x.origin === 'Abono' ? c.pill('Abono', 'p-warn') : esc(x.type)}</td><td data-l="Aprobación" class="num">${x.approval}</td><td data-l="Monto" class="r amt">${W.money(x.amount)}</td></tr>`).join('') || `<tr><td colspan="6">${c.empty('history', 'Sin pagos en ' + rangeLbl(p).toLowerCase())}</td></tr>`}</tbody></table></div>`;
  }
  function transacciones(p) {
    const t = p.t || 'all', mine = D().payments.filter(x => !W.single() || x.nic === D().contracts[0].nic);
    const list = mine.filter(x => t === 'all' || (t === 'reg' ? x.type.includes('registrada') : t === 'exp' ? x.type.includes('expresa') : x.type === 'Efectivo'));
    return `<div class="row wrap" style="margin-bottom:16px">${c.seg([['all', 'Todas'], ['reg', 'Tarjeta registrada'], ['exp', 'Tarjeta expresa'], ['cash', 'Efectivo']], t, 'trT')}</div>
      <div class="card pad0"><table class="tbl resp"><thead><tr><th>Fecha</th><th>Contrato</th><th>Tipo</th><th>Origen</th><th class="r">Monto</th><th></th></tr></thead><tbody>${list.map(x => `<tr><td data-l="Fecha">${x.date}</td><td data-l="Contrato" class="num">${x.nic}</td><td data-l="Tipo">${esc(x.type)}</td><td data-l="Origen">${esc(x.origin)}</td><td data-l="Monto" class="r amt">${W.money(x.amount)}</td><td class="r"><button class="btn ter sm" data-a="trDet" data-i="${D().payments.indexOf(x)}">Ver detalle</button></td></tr>`).join('') || `<tr><td colspan="6">${c.empty('receipt', 'Sin transacciones')}</td></tr>`}</tbody></table></div>`;
  }
  Object.assign(W.actions, {
    hpTab(ds) { W.set({ tab: ds.v }); },
    hpCt() { W.pickContract({ value: W.p.nic, filter: x => x.type === 'pospago' || !W.on('pre-tipo') }, v => W.set({ nic: v })); },
    hpRg(ds) { W.set({ rg: ds.v }); },
    export(ds) { W.toast(`Archivo ${ds.v} generado`, 'download'); },
    trT(ds) { W.set({ t: ds.v }); },
    trDet(ds) { const x = D().payments[+ds.i]; W.sheet({ title: 'Detalle de la transacción', sub: x.date, body: `<div class="stack"><div class="row between"><span style="font:700 28px var(--f-app)">${W.money(x.amount)}</span>${c.pill('Aprobada', 'p-ok')}</div>${c.kv([['Contrato', `<span class="num">${x.nic}</span>`], ['Alias', esc(x.alias)], ['Canal', esc(x.channel)], ['Tipo', esc(x.type)], ['Origen', esc(x.origin)], ['Tarjeta', x.card === '—' ? '—' : '•••• ' + x.card], ['Aprobación', `<span class="num">${x.approval}</span>`]])}</div>`, foot: `<button class="btn sec" data-a="print">${ic('printer', 'sm')}Imprimir</button><button class="btn pri" data-a="dlPdf2">${ic('download', 'sm')}Comprobante</button>` }); }
  });

  /* ---------- Tarjetas registradas ---------- */
  W.route('pagos/tarjetas', {
    sec: 'pagos', title: 'Tarjetas registradas',
    render() {
      const ok = okCards(), pend = D().cards.filter(x => x.status === 'pending'), used = D().cards.length;
      const recOf = cd => D().recurring.filter(r => r.card === cd.id);
      return c.ph('Tarjetas registradas', 'Las tarjetas con las que pagas y recargas. El pago expreso no usa tarjetas registradas.', c.btn('Registrar tarjeta', { a: 'cdAdd', icon: 'plus', disabled: used >= D().maxCards })) + `
        <div class="cards-top"><div class="card row wrap" style="gap:16px"><span class="col grow"><b>${used} de ${D().maxCards} tarjetas</b><span class="t-sm">Máximo ${D().maxCards} por cuenta, contando las pendientes de validar</span></span><div class="meter" style="width:160px"><i style="width:${used / D().maxCards * 100}%"></i></div></div>
          ${c.banner({ kind: 'navy', icon: 'shield', title: 'No guardamos el vencimiento ni el CVV', body: 'Te los pedimos en cada pago o recarga, en la web y en la app.' })}</div>
        ${pend.map(x => c.banner({ kind: 'warn', icon: 'alert-triangle', title: `${cardLbl(x)} está pendiente de validar`, body: `Hicimos un cargo de verificación a tu tarjeta. Escribe el monto exacto para activarla (te quedan ${x.tries} intentos).`, acts: c.btn('Validar', { a: 'cdVal', sm: true, ds: `data-id="${x.id}"` }) })).join('')}
        <div class="cards-g w-sec">${ok.map(cd => { const rs = recOf(cd); return `<div class="card tcard"><div class="bank ${cd.brand}"><span class="brandmark">${cd.brand === 'visa' ? 'VISA' : 'mastercard'}</span><span class="pan">•••• •••• •••• ${cd.last4}</span><div class="row between"><span class="col"><small>${esc(cd.bank)} · ${cd.kind}</small></span><small>${esc(cd.channel)}</small></div></div>
          <div class="tcard-f"><span class="col"><span class="t-xs">Registrada el ${cd.registered}</span>${rs.length ? `<button class="lnk" data-go="pagos/recurrentes">${ic('repeat', 'sm')}Usada en ${rs.length} pago${rs.length > 1 ? 's' : ''} recurrente${rs.length > 1 ? 's' : ''}</button>` : '<span class="t-xs">Sin pagos recurrentes</span>'}</span><button class="btn ter sm danger" data-a="cdDel" data-id="${cd.id}">${ic('trash', 'sm')}Eliminar</button></div></div>`; }).join('')}
          ${used < D().maxCards ? `<button class="addcard" data-a="cdAdd">${ic('plus', 'lg')}<b>Registrar una tarjeta</b><span class="t-sm">Con la cédula del titular</span></button>` : ''}</div>`;
    }
  });

  /* ---------- Pagos recurrentes ---------- */
  W.route('pagos/recurrentes', {
    sec: 'pagos', title: 'Pagos recurrentes',
    render() {
      const list = D().recurring.filter(r => !W.single() || r.nic === D().contracts[0].nic);
      return c.ph('Pagos recurrentes', 'Pagamos tus facturas automáticamente antes del corte, con la tarjeta y el monto máximo que elijas.', c.btn('Nuevo pago recurrente', { a: 'recEdit', icon: 'plus' })) + `
        <div class="card pad0"><table class="tbl resp"><thead><tr><th>Contrato</th><th>Tarjeta</th><th>Cuándo</th><th class="r">Máximo</th><th>Estado</th><th></th></tr></thead><tbody>${list.map(r => { const ix = D().recurring.indexOf(r), cd = D().cards.find(x => x.id === r.card); return `<tr><td data-l="Contrato"><b>${esc(r.alias)}</b><br><span class="t-xs num">NIC ${r.nic}</span></td><td data-l="Tarjeta">${cd ? cardLbl(cd) : '—'}</td><td data-l="Cuándo">${r.days} días antes del corte</td><td data-l="Máximo" class="r amt">${W.money(r.max)}</td><td data-l="Estado"><span class="row" style="gap:10px">${c.toggle(r.active, 'recT', `data-i="${ix}"`, 'Activar el pago recurrente de ' + r.alias)}<span class="t-sm">${r.active ? 'Activo' : 'Pausado'}</span></span></td><td class="r"><span class="row" style="gap:4px;justify-content:flex-end"><button class="btn ter sm" data-a="recEdit" data-i="${ix}">${ic('pencil', 'sm')}Editar</button><button class="btn ter sm danger" data-a="recDel" data-i="${ix}" aria-label="Eliminar el pago recurrente de ${esc(r.alias)}">${ic('trash', 'sm')}</button></span></td></tr>`; }).join('') || `<tr><td colspan="6">${c.empty('repeat', 'No tienes pagos recurrentes', 'Crea uno para no olvidar el pago de tus facturas.')}</td></tr>`}</tbody></table></div>
        <div class="w-sec">${c.banner({ icon: 'info', title: 'Si la factura supera el máximo', body: 'No se cobra y te avisamos para que pagues tú. Si eliminas una tarjeta, sus pagos recurrentes se pausan.' })}</div>`;
    }
  });
  Object.assign(W.actions, {
    recT(ds) { const r = D().recurring[+ds.i]; r.active = !r.active; W.render(); W.toast(r.active ? 'Pago recurrente activado' : 'Pago recurrente pausado', r.active ? 'check-circle' : 'pause-circle'); },
    recDel(ds) { W.dialog({ title: '¿Eliminar el pago recurrente?', text: 'Dejaremos de pagar automáticamente este contrato.', ok: 'Eliminar', okKind: 'danger' }, () => { D().recurring.splice(+ds.i, 1); W.render(); W.toast('Pago recurrente eliminado', 'trash'); }); },
    recEdit(ds) {
      const ct0 = W.single() ? D().contracts[0] : W.contract('6100611') || D().contracts[0];
      const r = ds.i != null ? D().recurring[+ds.i] : { nic: ct0.nic, alias: ct0.alias, days: 5, max: 3000, card: ds.card || 'c1', active: true };
      W.sheet({ title: ds.i != null ? 'Editar pago recurrente' : 'Nuevo pago recurrente', sub: 'Pagamos tus facturas antes del corte, hasta el monto máximo que definas', body: `<div class="stack">${c.field({ label: 'Contrato', value: `${esc(r.alias)} - ${r.nic}`, a: 'noop' })}<div class="field"><span class="lbl">Días antes del corte</span><div class="chips">${[3, 5, 8, 10].map(d => `<button class="chip ${r.days === d ? 'on' : ''}">${d} días</button>`).join('')}</div></div>${c.input({ id: 'rc-max', label: 'Monto máximo a debitar', value: W.fmt(r.max), pre: 'RD$', mode: 'decimal' })}${c.field({ label: 'Tarjeta', value: cardLbl(D().cards.find(x => x.id === r.card)), a: 'noop', lead: ic('credit-card', 'sm') })}${c.input({ id: 'rc-exp', label: 'Vencimiento de la tarjeta', ph: 'MM/AA', mode: 'numeric', ac: 'cc-exp', hint: 'Se usa solo para activar el cobro automático.' })}${c.banner({ icon: 'info', title: 'Si la factura supera el máximo', body: 'No se cobra y te avisamos para que pagues manualmente.' })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="recSave">Guardar</button>` });
    },
    recSave() { W.closeSheet(); W.toast('Pago recurrente guardado', 'check-circle'); },
    noop() {}
  });

  /* ---------- Rutas anteriores ---------- */
  W.redirect('pagos/cuenta', q => ['pagos', q]);
  W.redirect('pagos/transacciones', () => ['pagos/historial', { tab: 'tx' }]);
  W.redirect('pagos/duplicados', q => ['pagos/facturas', { nic: q.nic }]);
  W.redirect('perfil/tarjetas', () => ['pagos/tarjetas']);
})();
