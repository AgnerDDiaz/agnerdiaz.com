/* Perfil, igual que en la app: "Mi cuenta" es un menú de botones y cada opción abre su propia pantalla
   (Mis datos, Contratos asociados, Seguridad, Notificaciones y Apariencia), en una columna y con "‹ Mi cuenta" para volver. */
(function () {
  'use strict';
  const { c, ic, esc } = W;
  const D = () => W.data;
  const cardLbl = cd => `${cd.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${cd.last4}`;
  const back = `<button class="back-l" data-go="perfil">${ic('chevron-left', 'sm')}Mi cuenta</button>`;

  W.route('perfil/datos', {
    sec: 'perfil', title: 'Mis datos',
    render() {
      const u = D().user;
      const row = (k, v, edit, note) => `<div class="kvrow"><span class="k">${k}</span><span class="v">${v}${note ? `<small>${note}</small>` : ''}</span><span class="a">${edit ? `<button class="btn ter sm" data-a="mdEdit" data-k="${k}" aria-label="Editar ${k.toLowerCase()}">${ic('pencil', 'sm')}Editar</button>` : c.pill('Validado', 'p-ok', 'check')}</span></div>`;
      return back + c.ph('Mis datos', 'Los datos validados con tu documento no se pueden cambiar aquí.') + `<div class="narrow"><div class="card kvlist">${row('Nombre', esc(u.name))}${row('Documento', `${u.docType} · <span class="num">001-•••••••-8</span>`)}${row('Correo', esc(u.email), true, 'Se confirma con un código que te enviamos al correo nuevo.')}${row('Celular', esc(u.phone), true, 'Se confirma con tu contraseña.')}${row('Teléfono adicional', esc(u.phone2), true)}</div></div>`;
    }
  });
  W.actions.mdEdit = ds => W.sheet({ title: 'Cambiar ' + ds.k.toLowerCase(), sub: ds.k === 'Correo' || W.on('sec-datos') ? 'Te enviaremos un código para confirmar el cambio' : 'Confirma el cambio con tu contraseña', body: `<div class="stack">${c.input({ id: 'md-new', label: 'Nuevo valor', value: '', ph: ds.k === 'Correo' ? 'nuevo@correo.com' : '(809) 000-0000' })}${c.input({ id: 'md-pass', label: 'Contraseña actual', type: 'password', value: '' })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="mdSend" data-k="${ds.k}">${ds.k === 'Correo' || W.on('sec-datos') ? 'Enviar código' : 'Guardar'}</button>` });
  W.actions.mdSend = ds => { W.closeSheet(); W.toast(ds.k === 'Correo' ? 'Te enviamos un código de confirmación' : 'Datos actualizados', ds.k === 'Correo' ? 'mail' : 'check-circle'); };

  /* ---------- Contratos asociados ---------- */
  W.route('perfil/contratos', {
    sec: 'perfil', title: 'Contratos asociados',
    render(p, q) {
      return back + c.ph('Contratos asociados', 'Edita el alias y el correo donde recibes la factura de cada contrato. Toda cuenta tiene al menos un contrato.', c.btn('Añadir contrato', { a: 'assoc', icon: 'plus' })) + `<div class="card pad0"><table class="tbl resp"><thead><tr><th>Contrato</th>${W.on('pre-tipo') ? '<th>Tipo</th>' : ''}<th>Titular</th><th>Correo de la factura</th><th></th></tr></thead><tbody>${D().contracts.map(x => `<tr><td data-l="Contrato"><div class="row">${c.bolt(x, true)}<span class="col"><b>${esc(x.alias)}</b><span class="t-xs num">${x.nic}</span></span></div></td>${W.on('pre-tipo') ? `<td data-l="Tipo">${c.typePill(x)}</td>` : ''}<td data-l="Titular">${esc(x.holder)}</td><td data-l="Correo">${esc(x.email || D().user.email)}</td><td class="r"><button class="btn ter sm" data-a="ctEdit" data-nic="${x.nic}">${ic('pencil', 'sm')}Editar</button><button class="btn ter sm danger" data-a="ctDel" data-nic="${x.nic}">Desasociar</button></td></tr>`).join('')}</tbody></table></div>`;
    },
    mount(root, p, q) { if (!p._m) { p._m = true; if (q.add) setTimeout(() => W.actions.assoc(), 200); if (q.edit) setTimeout(() => W.actions.ctEdit({ nic: q.edit }), 200); } }
  });
  Object.assign(W.actions, {
    assoc() { W.sheet({ title: 'Añadir un contrato', sub: 'Con el NIC y la referencia de pago de una factura reciente', body: `<div class="stack">${c.input({ id: 'as-nic', label: 'Contrato (NIC)', value: '', ph: '0000000', mode: 'numeric' })}${c.input({ id: 'as-ref', label: 'Referencia de pago', value: '', ph: 'Aparece en tu factura', hint: 'Búscala en la parte superior de tu factura.' })}${c.input({ id: 'as-alias', label: 'Alias', value: '', ph: 'Casa, negocio, mamá…' })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="assocOk">Añadir</button>` }); },
    assocOk() { W.closeSheet(); W.busy('Validando el contrato…', 800).then(() => W.toast('Contrato añadido a tu cuenta', 'check-circle')); },
    ctEdit(ds) { const x = W.contract(ds.nic); W.sheet({ title: 'Editar contrato', sub: `NIC ${x.nic}`, body: `<div class="stack">${c.input({ id: 'ce-alias', label: 'Alias', value: x.alias })}${c.input({ id: 'ce-mail', label: 'Correo donde recibes la factura', value: x.email || D().user.email, hint: 'El cambio de correo se registra como solicitud y se confirma por correo.' })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="ctSave" data-nic="${x.nic}">Guardar</button>` }); },
    ctSave(ds) { const x = W.contract(ds.nic), a = document.getElementById('ce-alias'); if (a && a.value.trim()) x.alias = a.value.trim(); W.closeSheet(); W.render(); W.toast('Contrato actualizado', 'check-circle'); },
    ctDel(ds) { if (D().contracts.length <= 1) { W.toast('Tu cuenta debe tener al menos un contrato', 'info'); return; } const x = W.contract(ds.nic); W.dialog({ title: '¿Desasociar este contrato?', text: `${esc(x.alias)} (${x.nic}) dejará de aparecer en tu cuenta. El contrato sigue activo.`, ok: 'Desasociar', okKind: 'danger' }, () => { D().contracts = D().contracts.filter(z => z !== x); W.render(); W.toast('Contrato desasociado', 'check-circle'); }); }
  });

  /* ---------- Tarjetas ---------- */
  /* ---------- Tarjetas: la pantalla está en Pagos › Tarjetas y pagos automáticos (mod-pagos.js); aquí sus acciones ---------- */
  Object.assign(W.actions, {
    cdAdd() { const p = W.p; W.sheet({ title: 'Registrar tarjeta', sub: 'Quedará pendiente hasta validar el cargo de verificación', body: `<div class="stack">${c.field({ label: 'Banco emisor', value: esc(p.bank || ''), ph: 'Busca tu banco', a: 'cdBank', lead: ic('building', 'sm c-t2') })}${c.input({ id: 'cd-num', label: 'Número de tarjeta', ph: '0000 0000 0000 0000', mode: 'numeric', ac: 'cc-number' })}<div class="fgrid">${c.input({ id: 'cd-exp', label: 'Vencimiento', ph: 'MM/AA', mode: 'numeric', ac: 'cc-exp' })}${c.input({ id: 'cd-cvv', label: 'CVV', ph: '•••', type: 'password', mode: 'numeric', ac: 'cc-csc' })}</div>${c.input({ id: 'cd-name', label: 'Nombre del titular', ph: 'Como aparece en la tarjeta', ac: 'cc-name' })}<span class="hint">${ic('shield', 'sm')}El vencimiento y el CVV se usan solo para el cargo de verificación; no se guardan.</span>${c.input({ id: 'cd-doc', label: 'Cédula del titular', ph: '000-0000000-0', hint: 'La validamos con el banco.' })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="cdSave">Registrar</button>` }); },
    cdBank() { W.pick({ title: 'Banco emisor', value: W.p.bank, search: true, searchPh: 'Escribe el nombre del banco', items: D().catalogs.banks.map(v => ({ v, icon: 'building' })) }, v => { W.p.bank = v; W.actions.cdAdd(); }); },
    cdSave() { W.closeSheet(); W.busy('Registrando…', 900).then(() => { D().cards.push({ id: 'c' + Date.now(), brand: 'visa', last4: '1881', bank: W.p.bank || 'Banco Popular', kind: 'Crédito', exp: '04/30', def: false, registered: '14 oct 2026', channel: 'Oficina Virtual', status: 'pending', code: '3.17', tries: 3 }); W.render(); W.toast('Tarjeta registrada: falta validarla', 'credit-card'); }); },
    cdVal(ds) { const x = D().cards.find(z => z.id === ds.id); W.sheet({ title: 'Validar tarjeta', sub: cardLbl(x), body: `<div class="stack"><p class="t-body">Revisa en tu banca en línea el cargo de verificación de Edesur y escribe el monto exacto. Se te devolverá en unos días.</p>${c.input({ id: 'cv-amt', label: 'Monto del cargo', pre: 'RD$', ph: '0.00', mode: 'decimal', hint: `En el prototipo el monto es ${x.code}.` })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="cdValOk" data-id="${x.id}">Validar</button>` }); },
    cdValOk(ds) { const x = D().cards.find(z => z.id === ds.id); x.status = 'ok'; W.closeSheet(); W.render(); W.toast('Tarjeta validada', 'check-circle'); },
    cdDef(ds) { D().cards.forEach(x => { x.def = x.id === ds.id; }); W.render(); },
    cdDel(ds) { const x = D().cards.find(z => z.id === ds.id); const rec = D().recurring.filter(r => r.card === x.id && r.active); W.dialog({ title: '¿Eliminar la tarjeta?', text: rec.length ? `Esta tarjeta tiene ${rec.length} pago(s) recurrente(s) activos que se pausarán.` : 'Ya no podrás usarla en tus pagos.', ok: 'Eliminar', okKind: 'danger' }, () => { D().cards = D().cards.filter(z => z !== x); rec.forEach(r => { r.active = false; }); W.render(); W.toast('Tarjeta eliminada', 'trash'); }); }
  });

  /* ---------- Seguridad ---------- */
  W.route('perfil/seguridad', {
    sec: 'perfil', title: 'Seguridad',
    render() {
      const pr = W.s.prefs;
      const tog = (t, s, k, extra) => `<div class="row between" style="padding:14px 0;border-bottom:1px solid var(--a-subtle)"><span class="col"><b>${t} ${extra || ''}</b><span class="t-sm">${s}</span></span>${c.toggle(pr[k], 'secT', `data-k="${k}"`, t)}</div>`;
      return back + c.ph('Seguridad', W.on('sec-2pasos') ? 'Contraseña, verificación en dos pasos y sesiones abiertas.' : 'Contraseña y acceso a tu cuenta.') + `<div class="narrow stack"><div class="stack">
          <div class="card" style="padding:6px 20px">${tog('Recordar usuario en este navegador', 'No guardamos tu contraseña', 'remember')}${!W.on('sec-2pasos') ? '' : tog('Verificación en dos pasos', 'Código al correo en pagos y cambios sensibles', 'twoStep')}<div class="row between" style="padding:14px 0"><span class="col"><b>Cerrar sesión por inactividad</b><span class="t-sm">Después de 10 minutos sin uso</span></span>${c.pill('Activo', 'p-ok')}</div></div>
          ${!W.on('sec-dispositivos') ? '' : `<div class="card"><div class="card-h"><h2 class="w-h2">Sesiones abiertas</h2><button class="btn ter sm danger" data-a="secOut">Cerrar las demás</button></div>${[['monitor', 'Chrome en Windows', 'Esta sesión · Santo Domingo', 'Actual'], ['smartphone', 'App Edesur en iPhone', 'Hace 2 horas', ''], ['smartphone', 'App Edesur en Android', 'Hace 6 días', '']].map(s => `<div class="av">${ic(s[0])}<span class="col grow"><b>${s[1]}</b><p>${s[2]}</p></span>${s[3] ? c.pill(s[3], 'p-ok') : ''}</div>`).join('')}</div>`}
          <div class="card"><div class="menu"><button data-a="secPwd"><span class="mi">${ic('key', 'sm')}</span><span class="col"><b>Cambiar contraseña</b><small>Con tu contraseña actual</small></span>${ic('chevron-right', 'sm chev')}</button><button data-a="secDel"><span class="mi c-bad">${ic('user-x', 'sm')}</span><span class="col"><b class="c-bad">Eliminar cuenta</b><small>Tus contratos siguen activos</small></span>${ic('chevron-right', 'sm chev')}</button></div></div></div>
        ${!W.on('sec-otp') ? c.banner({ icon: 'shield', title: 'Recuperación de acceso', body: 'Si olvidas tu contraseña, te enviamos un enlace a tu correo para crear una nueva.' }) : c.banner({ kind: 'ok', icon: 'shield', title: 'Preguntas de seguridad reemplazadas', body: 'Para recuperar el acceso usamos un código de un solo uso.' })}${c.banner({ icon: 'lock', title: 'Tu sesión está protegida', body: 'Cerramos la sesión por inactividad y nunca guardamos los datos de tus tarjetas.' })}</div>`;
    }
  });
  Object.assign(W.actions, {
    secT(ds) { W.s.prefs[ds.k] = !W.s.prefs[ds.k]; W.render(); W.toast(W.s.prefs[ds.k] ? 'Activado' : 'Desactivado', W.s.prefs[ds.k] ? 'check-circle' : 'info'); },
    secOut() { W.toast('Se cerraron las demás sesiones', 'log-out'); },
    secPwd() { W.sheet({ title: 'Cambiar contraseña', body: `<div class="stack">${c.input({ id: 'sp-0', label: 'Contraseña actual', type: 'password' })}${c.input({ id: 'sp-1', label: 'Nueva contraseña', type: 'password', hint: 'Mínimo 8 caracteres, con letras y números' })}${c.input({ id: 'sp-2', label: 'Confirma la nueva contraseña', type: 'password' })}</div>`, foot: `<button class="btn sec" data-a="closeSheet">Cancelar</button><button class="btn pri" data-a="secPwdOk">Guardar</button>` }); },
    secPwdOk() { W.closeSheet(); W.toast('Contraseña actualizada', 'check-circle'); },
    secDel() { W.dialog({ title: '¿Eliminar tu cuenta?', text: 'Se eliminará tu acceso a la Oficina Virtual y a la app. Tus contratos siguen activos.', ok: 'Eliminar cuenta', okKind: 'danger' }, () => W.toast('En el prototipo esta acción está deshabilitada', 'info')); }
  });

  /* ---------- Notificaciones: servicio × canal × frecuencia (el backend de la OV ya tiene estas preferencias) ---------- */
  const PREFS = [['usage', 'Consumo más alto de lo normal', 'Alerta y resultado de la revisión'], ['tariff', 'Cambio de tarifa', 'Al superar el límite del ciclo'], ['invoice', 'Factura disponible', 'Monto y fecha de vencimiento'], ['cut', 'Riesgo de corte', 'Facturas vencidas'], ['outage', 'Avería en mi sector', 'Evita reportes duplicados'], ['resolved', 'Avería resuelta', 'Confirma el restablecimiento'], ['low', 'Balance prepago bajo', 'Menos de 10 kWh'], ['maint', 'Mantenimiento programado', 'Fecha, hora y contrato']];
  W.route('perfil/notificaciones', {
    sec: 'perfil', title: 'Notificaciones',
    render(p) {
      p.m = W.s.prefs.avisos ||= { usage: { app: 1, mail: 1, sms: 0 }, tariff: { app: 1, mail: 1, sms: 0 }, invoice: { app: 1, mail: 1, sms: 0 }, cut: { app: 1, mail: 1, sms: 0 }, outage: { app: 1, mail: 0, sms: 0 }, resolved: { app: 1, mail: 0, sms: 0 }, low: { app: 1, mail: 1, sms: 0 }, maint: { app: 1, mail: 1, sms: 0 } };
      return back + c.ph('Notificaciones', 'Elige qué avisos recibir y por qué canal. Aplica a la web, la app y el correo.') + `<div class="card pad0 narrow"><table class="tbl resp"><thead><tr><th>Aviso</th><th>App y web</th><th>Correo</th><th>SMS</th></tr></thead><tbody>${PREFS.filter(r => ({ usage: W.on('av-consumo'), tariff: W.on('av-tarifa'), maint: W.on('man-programados'), outage: W.on('av-push'), resolved: W.on('av-push'), low: W.on('pre-info') })[r[0]] !== false).map(r => { const k = W.NK[r[0]]; return `<tr><td data-l="Aviso"><div class="row"><span class="bolt sm" style="background:${k[1]};color:${k[2]}">${ic(k[0])}</span><span class="col"><b>${r[1]}</b><span class="t-xs">${r[2]}</span></span></div></td>${['app', 'mail', 'sms'].map(ch => `<td data-l="${{ app: 'App y web', mail: 'Correo', sms: 'SMS' }[ch]}">${c.toggle(p.m[r[0]][ch], 'npT', `data-k="${r[0]}" data-ch="${ch}"`, r[1] + ' ' + ch)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
    }
  });
  W.actions.npT = ds => { const m = W.p.m[ds.k]; m[ds.ch] = m[ds.ch] ? 0 : 1; W.render(); };

  W.route('perfil/apariencia', {
    sec: 'perfil', title: 'Apariencia',
    render() {
      const t = W.s.theme;
      const opt = (v, l, s, i) => `<button class="opt ${t === v ? 'on' : ''}" data-a="setTheme" data-v="${v}"><span class="qi bolt" style="background:var(--a-muted);color:var(--a-t1)">${ic(i)}</span><span class="col grow"><b>${l}</b><small>${s}</small></span><span class="radio ${t === v ? 'on' : ''}"></span></button>`;
      return back + c.ph('Apariencia', 'El modo oscuro usa fondos del azul institucional y conserva el naranja Edesur. Es el mismo en la web y en la app.') + `<div class="stack8 narrow">${opt('light', 'Claro', 'Fondos claros en todo momento', 'sun')}${opt('dark', 'Oscuro', 'Más cómodo de noche', 'moon')}${opt('system', 'Según el sistema', 'Sigue la configuración del dispositivo', 'monitor')}</div>`;
    }
  });
  /* ---------- Mi cuenta: menú de botones, como en la app ---------- */
  W.route('perfil', {
    sec: 'perfil', title: 'Mi cuenta',
    render(p, q) {
      /* Direcciones de la versión anterior (perfil?s=datos…) llevan a su pantalla. */
      if (q.s && W.routes['perfil/' + q.s]) { setTimeout(() => W.go('perfil/' + q.s, q.add ? { add: 1 } : undefined), 0); return ''; }
      const u = D().user, n = D().contracts.length, nc = D().cards.filter(x => x.status === 'ok').length;
      const grp = (t, rows) => `<section class="hub-g"><h2 class="w-h3">${t}</h2>${W.hubRows(rows)}</section>`;
      return `<div class="card acct-head"><span class="w-avatar">${u.first[0]}${u.name.split(' ')[1][0]}</span><div class="col grow"><h1>${esc(u.name)}</h1><span class="t-sm">@${esc(u.user)} · ${n} contrato${n === 1 ? '' : 's'}</span></div>${c.btn('Cerrar sesión', { a: 'logout', kind: 'sec', icon: 'log-out' })}</div>
        <div class="hub-cols">
          ${grp('Mi cuenta', [['perfil/datos', 'Mis datos', 'user', 'Consulta o actualiza los datos de tu cuenta'], ['perfil/contratos', 'Contratos asociados', 'file-text', 'Edita el alias y el correo de la factura'], ['pagos/tarjetas', 'Tarjetas registradas', 'credit-card', `${nc} registradas · máximo ${D().maxCards} por cuenta`]])}
          ${grp('Preferencias', [['perfil/seguridad', 'Seguridad', 'shield', W.on('sec-2pasos') ? 'Contraseña, dos pasos y sesiones' : 'Contraseña y acceso'], ['perfil/notificaciones', 'Notificaciones', 'bell', 'Elige qué avisos deseas recibir'], ['perfil/apariencia', 'Apariencia', 'moon', 'Claro, oscuro o según el sistema']])}
          ${grp('Ayuda', [['ayuda', 'Ayuda e información', 'help-circle', 'Atención 24/7, canales de pago y redes']])}
        </div>`;
    }
  });
})();
