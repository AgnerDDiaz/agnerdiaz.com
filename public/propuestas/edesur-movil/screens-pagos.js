/* Pagos: pago a cuenta, abono, pago expreso, recurrentes, tarjetas, historial, transacciones y duplicados. */
(function () {
  'use strict';
  const E = window.EDS, c = E.c, ic = E.ic, esc = E.esc;
  const S = E.screens;
  const MES = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11 };
  const dkey = s => { const [d, m, y] = s.split(' '); return +y * 10000 + MES[m] * 100 + +d; };
  E.dkey = dkey;
  const today = () => '14 oct 2026';
  const approval = () => String(81900000 + Math.floor(Math.random() * 90000));

  /* animate the big total when it changes */
  const animateTotal = (app, view, p) => {
    const el = view.querySelector('[data-total]'); if (!el) return;
    const to = +el.dataset.total, from = p._shown == null ? to : p._shown; p._shown = to;
    if (from === to || app.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(), dur = 420;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = E.money(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    el.textContent = E.money(from); requestAnimationFrame(step);
  };

  /* payment method block shared by pago a cuenta, abono, pago expreso and recargas */
  E.defCard = app => app.data.cards.find(x => x.def && x.status === 'ok') || app.data.cards.find(x => x.status === 'ok');
  E.payMethod = (app, p, o = {}) => {
    /* Regla de la empresa: los pagos y recargas expreso no aceptan tarjetas registradas. */
    if (o.expressOnly) p.method = 'express';
    const m = p.method || 'card';
    const cd = E.card(app, p.card || E.defCard(app).id);
    let html = `<div class="sec-title" style="font-size:18px">Forma de pago</div>`;
    html += o.expressOnly
      ? `<div class="m-banner navy" style="padding:12px 14px!important">${ic('shield')}<span class="col"><p style="margin:0">En los pagos expreso se usa una tarjeta ingresada en el momento. <b style="display:inline;font-size:14px">No se aceptan tarjetas registradas.</b></p></span></div>`
      : c.seg([['card', 'Tarjetas registradas'], ['express', o.expressLabel || 'Pago expreso']], m, 'seg', 'method');
    if (m === 'card') {
      html += c.field({ label: 'Selecciona tu tarjeta', a: 'pmCard', lead: E.brandTile(cd.brand), value: `<b style="font-weight:600">•••• ${cd.last4}</b> <span class="c-t2" style="font-size:14px">${esc(cd.bank)} · ${cd.kind}</span>` });
      html += `<div class="m-pair">${c.field({ label: 'Vence', value: cd.exp, a: 'noop', cls: 'locked', noChev: true })}${c.secure({ label: 'CVV', value: p.cvv ? '•••' : '', ph: '•••', a: 'pmCvv', fillLabel: 'Prueba' })}</div>`;
    } else {
      html += c.secure({ label: 'Número de tarjeta', value: p.xnum ? '4111 •••• •••• 1111' : '', ph: '0000 0000 0000 0000', a: 'pmX', ds: 'data-k="xnum"', fillLabel: 'Usar tarjeta de prueba' });
      html += `<div class="m-pair">${c.secure({ label: 'Expiración', value: p.xexp ? '12/29' : '', ph: 'MM/AA', a: 'pmX', ds: 'data-k="xexp"', fillLabel: 'Prueba' })}${c.secure({ label: 'CVV', value: p.xcvv ? '•••' : '', ph: '•••', a: 'pmX', ds: 'data-k="xcvv"', fillLabel: 'Prueba' })}</div>`;
      html += c.secure({ label: 'Titular de la tarjeta', value: p.xname ? app.data.user.name.toUpperCase() : '', ph: 'Nombre como aparece en la tarjeta', a: 'pmX', ds: 'data-k="xname"', fillLabel: 'Usar de prueba' });
      if (!o.expressOnly) html += `<span class="m-hint">${ic('info')}<span>Para guardar una tarjeta, regístrala en Pagos › Tarjetas registradas.</span></span>`;
    }
    return html;
  };
  E.payReady = p => (p.method || 'card') === 'card' ? !!p.cvv : !!(p.xnum && p.xexp && p.xcvv && p.xname);
  E.payCard = (app, p) => (p.method || 'card') === 'card' ? E.card(app, p.card || E.defCard(app).id) : { brand: 'visa', last4: '1111', bank: 'Tarjeta expresa' };
  Object.assign(E.actions, {
    pmCard(app) { E.pickCard(app, app.cur.p.card, v => app.set({ card: v, cvv: false })); },
    pmCvv(app) { app.set({ cvv: true }); },
    pmX(app, ds) { app.set({ [ds.k]: true }); },
    pmSave(app) { app.set({ save: !app.cur.p.save }); }
  });

  S.pagosHub = {
    render(app) {
      return `${c.topBrand(app)}<div class="m-body">
        <div class="sec-title">Pagar</div>
        ${c.menu([{ icon: 'file-text', title: 'Pago a cuenta', sub: 'Una o varias facturas de un contrato', to: 'payAccount' }, { icon: 'receipt', title: 'Pago expreso', sub: 'Paga el contrato de otra persona', to: 'expressPay' }, { icon: 'coins', title: 'Abono a cuenta', sub: 'Pago parcial a una factura de un contrato', to: 'abono' }])}
        <div class="sec-title">Gestionar</div>
        ${c.menu([{ icon: 'repeat', title: 'Pagos recurrentes', sub: 'Administra los pagos automáticos', to: 'recurring' }, { icon: 'credit-card', title: 'Tarjetas registradas', sub: 'Agrega, valida o elimina (máximo 5)', to: 'cards' }, { icon: 'history', title: 'Historial de pagos', sub: 'Consulta pagos de tus contratos', to: 'paymentHistory' }, { icon: 'folder', title: 'Transacciones realizadas', sub: 'Consulta código y detalles', to: 'transactions' }, { icon: 'copy', title: 'Duplicado de facturas', sub: 'Descarga facturas anteriores', to: 'duplicates' }])}
      </div>`;
    }
  };

  /* ---------- Pago a cuenta (uno o varios contratos) y Pago rápido ---------- */
  const postpaid = app => app.data.contracts.filter(x => x.type === 'pospago');
  const payInit = (app, p) => {
    if (!p.nics) {
      if (p.nic) p.nics = [p.nic];
      else { const w = postpaid(app); p.nics = [(w.find(x => (x.invoices || []).length > 1) || w.find(x => (x.invoices || []).length) || w[0]).nic]; }
    }
    if (p.sel === undefined) p.sel = p.nics.map(n => (E.contract(app, n).invoices || [])[0]).filter(Boolean).map(i => i.n);
  };
  const payInvoices = (app, p) => p.nics.map(n => E.contract(app, n)).filter(Boolean).flatMap(ct => (ct.invoices || []).map(i => Object.assign({ ct }, i)));
  S.payAccount = {
    render(app, p) {
      payInit(app, p);
      const cts = p.nics.map(n => E.contract(app, n)).filter(Boolean);
      const inv = payInvoices(app, p), sel = inv.filter(i => p.sel.includes(i.n)), total = sel.reduce((a, i) => a + i.amount, 0);
      const all = inv.length > 1 && sel.length === inv.length;
      const title = p.quick ? 'Pago rápido' : 'Pago a cuenta';
      const ctLabel = cts.length === 1 ? `${esc(cts[0].alias)} - ${cts[0].nic}` : `${cts.length} contratos seleccionados`;
      const ctField = c.field({ label: 'Contratos (NIC)', value: ctLabel, a: 'pContract', lead: cts.length === 1 ? c.bolt(cts[0], true) : `<span class="bolt sm off">${ic('layers')}</span>` });
      if (!inv.length) {
        return `${c.topTitle(title)}<div class="m-body">${ctField}
          <div class="m-card m-done stack" style="align-items:center;text-align:center;padding:26px 18px"><span class="m-donecheck" style="margin:0">${ic('check')}</span><b class="t-h2">${cts.length === 1 ? 'Este contrato está al día' : 'Estos contratos están al día'}</b><span class="t-body">No tienen facturas pendientes. Puedes elegir otros contratos.</span></div></div>`;
      }
      const groups = cts.map(ct => ({ ct, rows: sel.filter(i => i.ct.nic === ct.nic) })).filter(g => g.rows.length);
      return `${c.topTitle(title)}<div class="m-body has-foot">
        ${p.quick ? `<div class="m-banner navy">${ic('credit-card')}<span class="col"><b>Seleccionamos todo lo pendiente</b><p>Todas las facturas pendientes de tus contratos pospago. Puedes quitar las que no quieras pagar ahora.</p></span></div>` : ''}
        ${ctField}
        ${c.field({ label: 'Seleccionar facturas', value: `${sel.length} de ${inv.length} factura${inv.length > 1 ? 's' : ''} seleccionada${sel.length !== 1 ? 's' : ''}`, a: 'pInvoices' })}
        ${inv.length > 1 && !all ? `<button class="m-banner brand" data-a="pAll">${ic('layers')}<span class="col"><b>Pagar todas las facturas</b><p>${inv.length} facturas · ${E.money(inv.reduce((a, i) => a + i.amount, 0))} en un solo pago</p></span>${ic('chevron-right')}</button>` : ''}
        ${all ? `<div class="m-banner ok">${ic('check-circle')}<span class="col"><b>Todas las facturas seleccionadas</b><p>${cts.length === 1 ? 'Tu contrato quedará al día' : 'Tus contratos quedarán al día'} con este pago.</p></span></div>` : ''}
        <div class="sec-title" style="font-size:18px">Facturas seleccionadas</div>
        ${groups.length ? groups.map(g => `<div class="m-group" style="display:flex;justify-content:space-between;gap:8px"><span>${esc(g.ct.alias)} · ${g.ct.nic}</span><span class="num">${E.money(g.rows.reduce((a, i) => a + i.amount, 0))}</span></div>
          ${g.rows.map(i => `<div class="m-row"><button class="m-check minus" data-a="pRemove" data-n="${i.n}" aria-label="Quitar factura">${ic('minus')}</button>
          <span class="col"><b class="num">${i.n}</b><small>${esc(i.kind)} · vence ${i.dueShort}</small></span><span class="amt"><b>${E.money(i.amount)}</b></span></div>`).join('')}`).join('') : c.empty('receipt', 'Elige al menos una factura')}
        ${E.payMethod(app, p)}
      </div>
      <div class="m-foot"><div class="m-total"><span>Total a pagar:</span><b data-total="${total}">${E.money(total)}</b></div>
        <button class="m-btn pri" data-a="pPay" ${sel.length && E.payReady(p) ? '' : 'disabled'}>Pagar ahora</button></div>`;
    },
    mount: (app, view, p) => animateTotal(app, view, p),
    actions: {
      pContract(app) {
        const p = app.cur.p, list = postpaid(app);
        app.sheet('pick', {
          title: 'Contratos a pagar', sub: 'Puedes pagar facturas de varios contratos a la vez.', multi: true, selected: p.nics.slice(), confirm: 'Confirmar', tall: list.length > 4,
          items: list.map(ct => ({ v: ct.nic, label: `${ct.nic} · ${ct.alias}`, sub: (ct.invoices || []).length ? `${ct.invoices.length} factura${ct.invoices.length > 1 ? 's' : ''} · ${E.money(E.debt(ct))}` : 'Al día', lead: c.bolt(ct, true) }))
        }, v => {
          const keep = p.sel.filter(n => v.some(nic => (E.contract(app, nic).invoices || []).some(i => i.n === n)));
          const added = v.filter(nic => !p.nics.includes(nic)).map(nic => (E.contract(app, nic).invoices || [])[0]).filter(Boolean).map(i => i.n);
          app.set({ nics: v, sel: keep.concat(added) });
        });
      },
      pInvoices(app) { E.openInvoiceSheet(app); },
      pAll(app) { const p = app.cur.p; app.set({ sel: payInvoices(app, p).map(i => i.n) }); },
      pRemove(app, ds) { app.set({ sel: app.cur.p.sel.filter(n => n !== ds.n) }); },
      pPay(app) {
        const p = app.cur.p, cts = p.nics.map(n => E.contract(app, n)).filter(Boolean), cd = E.payCard(app, p);
        const sel = payInvoices(app, p).filter(i => p.sel.includes(i.n)), amount = sel.reduce((a, i) => a + i.amount, 0);
        const paidCts = cts.filter(ct => sel.some(i => i.ct.nic === ct.nic));
        app.busy('Procesando pago…', 1300).then(() => {
          const ap = approval();
          paidCts.forEach(ct => {
            const mine = sel.filter(i => i.ct.nic === ct.nic), amt = mine.reduce((a, i) => a + i.amount, 0);
            ct.invoices = ct.invoices.filter(i => !p.sel.includes(i.n));
            app.data.payments.unshift({ date: today(), nic: ct.nic, alias: ct.alias, amount: amt, approval: ap, channel: 'App móvil', card: cd.last4, type: (p.method || 'card') === 'card' ? 'Pago (tarjeta registrada)' : 'Pago (tarjeta expresa)', origin: p.quick ? 'Pago rápido' : 'Pago a cuenta' });
          });
          app.replace('receipt', { kind: p.quick ? 'Pago rápido' : 'Pago a cuenta', approval: ap, nic: paidCts.map(x => x.nic).join(', '), alias: paidCts.length === 1 ? paidCts[0].alias : '', contracts: paidCts.map(x => `${x.alias} - ${x.nic}`), amount, count: sel.length, card: `${cd.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${cd.last4}`, left: paidCts.reduce((a, x) => a + E.debt(x), 0) });
        });
      }
    }
  };
  E.openInvoiceSheet = app => {
    const p = app.cur.p; payInit(app, p);
    const inv = payInvoices(app, p), many = p.nics.length > 1;
    app.sheet('pick', {
      title: 'Seleccionar facturas', sub: many ? `Facturas de ${p.nics.length} contratos.` : 'Elige las facturas que deseas pagar.', multi: true, selected: (p.sel || []).slice(), confirm: 'Confirmar', tall: inv.length > 3,
      items: inv.map(i => ({ v: i.n, label: i.n, sub: many ? `${i.ct.alias} · vence ${i.dueShort}` : `vence ${i.dueShort}`, trail: `<span class="num-trail">${E.money(i.amount)}</span>` }))
    }, v => app.set({ sel: v }));
  };

  S.receipt = {
    noTabs: true,
    render(app, p) {
      const abono = p.kind === 'Abono a cuenta', many = (p.contracts || []).length > 1;
      const ctVal = p.contracts && p.contracts.length ? p.contracts.map(esc).join('<br>') : `${esc(p.alias)} - ${p.nic}`;
      return `${c.topTitle('Pago', { back: false })}<div class="m-body has-foot m-done">
        <span class="m-donecheck">${ic('check')}</span>
        <div class="m-doneh">${abono ? 'El abono fue aplicado' : 'La transferencia fue aprobada'}</div>
        <div class="m-card stack" style="width:100%;text-align:left;gap:14px"><b class="t-h3">Datos de la transacción</b>
          ${c.kv([['Aprobación', `<span class="num">${p.approval}</span>`], ['Fecha', '14 oct 2026 · 8:45 p.m.'], [many ? 'Contratos' : 'Contrato', ctVal, 1], [abono ? 'Monto abonado' : 'Monto pagado', E.money(p.amount)], ['Facturas', abono ? '1 (parcial)' : p.count], ['Tarjeta asociada', esc(p.card), 1]])}
          ${p.left > 0 ? `<div class="m-banner navy" style="padding:12px 14px!important">${ic('info')}<span class="col"><p style="margin:0">${abono ? 'Saldo pendiente de la factura' : many ? 'Deuda restante de estos contratos' : 'Deuda restante del contrato'}: <b style="display:inline;font-size:14px">${E.money(p.left)}</b></p></span></div>` : `<div class="m-banner ok" style="padding:12px 14px!important">${ic('check-circle')}<span class="col"><p style="margin:0;color:var(--a-ok);font-weight:600">${many ? 'Contratos al día' : 'Contrato al día'}</p></span></div>`}
        </div></div>
        <div class="m-foot flat"><button class="m-btn sec" data-a="toast" data-msg="En la app real se comparte el comprobante" data-icon="share">${ic('share')}Compartir comprobante</button><button class="m-btn pri" data-a="rcDone">Volver a pagos</button></div>`;
    },
    actions: { rcDone(app) { app.goTab('pagos'); } }
  };

  /* ---------- Abono a cuenta ---------- */
  const num = s => parseFloat(String(s || '').replace(/[^0-9.]/g, '')) || 0;
  S.abono = {
    render(app, p) {
      const withInv = app.data.contracts.filter(x => x.type === 'pospago' && (x.invoices || []).length);
      if (!p.nic) p.nic = (withInv.find(x => x.invoices.length > 1) || withInv[0] || app.data.contracts[0]).nic;
      const ct = E.contract(app, p.nic), inv = ct.invoices || [];
      const i = inv.find(x => x.n === p.inv) || inv[0];
      if (!i) return `${c.topTitle('Abono a cuenta')}<div class="m-body">${c.empty('check-circle', 'No tienes facturas pendientes para abonar')}</div>`;
      p.inv = i.n;
      const a = num(p.amt), over = a >= i.amount, ok = a > 0 && !over;
      return `${c.topTitle('Abono a cuenta')}<div class="m-body has-foot">
        <div class="m-banner navy">${ic('info')}<span class="col"><b>Un abono es un pago parcial</b><p>Reduce el saldo de la factura elegida, pero <b style="display:inline;font-size:14px">no evita la suspensión del servicio</b> si la factura vence. Para ponerte al día usa Pago a cuenta.</p></span></div>
        ${c.field({ label: 'Contrato (NIC)', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'abContract', lead: c.bolt(ct, true) })}
        ${c.field({ label: 'Factura a abonar', value: `<span class="num">${i.n}</span> · ${E.money(i.amount)}`, a: 'abInv' })}
        <div class="sec-title" style="font-size:18px">Cantidad a abonar</div>
        ${c.input({ id: 'ab-amt', in: 'abAmt', value: p.amt || '', ph: '0.00', pre: 'RD$', mode: 'decimal', cls: over ? 'bad' : ok ? 'ok' : '' })}
        <div class="m-amts" style="grid-template-columns:repeat(3,1fr)">${[25, 50, 75].map(pc => `<button data-a="abPct" data-v="${pc}" class="${Math.abs(a - Math.round(i.amount * pc) / 100) < .01 ? 'on' : ''}">${pc}%</button>`).join('')}</div>
        ${over ? `<span class="m-hint bad">${ic('alert-circle')}El abono debe ser menor al total de la factura. Para pagarla completa usa Pago a cuenta.</span>` : ok ? `<span class="m-hint">${ic('info')}<span>Saldo pendiente de esta factura después del abono: <b class="c-navy">${E.money(i.amount - a)}</b></span></span>` : ''}
        ${E.payMethod(app, p)}
      </div>
      <div class="m-foot"><div class="m-total"><span>Total a abonar:</span><b data-total="${ok ? a : 0}">${E.money(ok ? a : 0)}</b></div>
        <button class="m-btn pri" data-a="abPay" ${ok && E.payReady(p) ? '' : 'disabled'}>Abonar ahora</button></div>`;
    },
    mount: (app, view, p) => animateTotal(app, view, p),
    actions: {
      abContract(app) { E.pickContract(app, { filter: x => x.type === 'pospago' && (x.invoices || []).length, value: app.cur.p.nic, noAdd: true }, v => app.set({ nic: v, inv: null, amt: '' })); },
      abInv(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic);
        app.sheet('pick', { title: 'Factura a abonar', sub: 'El abono se aplica a una sola factura.', value: p.inv, items: ct.invoices.map(i => ({ v: i.n, label: i.n, sub: `vence ${i.dueShort} · ${i.kind}`, trail: `<span class="num-trail">${E.money(i.amount)}</span>` })) }, v => app.set({ inv: v, amt: '' }));
      },
      abAmt(app, ds, t) { app.set({ amt: t.value.replace(/[^0-9.,]/g, '') }); },
      abPct(app, ds) { const p = app.cur.p, ct = E.contract(app, p.nic), i = ct.invoices.find(x => x.n === p.inv); app.set({ amt: E.fmt(Math.round(i.amount * +ds.v) / 100) }); },
      abPay(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic), i = ct.invoices.find(x => x.n === p.inv), a = num(p.amt), cd = E.payCard(app, p);
        app.busy('Aplicando abono…', 1200).then(() => {
          i.amount = Math.round((i.amount - a) * 100) / 100;
          const ap = approval();
          app.data.payments.unshift({ date: today(), nic: ct.nic, alias: ct.alias, amount: a, approval: ap, channel: 'App móvil', card: cd.last4, type: 'Abono (tarjeta registrada)', origin: 'Abono a cuenta' });
          app.replace('receipt', { kind: 'Abono a cuenta', approval: ap, nic: ct.nic, alias: ct.alias, amount: a, count: 1, card: `${cd.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${cd.last4}`, left: i.amount });
        });
      }
    }
  };

  /* ---------- Pago expreso ---------- */
  const OTHER = { nic: '6100777', alias: 'Contrato de tercero', holder: 'J*** M*** S***', address: 'AV. SARASOTA, ZONA URBANA', invoices: [{ n: '61007770044', amount: 2140.35, issued: '02 sep', dueShort: '02 oct' }, { n: '61007770045', amount: 1985.60, issued: '02 oct', dueShort: '02 nov' }] };
  S.expressPay = {
    render(app, p) {
      const by = p.by || 'nic', f = p.found;
      const sel = f ? OTHER.invoices.filter(i => (p.sel || []).includes(i.n)) : [], total = sel.reduce((a, i) => a + i.amount, 0);
      return `${c.topTitle('Pago expreso')}<div class="m-body ${f ? 'has-foot' : ''}">
        <p class="t-body">Paga la factura de un familiar o de un negocio sin asociar su contrato a tu cuenta.</p>
        <span class="m-label">Buscar por</span>${c.seg([['nic', 'NIC'], ['doc', 'Cédula']], by, 'xBy', 'by')}
        ${c.secure({ label: by === 'nic' ? 'Contrato (NIC)' : 'Cédula del titular', value: p.q ? (by === 'nic' ? OTHER.nic : '402-0000000-1') : '', ph: by === 'nic' ? 'Ingresa el NIC' : '000-0000000-0', a: 'xQ', fillLabel: 'Usar de prueba' })}
        ${!f ? `<button class="m-btn pri" data-a="xSearch" ${p.q ? '' : 'disabled'}>${ic('search')}Buscar facturas</button>` : `
        <div class="m-card stack"><div class="row between"><b class="t-h3">Contrato ${OTHER.nic}</b>${c.pill('Pospago', 'p-navy')}</div>
          ${c.kv([['Titular', OTHER.holder], ['Facturas', OTHER.invoices.length], ['Dirección', OTHER.address, 1]])}
          <span class="t-xs">Por privacidad, solo mostramos parte del nombre del titular.</span></div>
        <div class="sec-title" style="font-size:18px">Facturas disponibles</div>
        ${OTHER.invoices.map(i => { const on = (p.sel || []).includes(i.n); return `<button class="m-row ${on ? 'sel' : ''}" data-a="xToggle" data-n="${i.n}"><span class="m-check ${on ? 'on' : ''}">${on ? ic('check') : ''}</span><span class="col"><b class="num">${i.n}</b><small>factura de ${i.issued} · vence ${i.dueShort}</small></span><span class="amt"><b>${E.money(i.amount)}</b></span></button>`; }).join('')}
        ${E.payMethod(app, p, { expressOnly: true })}`}
      </div>${f ? `<div class="m-foot"><div class="m-total"><span>Total a pagar:</span><b data-total="${total}">${E.money(total)}</b></div><button class="m-btn pri" data-a="xPay" ${sel.length && E.payReady(p) ? '' : 'disabled'}>Pagar ahora</button></div>` : ''}`;
    },
    mount: (app, view, p) => animateTotal(app, view, p),
    actions: {
      xBy(app, ds) { app.set({ by: ds.v, q: false, found: false }); },
      xQ(app) { app.set({ q: true }); },
      xSearch(app) { app.busy('Buscando facturas…', 800).then(() => app.set({ found: true, sel: OTHER.invoices.map(i => i.n) })); },
      xToggle(app, ds) { const s = new Set(app.cur.p.sel || []); s.has(ds.n) ? s.delete(ds.n) : s.add(ds.n); app.set({ sel: [...s] }); },
      xPay(app) {
        const p = app.cur.p, sel = OTHER.invoices.filter(i => p.sel.includes(i.n)), amount = sel.reduce((a, i) => a + i.amount, 0), cd = E.payCard(app, p);
        app.busy('Procesando pago…', 1200).then(() => {
          const ap = approval();
          app.data.payments.unshift({ date: today(), nic: OTHER.nic, alias: 'Pago expreso', amount, approval: ap, channel: 'App móvil', card: cd.last4, type: 'Pago (tarjeta expresa)', origin: 'Pago expreso' });
          app.replace('receipt', { kind: 'Pago expreso', approval: ap, nic: OTHER.nic, alias: 'Contrato de tercero', amount, count: sel.length, card: `${cd.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${cd.last4}`, left: 0 });
        });
      }
    }
  };

  /* ---------- Pagos recurrentes ---------- */
  S.recurring = {
    render(app) {
      return `${c.topTitle('Pagos recurrentes', { right: { icon: 'plus', a: 'go', ds: 'data-to="recurringEdit"', brand: true, label: 'Nuevo pago recurrente' } })}<div class="m-body">
        <p class="t-body">Edesur cobra tus facturas automáticamente unos días antes de que venzan.</p>
        ${app.data.recurring.map((r, i) => { const cd = E.card(app, r.card); return `<div class="m-card stack" style="gap:14px">
          <div class="row between"><b class="t-h3">${esc(r.alias)} - ${r.nic}</b>${c.pill(r.active ? 'Activo' : 'Inactivo', r.active ? 'p-ok' : 'p-neu')}</div>
          ${c.kv([['Titular', esc(r.holder)], ['Días antes', r.days], ['Facturas pendientes', r.pending], ['Monto máx.', E.money(r.max)]])}
          <div class="row">${E.brandTile(cd.brand)}<span class="col"><b class="t-sub">•••• ${cd.last4}</b><span class="t-sm">${esc(cd.bank)} · ${cd.kind}</span></span></div>
          <div class="m-pair"><button class="m-btn pri" data-a="go" data-to="recurringEdit" data-p="${E.j({ i })}">Editar</button><button class="m-btn sec" data-a="recToggle" data-i="${i}">${r.active ? 'Inhabilitar' : 'Habilitar'}</button></div></div>`; }).join('')}
      </div>`;
    },
    actions: {
      recToggle(app, ds) {
        const r = app.data.recurring[+ds.i];
        if (!r.active) { r.active = true; app.render(null); app.toast('Pago recurrente habilitado'); return; }
        app.dialog({ title: '¿Inhabilitar pago recurrente?', text: `Las facturas de ${esc(r.alias)} ya no se cobrarán de forma automática.`, ok: 'Inhabilitar', okKind: 'danger' }, () => { r.active = false; app.render(null); app.toast('Pago recurrente inhabilitado', 'pause-circle'); });
      }
    }
  };
  S.recurringEdit = {
    render(app, p) {
      const r = p.i != null ? app.data.recurring[p.i] : null;
      if (p.nic === undefined) Object.assign(p, r ? { nic: r.nic, days: r.days, max: String(r.max), card: r.card } : { nic: null, days: 5, max: '', card: 'c1' });
      const ct = p.nic && E.contract(app, p.nic), cd = E.card(app, p.card);
      return `${c.topTitle(r ? 'Editar pago recurrente' : 'Nuevo pago recurrente')}<div class="m-body has-foot">
        ${c.field({ label: 'Contrato', value: ct ? `${esc(ct.alias)} - ${ct.nic}` : '', ph: 'Selecciona un contrato', a: 'reContract' })}
        ${c.field({ label: 'Días antes del vencimiento', value: `${p.days} días antes`, a: 'reDays' })}
        ${c.input({ label: 'Monto máximo a debitar', id: 're-max', k: 'max', value: p.max, ph: '0.00', pre: 'RD$', mode: 'decimal', hint: 'Si la factura supera este monto, te avisaremos y no se cobrará.', hintIcon: 'info' })}
        ${c.field({ label: 'Tarjeta', a: 'reCard', lead: E.brandTile(cd.brand), value: `•••• ${cd.last4} · ${esc(cd.bank)}` })}
      </div><div class="m-foot flat"><button class="m-btn pri" data-a="reSave" ${p.nic ? '' : 'disabled'}>Guardar</button></div>`;
    },
    actions: {
      reContract(app) { E.pickContract(app, { filter: x => x.type === 'pospago', value: app.cur.p.nic, noAdd: true }, v => app.set({ nic: v })); },
      reDays(app) { app.sheet('pick', { title: 'Días antes del vencimiento', sub: 'Cuándo debitar la factura', value: app.cur.p.days, items: [1, 2, 3, 5, 8, 10].map(d => ({ v: d, label: `${d} día${d > 1 ? 's' : ''} antes` })) }, v => app.set({ days: v })); },
      reCard(app) { E.pickCard(app, app.cur.p.card, v => app.set({ card: v })); },
      reSave(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic), max = num(p.max) || 4000;
        if (p.i != null) Object.assign(app.data.recurring[p.i], { nic: ct.nic, alias: ct.alias, days: p.days, max, card: p.card });
        else app.data.recurring.push({ nic: ct.nic, alias: ct.alias, holder: ct.holder, days: p.days, pending: (ct.invoices || []).length, max, card: p.card, active: true });
        app.back(); app.toast('Pago recurrente guardado');
      }
    }
  };

  /* ---------- Tarjetas ---------- */
  /* Máximo de tarjetas por cuenta (registradas + por validar). */
  E.cardCount = app => app.data.cards.length;
  E.startAddCard = app => {
    if (E.cardCount(app) >= app.data.maxCards) {
      app.dialog({ icon: 'credit-card', title: 'Llegaste al máximo de tarjetas', text: `Cada cuenta puede tener hasta <b>${app.data.maxCards} tarjetas</b>, contando las que están por validar. Elimina una para agregar otra.`, ok: 'Entendido', cancel: false });
      return;
    }
    app.goTab('pagos', 'addCard', {});
  };
  S.cards = {
    render(app, p) {
      const tab = p.tab || 'ok', ok = app.data.cards.filter(x => x.status === 'ok'), pend = app.data.cards.filter(x => x.status === 'pending');
      const n = E.cardCount(app), max = app.data.maxCards, full = n >= max;
      const list = tab === 'ok' ? ok : pend;
      const rows = list.map(cd => tab === 'ok'
        ? c.cardRow(cd, { a: 'cardOpts', showDef: true, trail: `<span class="c-t3" style="margin-left:auto">${ic('more-horizontal')}</span>` })
        : `<div class="m-card stack" style="gap:12px"><div class="row">${E.brandTile(cd.brand)}<span class="col"><b class="t-sub">•••• ${cd.last4}</b><span class="t-sm">${esc(cd.bank)} · ${cd.kind} · Vence ${cd.exp}</span></span>${c.pill('Por validar', 'p-warn')}</div>
            <span class="t-sm">Enviamos un cargo de verificación el ${esc(cd.registered)}. La tarjeta no se puede usar hasta que la valides.</span>
            <div class="m-pair"><button class="m-btn pri sm" data-a="go" data-to="cardValidate" data-p="${E.j({ id: cd.id })}">Validar</button><button class="m-btn sec sm" data-a="cardDel" data-id="${cd.id}">Eliminar</button></div></div>`).join('');
      return `${c.topTitle('Tarjetas registradas')}<div class="m-body has-foot">
        <div class="m-card stack" style="gap:8px"><div class="row between"><b class="t-sub">${n} de ${max} tarjetas</b><span class="t-sm">${ok.length} registradas · ${pend.length} por validar</span></div>
          <div style="height:8px;border-radius:4px;background:var(--a-muted);overflow:hidden"><i style="display:block;height:100%;width:${n / max * 100}%;background:${full ? 'var(--a-bad)' : 'var(--a-brand)'};border-radius:4px"></i></div></div>
        ${c.seg([['ok', `Registradas (${ok.length})`], ['pending', `Por validar (${pend.length})`]], tab, 'seg', 'tab')}
        ${rows || c.empty(tab === 'ok' ? 'credit-card' : 'check-circle', tab === 'ok' ? 'Aún no tienes tarjetas registradas' : 'No tienes tarjetas pendientes de validar')}
        ${tab === 'ok' ? `<p class="t-xs">Toca una tarjeta para elegir la predeterminada, ver sus pagos recurrentes o eliminarla.</p>` : ''}
      </div><div class="m-foot flat">${full ? `<span class="m-hint bad" style="justify-content:center">${ic('alert-circle')}Llegaste al máximo de ${max} tarjetas por cuenta</span>` : ''}<button class="m-btn pri" data-a="cardAdd" ${full ? 'disabled' : ''}>${ic('plus')}Agregar tarjeta</button></div>`;
    },
    actions: {
      cardAdd(app) { E.startAddCard(app); },
      cardDel(app, ds) {
        const cd = E.card(app, ds.id);
        app.dialog({ title: '¿Eliminar tarjeta?', text: `Se eliminará la tarjeta •••• ${cd.last4} que está pendiente de validar.`, ok: 'Eliminar', okKind: 'danger' }, () => { app.data.cards = app.data.cards.filter(x => x.id !== cd.id); app.render(null); app.toast('Tarjeta eliminada', 'trash'); });
      },
      cardOpts(app, ds) {
        const cd = E.card(app, ds.id);
        app.sheet('actions', {
          title: `${E.cardLabel(cd)}`, sub: `${cd.bank} · Vence ${cd.exp}`,
          rows: [
            { icon: 'check', label: cd.def ? 'Es tu tarjeta predeterminada' : 'Usar como predeterminada', run: a => { a.data.cards.forEach(x => { x.def = x.id === cd.id; }); a.render(null); a.toast('Tarjeta predeterminada actualizada'); } },
            { icon: 'repeat', label: 'Ver pagos recurrentes asociados', sub: `${app.data.recurring.filter(r => r.card === cd.id).length} pago(s)`, run: a => a.go('recurring') },
            { icon: 'info', label: 'Detalles de la tarjeta', sub: `Registrada el ${cd.registered} · ${cd.channel}`, run: a => a.toast(`Registrada el ${cd.registered}`, 'info') }
          ],
          danger: { label: 'Eliminar tarjeta', run: a => a.dialog({ title: '¿Eliminar tarjeta?', text: `Se eliminará la tarjeta •••• ${cd.last4}. Los pagos recurrentes asociados se pausarán.`, ok: 'Eliminar', okKind: 'danger' }, () => { a.data.cards = a.data.cards.filter(x => x.id !== cd.id); a.render(null); a.toast('Tarjeta eliminada', 'trash'); }) }
        });
      }
    }
  };
  S.addCard = {
    render(app, p) {
      const docType = p.docType || 'Cédula';
      const ok = p.bank && p.num && p.exp && p.cvv && p.name && p.doc;
      const left = app.data.maxCards - E.cardCount(app);
      return `${c.topTitle('Registrar tarjeta')}<div class="m-body has-foot">
        ${c.field({ label: 'Entidad bancaria', value: esc(p.bank || ''), ph: 'Selecciona tu banco', a: 'acBank' })}
        ${c.secure({ label: 'Número de tarjeta', value: p.num ? '4111 •••• •••• 1111' : '', ph: '0000 0000 0000 0000', a: 'acSet', ds: 'data-k="num"', fillLabel: 'Usar tarjeta de prueba' })}
        <div class="m-pair">${c.secure({ label: 'Expiración', value: p.exp ? '12/29' : '', ph: 'MM/AA', a: 'acSet', ds: 'data-k="exp"', fillLabel: 'Prueba' })}${c.secure({ label: 'CVV', value: p.cvv ? '•••' : '', ph: '•••', a: 'acSet', ds: 'data-k="cvv"', fillLabel: 'Prueba' })}</div>
        ${c.secure({ label: 'Nombre del titular', value: p.name ? app.data.user.name.toUpperCase() : '', ph: 'Como aparece en la tarjeta', a: 'acSet', ds: 'data-k="name"', fillLabel: 'Usar de prueba' })}
        <div class="m-pair">${c.field({ label: 'Tipo de documento', value: esc(docType), a: 'acDoc' })}${c.secure({ label: docType === 'Cédula' ? 'Número de cédula' : 'Número de documento', value: p.doc ? app.data.user.doc : '', ph: docType === 'Cédula' ? '000-0000000-0' : 'Número', a: 'acSet', ds: 'data-k="doc"', fillLabel: 'Prueba' })}</div>
        <button class="row" data-a="acDef" style="gap:12px"><span class="m-check ${p.def ? 'on' : ''}">${p.def ? ic('check') : ''}</span><span class="t-body" style="color:var(--a-t1)">Usar como tarjeta predeterminada al validarla</span></button>
        <div class="m-banner navy">${ic('shield')}<span class="col"><b>Validaremos que la tarjeta es tuya</b><p>Al guardar, haremos un cargo de verificación de un monto pequeño. Ese monto es tu código: ingrésalo en la app para que la tarjeta quede registrada.</p></span></div>
        <span class="t-xs">Puedes agregar ${left} tarjeta${left === 1 ? '' : 's'} más (máximo ${app.data.maxCards} por cuenta).</span>
      </div><div class="m-foot flat"><button class="m-btn pri" data-a="acSave" ${ok ? '' : 'disabled'}>Guardar y enviar cargo</button></div>`;
    },
    actions: {
      acBank(app) { app.sheet('pick', { title: 'Entidad bancaria', sub: 'Busca tu banco', search: true, searchPh: 'Buscar banco', tall: true, value: app.cur.p.bank, items: app.data.catalogs.banks.map(b => ({ v: b, icon: 'building' })) }, v => app.set({ bank: v })); },
      acSet(app, ds) { app.set({ [ds.k]: true }); },
      acDoc(app) { app.sheet('pick', { title: 'Tipo de documento', value: app.cur.p.docType || 'Cédula', items: app.data.catalogs.docTypes }, v => app.set({ docType: v })); },
      acDef(app) { app.set({ def: !app.cur.p.def }); },
      acSave(app) {
        const p = app.cur.p;
        if (E.cardCount(app) >= app.data.maxCards) { E.startAddCard(app); return; }
        app.busy('Enviando cargo de verificación…', 1100).then(() => {
          const id = 'c' + Date.now();
          app.data.cards.push({ id, brand: 'visa', last4: '1111', bank: p.bank, kind: 'Crédito', exp: '12/29', def: false, wantDef: !!p.def, registered: '14 oct 2026', channel: 'App móvil', status: 'pending', code: '12.87', tries: 3 });
          app.replace('cardValidate', { id, fresh: true });
        });
      }
    }
  };

  /* Validación con el monto del cargo de verificación */
  S.cardValidate = {
    render(app, p) {
      const cd = E.card(app, p.id) || app.data.cards.find(x => x.status === 'pending');
      if (!cd) return `${c.topTitle('Validar tarjeta')}<div class="m-body">${c.empty('check-circle', 'No hay tarjetas por validar')}</div>`;
      const locked = cd.tries <= 0;
      return `${c.topTitle('Validar tarjeta')}<div class="m-body has-foot">
        ${p.fresh ? `<div class="m-banner ok">${ic('send')}<span class="col"><b>Enviamos el cargo de verificación</b><p>Puede tardar unos minutos en aparecer en tu banco.</p></span></div>` : ''}
        <div class="m-card row">${E.brandTile(cd.brand)}<span class="col"><b class="t-sub">•••• ${cd.last4}</b><span class="t-sm">${esc(cd.bank)} · ${cd.kind}</span></span>${c.pill('Por validar', 'p-warn')}</div>
        <div class="t-h2">Ingresa el monto del cargo</div>
        <p class="t-body">Busca el cargo de <b style="color:var(--a-t1)">EDESUR</b> en la app o el estado de cuenta de tu banco. El monto exacto es tu código de verificación.</p>
        ${c.input({ id: 'cv-amt', in: 'cvAmt', value: p.amt || '', ph: '0.00', pre: 'RD$', mode: 'decimal', cls: p.err ? 'bad' : '', fill: p.amt ? null : { label: 'Usar monto de prueba', a: 'cvFill' },
          hint: p.err ? `El monto no coincide. Te quedan ${cd.tries} intento${cd.tries === 1 ? '' : 's'}.` : `Tienes ${cd.tries} intento${cd.tries === 1 ? '' : 's'} para validar la tarjeta.`, hintKind: p.err ? 'bad' : '', hintIcon: p.err ? 'alert-circle' : 'info' })}
        ${locked ? c.banner({ kind: 'bad', icon: 'lock', title: 'Validación bloqueada', body: 'Agotaste los intentos. Elimina la tarjeta y regístrala de nuevo.' }) : ''}
        <div class="m-banner navy">${ic('info')}<span class="col"><b>Hasta validarla, la tarjeta no aparece como registrada</b><p>No podrás usarla en pagos, recargas ni pagos recurrentes mientras esté pendiente.</p></span></div>
      </div><div class="m-foot flat"><button class="m-btn ghost" data-a="cvLater">Validar más tarde</button><button class="m-btn pri" data-a="cvGo" ${p.amt && !locked ? '' : 'disabled'}>Validar tarjeta</button></div>`;
    },
    actions: {
      cvAmt(app, ds, t) { app.set({ amt: t.value.replace(/[^0-9.,]/g, ''), err: false }); },
      cvFill(app) { const cd = E.card(app, app.cur.p.id) || app.data.cards.find(x => x.status === 'pending'); app.set({ amt: cd.code, err: false }); },
      cvLater(app) { app.goTab('pagos', 'cards', { tab: 'pending' }); app.toast('La tarjeta queda pendiente de validar', 'clock'); },
      cvGo(app) {
        const p = app.cur.p, cd = E.card(app, p.id) || app.data.cards.find(x => x.status === 'pending');
        app.busy('Validando tarjeta…', 900).then(() => {
          if (num(p.amt).toFixed(2) !== num(cd.code).toFixed(2)) { cd.tries -= 1; app.set({ err: true }); return; }
          cd.status = 'ok'; if (cd.wantDef) { app.data.cards.forEach(x => { x.def = x.id === cd.id; }); }
          app.goTab('pagos', 'cards', { tab: 'ok' });
          app.toast(`Tarjeta •••• ${cd.last4} validada y registrada`);
        });
      }
    }
  };

  /* ---------- Historial de pagos ---------- */
  const contractField = (app, p, a, all) => {
    const ct = p.nic && p.nic !== 'all' && E.contract(app, p.nic);
    return c.field({ label: 'Contrato', value: ct ? `${esc(ct.alias)} - ${ct.nic}` : 'Todos los contratos', a, lead: ct ? c.bolt(ct, true) : `<span class="bolt sm off">${ic('layers')}</span>` });
  };
  E.contractField = contractField;
  const pickContractOrAll = (app, filter, cb) => {
    const list = app.data.contracts.filter(filter || (() => true));
    app.sheet('pick', { title: 'Contrato', sub: 'Filtra por contrato', value: app.cur.p.nic || 'all', items: [{ v: 'all', label: 'Todos los contratos', icon: 'layers' }].concat(list.map(ct => ({ v: ct.nic, label: `${ct.nic} · ${ct.alias}`, lead: c.bolt(ct, true) }))) }, cb);
  };
  E.pickContractOrAll = pickContractOrAll;
  S.paymentHistory = {
    render(app, p) {
      p.range = p.range || { s: 20260701, e: 20260914 };
      const list = app.data.payments.filter(x => (!p.nic || p.nic === 'all' || x.nic === p.nic) && dkey(x.date) >= p.range.s && dkey(x.date) <= p.range.e);
      let html = '', last = '';
      list.forEach(x => {
        const k = dkey(x.date), g = `${E.MONTHS[Math.floor(k / 100) % 100]} ${Math.floor(k / 10000)}`;
        if (g !== last) { html += `<div class="m-group">${g}</div>`; last = g; }
        html += `<button class="m-hist" data-a="go" data-to="transactionDetail" data-p="${E.j({ ap: x.approval })}"><span class="hi" style="background:var(--a-ok-soft);color:var(--a-ok)">${ic('check')}</span>
          <span class="col"><b>${esc(x.alias)}</b><small>${x.date} · ${esc(x.channel)}</small></span><span class="amt"><b>${E.money(x.amount)}</b><small class="t-xs">${x.card === '—' ? 'Efectivo' : '•••• ' + x.card}</small></span></button>`;
      });
      return `${c.topTitle('Historial de pagos')}<div class="m-body">
        ${contractField(app, p, 'phContract')}
        ${c.field({ label: 'Período', value: E.rangeLabel(p.range), a: 'phRange', icon: 'calendar' })}
        <span class="t-sm">${list.length} pago${list.length !== 1 ? 's' : ''} encontrado${list.length !== 1 ? 's' : ''}</span>
        ${html || c.empty('folder', 'No hay pagos en este período')}</div>`;
    },
    actions: {
      phContract(app) { pickContractOrAll(app, x => x.type === 'pospago', v => app.set({ nic: v })); },
      phRange(app) { const r = app.cur.p.range; app.sheet('range', { y: 2026, m: 9, s: r.s, e: r.e, title: 'Selecciona el período' }, v => app.set({ range: v })); }
    }
  };
  S.transactions = {
    render(app, p) {
      const list = app.data.payments.filter(x => (!p.nic || p.nic === 'all' || x.nic === p.nic) && (!p.type || x.type === p.type) && (!p.origin || x.origin === p.origin));
      return `${c.topTitle('Transacciones realizadas')}<div class="m-body">
        ${contractField(app, p, 'tContract')}
        <div class="m-pair">${c.field({ label: 'Tipo', value: esc(p.type || 'Todos'), a: 'tType' })}${c.field({ label: 'Origen', value: esc(p.origin || 'Todos'), a: 'tOrigin' })}</div>
        <span class="t-sm">Se han encontrado ${list.length} resultado${list.length !== 1 ? 's' : ''}.</span>
        ${list.map(x => `<button class="m-row" data-a="go" data-to="transactionDetail" data-p="${E.j({ ap: x.approval })}"><span class="col"><b>${E.money(x.amount)}</b><small>${x.nic} · ${x.date}</small><small>${esc(x.type)} · ${esc(x.origin)}</small></span><span class="amt">${c.pill('Aprobado', 'p-ok')}<small class="t-xs num">#${x.approval}</small></span></button>`).join('') || c.empty('folder', 'No se han encontrado transacciones.')}
      </div>`;
    },
    actions: {
      tContract(app) { pickContractOrAll(app, null, v => app.set({ nic: v })); },
      tType(app) { app.sheet('pick', { title: 'Tipo de transacción', value: app.cur.p.type || '', items: [{ v: '', label: 'Todos' }, { v: 'Pago (tarjeta registrada)' }, { v: 'Pago (tarjeta expresa)' }, { v: 'Abono (tarjeta registrada)' }, { v: 'Efectivo' }] }, v => app.set({ type: v })); },
      tOrigin(app) { app.sheet('pick', { title: 'Origen', value: app.cur.p.origin || '', items: [{ v: '', label: 'Todos' }, { v: 'Pago a cuenta' }, { v: 'Pago expreso' }, { v: 'Abono a cuenta' }, { v: 'Oficina' }] }, v => app.set({ origin: v })); }
    }
  };
  S.transactionDetail = {
    render(app, p) {
      const x = app.data.payments.find(y => y.approval === p.ap) || app.data.payments[0];
      return `${c.topTitle('Detalle de transacción')}<div class="m-body">
        <div class="m-card stack" style="align-items:center;text-align:center;gap:8px;padding:22px"><span class="t-body">Monto pagado</span><span class="m-amount">${E.money(x.amount)}</span>${c.pill('Aprobado', 'p-ok')}</div>
        <div class="m-card stack"><b class="t-h3">Datos del pago</b>${c.kv([['No. aprobación', `<span class="num">${x.approval}</span>`], ['Fecha', x.date], ['Contrato (NIC)', x.nic], ['Alias', esc(x.alias)], ['Tarjeta', x.card === '—' ? 'Efectivo' : '•••• ' + x.card], ['Canal', esc(x.channel)], ['Tipo', esc(x.type), 1], ['Origen', esc(x.origin), 1]])}</div>
        <button class="m-btn sec" data-a="toast" data-msg="En la app real se comparte el comprobante" data-icon="share">${ic('share')}Compartir comprobante</button></div>`;
    }
  };
  S.duplicates = {
    render(app, p) {
      const ct = E.contract(app, p.nic || '6100245');
      const mo = p.mo;
      return `${c.topTitle('Duplicado de facturas')}<div class="m-body">
        ${c.field({ label: 'Contrato', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'dContract', lead: c.bolt(ct, true) })}
        ${c.field({ label: 'Mes de facturación', value: mo ? `${E.MONTHS[mo.m]} ${mo.y}` : '', ph: 'Selecciona el mes', a: 'dMonth', icon: 'calendar' })}
        ${mo ? `<div class="sec-title" style="font-size:18px">Factura disponible</div>
          <div class="m-card stack"><div class="row"><span class="bolt sm maint">${ic('file-text')}</span><span class="col"><b class="t-sub num">${ct.nic}0${String(mo.m + 1).padStart(2, '0')}${String(mo.y).slice(2)}</b><span class="t-sm">${E.MONTHS[mo.m]} ${mo.y} · Cobrada por tarjeta de crédito</span></span></div>
          <div class="m-pair"><button class="m-btn sec sm" data-a="go" data-to="invoiceView" data-p="${E.j({ nic: ct.nic, n: 'old' })}">Ver</button><button class="m-btn pri sm" data-a="toast" data-msg="En la app real se descarga el PDF">${ic('download')}Descargar PDF</button></div></div>` : c.empty('calendar', 'Elige un mes para ver su factura')}
      </div>`;
    },
    actions: {
      dContract(app) { E.pickContract(app, { filter: x => x.type === 'pospago', value: app.cur.p.nic || '6100245', noAdd: true }, v => app.set({ nic: v })); },
      dMonth(app) { const mo = app.cur.p.mo; app.sheet('month', { y: mo ? mo.y : 2026, v: mo ? mo.m : null }, v => app.set({ mo: { y: v.y, m: v.m } })); }
    }
  };
})();
