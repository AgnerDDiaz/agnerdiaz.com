/* Servicios, una pantalla por trámite como en la app: reportar avería (con aviso de avería ya reportada), reclamación,
   nuevo contrato, Mis solicitudes (seguimiento de todo lo pedido, filtrable por contrato) y consumo / teleconsumo. */
(function () {
  'use strict';
  const { c, ic, esc } = W;
  const D = () => W.data;
  const done = (o) => { W.lastDone = o; W.go('servicios/listo'); };
  /* Hoy la lista de averías solo trae número, tipo y causa: el estado y la fecha llegan con la línea de tiempo (fase 4). */
  const hasState = kind => kind !== 'averias' || W.on('av-linea');

  /* ---------- Avería ---------- */
  W.route('servicios/averia', {
    sec: 'servicios', title: 'Reportar avería',
    render(p, q) {
      if (p.nic === undefined) p.nic = q.nic && W.contract(q.nic) ? q.nic : W.single() ? W.data.contracts[0].nic : (q.nic || '');
      const ct = p.nic && W.contract(p.nic);
      const subs = p.motive ? D().catalogs.averia[p.motive] : [];
      const dup = ct && ct.outage && W.on('av-sector') && p.motive === 'Falta de energía' && !p.dupGo;
      const ready = ct && p.motive && p.sub && !dup;
      const recent = D().requests.averias.filter(a => !ct || a.nic === ct.nic);
      return c.ph('Reportar avería', W.on('av-sector') ? 'Cuéntanos qué pasa. Si ya hay una avería en tu sector te lo decimos antes, para que no tengas que reportarla otra vez.' : 'Cuéntanos qué pasa y te damos un número para darle seguimiento.') + `
        <div class="split"><div class="card stack">
          ${c.field({ label: 'Contrato afectado', value: ct ? `${esc(ct.alias)} - ${ct.nic}` : '', ph: 'Selecciona el contrato', a: 'avCt', lead: ct ? c.bolt(ct, true) : ic('file-text', 'sm c-t2'), hint: ct && W.on('av-sector') ? `Circuito ${ct.circuitCode[0]} · ${W.circ(ct)[0]}` : '' })}
          <div class="field"><span class="lbl">Motivo</span><div class="grid g2">${[['Falta de energía', 'zap-off', 'No hay luz en la casa o en el sector'], ['Riesgo de vida', 'siren', 'Cables caídos, fuego o postes dañados']].map(m => `<button class="opt ${p.motive === m[0] ? 'on' : ''}" data-a="avMot" data-v="${m[0]}"><span class="bolt sm ${m[0] === 'Riesgo de vida' ? '' : 'off'}" style="${m[0] === 'Riesgo de vida' ? 'background:var(--a-bad-soft);color:var(--a-bad)' : ''}">${ic(m[1])}</span><span class="col"><b>${m[0]}</b><small>${m[2]}</small></span></button>`).join('')}</div></div>
          ${dup ? c.banner({ kind: 'bad', icon: 'users', title: 'Ya hay una avería reportada en tu sector', body: 'Reporte AV-204318 · brigada asignada · restablecimiento estimado en 2 horas. No necesitas reportarla otra vez.', acts: '' }) + `<div class="row wrap">${W.on('av-foto') ? c.btn('Avisarme cuando se resuelva', { a: 'avNotify', icon: 'bell', kind: 'sec' }) : ''}<button class="btn ter" data-a="avAnyway">Reportar otra avería</button></div>` : `
          ${c.field({ label: 'Submotivo', value: esc(p.sub || ''), ph: p.motive ? 'Selecciona el submotivo' : 'Primero elige un motivo', a: 'avSub', disabled: !p.motive })}
          ${p.motive === 'Riesgo de vida' ? c.banner({ kind: 'warn', icon: 'alert-triangle', title: 'Mantente alejado del área', body: 'No toques cables ni postes. Si hay peligro inmediato llama también al 809-683-9393 (24/7).' }) : ''}
          <div class="fgrid">${c.input({ id: 'av-tel', k: 'tel', label: 'Teléfono de contacto', value: p.tel == null ? D().user.phone : p.tel, mode: 'tel', ac: 'tel' })}${!W.on('av-foto') ? '' : `<div class="field"><span class="lbl">Foto (opcional)</span><button class="drop ${p.photo ? 'ok' : ''}" data-a="avPhoto">${ic(p.photo ? 'check-circle' : 'camera')}${p.photo ? 'foto_averia.jpg · 1.4 MB' : 'Adjuntar foto'}</button></div>`}</div>
          ${c.area({ id: 'av-note', k: 'note', label: 'Comentario (opcional)', value: p.note, ph: 'Describe lo que ves o una referencia para ubicar el lugar' })}
          <div class="row" style="justify-content:flex-end">${c.btn('Enviar reporte', { a: 'avSend', disabled: !ready, icon: 'send' })}</div>`}
        </div>
        <div class="stack sticky"><div class="card"><div class="card-h"><h2 class="w-h2">Reportes recientes</h2></div>${recent.map(a => `<div class="av"><span class="ai" style="background:var(--a-bad-soft);color:var(--a-bad)">${ic('zap-off', 'sm')}</span><span class="col grow"><b>${a.id} · ${esc(a.sub)}</b><p>${esc(a.alias)} · ${hasState('averias') ? a.date : a.nic}</p></span>${hasState('averias') ? c.pill(a.status, a.status === 'Resuelta' ? 'p-ok' : 'p-warn') : ''}</div>`).join('') || c.empty('inbox', 'Sin reportes')}</div>
          ${c.banner({ kind: 'brand', icon: 'phone', title: 'Emergencias 24/7: 809-683-9393', body: 'Para riesgo de vida llama además de reportar.' })}</div></div>`;
    }
  });
  Object.assign(W.actions, {
    avCt() { W.pickContract({ value: W.p.nic, title: 'Contrato afectado' }, v => W.set({ nic: v, dupGo: false })); },
    avMot(ds) { W.set({ motive: ds.v, sub: null, dupGo: false }); },
    avSub() { const p = W.p; W.pick({ title: 'Submotivo', sub: p.motive, value: p.sub, search: true, searchPh: 'Escribe, por ejemplo, "transf"', items: D().catalogs.averia[p.motive].map(v => ({ v, icon: p.motive === 'Riesgo de vida' ? 'siren' : 'zap-off' })) }, v => W.set({ sub: v })); },
    avAnyway() { W.set({ dupGo: true }); },
    avNotify() { W.toast('Te avisaremos cuando se resuelva', 'bell'); },
    avPhoto() { W.set({ photo: !W.p.photo }); },
    avSend() { const p = W.p, ct = W.contract(p.nic); W.busy('Enviando reporte…', 1000).then(() => { const id = 'AV-2045' + (10 + Math.floor(Math.random() * 89)); D().requests.averias.unshift({ id, nic: ct.nic, alias: ct.alias, motive: p.motive, sub: p.sub, date: '14 oct 2026 · 8:52 p. m.', status: 'Recibida', step: 1 }); done({ id, title: 'Avería reportada', text: hasState('averias') ? 'Una brigada revisará tu caso. Puedes ver cada cambio de estado en Mis solicitudes.' : 'Una brigada revisará tu caso. Puedes consultarlo en Mis solicitudes con este número.', kind: 'averias' }); }); }
  });
  W.tours.averiaDup = () => { W.s.logged = true; W.go('servicios/averia', { nic: W.single() ? W.data.contracts[0].nic : '6100318' }); setTimeout(() => W.set({ motive: 'Falta de energía' }), 60); };

  W.route('servicios/listo', {
    sec: 'servicios', nav: 'servicios/solicitudes', title: 'Solicitud registrada', back: 'servicios/solicitudes',
    render() { const o = W.lastDone || { id: '—', title: 'Listo', text: '' }; return `<div class="card receipt"><div class="donecheck">${ic('check')}</div><h1 class="w-h2" style="font-size:26px">${o.title}</h1><p class="t-body">${o.text}</p><div class="opt" style="margin:20px auto;max-width:340px;cursor:default">${ic('clipboard-list')}<span class="col grow" style="text-align:left"><b class="num">${o.id}</b><small>Número de seguimiento</small></span>${hasState(o.kind || 'averias') ? c.pill('Recibida', 'p-navy') : ''}</div><div class="row wrap" style="justify-content:center">${c.btn('Ver mis solicitudes', { go: 'servicios/solicitudes', q: { t: o.kind || 'averias' }, kind: 'sec' })}${c.btn('Ir al inicio', { go: 'inicio' })}</div></div>`; }
  });

  /* ---------- Reclamación ---------- */
  const A = window.Alertas;
  W.route('servicios/reclamo', {
    sec: 'servicios', title: 'Reclamación',
    render(p, q) {
      const caso = A.caso(D(), q.caso, W.on);
      if (!p.step && caso) Object.assign(p, { step: 2, nic: caso.nic, type: A.tipo });
      if (p.type === A.tipo && !A.habilitada(W.on)) Object.assign(p, { step: 1, type: '' });
      p.step = p.step || 1;
      const ct = W.contract(p.nic || q.nic) || W.contract(W.single() ? W.data.contracts[0].nic : '6100245') || W.data.contracts[0];
      const inspeccion = p.type === A.tipo;
      p.nic = ct.nic;
      let body = '';
      if (p.step === 1) body = `<div class="stack">${c.field({ label: 'Contrato', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'rcCt', lead: c.bolt(ct, true) })}<div class="field"><span class="lbl">Tipo de reclamación</span><div class="stack8">${D().catalogs.reclamos.filter(r => r.v !== A.tipo || (A.habilitada(W.on) && ct.type === 'pospago')).map(r => `<button class="opt ${p.type === r.v ? 'on' : ''}" data-a="rcType" data-v="${esc(r.v)}"><span class="radio ${p.type === r.v ? 'on' : ''}"></span><span class="col"><b>${esc(r.v)}</b><small>${esc(r.sub)}</small></span></button>`).join('')}</div></div><div class="row" style="justify-content:flex-end">${c.btn('Continuar', { a: 'rcNext', disabled: !p.type })}</div></div>`;
      if (inspeccion && p.step === 2) {
        const x = D().casos?.[ct.nic], abierta = A.inspeccion(D(), ct.nic);
        body = '<div class="stack">' + c.kv([['Contrato', esc(A.identidad(ct))], ['Tipo', esc(p.type)]], 'left')
          + (A.visible(x, W.on) ? '<p class="al-resumen">' + esc(A.resumen(x)) + '</p>' : '')
          + '<div class="field"><span class="lbl">Facturas (opcional)</span>' + (ct.invoices || []).map(i =>
            '<button class="opt" data-a="rcInv" data-n="' + esc(i.n) + '">' + c.check(p.inv?.[i.n]) + esc(i.n) + '</button>').join('') + '</div>'
          + c.area({ id: 'rc-desc', k: 'desc', label: 'Comentario (opcional)', value: p.desc, ph: 'Cuéntanos qué notaste' })
          + '<div class="row wrap between">' + c.btn('Atrás', { a: 'rcBack', kind: 'sec' })
          + c.btn(abierta ? 'Ver mi reclamación' : 'Enviar reclamación', { a: 'rcSend' }) + '</div></div>';
        p.inv ||= {};
      } else if (p.step === 2) { p.inv = p.inv || {}; const invs = (ct.invoices && ct.invoices.length ? ct.invoices : [{ n: '61002450136', amount: 4120.10, dueShort: '24 sep', kind: 'Consumo' }]); body = `<div class="stack">${c.banner({ icon: 'info', title: 'Validamos tu contrato antes de continuar', body: 'Revisamos que no tenga otra reclamación abierta del mismo tipo y que las facturas estén dentro del plazo.' })}<div class="field"><span class="lbl">Facturas a reclamar</span><div class="stack8">${invs.map(i => `<button class="opt ${p.inv[i.n] ? 'on' : ''}" data-a="rcInv" data-n="${i.n}">${c.check(p.inv[i.n])}<span class="col grow"><b class="num">${i.n}</b><small>${i.kind} · vence ${i.dueShort}</small></span><b>${W.money(i.amount)}</b></button>`).join('')}</div></div><div class="card flat" style="background:var(--a-muted)"><div class="card-h"><b>Tu consumo de los últimos 12 meses</b><span class="t-sm">Promedio 357 kWh</span></div>${c.chart(ct.usage, D().months, {})}</div>${c.area({ id: 'rc-desc', k: 'desc', label: 'Describe tu reclamación', value: p.desc, ph: 'Cuéntanos qué notaste en la factura' })}<div class="row between">${c.btn('Atrás', { a: 'rcBack', kind: 'sec' })}${c.btn('Continuar', { a: 'rcNext', disabled: !Object.values(p.inv).some(Boolean) })}</div></div>`; }
      if (p.step === 3) body = `<div class="stack">${c.kv([['Contrato', `${esc(ct.alias)} - ${ct.nic}`], ['Tipo', esc(p.type)], ['Facturas', Object.keys(p.inv).filter(k => p.inv[k]).join(', ')]], 'left')}<div class="field"><span class="lbl">Documento de soporte (opcional)</span><button class="drop ${p.att ? 'ok' : ''}" data-a="rcAtt">${ic(p.att ? 'check-circle' : 'paperclip')}${p.att ? 'comprobante.pdf · 220 KB' : 'Adjuntar PDF, JPG o PNG (máx. 5 MB)'}</button></div>${c.banner({ kind: 'warn', icon: 'alert-triangle', title: 'Importante (Art. 446 del RLGE)', body: 'Si no abonas la parte no reclamada de la factura antes de su vencimiento, puede proceder la suspensión del servicio.' })}<button class="row" data-a="rcOk" style="gap:10px">${c.check(p.ok)}<span>Leí y acepto las condiciones de la reclamación</span></button><div class="row between">${c.btn('Atrás', { a: 'rcBack', kind: 'sec' })}${c.btn('Enviar reclamación', { a: 'rcSend', disabled: !p.ok, icon: 'send' })}</div></div>`;
      return c.ph('Reclamación', inspeccion ? 'Pide que revisemos tu medidor y tu caso de consumo.' : 'Reclama una factura y sigue su avance en Mis solicitudes.') + `<div class="card" style="max-width:860px">${inspeccion ? '' : c.steps(p.step, ['Contrato y tipo', 'Facturas y detalle', 'Confirmar'])}${body}</div>`;
    }
  });
  Object.assign(W.actions, {
    rcCt() { W.pickContract({ value: W.p.nic, filter: x => x.type === 'pospago' || !W.on('pre-tipo') }, v => W.set({ nic: v, type: '', inv: {}, desc: '' })); },
    rcType(ds) { W.set({ type: ds.v }); },
    rcNext() { W.set({ step: W.p.step + 1 }); },
    rcBack() { W.set({ step: W.p.step - 1 }); },
    rcInv(ds) { W.p.inv[ds.n] = !W.p.inv[ds.n]; W.render(); },
    rcAtt() { W.set({ att: !W.p.att }); },
    rcOk() { W.set({ ok: !W.p.ok }); },
    rcSend() {
      const p = W.p, ct = W.contract(p.nic);
      if (p.type === A.tipo) {
        if (!A.habilitada(W.on) || ct.type !== 'pospago') return;
        const r = A.inspeccion(D(), p.nic);
        if (r) return W.actions.sgDet({ t: 'reclamos', i: D().requests.reclamos.indexOf(r) });
        const id = 'RE-13182026' + Math.floor(10000 + Math.random() * 89999);
        D().requests.reclamos.unshift(A.solicitud(D(), p.nic, id, p.desc, W.on, Object.keys(p.inv).filter(k => p.inv[k])));
        done({ id, title: 'Reclamación registrada', text: 'Consulta el avance de la inspección en Mis solicitudes.', kind: 'reclamos' });
        return;
      }
      W.busy('Registrando la reclamación…', 1000).then(() => { const id = 'RE-13182026' + (10000 + Math.floor(Math.random() * 89999)); D().requests.reclamos.unshift({ id, nic: ct.nic, alias: ct.alias, motive: p.type, date: '14 oct 2026', status: 'Recibida', step: 1 }); done({ id, title: 'Reclamación registrada', text: 'La revisaremos en un plazo de hasta 10 días hábiles.', kind: 'reclamos' }); }); }
  });

  /* ---------- Nuevo contrato ---------- */
  W.route('servicios/nuevo-contrato', {
    sec: 'servicios', title: 'Nuevo contrato',
    render(p) {
      p.step = p.step || 1;
      const u = D().user, pv = D().catalogs.provinces;
      let body = '';
      if (p.step === 1) body = `<div class="fgrid">${c.field({ label: 'Tipo de documento', value: 'Cédula', a: 'noop' })}${c.input({ id: 'nc-doc', label: 'Número de documento', value: u.doc, state: 'ok', hint: `${ic('check-circle', 'sm')}Validado`, hintKind: 'ok' })}${c.input({ id: 'nc-name', label: 'Nombre completo', value: u.name })}${c.input({ id: 'nc-mail', label: 'Correo', value: u.email })}${c.input({ id: 'nc-cel', label: 'Celular', value: u.phone })}${c.input({ id: 'nc-tel', label: 'Teléfono residencial (opcional)', value: '' })}</div>`;
      if (p.step === 2) { const muns = p.prov ? Object.keys(pv[p.prov]) : [], secs = p.prov && p.mun ? pv[p.prov][p.mun] : []; body = `<div class="fgrid">${c.field({ label: 'Provincia', value: esc(p.prov || ''), a: 'ncProv' })}${c.field({ label: 'Municipio', value: esc(p.mun || ''), a: 'ncMun', disabled: !p.prov, ph: p.prov ? 'Selecciona' : 'Primero la provincia' })}${c.field({ label: 'Sector o barrio', value: esc(p.sec || ''), a: 'ncSec', disabled: !p.mun, ph: p.mun ? 'Selecciona' : 'Primero el municipio' })}${c.field({ label: 'Calle', value: esc(p.street || ''), a: 'ncStreet', disabled: !p.sec, ph: p.sec ? 'Busca tu calle' : 'Primero el sector' })}${c.input({ id: 'nc-door', label: 'Número de puerta', value: p.door || '' })}${c.input({ id: 'nc-ref', label: 'Referencia', value: p.ref || '', ph: 'Frente al colmado, casa verde…' })}</div><p class="t-xs" style="margin-top:12px">${muns.length + secs.length ? '' : ''}Las listas largas (calles) se abren en un panel con buscador.</p>`; }
      if (p.step === 3) body = `<div class="stack"><p class="t-body">Persona física: copia de la cédula y documento que acredite la titularidad o el alquiler del inmueble.</p>${[['id', 'Documento de identidad'], ['prop', 'Título de propiedad o contrato de alquiler']].map(d => `<div class="field"><span class="lbl">${d[1]}</span><button class="drop ${p['f' + d[0]] ? 'ok' : ''}" data-a="ncFile" data-k="${d[0]}">${ic(p['f' + d[0]] ? 'check-circle' : 'upload')}${p['f' + d[0]] ? d[0] + '.jpg · 860 KB' : 'Arrastra el archivo o haz clic · JPG o PNG, máx. 5 MB'}</button></div>`).join('')}</div>`;
      if (p.step === 4) body = `<div class="stack">${c.kv([['Solicitante', esc(u.name)], ['Documento', u.doc], ['Dirección', `${esc(p.street || 'C/ Duarte')} #${esc(p.door || '7')}, ${esc(p.sec || 'Pueblo Nuevo')}, ${esc(p.mun || 'Los Alcarrizos')}`], ['Documentos', '2 adjuntos']], 'left')}${c.banner({ icon: 'clock', title: 'Tiempo estimado: 6 días laborables', body: 'Te contactaremos por teléfono y verás cada paso en Mis solicitudes.' })}</div>`;
      const can = p.step !== 2 || p.street; const can3 = p.step !== 3 || (p.fid && p.fprop);
      return c.ph('Solicitud de nuevo contrato', 'Cuatro pasos, con tus datos precargados.') + `<div class="card" style="max-width:900px">${c.steps(p.step, ['Solicitante', 'Dirección del servicio', 'Documentos', 'Confirmar'])}${body}<div class="row between" style="margin-top:20px">${p.step > 1 ? c.btn('Atrás', { a: 'ncBack', kind: 'sec' }) : '<span></span>'}${p.step < 4 ? c.btn('Continuar', { a: 'ncNext', disabled: !(can && can3) }) : c.btn('Enviar solicitud', { a: 'ncSend', icon: 'send' })}</div></div>`;
    }
  });
  Object.assign(W.actions, {
    ncNext() { W.set({ step: W.p.step + 1 }); }, ncBack() { W.set({ step: W.p.step - 1 }); },
    ncProv() { W.pick({ title: 'Provincia', value: W.p.prov, items: Object.keys(D().catalogs.provinces).map(v => ({ v, icon: 'map-pin' })) }, v => W.set({ prov: v, mun: null, sec: null, street: null })); },
    ncMun() { W.pick({ title: 'Municipio', sub: W.p.prov, value: W.p.mun, items: Object.keys(D().catalogs.provinces[W.p.prov]).map(v => ({ v, icon: 'map-pin' })) }, v => W.set({ mun: v, sec: null, street: null })); },
    ncSec() { W.pick({ title: 'Sector o barrio', sub: W.p.mun, value: W.p.sec, items: D().catalogs.provinces[W.p.prov][W.p.mun].map(v => ({ v, icon: 'map-pin' })) }, v => W.set({ sec: v, street: null })); },
    ncStreet() { W.pick({ title: 'Calle', sub: `${W.p.sec}, ${W.p.mun}`, value: W.p.street, search: true, searchPh: 'Escribe el nombre de la calle', items: D().catalogs.streets.map(v => ({ v, icon: 'navigation' })) }, v => W.set({ street: v })); },
    ncFile(ds) { W.p['f' + ds.k] = true; W.render(); },
    ncSend() { W.busy('Enviando solicitud…', 1000).then(() => { const id = 'SC-' + (9600 + Math.floor(Math.random() * 300)); D().requests.solicitudes.unshift({ id, nic: '—', alias: 'Nuevo contrato · Los Alcarrizos', motive: 'Solicitud de nuevo contrato', date: '14 oct 2026', status: 'Recibida', step: 1 }); done({ id, title: 'Solicitud enviada', text: 'Te contactaremos en un máximo de 6 días laborables.', kind: 'solicitudes' }); }); }
  });

  /* ---------- Seguimiento ---------- */
  const STEPS = { averias: ['Recibida', 'Brigada asignada', 'En proceso', 'Resuelta'], reclamos: ['Recibida', 'En revisión', 'Resolución', 'Cerrada'], solicitudes: ['Recibida', 'En evaluación', 'Inspección', 'Completada'] };
  W.route('servicios/solicitudes', {
    sec: 'servicios', title: 'Mis solicitudes',
    render(p, q) {
      const t = p.t || q.t || 'averias', R = D().requests;
      if (p.nic === undefined) p.nic = q.nic && W.contract(q.nic) ? q.nic : '';
      const ct = p.nic && W.contract(p.nic), mine = x => (!ct || x.nic === ct.nic) && (!x.inspeccion || A.habilitada(W.on));
      const list = R[t].map((x, i) => ({ x, i })).filter(r => mine(r.x)), st = hasState(t), mot = st ? 'Motivo' : 'Tipo y causa';
      return c.ph('Mis solicitudes', W.on('av-linea') ? 'Averías, reclamaciones y solicitudes en un solo lugar, con el estado de cada una.' : 'Averías, reclamaciones y solicitudes en un solo lugar.', `${c.btn('Reportar avería', { go: 'servicios/averia', q: ct ? { nic: ct.nic } : null, icon: 'zap-off', kind: 'sec' })}${c.btn('Reclamación', { go: 'servicios/reclamo', q: ct ? { nic: ct.nic } : null, icon: 'alert-circle', kind: 'sec' })}`) + `
        ${W.single() ? '' : `<div class="filters">${c.field({ label: 'Contrato', value: ct ? `${esc(ct.alias)} - ${ct.nic}` : 'Todos los contratos', a: 'sgCt', lead: ct ? c.bolt(ct, true) : ic('layers', 'sm c-t2') })}</div>`}
        <div class="tabs" role="tablist">${[['averias', 'Averías'], ['reclamos', 'Reclamaciones'], ['solicitudes', 'Solicitudes']].map(x => `<button class="${t === x[0] ? 'on' : ''}" role="tab" aria-selected="${t === x[0]}" data-a="sgT" data-v="${x[0]}">${x[1]} <span class="cnt">${R[x[0]].filter(mine).length}</span></button>`).join('')}</div>
        <div class="card pad0"><table class="tbl resp"><thead><tr><th>Número</th><th>${mot}</th><th>Contrato</th>${st ? '<th>Fecha</th><th>Estado</th>' : ''}<th></th></tr></thead><tbody>${list.map(({ x, i }) => `<tr><td data-l="Número" class="num">${x.id}</td><td data-l="${mot}"><b>${esc(x.motive)}</b>${x.sub ? `<br><span class="t-xs">${esc(x.sub)}</span>` : ''}</td><td data-l="Contrato">${esc(x.alias)}<br><span class="t-xs num">${x.nic}</span></td>${st ? `<td data-l="Fecha">${x.date}</td><td data-l="Estado">${c.pill(x.status, x.status === 'Resuelta' ? 'p-ok' : x.status === 'Pendiente' || x.status === 'Recibida' ? 'p-navy' : 'p-warn')}</td>` : ''}<td class="r"><button class="btn ter sm" data-a="sgDet" data-t="${t}" data-i="${i}">${st ? 'Ver avance' : 'Ver detalle'}</button></td></tr>`).join('') || `<tr><td colspan="${st ? 6 : 4}">${c.empty('inbox', 'Sin solicitudes', ct ? 'Este contrato no tiene solicitudes de este tipo.' : '')}</td></tr>`}</tbody></table></div>`;
    }
  });
  W.actions.sgCt = () => W.pickContract({ value: W.p.nic || 'all', all: true, title: 'Ver solicitudes de…' }, v => W.set({ nic: v === 'all' ? '' : v }));
  Object.assign(W.actions, {
    sgT(ds) { W.set({ t: ds.v }); },
    sgDet(ds) { const x = D().requests[ds.t][+ds.i], st = STEPS[ds.t];
      if (!hasState(ds.t)) { W.sheet({ title: x.id, sub: `${esc(x.motive)} · ${esc(x.alias)}`, body: `<div class="stack">${c.kv([['Número', `<span class="num">${x.id}</span>`], ['Tipo', esc(x.motive)], ['Causa', esc(x.sub)], ['Contrato', `${esc(x.alias)} · ${x.nic}`]])}</div>`, foot: '<button class="btn sec" data-a="closeSheet">Cerrar</button>' }); return; }
      W.sheet({ title: x.id, sub: `${esc(x.motive)} · ${esc(x.alias)}`, body: `<div class="stack">${x.inspeccion ? '<p class="al-resumen">' + esc([x.resumen, x.facturas?.length && 'Facturas: ' + x.facturas.join(', '), x.comentario].filter(Boolean).join('\n')) + '</p>' : ''}${c.tl(st.map((s, i) => ({ t: s, d: i < x.step ? (i === 0 ? x.date : 'Actualizado') : i === x.step ? 'Siguiente paso' : '', done: i < x.step, cur: i === x.step })))}${W.on('av-push') ? c.banner({ icon: 'bell', title: 'Te avisamos de cada cambio', body: 'Por correo y por notificación en la app.' }) : ''}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cerrar</button>` }); }
  });
  W.tours.tracking = () => { W.s.logged = true; W.go('servicios/solicitudes'); setTimeout(() => { if (W.data.requests.averias.length) W.actions.sgDet({ t: 'averias', i: '0' }); }, 120); };

  /* ---------- Mantenimientos programados (fase 4) ---------- */
  W.route('servicios/mantenimientos', {
    sec: 'servicios', get nav() { return W.on('man-programados') ? 'servicios/mantenimientos' : 'servicios/solicitudes'; }, get title() { return W.on('man-programados') ? 'Mantenimientos' : 'Mis solicitudes'; },
    render(p, q) {
      if (!W.on('man-programados')) return W.routes['servicios/solicitudes'].render(p, q);
      return c.ph('Mantenimientos programados', 'Trabajos planificados en el circuito de tus contratos. Te avisamos antes de cada uno.') + `<div class="grid g2">${D().maintenances.map(m => `<div class="card stack"><div class="row between"><span class="row" style="gap:12px"><span class="bolt maint">${ic('calendar-clock')}</span><span class="col"><b>${m.date}</b><span class="t-sm">${m.time}</span></span></span>${c.pill(m.state, 'p-ok')}</div>${c.kv([['Contrato', `${esc(m.alias)} · <span class="num">${m.nic}</span>`], ['Circuito', `<span class="num">${m.circuit}</span>`], ['Trabajo', esc(m.reason)]])}</div>`).join('')}</div>`;
    }
  });

  /* ---------- Consumo ---------- */
  W.route('servicios/consumo', {
    sec: 'servicios', title: 'Consumo',
    render(p, q) {
      if (!p.nic) p.nic = (W.contract(q.nic) || W.contract(W.s.lastNic) || D().contracts[0]).nic;
      const ct = W.contract(p.nic);
      return c.ph('Consumo', 'Consumo mensual de cada contrato y, si el contrato es telemedido, su consumo diario.') + `
        <div class="filters">${c.field({ label: 'Contrato', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'csCt', lead: c.bolt(ct, true), hint: ct.tele ? 'Contrato telemedido' : 'Este contrato no tiene medición diaria' })}</div>
        ${W.avisoCaso(ct)}${W.chartCard(p, ct)}${W.teleCard(p, ct)}`;
    }
  });
  Object.assign(W.actions, {
    csCt() { W.pickContract({ value: W.p.nic }, v => W.set({ nic: v })); },
    csV(ds) { W.set({ v: ds.v }); }, csM(ds) { W.set({ m: ds.v }); }
  });
  /* ---------- Direcciones anteriores ---------- */
  W.redirect('servicios', q => q.f === 'averia' ? ['servicios/averia', { nic: q.nic }] : q.f === 'reclamo' ? ['servicios/reclamo', { nic: q.nic }] : q.f === 'nuevo' ? ['servicios/nuevo-contrato'] : ['servicios/solicitudes', { t: q.t, nic: q.nic }]);
  W.redirect('servicios/seguimiento', q => ['servicios/solicitudes', { t: q.t, nic: q.nic }]);
})();
