/* Recargas, en tres pantallas como en la app: Recargar, Consultar balance e Historial de recargas.
   Fase 1: cada una parte del NIC escrito (como hoy); la web recuerda en la sesión el último NIC para no escribirlo tres veces.
   Fase 3: se elige entre los contratos prepago guardados.
   Por decisión de la empresa no hay simulador ni se muestra la energía de cada recarga. */
(function () {
  'use strict';
  const { c, ic, esc } = W;
  const D = () => W.data;
  const pre = () => D().contracts.filter(x => x.type === 'prepago');
  const ST = { en: ['Enviada', 'p-ok', 'check'], tr: ['En tránsito', 'p-warn', 'clock'], ca: ['Cancelada', 'p-bad', 'x'] };
  /* NIC de prueba que responde como contrato prepago en el prototipo */
  const TEST_NIC = '6100427';
  const lookup = nic => W.contract(nic) || window.EDS_DATA.contracts.find(x => x.nic === nic) || window.EDS_DATA.contracts.find(x => x.nic === TEST_NIC);

  /* Bloque "¿Qué contrato?" compartido por las tres pantallas. Devuelve el NIC válido (o null) y el HTML. */
  function nicBlock(p, q) {
    const saved = W.on('pre-guardados') && pre().length;
    if (!saved) { p.other = true; if (p.otherNic == null) p.otherNic = q.nic && /^\d{7}$/.test(q.nic) ? q.nic : (W.s.rcNic || ''); }
    if (saved && !p.nic && !p.other) p.nic = (W.contract(q.nic) && W.contract(q.nic).type === 'prepago' ? q.nic : null) || (W.contract(W.s.rcNic) && W.contract(W.s.rcNic).type === 'prepago' ? W.s.rcNic : null) || (pre().find(x => x.balance < 15) || pre()[0]).nic;
    const typed = p.other ? (p.otherNic || '') : '', valid = p.other ? typed.length === 7 : true;
    const nic = p.other ? (valid ? typed : null) : p.nic, ct = nic && W.contract(nic);
    if (nic) W.s.rcNic = nic;
    const html = `<div class="card stack"><h2 class="w-h2">¿Qué contrato?</h2>
      ${p.other ? `${c.input({ id: 'rc-nic', k: 'otherNic', label: 'Contrato prepago (NIC)', value: typed, ph: '0000000', mode: 'numeric', r: true, state: valid ? 'ok' : '', hint: valid ? `${ic('check-circle', 'sm')}${!W.on('pre-info') ? 'Contrato prepago activo, con medidor y tarifa' : 'Contrato prepago activo · titular L*** G*** P***'}` : 'Validamos que sea prepago, que esté activo y que tenga medidor.', hintKind: valid ? 'ok' : '' })}<div class="row wrap">${!valid ? `<button class="btn ter sm" data-a="rcTest">${ic('wand', 'sm')}Usar NIC de prueba</button>` : ''}${saved ? `<button class="btn ter sm" data-a="rcMine">${ic('chevron-left', 'sm')}Elegir uno de mis contratos</button>` : ''}</div>`
        : `${c.field({ label: 'Contrato prepago', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'rcPick', lead: c.bolt(ct, true) })}<button class="btn ter sm" data-a="rcOther" style="align-self:flex-start">${ic('plus', 'sm')}Otro NIC</button>`}
    </div>`;
    return { nic, ct, saved, html };
  }
  /* Balance: una consulta solo cuando el cliente la pide (Recharge/GetBalance/{nic}). */
  function balanceCard(p, nic) {
    const b = (p.bal || {})[nic], x = lookup(nic);
    if (!b) return `<div class="card row wrap between" style="gap:12px"><span class="row" style="gap:12px">${ic('gauge')}<span class="col"><b>Balance del contrato</b><span class="t-sm">Consultamos un contrato a la vez para que la respuesta sea rápida</span></span></span>${c.btn('Consultar balance', { a: 'rcBal', kind: 'sec', icon: 'gauge' })}</div>`;
    if (b === 'load') return '<div class="sk" style="height:150px"></div>';
    return `<div class="card stack"><div class="row between"><span class="t-sm">Balance estimado</span>${x.balance < 1 ? c.pill('Agotado', 'p-bad') : x.balance < 15 ? c.pill('Bajo', 'p-warn') : c.pill('Disponible', 'p-ok')}</div>
      <div class="bal ${x.balance < 1 ? 'c-bad' : ''}">${W.fmt(x.balance)} <small>kWh</small></div>
      <span class="t-sm">Estimado el ${x.estimated} · ${W.fmt(x.transit)} kWh en tránsito. Es una cifra estimada con la última lectura del medidor.</span>${W.on('pre-info') ? c.circuit(x) : ''}
      <div class="row wrap">${c.btn('Recargar', { go: 'recargas', q: { nic }, icon: 'zap', sm: true })}${c.btn('Ver historial', { go: 'recargas/historial', q: { nic }, kind: 'sec', sm: true })}</div></div>`;
  }
  const histTable = nic => {
    const hist = D().recharges.filter(r => r.nic === nic), ap = W.on('pre-aprobacion');
    return `<div class="card pad0"><table class="tbl resp"><thead><tr><th>Fecha</th><th>${ap ? 'Aprobación' : 'Orden'}</th><th>Tarjeta</th><th>Estado</th><th class="r">Monto</th><th></th></tr></thead><tbody>${hist.map(r => { const s = ST[r.status], i = D().recharges.indexOf(r); return `<tr><td data-l="Fecha">${r.date}<br><span class="t-xs">${r.time}</span></td><td data-l="${ap ? 'Aprobación' : 'Orden'}" class="num">${ap ? r.approval : 'HX-' + r.approval.slice(-6)}</td><td data-l="Tarjeta">•••• ${r.card}</td><td data-l="Estado">${c.pill(s[0], s[1], s[2])}</td><td data-l="Monto" class="r amt">${W.money(r.amount)}</td><td class="r">${r.status === 'tr' ? `<button class="btn ter sm" data-a="rhResend" data-i="${i}">${ic('refresh', 'sm')}Reenviar</button>` : r.reason && ap ? `<button class="btn ter sm" data-a="rhWhy" data-i="${i}">Motivo</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="6">${c.empty('history', 'Este contrato no tiene recargas')}</td></tr>`}</tbody></table></div>`;
  };

  /* ---------- Recargar ---------- */
  W.route('recargas', {
    sec: 'recargas', title: 'Recargar',
    render(p, q) {
      const k = nicBlock(p, q), nic = k.nic;
      const amt = p.custom ? W.num(p.custom) : (p.amt || 500); p.amt = p.custom ? p.amt : amt;
      const ok = amt >= 100 && W.payReady(p) && !!nic;
      return c.ph('Recargar', k.saved ? 'Elige el contrato prepago, el monto y la tarjeta.' : 'Escribe el NIC del contrato prepago, elige el monto y paga con tu tarjeta.') + `
        <div class="split"><div class="stack">${k.html}
          <div class="card stack"><h2 class="w-h2">Monto</h2><div class="chips">${[200, 500, 1000, 2000].map(v => `<button class="chip ${!p.custom && p.amt === v ? 'on' : ''}" data-a="rcAmt" data-v="${v}">RD$ ${W.fmt(v, 0)}</button>`).join('')}</div>
            ${c.input({ id: 'rc-custom', k: 'custom', label: 'Otro monto', value: p.custom || '', ph: 'Mínimo RD$ 100', pre: 'RD$', mode: 'decimal', r: true, state: p.custom ? (W.num(p.custom) >= 100 ? 'ok' : 'bad') : '', hint: p.custom && W.num(p.custom) < 100 ? 'El monto mínimo es RD$ 100.00' : '', hintKind: 'bad' })}</div>
          ${nic ? `<div class="row wrap">${c.btn('Consultar el balance de este contrato', { go: 'recargas/balance', q: { nic }, kind: 'ter', sm: true, icon: 'gauge' })}${c.btn('Ver sus recargas', { go: 'recargas/historial', q: { nic }, kind: 'ter', sm: true, icon: 'history' })}</div>` : ''}
        </div>
        <div class="card sticky sum"><h2 class="w-h2">Resumen</h2>
          <div class="line"><span>Contrato</span><b>${k.ct && k.saved ? esc(k.ct.alias) : nic ? 'NIC ' + nic : '—'}</b></div>
          <div class="total"><span>Total a recargar</span><b>${W.money(amt)}</b></div>
          ${W.payMethod(p, { regOnly: !W.on('pre-expresa') })}
          ${c.btn('Recargar ahora', { a: 'rcGo', block: true, icon: 'zap', disabled: !ok })}
          <span class="t-xs" style="text-align:center">La recarga suele acreditarse en minutos.${W.on('av-push') ? ' Te avisamos cuando llegue al medidor.' : ''}</span></div></div>`;
    },
    mount(root, p, q) { if (q.pick && W.on('pre-guardados') && !p._picked) { p._picked = true; setTimeout(() => W.actions.rcPick(), 250); } }
  });

  /* ---------- Consultar balance ---------- */
  W.route('recargas/balance', {
    sec: 'recargas', title: 'Consultar balance',
    render(p, q) {
      const k = nicBlock(p, q);
      return c.ph('Consultar balance', 'El balance estimado del medidor de un contrato prepago.') + `<div class="narrow stack">${k.html}${k.nic ? balanceCard(p, k.nic) : ''}</div>`;
    }
  });

  /* ---------- Historial de recargas ---------- */
  W.route('recargas/historial', {
    sec: 'recargas', title: 'Historial de recargas',
    render(p, q) {
      const k = nicBlock(p, q);
      return c.ph('Historial de recargas', 'Fecha, estado y monto de cada recarga. Las que siguen en tránsito se pueden reenviar al medidor.', k.nic ? c.btn('Excel', { a: 'export', kind: 'sec', icon: 'download', ds: 'data-v="Excel"' }) : '') + `<div class="narrow">${k.html}</div>
        ${k.nic ? `<div class="w-sec"><div class="sec-h"><h2 class="w-h2">Recargas de ${k.ct ? esc(k.ct.alias) : 'NIC ' + k.nic}</h2><div class="row wrap">${Object.values(ST).map(s => c.pill(s[0], s[1], s[2])).join('')}</div></div>${histTable(k.nic)}</div>` : ''}`;
    }
  });

  Object.assign(W.actions, {
    rcPick() { W.pickContract({ filter: x => x.type === 'prepago', value: W.p.nic, title: '¿Qué contrato?', sub: 'Tus contratos prepago' }, v => W.set({ nic: v, other: false })); },
    rcOther() { W.set({ other: true, nic: null, otherNic: '' }); },
    rcMine() { W.set({ other: false, nic: pre()[0].nic }); },
    rcTest() { W.set({ otherNic: TEST_NIC }); },
    rcAmt(ds) { W.set({ amt: +ds.v, custom: '' }); },
    rcBal() { const p = W.p, nic = p.other ? p.otherNic : p.nic; p.bal = p.bal || {}; p.bal[nic] = 'load'; W.render(); setTimeout(() => { if (W.p === p) { p.bal[nic] = 'ok'; W.render(); } }, 650); },
    rcGo() {
      const p = W.p, nic = p.other ? p.otherNic : p.nic, ct = W.contract(nic), amt = p.custom ? W.num(p.custom) : p.amt, cd = D().cards.find(x => x.id === p.card);
      W.busy('Enviando recarga…', 1200).then(() => {
        const rec = { nic, date: '14 oct 2026', time: '8:47 p. m.', amount: amt, approval: String(91400000 + Math.floor(Math.random() * 90000)), status: 'tr', card: cd.last4 };
        D().recharges.unshift(rec); W.lastRecharge = rec;
        W.go('recargas/recibo');
        setTimeout(() => { rec.status = 'en'; if (ct) ct.balance = +(ct.balance + amt / 10.86).toFixed(2); W.pushDemo('recharge'); }, 4200);
      });
    },
    rhResend() { W.busy('Reenviando al medidor…', 900).then(() => W.toast('Recarga reenviada', 'refresh')); },
    rhWhy(ds) { const r = D().recharges[+ds.i]; W.sheet({ title: 'Recarga cancelada', sub: `${r.date} · ${r.time}`, body: c.banner({ kind: 'bad', icon: 'alert-circle', title: 'Motivo', body: esc(r.reason) }) + '<p class="t-body" style="margin-top:14px">No se realizó ningún cobro. Puedes intentarlo con otra tarjeta.</p>', foot: `<button class="btn pri" data-a="go" data-to="recargas">Intentar de nuevo</button>` }); }
  });

  W.route('recargas/recibo', {
    sec: 'recargas', nav: 'recargas', title: 'Recarga enviada', back: 'recargas',
    render() {
      const r = W.lastRecharge; if (!r) return c.empty('zap', 'No hay una recarga reciente');
      const ct = W.contract(r.nic), st = ST[r.status];
      return `<div class="card receipt"><div class="donecheck">${ic('check')}</div><h1 class="w-h2" style="font-size:26px">Recarga enviada</h1><p class="t-body">${r.status === 'tr' ? (W.on('av-push') ? 'Está en tránsito hacia tu medidor. Te avisaremos cuando se acredite.' : 'Está en tránsito hacia tu medidor. Puede tardar unos minutos en acreditarse.') : 'Ya fue acreditada en tu medidor.'}</p>
        <div style="text-align:left;margin:22px 0">${c.kv([['Estado', c.pill(st[0], st[1], st[2])], [!W.on('pre-aprobacion') ? 'Número de orden' : 'Código de aprobación', `<span class="num">${!W.on('pre-aprobacion') ? 'HX-' + r.approval.slice(-6) : r.approval}</span>`], ['Contrato', `${ct ? esc(ct.alias) + ' - ' : ''}${r.nic}`], ['Monto', W.money(r.amount)], ['Tarjeta', '•••• ' + r.card], ['Fecha', `${r.date} · ${r.time}`]])}</div>
        <div class="row wrap" style="justify-content:center">${c.btn('Ver recargas del contrato', { go: 'recargas/historial', q: { nic: r.nic }, kind: 'sec' })}${c.btn('Listo', { go: 'inicio' })}</div></div>`;
    }
  });
  W.tours.recharge = () => { W.s.logged = true; W.go('recargas'); };
})();
