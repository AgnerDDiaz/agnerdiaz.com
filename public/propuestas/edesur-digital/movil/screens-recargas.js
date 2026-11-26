/* Recargas: recarga a cuenta, recarga expreso, consulta de balance e historial completo.
   Por decisión de la empresa no se muestra cuánta energía otorga cada recarga, y el apartado
   no consulta el balance de todos los contratos a la vez (una consulta por contrato elegido). */
(function () {
  'use strict';
  const E = window.EDS, c = E.c, ic = E.ic, esc = E.esc;
  const S = E.screens;
  const num = s => parseFloat(String(s || '').replace(/[^0-9.]/g, '')) || 0;
  const prepaid = app => app.data.contracts.filter(x => x.type === 'prepago');
  const credited = (app, amt) => Math.round(amt / app.data.prepaidRate * 100) / 100; /* solo para mover el balance simulado */
  const ST = { en: ['Enviada', 'p-ok', 'check'], tr: ['En tránsito', 'p-warn', 'clock'], ca: ['Cancelada', 'p-bad', 'x'] };

  S.rechargeHub = {
    render(app) {
      return `${c.topBrand(app)}<div class="m-body">
        <div class="sec-title">Recargar</div>
        ${c.menu([{ icon: 'file-text', title: (E.on('pre-guardados') && prepaid(app).length > 0) ? 'Recarga a cuenta' : 'Recargar', sub: (E.on('pre-guardados') && prepaid(app).length > 0) ? 'Recarga tus contratos registrados' : 'Escribe el NIC del contrato prepago', to: 'recharge' }].concat(E.on('pre-expresa') ? [{ icon: 'receipt', title: 'Recarga expreso', sub: 'Recarga el contrato de otra persona', to: 'rechargeExpress' }] : []))}
        <div class="sec-title">Gestionar</div>
        ${c.menu([{ icon: 'search', title: 'Consultar balance', sub: E.on('pre-info') ? 'Energía disponible y en tránsito' : 'Balance disponible del contrato', to: 'balance' }, { icon: 'history', title: 'Historial de recargas', sub: E.on('pre-aprobacion') ? 'Fecha, código de aprobación y estado' : 'Fecha, monto, estado y número de orden', to: 'rechargeHistory' }])}
      </div>`;
    }
  };

  const amountPicker = (p, a, aIn) => `<div class="sec-title" style="font-size:18px">Monto a recargar</div>
    <div class="m-amts">${[200, 500, 1000, 2000].map(v => `<button class="${!p.custom && p.amt === v ? 'on' : ''}" data-a="${a}" data-v="${v}">${E.fmt(v, 0)}</button>`).join('')}</div>
    ${c.input({ id: 'rc-custom-' + a, in: aIn, value: p.custom || '', ph: 'Otro monto (mínimo 100)', pre: 'RD$', mode: 'decimal', cls: p.custom ? (num(p.custom) >= 100 ? 'ok' : 'bad') : '' })}`;
  const animateTotal = (app, view, p) => {
    const el = view.querySelector('[data-total]'); if (!el) return;
    const to = +el.dataset.total, from = p._shown == null ? to : p._shown; p._shown = to;
    if (from === to || app.still) return;
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - k, 3); el.textContent = E.money(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  S.recharge = {
    render(app, p) {
      if (!E.on('pre-guardados') || !prepaid(app).length) return S.recharge.byNic(app, p);
      const list = prepaid(app);
      if (!p.nic) p.nic = (list.find(x => x.balance > 1) || list[0]).nic;
      const ct = E.contract(app, p.nic);
      const amt = p.custom ? num(p.custom) : (p.amt || 0);
      const ready = amt >= 100 && E.payReady(p);
      return `${c.topTitle('Recarga a cuenta')}<div class="m-body has-foot">
        ${c.field({ label: 'Contrato prepago', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'rcContract', lead: c.bolt(ct, true) })}
        ${amountPicker(p, 'rcAmt', 'rcCustom')}
        ${E.payMethod(app, p, { expressLabel: 'Tarjeta expresa', regOnly: !E.on('pre-expresa') })}
      </div>
      <div class="m-foot"><div class="m-total"><span>Total a recargar:</span><b data-total="${amt}">${E.money(amt)}</b></div>
        <button class="m-btn pri" data-a="rcPay" ${ready ? '' : 'disabled'}>Recargar ahora</button></div>`;
    },
    mount(app, view, p) {
      animateTotal(app, view, p);
      /* Desde el acceso rápido: empieza con el selector de contrato abierto */
      if (p.pick && E.on('pre-guardados')) { p.pick = false; if (app.still) S.recharge.actions.rcContract(app); else app.later(() => { if (app.cur.p === p && !app.s.sheet) S.recharge.actions.rcContract(app); }, 380); }
    },
    actions: {
      rcContract(app) { E.pickContract(app, { filter: x => x.type === 'prepago', value: app.cur.p.nic, title: '¿Qué contrato deseas recargar?', sub: 'Elige uno de tus contratos prepago', noAdd: false }, v => app.set({ nic: v })); },
      rcAmt(app, ds) { app.set({ amt: +ds.v, custom: '' }); },
      rcCustom(app, ds, t) { app.set({ custom: t.value.replace(/[^0-9.,]/g, '') }); },
      rcPay(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic), amt = p.custom ? num(p.custom) : p.amt, add = credited(app, amt), cd = E.payCard(app, p);
        app.busy('Enviando recarga…', 1300).then(() => {
          const ap = String(91400000 + Math.floor(Math.random() * 90000));
          const rec = { nic: ct.nic, date: '14 oct 2026', time: '8:47 p.m.', amount: amt, approval: ap, status: 'tr', card: cd.last4 };
          app.data.recharges.unshift(rec);
          ct.transit = Math.round((ct.transit + add) * 100) / 100;
          app.replace('rechargeReceipt', { ap, nic: ct.nic });
          app.later(() => {
            rec.status = 'en'; ct.transit = Math.round((ct.transit - add) * 100) / 100; ct.balance = Math.round((ct.balance + add) * 100) / 100;
            if (ct.balance > 0 && ct.circuit === 'off' && !ct.outage) ct.circuit = 'on';
            if (E.on('av-push')) app.push({ kind: 'recharge', icon: 'zap', title: 'Recarga acreditada', body: `Tu recarga de ${E.money(amt)} a ${ct.alias} fue aplicada a tu medidor.`, nic: ct.nic, onTap: a => a.goTab('inicio', 'contract', { nic: ct.nic, loaded: true }) });
          }, 4200);
        });
      }
    }
  };

  /* Fases 1 y 2: la recarga es por NIC escrito, como hoy. Los contratos prepago guardados llegan en la fase 3. */
  S.recharge.byNic = (app, p) => {
    const amt = p.custom ? num(p.custom) : (p.amt || 0), ready = p.found && amt >= 100 && E.payReady(p);
    return `${c.topTitle('Recargar')}<div class="m-body ${p.found ? 'has-foot' : ''}">
      <p class="t-body">Escribe el NIC del contrato prepago que quieres recargar.</p>
      ${c.secure({ label: 'Contrato (NIC)', value: p.q ? '6100427' : '', ph: 'Ingresa el NIC', a: 'rnQ', fillLabel: 'Usar NIC de prueba' })}
      ${!p.found ? `<button class="m-btn pri" data-a="rnFind" ${p.q ? '' : 'disabled'}>${ic('search')}Validar contrato</button>` : `<div class="m-card stack" style="gap:8px"><div class="row between"><b class="t-h3">Contrato 6100427</b>${c.pill('Prepago activo', 'p-ok')}</div><span class="t-sm">Validamos que esté activo y que tenga medidor y tarifa.</span></div>${amountPicker(p, 'rcAmt', 'rcCustom')}${E.payMethod(app, p, { regOnly: !E.on('pre-expresa') })}`}
    </div>${p.found ? `<div class="m-foot"><div class="m-total"><span>Total a recargar:</span><b data-total="${amt}">${E.money(amt)}</b></div><button class="m-btn pri" data-a="rcPay" ${ready ? '' : 'disabled'}>Recargar ahora</button></div>` : ''}`;
  };
  Object.assign(S.recharge.actions, {
    rnQ(app) { app.set({ q: true }); },
    rnFind(app) { app.busy('Validando contrato…', 700).then(() => app.set({ found: true, nic: '6100427', amt: 500 })); }
  });

  S.rechargeReceipt = {
    noTabs: true,
    render(app, p) {
      const r = app.data.recharges.find(x => x.approval === p.ap) || app.data.recharges[0];
      const ct = E.contract(app, r.nic), st = ST[r.status];
      return `${c.topTitle('Recarga', { back: false })}<div class="m-body has-foot m-done">
        <span class="m-donecheck">${ic('check')}</span><div class="m-doneh">Recarga enviada</div>
        <p class="t-body">${r.status === 'tr' ? (E.on('av-push') ? 'La recarga está en tránsito hacia tu medidor. Te avisaremos cuando se acredite.' : 'La recarga está en tránsito hacia tu medidor. Puede tardar unos minutos en acreditarse.') : 'La recarga ya fue acreditada en tu medidor.'}</p>
        <div class="m-card stack" style="width:100%;text-align:left;gap:14px"><div class="row between"><b class="t-h3">Datos de la recarga</b>${c.pill(st[0], st[1])}</div>
          ${c.kv([[E.on('pre-aprobacion') ? 'Código de aprobación' : 'Número de orden', `<span class="num">${E.on('pre-aprobacion') ? r.approval : 'HX-' + r.approval.slice(-6)}</span>`, 1], ['Contrato', `${ct ? esc(ct.alias) + ' - ' : ''}${r.nic}`, 1], ['Monto', E.money(r.amount)], ['Tarjeta', '•••• ' + r.card], ['Fecha', `${r.date} · ${r.time}`, 1]])}</div></div>
        <div class="m-foot flat"><button class="m-btn sec" data-a="go" data-to="rechargeHistory" data-p="${E.j({ nic: r.nic })}">Ver historial</button><button class="m-btn pri" data-a="rrDone">Listo</button></div>`;
    },
    actions: { rrDone(app) { app.goTab('recargas'); } }
  };

  const OTHER = { nic: '6100963', alias: 'Contrato de tercero', holder: 'L*** G*** P***', balance: 4.12, transit: 0, usage: [150, 160, 170, 165, 158, 162, 171, 168, 175, 180, 172, 169], address: 'C/ PADRE BILLINI, ZONA COLONIAL', circuit: 'on', circuitCode: ['MVIE101', '50002'] };
  S.rechargeExpress = {
    render(app, p) {
      const amt = p.custom ? num(p.custom) : (p.amt || 0);
      return `${c.topTitle('Recarga expreso')}<div class="m-body ${p.found ? 'has-foot' : ''}">
        <p class="t-body">Recarga el contrato prepago de un familiar o de tu negocio sin guardarlo en tu cuenta.</p>
        ${c.secure({ label: 'Contrato (NIC)', value: p.q ? OTHER.nic : '', ph: 'Ingresa el NIC', a: 'reQ', fillLabel: 'Usar NIC de prueba' })}
        ${!p.found ? `<button class="m-btn pri" data-a="reSearch" ${p.q ? '' : 'disabled'}>${ic('search')}Consultar contrato</button>` : `
          <div class="m-card stack"><div class="row between"><b class="t-h3">Contrato ${OTHER.nic}</b>${c.pill('Prepago', 'p-navy')}</div>
          ${c.kv([['Titular', OTHER.holder], ['Dirección', OTHER.address, 1]])}
          <span class="t-xs">Por privacidad, solo mostramos parte del nombre del titular.</span></div>
          ${amountPicker(p, 'reAmt', 'reCustom')}
          ${E.payMethod(app, p, { expressOnly: true })}
          ${E.on('pre-guardados') ? `<button class="row" data-a="reSave" style="gap:12px"><span class="m-check ${p.save ? 'on' : ''}">${p.save ? ic('check') : ''}</span><span class="t-body" style="color:var(--a-t1)">Guardar este contrato para la próxima vez</span></button>` : ''}`}
      </div>${p.found ? `<div class="m-foot"><div class="m-total"><span>Total a recargar:</span><b data-total="${amt}">${E.money(amt)}</b></div><button class="m-btn pri" data-a="rePay" ${amt >= 100 && E.payReady(p) ? '' : 'disabled'}>Recargar ahora</button></div>` : ''}`;
    },
    mount: animateTotal,
    actions: {
      reQ(app) { app.set({ q: true }); },
      reSearch(app) { app.busy('Consultando contrato…', 800).then(() => app.set({ found: true, amt: 500 })); },
      reAmt(app, ds) { app.set({ amt: +ds.v, custom: '' }); },
      reCustom(app, ds, t) { app.set({ custom: t.value.replace(/[^0-9.,]/g, '') }); },
      reSave(app) { app.set({ save: !app.cur.p.save }); },
      rePay(app) {
        const p = app.cur.p, amt = p.custom ? num(p.custom) : p.amt, cd = E.payCard(app, p);
        app.busy('Enviando recarga…', 1200).then(() => {
          const ap = String(91500000 + Math.floor(Math.random() * 90000));
          if (p.save && !E.contract(app, OTHER.nic)) app.data.contracts.push(Object.assign(E.clone(OTHER), { type: 'prepago', alias: 'Recarga de familiar', estimated: '14 de octubre' }));
          app.data.recharges.unshift({ nic: OTHER.nic, date: '14 oct 2026', time: '8:50 p.m.', amount: amt, approval: ap, status: 'tr', card: cd.last4 });
          app.replace('rechargeReceipt', { ap });
        });
      }
    }
  };

  /* Una consulta a la vez: el cliente elige el contrato y se consulta solo ese balance. */
  S.balance = {
    render(app, p) {
      const saved = E.on('pre-guardados') && prepaid(app).length > 0;
      if (!saved && !p.found) return `${c.topTitle('Consultar balance')}<div class="m-body"><p class="t-body">Escribe el NIC del contrato prepago. Consultamos un contrato a la vez.</p>${c.secure({ label: 'Contrato (NIC)', value: p.q ? '6100427' : '', ph: 'Ingresa el NIC', a: 'bnQ', fillLabel: 'Usar NIC de prueba' })}<button class="m-btn pri" data-a="bnFind" ${p.q ? '' : 'disabled'}>${ic('search')}Consultar balance</button></div>`;
      const list = prepaid(app);
      if (!p.nic) p.nic = list[0].nic;
      const ct = E.contract(app, p.nic);
      const body = !p.loaded && !app.still
        ? `<div class="sk" style="height:190px;border-radius:16px"></div>`
        : `<div class="m-card stack" style="gap:8px"><div class="row between"><span class="t-body">Balance estimado</span>${ct.balance < 1 ? c.pill('Agotado', 'p-bad') : ct.balance < 15 ? c.pill('Bajo', 'p-warn') : c.pill('Disponible', 'p-ok')}</div>
          <span class="m-amount ${ct.balance < 1 ? 'c-bad' : 'c-brand'}">${E.fmt(ct.balance)}<small>kWh</small></span>
          <span class="t-sm">Estimado el ${esc(ct.estimated)}</span>
          <span class="row t-sm" style="gap:6px">${ic('clock')}${E.fmt(ct.transit)} kWh en tránsito</span>
          <div class="m-pair" style="margin-top:6px"><button class="m-btn pri sm" data-a="go" data-to="recharge" data-p="${E.j({ nic: ct.nic })}">Recargar</button><button class="m-btn sec sm" data-a="go" data-to="rechargeHistory" data-p="${E.j({ nic: ct.nic })}">Historial</button></div></div>
          ${E.on('pre-info') ? c.circuit(ct) : ''}`;
      return `${c.topTitle('Consultar balance')}<div class="m-body">
        ${saved ? c.field({ label: 'Contrato prepago', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'bContract', lead: c.bolt(ct, true) }) : `<div class="m-row">${ic('gauge', 'c-t2')}<span class="col"><b class="num">NIC ${ct.nic}</b><small>Contrato prepago</small></span><button class="c-brand" style="font-weight:600" data-a="bnOther">Otro</button></div>`}
        ${body}
        ${saved ? `<button class="m-btn ter" data-a="go" data-to="rechargeExpress">${ic('search')}Consultar otro contrato</button>` : ''}</div>`;
    },
    mount(app, view, p) { if (!p.loaded && !app.still && !p._ld) { p._ld = true; app.later(() => { if (app.cur.p === p) app.set({ loaded: true }); }, 600); } },
    actions: { bnQ(app) { app.set({ q: true }); }, bnFind(app) { app.busy('Consultando…', 600).then(() => app.set({ found: true, nic: '6100427', loaded: false, _ld: false })); }, bnOther(app) { app.set({ found: false, q: false }); },
      bContract(app) { E.pickContract(app, { filter: x => x.type === 'prepago', value: app.cur.p.nic, title: 'Contrato prepago', noAdd: true }, v => app.set({ nic: v, loaded: false, _ld: false })); } }
  };

  S.rechargeHistory = {
    render(app, p) {
      const saved = E.on('pre-guardados') && prepaid(app).length > 0;
      if (!saved && !p.nic) return `${c.topTitle('Historial de recargas')}<div class="m-body"><p class="t-body">Escribe el NIC del contrato prepago para ver sus recargas.</p>${c.secure({ label: 'Contrato (NIC)', value: p.q ? '6100427' : '', ph: 'Ingresa el NIC', a: 'hnQ', fillLabel: 'Usar NIC de prueba' })}<button class="m-btn pri" data-a="hnFind" ${p.q ? '' : 'disabled'}>${ic('search')}Buscar recargas</button></div>`;
      const rg = p.range || { s: 20260701, e: 20260914 };
      const list = app.data.recharges.filter(r => (!p.nic || p.nic === 'all' || r.nic === p.nic) && E.dkey(r.date) >= rg.s && E.dkey(r.date) <= rg.e);
      return `${c.topTitle('Historial de recargas')}<div class="m-body">
        ${saved ? E.contractField(app, p, 'hContract') : `<div class="m-row">${ic('zap', 'c-t2')}<span class="col"><b class="num">NIC ${p.nic}</b><small>Contrato prepago</small></span><button class="c-brand" style="font-weight:600" data-a="hnOther">Otro</button></div>`}
        ${c.field({ label: 'Período', value: E.rangeLabel(rg), a: 'hRange', icon: 'calendar' })}
        <div class="row" style="gap:6px;flex-wrap:wrap">${Object.values(ST).map(s => c.pill(s[0], s[1])).join('')}</div>
        ${list.map(r => { const s = ST[r.status], ct = E.contract(app, r.nic); return `<button class="m-hist" data-a="hDetail" data-ap="${r.approval}" data-nic="${r.nic}" data-date="${r.date}">
          <span class="hi" style="background:${r.status === 'ca' ? 'var(--a-bad-soft)' : r.status === 'tr' ? 'var(--a-warn-soft)' : 'var(--a-ok-soft)'};color:${r.status === 'ca' ? 'var(--a-bad)' : r.status === 'tr' ? 'var(--a-warn)' : 'var(--a-ok)'}">${ic(r.status === 'ca' ? 'x' : 'zap')}</span>
          <span class="col"><b>${E.money(r.amount)}</b><small>${ct ? esc(ct.alias) : r.nic} · ${r.date}</small><small class="num">${E.on('pre-aprobacion') ? 'Aprobación ' + r.approval : 'Orden HX-' + r.approval.slice(-6)}</small></span>
          <span class="amt">${c.pill(s[0], s[1])}</span></button>`; }).join('') || c.empty('history', 'Sin recargas en este período')}
      </div>`;
    },
    actions: {
      hnQ(app) { app.set({ q: true }); },
      hnFind(app) { app.busy('Buscando…', 600).then(() => app.set({ nic: '6100427' })); },
      hnOther(app) { app.set({ nic: null, q: false }); },
      hContract(app) { E.pickContractOrAll(app, x => x.type === 'prepago', v => app.set({ nic: v })); },
      hRange(app) { const r = app.cur.p.range || { s: 20260701, e: 20260914 }; app.sheet('range', { y: 2026, m: 9, s: r.s, e: r.e }, v => app.set({ range: v })); },
      hDetail(app, ds) {
        const r = app.data.recharges.find(x => x.approval === ds.ap && x.nic === ds.nic && x.date === ds.date) || app.data.recharges[0];
        const s = ST[r.status], ct = E.contract(app, r.nic);
        app.sheet('info', {
          title: 'Detalle de recarga', sub: `${r.date} · ${r.time}`,
          html: `<div class="row between"><span class="m-amount" style="font-size:28px">${E.money(r.amount)}</span>${c.pill(s[0], s[1])}</div>
            ${c.kv([[E.on('pre-aprobacion') ? 'Código de aprobación' : 'Número de orden', `<span class="num">${E.on('pre-aprobacion') ? r.approval : 'HX-' + r.approval.slice(-6)}</span>`], ['Tarjeta', '•••• ' + r.card], ['Contrato', `${ct ? esc(ct.alias) + ' - ' : ''}${r.nic}`, 1]])}
            ${r.reason && E.on('pre-aprobacion') ? c.banner({ kind: 'bad', icon: 'alert-circle', title: 'Motivo de cancelación', body: esc(r.reason) }) : ''}`,
          foot: `<button class="m-btn sec" data-a="closeSheet">Cerrar</button>`
        });
      }
    }
  };
})();
