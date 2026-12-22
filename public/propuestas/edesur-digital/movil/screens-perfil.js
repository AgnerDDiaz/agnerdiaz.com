/* Perfil: cuenta, seguridad, avisos, apariencia, ayuda y cierre de sesión. */
(function () {
  'use strict';
  const E = window.EDS, c = E.c, ic = E.ic, esc = E.esc;
  const S = E.screens;

  S.profile = {
    render(app) {
      const u = app.data.user;
      return `${c.topBrand(app)}<div class="m-body">
        <div class="m-card row" style="gap:14px;padding:16px"><span style="width:58px;height:58px;border-radius:50%;background:var(--a-brand-action);color:var(--a-on);display:grid;place-items:center;box-shadow:var(--a-glow-brand);flex:none">${ic('user')}</span>
          <span class="col"><b style="font-size:19px;font-weight:700;letter-spacing:-.01em">${esc(u.name)}</b><span class="t-sm">@${esc(u.user)} · ${app.data.contracts.length} contratos</span></span></div>
        <div class="sec-title">Mi cuenta</div>
        ${c.menu([{ icon: 'user', title: 'Mis datos', sub: 'Consulta o actualiza los datos de tu cuenta', to: 'myData' }, { icon: 'file-text', title: 'Contratos asociados', sub: 'Edita el alias y el correo de la factura', to: 'contracts', p: { manage: true } }, { icon: 'credit-card', title: 'Tarjetas registradas', sub: `${app.data.cards.filter(x => x.status === 'ok').length} registradas · máximo ${app.data.maxCards} por cuenta`, to: 'cards' }])}
        <div class="sec-title">Preferencias</div>
        ${c.menu([{ icon: 'fingerprint', title: 'Seguridad', sub: E.on('sec-biometria') ? 'Contraseña, Face ID y acceso' : 'Contraseña y acceso', to: 'security' }, { icon: 'bell', title: 'Notificaciones', sub: 'Elige qué avisos deseas recibir', to: 'notifPrefs' }, { icon: 'moon', title: 'Apariencia', sub: 'Claro, oscuro o según el sistema', to: 'appearance' }])}
        <div class="sec-title">Ayuda</div>
        ${c.menu([{ icon: 'help-circle', title: 'Ayuda e información', sub: 'Atención 24/7, canales de pago y redes', to: 'moreInfo' }])}
        <button class="m-btn ter" data-a="pfLogout" style="color:var(--a-bad)">${ic('log-out')}Cerrar sesión</button>
      </div>`;
    },
    actions: {
      pfLogout(app) { app.dialog({ title: '¿Cerrar sesión?', text: 'Tendrás que volver a ingresar tus datos o usar Face ID.', ok: 'Cerrar sesión', okKind: 'danger' }, () => app.logout()); }
    }
  };
  E.actions.pfDelete = function (app) { app.dialog({ title: '¿Eliminar tu cuenta?', text: 'Se eliminará tu acceso a la Oficina Virtual. Tus contratos seguirán activos.', ok: 'Eliminar cuenta', okKind: 'danger' }, () => app.toast('En el prototipo esta acción está deshabilitada', 'info')); };

  S.myData = {
    render(app) {
      const u = app.data.user;
      const row = (k, v, edit) => `<div class="row between" style="padding:12px 0;border-top:1px solid var(--a-subtle)"><span class="col"><span class="t-sm">${k}</span><b class="t-sub">${v}</b></span>${edit ? `<button class="c-brand" style="font-weight:600;font-size:14px" data-a="mdEdit" data-k="${k}">Editar</button>` : c.pill('Validado', 'p-ok')}</div>`;
      return `${c.topTitle('Mis datos')}<div class="m-body">
        <div class="m-card" style="padding:4px 16px">${row('Nombre', esc(u.name))}${row('Documento', `${u.docType} · 001-•••••••-8`)}${row('Correo', esc(u.email), true)}${row('Celular', esc(u.phone), true)}${row('Teléfono adicional', esc(u.phone2), true)}</div>
        ${c.banner({ kind: 'navy', icon: 'shield', title: 'Cambios con validación', body: E.on('sec-datos') ? 'Al cambiar un dato sensible creamos una solicitud, la verificamos con un código y te notificamos el resultado.' : 'El correo se confirma con un código y los teléfonos con tu contraseña.' })}
      </div>`;
    },
    actions: {
      mdEdit(app, ds) {
        app.data.requests.solicitudes.unshift({ id: 'SC-' + (9600 + Math.floor(Math.random() * 300)), nic: '—', alias: 'Datos de la cuenta', motive: `Cambio de ${ds.k.toLowerCase()}`, date: '14 oct 2026', status: 'Recibida', step: 1 });
        app.toast(`Solicitud de cambio de ${ds.k.toLowerCase()} creada`, 'clipboard-list');
      }
    }
  };

  S.security = {
    render(app) {
      const pr = app.s.prefs;
      const tog = (t, s, k) => `<div class="row between" style="padding:14px 0;border-top:1px solid var(--a-subtle)"><span class="col"><b class="t-sub">${t}</b><span class="t-sm">${s}</span></span><button class="m-toggle ${pr[k] ? 'on' : ''}" data-a="secT" data-k="${k}" aria-label="${t}"></button></div>`;
      return `${c.topTitle('Seguridad')}<div class="m-body">
        <div class="m-card" style="padding:2px 16px">${E.on('sec-biometria') ? tog('Acceso con Face ID', 'Entra sin escribir tu contraseña', 'faceId') : ''}${tog('Recordar usuario', 'En este dispositivo', 'remember')}${E.on('sec-2pasos') ? tog('Verificación en dos pasos', 'Código en acciones sensibles', 'twoStep') : ''}</div>
        ${c.menu([{ icon: 'key', title: 'Cambiar contraseña', sub: E.on('sec-otp') ? 'Te enviaremos un código para confirmar' : 'Con tu contraseña actual', a: 'secPwd' }])}
        <div class="m-card row between"><span class="row" style="gap:12px"><span class="bolt sm off">${ic('help-circle')}</span><span class="col">${E.on('sec-otp') ? `<b class="t-sub" style="text-decoration:line-through;color:var(--a-t3)">Preguntas de seguridad</b><span class="t-sm">Reemplazadas por código de un solo uso</span></span></span>${c.pill('Nuevo', 'p-brand')}` : `<b class="t-sub">Preguntas de seguridad</b><span class="t-sm">Se usan para recuperar el acceso</span></span></span>${c.pill('Activas', 'p-ok')}`}</div>
        ${E.on('sec-dispositivos') ? `<div class="sec-title" style="font-size:18px">Dispositivos de confianza</div>
        <div class="m-row">${ic('smartphone', 'c-t2')}<span class="col"><b>iPhone de ${esc(app.data.user.first)}</b><small>Este dispositivo · último acceso hoy</small></span>${c.pill('Actual', 'p-ok')}</div>` : ''}
        <div class="sec-title" style="font-size:18px">Cuenta</div>
        ${c.menu([{ icon: 'x-circle', title: 'Eliminar cuenta', sub: 'Elimina tu cuenta de la Oficina Virtual', a: 'pfDelete', danger: true }])}
      </div>`;
    },
    actions: {
      secT(app, ds) { app.s.prefs[ds.k] = !app.s.prefs[ds.k]; app.render(null); app.toast(app.s.prefs[ds.k] ? 'Activado' : 'Desactivado', app.s.prefs[ds.k] ? 'check-circle' : 'info'); },
      secPwd(app) { app.go('recover', { step: 2 }); }
    }
  };

  const PREFS = [['usage', 'Consumo más alto de lo normal', 'Alerta y resultado de la revisión'], ['tariff', 'Cambio de tarifa', 'Al superar el límite del ciclo'], ['outage', 'Avería en mi sector', 'Evita reportes duplicados'], ['maint', 'Mantenimiento programado', 'Fecha, hora y contrato afectado'], ['resolved', 'Avería resuelta', 'Confirma el restablecimiento'], ['invoice', 'Factura disponible', 'Monto y fecha de vencimiento'], ['cut', 'Riesgo de corte', 'Aviso por facturas vencidas'], ['low', 'Balance prepago bajo', 'Cuando quedan menos de 10 kWh']];
  S.notifPrefs = {
    render(app, p) {
      p.on = app.s.prefs.avisos ||= { usage: 1, tariff: 1, outage: 1, maint: 1, resolved: 1, invoice: 1, cut: 1, low: 1 };
      p.ch = p.ch || { app: 1, sms: 0, mail: 1 };
      return `${c.topTitle('Notificaciones')}<div class="m-body">
        <p class="t-body">Elige qué avisos recibir. Los enviamos solo para tus contratos.</p>
        <div class="m-card" style="padding:2px 16px">${PREFS.filter(r => ({ usage: E.on('av-consumo'), tariff: E.on('av-tarifa'), maint: E.on('man-programados'), outage: E.on('av-push'), resolved: E.on('av-push'), low: E.on('pre-info') })[r[0]] !== false).map(r => { const k = E.NK[r[0]]; return `<div class="row between" style="padding:12px 0;border-top:1px solid var(--a-subtle)"><span class="row" style="gap:12px"><span class="bolt sm" style="background:${k.bg};color:${k.fg}">${ic(k.icon)}</span><span class="col"><b class="t-sub">${r[1]}</b><span class="t-sm">${r[2]}</span></span></span><button class="m-toggle ${p.on[r[0]] ? 'on' : ''}" data-a="npT" data-k="${r[0]}" aria-label="${r[1]}"></button></div>`; }).join('')}</div>
        <div class="sec-title" style="font-size:18px">Canales</div>
        <div class="m-card" style="padding:2px 16px">
          <div class="row between" style="padding:12px 0"><span class="col"><b class="t-sub">Dentro de la app</b><span class="t-sm">Canal principal</span></span>${c.pill('Siempre activo', 'p-ok')}</div>
          <div class="row between" style="padding:12px 0;border-top:1px solid var(--a-subtle)"><span class="col"><b class="t-sub">SMS</b><span class="t-sm">Mensajes de texto al celular</span></span><button class="m-toggle ${p.ch.sms ? 'on' : ''}" data-a="npC" data-k="sms" aria-label="SMS"></button></div>
          <div class="row between" style="padding:12px 0;border-top:1px solid var(--a-subtle)"><span class="col"><b class="t-sub">Correo electrónico</b><span class="t-sm">${esc(app.data.user.email)}</span></span><button class="m-toggle ${p.ch.mail ? 'on' : ''}" data-a="npC" data-k="mail" aria-label="Correo"></button></div></div>
      </div>`;
    },
    actions: {
      npT(app, ds) { const p = app.cur.p; p.on[ds.k] = p.on[ds.k] ? 0 : 1; app.render(null); },
      npC(app, ds) { const p = app.cur.p; p.ch[ds.k] = p.ch[ds.k] ? 0 : 1; app.render(null); }
    }
  };

  S.appearance = {
    render(app) {
      const t = app.s.prefs.theme || 'system';
      const opt = (v, l, s, i) => `<button class="m-opt ${t === v ? 'on' : ''}" data-a="apSet" data-v="${v}"><span class="oi">${ic(i)}</span><span class="col"><b>${l}</b><small>${s}</small></span><span class="m-radio ${t === v ? 'on' : ''}"></span></button>`;
      return `${c.topTitle('Apariencia')}<div class="m-body">
        <p class="t-body">El modo oscuro usa fondos azul profundo, no negro puro, y conserva el naranja Edesur en los botones.</p>
        <div class="stack8">${opt('light', 'Claro', 'Fondos claros en todo momento', 'sun')}${opt('dark', 'Oscuro', 'Más cómodo de noche y con poca luz', 'moon')}${opt('system', 'Según el sistema', 'Sigue la configuración del teléfono', 'smartphone')}</div></div>`;
    },
    actions: {
      apSet(app, ds) { app.s.prefs.theme = ds.v; if (E.onTheme) E.onTheme(ds.v); else app.render(null); }
    }
  };
})();
