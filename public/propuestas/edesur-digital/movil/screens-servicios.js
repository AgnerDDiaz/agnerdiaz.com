/* Servicios: averías, reclamaciones, nuevo contrato, seguimiento, consultas de consumo y mantenimientos. */
(function () {
  'use strict';
  const E = window.EDS, c = E.c, ic = E.ic, esc = E.esc;
  const S = E.screens;
  /* Hoy la lista de averías solo trae número, tipo y causa: el estado y la fecha llegan con la línea de tiempo (fase 4). */
  const hasState = kind => kind !== 'averias' || E.on('av-linea');

  S.servicesHub = {
    render(app) {
      const open = hasState('averias') ? app.data.requests.averias.filter(a => a.status !== 'Resuelta').length : 0;
      return `${c.topBrand(app)}<div class="m-body">
        <div class="sec-title">¿En qué te ayudamos?</div>
        ${c.menu([{ icon: 'zap-off', title: 'Reportar una avería', sub: 'Para uno de tus contratos asociados', to: 'averia' }, { icon: 'file-text', title: 'Crear una reclamación', sub: 'Facturación, pagos o envío de factura', to: 'reclamo' }, { icon: 'file-plus', title: 'Solicitar nuevo contrato', sub: 'Con tus documentos, sin ir a la oficina', to: 'newContract' }])}
        <div class="sec-title">Seguimiento</div>
        ${c.menu([{ icon: 'eye', title: 'Averías reportadas', sub: hasState('averias') ? 'Consulta el estado de tus averías' : 'Consulta las averías que reportaste', to: 'tracking', p: { tab: 'averias' }, badge: open ? `${open} activa${open === 1 ? '' : 's'}` : '' }, { icon: 'search', title: 'Consultar reclamaciones', sub: 'Revisa el estado de tus reclamaciones', to: 'tracking', p: { tab: 'reclamos' } }, { icon: 'archive', title: 'Consulta de solicitudes', sub: 'Solicitudes y servicios realizados', to: 'tracking', p: { tab: 'solicitudes' } }])}
        <div class="sec-title">Consultas</div>
        ${c.menu([{ icon: 'bar-chart', title: 'Consultar consumo', sub: 'Consumo mensual y teleconsumo', to: 'consumption' }])}
        ${E.on('man-programados') ? `<div class="sec-title">Informaciones</div>` + c.menu([{ icon: 'calendar-clock', title: 'Mantenimientos programados', sub: 'Trabajos futuros en la zona de tus contratos', to: 'maintList' }]) : ''}
      </div>`;
    }
  };

  /* ---------- Reportar avería ---------- */
  S.averia = {
    render(app, p) {
      const ct = p.nic && E.contract(app, p.nic);
      const subs = p.motive ? app.data.catalogs.averia[p.motive] : [];
      const dup = ct && ct.outage && E.on('av-sector') && p.motive === 'Falta de energía' && !p.dupGo;
      const ready = ct && p.motive && p.sub && !dup;
      return `${c.topTitle('Reportar avería')}<div class="m-body has-foot">
        ${c.field({ label: 'Contrato', value: ct ? `${esc(ct.alias)} - ${ct.nic}` : '', ph: 'Selecciona el contrato afectado', a: 'avContract', lead: ct ? c.bolt(ct, true) : '' })}
        ${c.field({ label: 'Motivo', value: esc(p.motive || ''), ph: 'Selecciona el motivo', a: 'avMotive', lead: p.motive ? `<span class="${p.motive === 'Riesgo de vida' ? 'c-bad' : 'c-brand'}">${ic(p.motive === 'Riesgo de vida' ? 'siren' : 'zap-off')}</span>` : '' })}
        ${dup ? `<div class="m-banner bad" style="flex-direction:column;gap:10px"><div class="row" style="align-items:flex-start;gap:12px">${ic('users')}<span class="col"><b>Ya hay una avería reportada en tu sector</b><p>Reporte AV-204318 · brigada asignada. Tiempo estimado de restablecimiento: 2 horas. No necesitas reportarla otra vez.</p></span></div>
          ${E.on('av-foto') ? `<button class="m-btn pri sm" data-a="avNotify">${ic('bell')}Avisarme cuando se resuelva</button>` : ''}
          <button class="m-link" data-a="avAnyway" style="font-size:14px;height:28px">Mi caso es diferente, reportar de todos modos</button></div>` : ''}
        ${!dup ? c.field({ label: 'Submotivo', value: esc(p.sub || ''), ph: p.motive ? 'Selecciona el submotivo' : 'Primero elige un motivo', a: 'avSub', disabled: !p.motive }) : ''}
        ${p.motive === 'Riesgo de vida' ? c.banner({ kind: 'warn', icon: 'alert-triangle', title: 'Mantente alejado del área', body: 'No toques cables ni postes. Si hay peligro inmediato, llama también al centro de atención 24/7: 809-683-9393.' }) : ''}
        ${!dup ? `${c.input({ label: 'Teléfono de contacto', id: 'av-tel', k: 'tel', value: p.tel == null ? app.data.user.phone : p.tel, mode: 'tel' })}
        <div class="m-field"><span class="m-label">Comentario (opcional)</span><label class="m-inp area"><textarea id="av-note" data-in="field" data-k="note" placeholder="Describe lo que ves">${esc(p.note || '')}</textarea></label></div>
        ${E.on('av-foto') ? `<button class="m-inp" data-a="avPhoto" style="border-style:dashed!important">${ic(p.photo ? 'check-circle' : 'camera')}<span class="grow ${p.photo ? '' : 'ph'}">${p.photo ? 'foto_averia.jpg · 1.4 MB' : 'Adjuntar foto (opcional)'}</span></button>` : ''}` : ''}
      </div>${!dup ? `<div class="m-foot flat"><button class="m-btn pri" data-a="avSend" ${ready ? '' : 'disabled'}>Enviar reporte</button></div>` : ''}`;
    },
    actions: {
      avContract(app) { E.pickContract(app, { value: app.cur.p.nic, title: 'Contrato afectado', noAdd: true }, v => app.set({ nic: v, dupGo: false })); },
      avMotive(app) { app.sheet('pick', { title: 'Motivo de la avería', sub: 'Elige lo que está pasando', value: app.cur.p.motive, items: [{ v: 'Falta de energía', icon: 'zap-off', sub: 'No hay luz en la casa o en el sector' }, { v: 'Riesgo de vida', icon: 'siren', sub: 'Cables caídos, fuego o postes dañados' }] }, v => app.set({ motive: v, sub: null, dupGo: false })); },
      avSub(app) { const p = app.cur.p; app.sheet('pick', { title: 'Submotivo', sub: p.motive, value: p.sub, search: true, searchPh: 'Buscar submotivo', items: app.data.catalogs.averia[p.motive].map(v => ({ v })) }, v => app.set({ sub: v })); },
      avNotify(app) { app.toast('Te avisaremos cuando se resuelva', 'bell'); app.later(() => app.back(), 300); },
      avAnyway(app) { app.set({ dupGo: true }); },
      avPhoto(app) { app.set({ photo: !app.cur.p.photo }); },
      avSend(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic);
        app.busy('Enviando reporte…', 1100).then(() => {
          const id = 'AV-2045' + String(Math.floor(Math.random() * 90) + 10);
          app.data.requests.averias.unshift({ id, nic: ct.nic, alias: ct.alias, motive: p.motive, sub: p.sub, date: '14 oct 2026 · 8:52 p.m.', status: 'Recibida', step: 1 });
          app.replace('requestDone', { kind: 'averias', id, title: 'Avería reportada', text: E.on('av-push') ? 'Una brigada revisará tu caso. Te notificaremos cada cambio de estado.' : 'Una brigada revisará tu caso. Puedes consultarlo en Seguimiento con este número.' });
        });
      }
    }
  };

  S.requestDone = {
    noTabs: true,
    render(app, p) {
      return `${c.topTitle(p.kind === 'averias' ? 'Avería' : p.kind === 'reclamos' ? 'Reclamación' : 'Solicitud', { back: false })}<div class="m-body has-foot m-done">
        <span class="m-donecheck">${ic('check')}</span><div class="m-doneh">${esc(p.title)}</div><p class="t-body">${esc(p.text)}</p>
        <div class="m-card stack" style="width:100%;text-align:left"><div class="row between"><b class="t-h3 num">${esc(p.id)}</b>${hasState(p.kind) ? c.pill('Recibida', 'p-navy') : '<span class="t-sm">Número de seguimiento</span>'}</div>
          ${hasState(p.kind) ? E.timeline(p.inspeccion ? 'inspeccion' : p.kind, 1) : ''}</div></div>
        <div class="m-foot flat"><button class="m-btn sec" data-a="rdTrack">Ver seguimiento</button><button class="m-btn pri" data-a="rdDone">Volver a servicios</button></div>`;
    },
    actions: {
      rdTrack(app) { const k = app.cur.p.kind; app.goTab('servicios', 'tracking', { tab: k }); },
      rdDone(app) { app.goTab('servicios'); }
    }
  };
  E.timeline = (kind, step, items) => {
    const L = items ? items.map(row => row.map(esc)) : kind === 'averias' ? [['Recibida', 'Hoy, 8:52 p.m.'], ['Brigada asignada', 'Equipo de la zona'], ['En reparación', 'Trabajando en el sector'], ['Resuelta', 'Te avisaremos']]
      : kind === 'inspeccion' ? [['Recibida', 'Hoy'], ['En revisión', 'Área comercial'], ['En proceso', 'Revisión del consumo'], ['Resuelta', 'Resultado de la revisión']]
      : kind === 'reclamos' ? [['Recibida', 'Hoy'], ['En revisión', 'Área comercial'], ['En proceso', 'Análisis de la factura'], ['Resuelta', 'Respuesta por la app y correo']]
        : [['Recibida', 'Hoy'], ['Validación de documentos', '1 a 2 días'], ['Inspección', 'Visita técnica'], ['Aprobada', 'Instalación del servicio']];
    return `<div class="m-tl">${L.map((l, i) => `<div class="${i + 1 < step ? 'done' : i + 1 === step ? 'cur done' : ''}"><i>${i + 1 <= step ? ic('check') : ''}</i><span class="col"><b>${l[0]}</b><small>${l[1]}</small></span></div>`).join('')}</div>`;
  };

  /* ---------- Reclamación ---------- */
  const tipos = app => app.data.catalogs.reclamos.filter(t => t.v !== Alertas.tipo || Alertas.habilitada(E.on));
  S.reclamo = {
    render(app, p) {
      const ct = p.nic && E.contract(app, p.nic);
      const inspeccion = p.type === Alertas.tipo && Alertas.habilitada(E.on);
      if (p.type === Alertas.tipo && !inspeccion) p.type = '';
      const caso = inspeccion && app.data.casos?.[p.nic];
      const abierta = inspeccion && Alertas.inspeccion(app.data, p.nic);
      const t = p.type && tipos(app).find(x => x.v === p.type);
      const invs = ct ? (ct.invoices || []).concat([{ n: ct.nic + '0136', amount: 4598.15, issued: '24 ago', dueShort: '24 sep', kind: 'Pagada' }]) : [];
      return `${c.topTitle('Crear reclamación')}<div class="m-body has-foot">
        ${c.field({ label: 'Contrato (NIC)', value: ct ? `${esc(ct.alias)} (${ct.nic})` : '', ph: 'Selecciona el contrato', a: 'reContract', lead: ct ? c.bolt(ct, true) : '' })}
        ${c.field({ label: 'Tipo de reclamación', value: esc(p.type || ''), ph: 'Selecciona un tipo', a: 'reType' })}
        ${t ? `<div class="m-banner navy">${ic('file-text')}<span class="col"><b>Descripción del reclamo</b><p>${esc(t.sub)}</p></span></div>` : `<span class="m-hint">${ic('info')}Elige el tipo de reclamación que concuerde con tu necesidad.</span>`}
        ${Alertas.visible(caso, E.on) ? '<p class="t-body al-resumen">' + esc(Alertas.resumen(caso)) + '</p>' : ''}
        ${c.field({ label: inspeccion ? 'Facturas (opcional)' : 'Facturas reclamadas', value: (p.invs || []).length ? `${p.invs.length} factura${p.invs.length > 1 ? 's' : ''} seleccionada${p.invs.length > 1 ? 's' : ''}` : '', ph: 'Selecciona las facturas', a: 'reInvs', disabled: !ct })}
        <div class="m-field"><span class="m-label">Comentario${inspeccion ? ' (opcional)' : ''}</span><label class="m-inp area"><textarea id="re-note" data-in="field" data-k="note" placeholder="Cuéntanos qué pasó">${esc(p.note || '')}</textarea></label></div>
        <button class="m-inp" data-a="reDoc" style="border-style:dashed!important">${ic(p.doc ? 'check-circle' : 'paperclip')}<span class="grow ${p.doc ? '' : 'ph'}">${p.doc ? 'evidencia.pdf · 380 KB' : 'Adjuntar documento (opcional)'}</span></button>
      </div><div class="m-foot flat"><button class="m-btn pri" data-a="reSend" ${ct && p.type && (inspeccion || (p.invs || []).length) ? '' : 'disabled'}>${abierta ? 'Ver mi reclamación' : 'Enviar reclamación'}</button></div>`;
    },
    actions: {
      reContract(app) { E.pickContract(app, { filter: x => x.type === 'pospago', value: app.cur.p.nic, noAdd: true }, v => app.set({ nic: v, invs: [] })); },
      reType(app) { app.sheet('pick', { title: 'Tipo de reclamación', sub: 'Elige el que concuerde con tu caso', value: app.cur.p.type, tall: true, items: tipos(app) }, v => app.set({ type: v })); },
      reInvs(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic);
        const invs = (ct.invoices || []).concat([{ n: ct.nic + '0136', amount: 4598.15, issued: '24 ago', dueShort: '24 sep', kind: 'Pagada' }]);
        app.sheet('pick', { title: 'Facturas reclamadas', sub: 'Elige una o varias facturas', multi: true, selected: (p.invs || []).slice(), items: invs.map(i => ({ v: i.n, label: i.n, sub: `${i.kind} · ${i.issued}`, trail: `<span class="num-trail">${E.money(i.amount)}</span>` })) }, v => app.set({ invs: v }));
      },
      reDoc(app) { app.set({ doc: !app.cur.p.doc }); },
      reSend(app) {
        const p = app.cur.p, ct = E.contract(app, p.nic);
        const inspeccion = p.type === Alertas.tipo && Alertas.habilitada(E.on);
        if (!ct || !tipos(app).some(t => t.v === p.type) || (!inspeccion && !p.invs?.length)) return;
        const abierta = inspeccion && Alertas.inspeccion(app.data, p.nic);
        if (abierta) return app.go('trackingDetail', { kind: 'reclamos', i: app.data.requests.reclamos.indexOf(abierta) });
        app.busy('Enviando reclamación…', 1100).then(() => {
          const id = 'RE-13182026' + String(Math.floor(Math.random() * 9000) + 1000);
          app.data.requests.reclamos.unshift(inspeccion ? Alertas.solicitud(app.data, p.nic, id, p.note, E.on, p.invs) : { id, nic: ct.nic, alias: ct.alias, motive: p.type, date: '14 oct 2026', status: 'Recibida', step: 1 });
          app.replace('requestDone', { kind: 'reclamos', id, inspeccion, title: 'Reclamación enviada', text: 'El área comercial revisará tu caso y te responderá por la app y por correo.' });
        });
      }
    }
  };

  /* ---------- Nuevo contrato ---------- */
  const NC = ['Cliente', 'Dirección', 'Servicio', 'Documentos'];
  S.newContract = {
    render(app, p) {
      p.step = p.step || 1;
      const u = app.data.user, cat = app.data.catalogs.provinces;
      let body = '', ok = false;
      if (p.step === 1) {
        body = `<div class="t-h2">Datos del cliente</div>
          ${c.field({ label: 'Tipo de documento', value: esc(p.docType || 'Cédula'), a: 'ncDocType' })}
          ${c.secure({ label: 'No. documento', value: p.doc ? u.doc : '', ph: '000-0000000-0', a: 'ncDoc', fillLabel: 'Usar cédula de prueba' })}
          ${p.doc ? `<span class="m-hint ok">${ic('check-circle')}Documento validado. Precargamos tus datos.</span>` : ''}
          ${c.field({ label: 'Nombre', value: p.doc ? esc(u.name) : '', ph: 'Se completa al validar', a: 'noop', cls: 'locked', noChev: true })}
          ${c.field({ label: 'Fecha de nacimiento', value: p.doc ? '9 de marzo de 1988' : '', ph: 'Se completa al validar', a: 'noop', cls: 'locked', noChev: true, icon: 'calendar' })}
          ${c.input({ label: 'Celular', id: 'nc-tel', k: 'tel', value: p.tel == null ? u.phone : p.tel, mode: 'tel' })}
          ${c.input({ label: 'Correo electrónico', id: 'nc-mail', k: 'mail', value: p.mail == null ? u.email : p.mail, mode: 'email' })}`;
        ok = !!p.doc;
      } else if (p.step === 2 || (p.step === 3 && !p.same)) {
        const pre = p.step === 2 ? '' : 's';
        const prov = p[pre + 'prov'], mun = p[pre + 'mun'];
        body = `<div class="t-h2">${p.step === 2 ? 'Dirección del cliente' : 'Dirección del servicio'}</div>
          ${p.step === 3 ? `<div class="row between"><span class="t-body" style="color:var(--a-t1)">La misma del cliente</span><button class="m-toggle ${p.same ? 'on' : ''}" data-a="ncSame" aria-label="La misma del cliente"></button></div>` : ''}
          ${c.field({ label: 'Provincia', value: esc(prov || ''), ph: 'Selecciona', a: 'ncProv', ds: `data-pre="${pre}"` })}
          ${c.field({ label: 'Municipio', value: esc(mun || ''), ph: prov ? 'Selecciona' : 'Primero elige la provincia', a: 'ncMun', ds: `data-pre="${pre}"`, disabled: !prov })}
          ${c.field({ label: 'Sector o barrio', value: esc(p[pre + 'sec'] || ''), ph: mun ? 'Selecciona' : 'Primero elige el municipio', a: 'ncSec', ds: `data-pre="${pre}"`, disabled: !mun })}
          ${c.field({ label: 'Calle', value: esc(p[pre + 'street'] || ''), ph: 'Busca tu calle', a: 'ncStreet', ds: `data-pre="${pre}"`, icon: 'search' })}
          <div class="m-pair">${c.input({ label: 'Número de puerta', id: 'nc-door' + pre, k: pre + 'door', value: p[pre + 'door'] || '', ph: 'Ej.: 54', mode: 'numeric' })}${c.input({ label: 'Apto. / piso', id: 'nc-apt' + pre, k: pre + 'apt', value: p[pre + 'apt'] || '', ph: 'Opcional' })}</div>
          ${c.input({ label: 'Referencia', id: 'nc-ref' + pre, k: pre + 'ref', value: p[pre + 'ref'] || '', ph: 'Ej.: frente al parque' })}`;
        ok = !!(prov && mun && p[pre + 'sec'] && p[pre + 'street']);
      } else if (p.step === 3) {
        body = `<div class="t-h2">Dirección del servicio</div>
          <div class="row between"><span class="t-body" style="color:var(--a-t1)">La misma del cliente</span><button class="m-toggle ${p.same ? 'on' : ''}" data-a="ncSame" aria-label="La misma del cliente"></button></div>
          <div class="m-card stack" style="gap:4px"><span class="t-over c-t3">Se instalará en</span><b class="t-sub">${esc(p.street || '')} #${esc(p.door || 's/n')}</b><span class="t-sm">${esc(p.sec || '')}, ${esc(p.mun || '')}, ${esc(p.prov || '')}</span></div>
          ${c.field({ label: 'Tipo de servicio', value: esc(p.svc || 'Residencial prepago'), a: 'ncSvc' })}`;
        ok = true;
      } else {
        const slot = (k, t, f) => `<button class="m-inp" data-a="ncFile" data-k="${k}" style="border-style:dashed!important;min-height:64px">${ic(p[k] ? 'check-circle' : 'upload')}<span class="col" style="flex:1"><b style="font-size:15px;font-weight:600">${t}</b><small class="t-xs">${p[k] ? f : 'JPG, PNG o PDF · máximo 5 MB'}</small></span></button>`;
        body = `<div class="t-h2">Documentos adjuntos</div>
          <p class="t-body">Persona física: copia de la cédula de identidad y electoral, pasaporte o residencia legal, y el título de propiedad o contrato de alquiler. <button class="c-brand" style="font-weight:600" data-a="ncMore">Ver requisitos</button></p>
          ${slot('f1', 'Documento de identidad', 'cedula_frente.jpg · 1.2 MB')}${slot('f2', 'Documento del inmueble', 'titulo_propiedad.pdf · 860 KB')}`;
        ok = p.f1 && p.f2;
      }
      return `${c.topTitle('Solicitar nuevo contrato', { backA: 'ncBack' })}<div class="m-body has-foot">${c.steps(p.step, NC)}${body}</div>
        <div class="m-foot flat"><button class="m-btn pri" data-a="ncNext" ${ok ? '' : 'disabled'}>${p.step === 4 ? 'Enviar solicitud' : 'Continuar'}</button></div>`;
    },
    actions: {
      ncBack(app) { const p = app.cur.p; if (p.step > 1) app.set({ step: p.step - 1 }); else app.back(); },
      ncDocType(app) { app.sheet('pick', { title: 'Tipo de documento', value: app.cur.p.docType || 'Cédula', items: app.data.catalogs.docTypes }, v => app.set({ docType: v })); },
      ncDoc(app) { app.busy('Validando documento…', 800).then(() => app.set({ doc: true })); },
      ncProv(app, ds) { const pre = ds.pre; app.sheet('pick', { title: 'Provincia', sub: 'Zona de concesión de Edesur', value: app.cur.p[pre + 'prov'], search: true, searchPh: 'Buscar provincia', items: Object.keys(app.data.catalogs.provinces) }, v => app.set({ [pre + 'prov']: v, [pre + 'mun']: null, [pre + 'sec']: null })); },
      ncMun(app, ds) { const pre = ds.pre, p = app.cur.p; app.sheet('pick', { title: 'Municipio', sub: p[pre + 'prov'], value: p[pre + 'mun'], items: Object.keys(app.data.catalogs.provinces[p[pre + 'prov']]) }, v => app.set({ [pre + 'mun']: v, [pre + 'sec']: null })); },
      ncSec(app, ds) { const pre = ds.pre, p = app.cur.p; app.sheet('pick', { title: 'Sector o barrio', sub: p[pre + 'mun'], value: p[pre + 'sec'], search: true, searchPh: 'Buscar sector', items: app.data.catalogs.provinces[p[pre + 'prov']][p[pre + 'mun']] }, v => app.set({ [pre + 'sec']: v })); },
      ncStreet(app, ds) { const pre = ds.pre; app.sheet('pick', { title: 'Calle', sub: `${app.data.catalogs.streets.length} calles · escribe para filtrar`, value: app.cur.p[pre + 'street'], search: true, searchPh: 'Buscar calle', tall: true, items: app.data.catalogs.streets }, v => app.set({ [pre + 'street']: v })); },
      ncSame(app) { app.set({ same: !app.cur.p.same }); },
      ncSvc(app) { app.sheet('pick', { title: 'Tipo de servicio', value: app.cur.p.svc || 'Residencial prepago', items: [{ v: 'Residencial prepago', sub: 'Pagas antes de consumir' }, { v: 'Residencial pospago', sub: 'Factura mensual' }, { v: 'Comercial', sub: 'Negocios y oficinas' }] }, v => app.set({ svc: v })); },
      ncFile(app, ds) { app.set({ [ds.k]: !app.cur.p[ds.k] }); },
      ncMore(app) { app.sheet('info', { title: 'Requisitos', sub: 'Solicitud de nuevo contrato', html: `<p class="t-body"><b style="color:var(--a-t1)">Persona física:</b> copia de la cédula de identidad y electoral, pasaporte o residencia legal (si es extranjero), y el título de propiedad, certificación de Catastro, contrato de alquiler notariado o autorización del propietario.</p><p class="t-body"><b style="color:var(--a-t1)">Persona jurídica:</b> documentación que acredite la titularidad del inmueble, documentos constitutivos de la empresa, RNC, certificado de registro mercantil vigente y cédula del representante legal.</p>`, foot: '<button class="m-btn sec" data-a="closeSheet">Entendido</button>' }); },
      ncNext(app) {
        const p = app.cur.p;
        if (p.step === 2 && p.same === undefined) p.same = true;
        if (p.step < 4) { app.set({ step: p.step + 1 }); return; }
        app.busy('Enviando solicitud…', 1200).then(() => {
          const id = 'SC-' + (9500 + Math.floor(Math.random() * 400));
          app.data.requests.solicitudes.unshift({ id, nic: '—', alias: `Nuevo contrato · ${p.sec || 'Bella Vista'}`, motive: 'Solicitud de nuevo contrato', date: '14 oct 2026', status: 'Recibida', step: 1 });
          app.replace('requestDone', { kind: 'solicitudes', id, title: 'Solicitud enviada', text: 'Validaremos tus documentos y te avisaremos para coordinar la inspección.' });
        });
      }
    }
  };

  /* ---------- Seguimiento ---------- */
  const STK = s => s === 'Resuelta' || s === 'Aprobada' ? 'p-ok' : s === 'Pendiente' ? 'p-warn' : s === 'Recibida' ? 'p-navy' : 'p-brand';
  S.tracking = {
    render(app, p) {
      const tab = p.tab || 'averias', list = app.data.requests[tab].filter(r => !r.inspeccion || Alertas.habilitada(E.on)), st = hasState(tab);
      return `${c.topTitle('Seguimiento')}<div class="m-body">
        ${c.seg([['averias', 'Averías'], ['reclamos', 'Reclamos'], ['solicitudes', 'Solicitudes']], tab, 'seg', 'tab')}
        ${list.map((r, i) => `<button class="m-row" data-a="go" data-to="trackingDetail" data-p="${E.j({ kind: tab, i: app.data.requests[tab].indexOf(r) })}" style="align-items:flex-start"><span class="col"><b class="num">${esc(r.id)}</b><small>${esc(r.alias)}${r.nic !== '—' ? ' · ' + r.nic : ''}</small><small>${esc(r.motive)}${r.sub ? ' · ' + esc(r.sub) : ''}</small>${st ? `<small class="c-t3">${esc(r.date)}</small>` : ''}</span><span class="amt">${st ? c.pill(r.status, STK(r.status)) : ''}${ic('chevron-right', 'c-t3')}</span></button>`).join('') || c.empty('inbox', 'No tienes registros aquí')}
      </div>`;
    }
  };
  S.trackingDetail = {
    render(app, p) {
      const r = app.data.requests[p.kind][p.i], st = hasState(p.kind);
      if (!r || (r.inspeccion && !Alertas.habilitada(E.on))) return `${c.topTitle('Solicitudes')}<div class="m-body">${c.empty('inbox', 'No tienes solicitudes de este tipo')}</div>`;
      return `${c.topTitle(p.kind === 'averias' ? 'Detalle de avería' : p.kind === 'reclamos' ? 'Detalle de reclamación' : 'Detalle de solicitud')}<div class="m-body">
        <div class="m-card stack"><div class="row between"><b class="t-h3 num">${esc(r.id)}</b>${st ? c.pill(r.status, STK(r.status)) : ''}</div>
          ${c.kv(st ? [['Contrato', r.nic], ['Fecha', esc(r.date)], ['Motivo', esc(r.motive), 1]].concat(r.sub ? [['Submotivo', esc(r.sub), 1]] : []).concat([['Alias', esc(r.alias), 1]])
            : [['Contrato', r.nic], ['Tipo', esc(r.motive), 1], ['Causa', esc(r.sub), 1], ['Alias', esc(r.alias), 1]])}</div>
        ${r.inspeccion ? '<div class="m-card stack al-resumen"><b>Detalle del caso</b>' + esc([r.resumen, r.facturas?.length && 'Facturas: ' + r.facturas.join(', '), r.comentario].filter(Boolean).join('\n')) + '</div>' : ''}
        ${st ? `<div class="m-card stack"><b class="t-h3">Estado</b>${E.timeline(r.inspeccion ? 'inspeccion' : p.kind, r.step)}</div>` : ''}
        ${r.status !== 'Resuelta' && E.on('av-push') ? `<div class="m-card row between"><span class="col"><b class="t-sub">Avisarme de cada cambio</b><span class="t-sm">Por notificación en la app</span></span><button class="m-toggle ${p.notify === false ? '' : 'on'}" data-a="tdNotify" aria-label="Avisarme"></button></div>` : ''}
      </div>`;
    },
    actions: { tdNotify(app) { app.set({ notify: app.cur.p.notify === false }); } }
  };

  /* ---------- Consultas de consumo ---------- */
  S.consumption = {
    render(app, p) {
      const ct = E.contract(app, p.nic || '6100245');
      const mode = ct.tele ? p.mode || 'mensual' : 'mensual';
      let body = '';
      if (mode === 'mensual') {
        body = `${E.usageCard(app, ct, p)}
          <button class="m-link" data-a="cTable" style="height:30px">${ic(p.table ? 'bar-chart' : 'list')}${p.table ? 'Ocultar tabla' : 'Ver como tabla'}</button>
          ${p.table ? `<div class="m-card" style="padding:6px 0"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;padding:8px 16px;font-size:12px;font-weight:600;color:var(--a-t3);text-transform:uppercase;letter-spacing:.05em"><span>Mes</span><span style="text-align:right">kWh</span><span style="text-align:right">RD$</span></div>
            ${app.data.months.map((m, i) => ({ m, k: ct.usage[i] })).slice(-(+(p.period || 6))).reverse().map(r => `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;padding:9px 16px;border-top:1px solid var(--a-subtle);font-size:14.5px"><span>${r.m}</span><span class="num" style="text-align:right">${E.fmt(r.k, 0)}</span><span class="num" style="text-align:right">${E.fmt(r.k * app.data.rdPerKwh, 2)}</span></div>`).join('')}</div>` : ''}`;
      } else {
        body = `<div class="m-banner navy">${ic('info')}<span class="col"><b>Teleconsumo</b><p>Reporte de lecturas de tu medidor inteligente cada 15 minutos para el día que elijas.</p></span></div>
          ${c.field({ label: 'Fecha del teleconsumo', value: p.day ? E.rangeLabel(p.day) : '', ph: 'Selecciona la fecha', a: 'cDay', icon: 'calendar' })}
          ${p.report ? `<div class="m-card stack"><div class="row between"><b class="t-h3">Reporte · ${E.rangeLabel(p.day)}</b>${c.pill('Generado', 'p-ok')}</div>
            ${E.chart([0.21, 0.18, 0.16, 0.15, 0.19, 0.42, 0.61, 0.55, 0.48, 0.52, 0.66, 0.81].map((v, i) => Math.round(v * 100) / 100), ['0h', '2h', '4h', '6h', '8h', '10h', '12h', '14h', '16h', '18h', '20h', '22h'], { type: 'line', unit: 'kWh', fmt: v => E.fmt(v, 2), h: 150, label: 'Consumo por hora' })}
            ${c.kv([['Lecturas', '96 de 96'], ['Total del día', '12.84 kWh'], ['Pico', '0.81 kWh · 10 p.m.'], ['Medidor', 'MVIE107-52856']])}
            <button class="m-btn sec sm" data-a="toast" data-msg="En la app real se descarga el reporte en PDF">${ic('download')}Descargar reporte</button></div>` :
            `<button class="m-btn pri" data-a="cGen" ${p.day ? '' : 'disabled'}>Generar reporte</button>`}`;
      }
      return `${c.topTitle('Consultar consumo')}<div class="m-body">
        ${c.field({ label: 'Contrato', value: `${esc(ct.alias)} - ${ct.nic}`, a: 'cContract', lead: c.bolt(ct, true) })}
        ${E.avisoCaso(app, ct)}${ct.tele ? c.seg([['mensual', 'Consumo mensual'], ['tele', 'Teleconsumo']], mode, 'seg', 'mode') : ''}${body}</div>`;
    },
    actions: {
      cContract(app) { E.pickContract(app, { value: app.cur.p.nic || '6100245', noAdd: true }, v => app.set({ nic: v })); },
      cTable(app) { app.set({ table: !app.cur.p.table }); },
      cDay(app) { app.sheet('range', { y: 2026, m: 9, s: 20260913, e: null, title: 'Fecha del teleconsumo' }, v => app.set({ day: { s: v.s, e: v.s }, report: false })); },
      cGen(app) { app.busy('Generando reporte…', 1000).then(() => app.set({ report: true })); }
    }
  };

  S.maintList = {
    render(app, p) {
      if (!E.on('man-programados')) return S.servicesHub.render(app);
      return `${c.topTitle('Mantenimientos programados')}<div class="m-body">
        <p class="t-body">Trabajos aprobados en los circuitos de tus contratos. Así sabes que es un mantenimiento y no una avería.</p>
        ${app.data.maintenances.map(m => `<div class="m-card stack" style="gap:10px"><div class="row between"><span class="row" style="gap:10px"><span class="bolt sm maint">${ic('calendar-clock')}</span><span class="col"><b class="t-sub">${esc(m.date)}</b><span class="t-sm">${esc(m.time)}</span></span></span>${c.pill(m.state, 'p-ok')}</div>
          ${c.kv([['Contrato', `${esc(m.alias)} · ${m.nic}`, 1], ['Circuito', m.circuit], ['Motivo', esc(m.reason), 1]])}</div>`).join('')}
        <div class="m-card row between"><span class="col"><b class="t-sub">Avisarme un día antes</b><span class="t-sm">Notificación en la app</span></span><button class="m-toggle ${p.off ? '' : 'on'}" data-a="mlT" aria-label="Avisarme un día antes"></button></div>
      </div>`;
    },
    actions: { mlT(app) { app.set({ off: !app.cur.p.off }); } }
  };
})();
