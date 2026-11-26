/* Acceso: bienvenida, Face ID, contraseña, registro guiado, recuperación y "Más información" sin sesión. */
(function () {
  'use strict';
  const E = window.EDS, c = E.c, ic = E.ic, esc = E.esc;
  const S = E.screens;

  E.sheets.info = { render: (app, p) => ({ title: p.title, sub: p.sub, body: p.html, foot: p.foot || '' }) };

  const showMaintIfNeeded = app => {
    if (app.s.maint.global) { E.showGlobalMaint(app); return true; }
    return false;
  };
  E.showGlobalMaint = app => app.modal({
    title: 'La app se encuentra en mantenimiento', closable: false,
    html: `<p>La aplicación se encuentra en mantenimiento y no está disponible en este momento. El mantenimiento está programado para este <b>martes 20 de octubre, de 10:00 p.m. a 2:00 a.m.</b> del día siguiente.</p><p>Disculpe los inconvenientes que esto pueda ocasionarle.</p>`
  });
  E.showNotice = app => app.modal({
    title: 'Mantenimiento programado', closable: true, icon: 'calendar-clock',
    html: `<p><b>Este martes 20 de octubre</b></p><p>Estaremos realizando un mantenimiento programado de nuestra app móvil. Estará fuera de servicio de <b>10:00 p.m. a 2:00 a.m.</b> del día siguiente.</p><p>Disculpe los inconvenientes que esto pueda ocasionarle.</p>`
  });

  /* ---------- Bienvenida ---------- */
  S.welcome = {
    noTabs: true,
    render(app) {
      const u = app.data.user;
      return `<div class="m-body no-tabs" style="padding:34px 22px 40px;gap:16px">
        <div style="text-align:center;margin-top:44px;display:grid;justify-items:center;gap:6px">
          <div style="font-size:30px;font-weight:700;letter-spacing:-.03em;color:var(--a-inst)">Bienvenido a tu App</div>
          ${E.logo(92)}
        </div>
        ${app.s.prefs.remember ? `<div class="row" style="justify-content:center;margin-top:18px;gap:10px">
          <span style="width:34px;height:34px;border-radius:50%;background:var(--a-brand-soft);color:var(--a-brand-text);display:grid;place-items:center;font-weight:700;font-size:14px">CP</span>
          <span class="t-body">Hola, <b style="color:var(--a-t1)">${esc(u.first)}</b> · <button class="c-brand" style="font-weight:600" data-a="notMe">¿No eres tú?</button></span></div>` : '<div style="height:20px"></div>'}
        ${E.on('sec-biometria') ? `<button class="m-btn pri" data-a="faceLogin" style="height:56px;font-size:17px">${ic('scan-face')}Acceder con Face ID</button>
        <button class="m-link" data-a="pwdLogin" style="height:34px">Acceder con contraseña</button>` : `<button class="m-btn pri" data-a="pwdLogin" style="height:56px;font-size:17px">${ic('lock')}Iniciar sesión</button>`}
        <div class="row" style="gap:14px;color:var(--a-t3);font-size:14px"><span style="flex:1;height:1px;background:var(--a-border)"></span>o<span style="flex:1;height:1px;background:var(--a-border)"></span></div>
        <p class="t-sm" style="text-align:center;color:var(--a-t3);font-weight:600">¿No tienes usuario? <span class="c-navy">Crea una cuenta</span> para utilizar los servicios de la <span class="c-navy">Oficina Virtual.</span></p>
        <button class="m-btn ter" data-a="go" data-to="register">${ic('user-plus')}Crear cuenta</button>
        <div style="flex:1"></div>
        <button class="m-btn ter" data-a="go" data-to="moreInfo" style="margin-top:26px">${ic('info')}Más información</button>
        <p class="t-xs" style="text-align:center;font-weight:600">© 2026 Edesur Dominicana, S. A.</p>
      </div>`;
    },
    actions: {
      faceLogin(app) { if (showMaintIfNeeded(app)) return; app.faceId().then(() => app.login()); },
      pwdLogin(app) { if (showMaintIfNeeded(app)) return; app.sheet('login', { user: app.data.user.user, pwd: false, remember: true }); },
      notMe(app) { app.s.prefs.remember = false; app.render(null); app.toast('Se olvidó el usuario en este dispositivo', 'user-x'); }
    }
  };

  E.sheets.login = {
    render(app, p) {
      return {
        title: 'Acceder con contraseña', sub: 'Usuario recordado en este dispositivo',
        body: `<div class="stack">
          ${c.field({ label: 'Usuario o correo', value: esc(p.user), a: 'noop', cls: 'locked', noChev: true, lead: ic('user') })}
          ${c.secure({ label: 'Contraseña', value: p.pwd ? '••••••••••' : '', ph: 'Ingresa tu contraseña', a: 'lPwd', fillLabel: 'Usar contraseña de prueba' })}
          <div class="row between"><span class="row t-body" style="gap:10px"><button class="m-toggle ${p.remember ? 'on' : ''}" data-a="lRemember" aria-label="Recordarme"></button>Recordarme</span>
          <button class="c-brand" style="font-weight:600;font-size:14px" data-a="lForgot">¿Olvidaste tu contraseña?</button></div></div>`,
        foot: `<button class="m-btn pri" data-a="lGo" ${p.pwd ? '' : 'disabled'}>Iniciar sesión</button>`
      };
    },
    actions: {
      lPwd(app) { app.sheetSet({ pwd: true }); },
      lRemember(app) { app.sheetSet({ remember: !app.s.sheet.p.remember }); },
      lForgot(app) { app.closeSheet(false, () => app.go('recover', { step: 1 })); },
      lGo(app) { app.closeSheet(false, () => app.busy('Validando tus datos…', 900).then(() => app.login())); }
    }
  };

  /* ---------- Registro guiado (4 pasos) ---------- */
  const REG = ['Información', 'Contacto', 'Verificación', 'Seguridad'];
  const SQ = ['¿Cuál fue el nombre de tu primera mascota?', '¿En qué ciudad naciste?', '¿Cuál es tu comida favorita?'];
  S.register = {
    noTabs: true,
    render(app, p) {
      p.step = p.step || 1;
      const u = app.data.user;
      let body = '', foot = '';
      if (p.step === 1) {
        const docOk = !!p.validated;
        body = `${c.field({ label: 'Tipo de documento', value: esc(p.docType || ''), ph: 'Selecciona', a: 'rDocType' })}
          ${c.field({ label: 'País del documento', value: esc(p.country || ''), ph: 'Selecciona el país', a: 'rCountry' })}
          ${c.secure({ label: 'No. documento', value: p.doc ? u.doc : '', ph: '000-0000000-0', a: 'rDoc', fillLabel: 'Usar cédula de prueba', okIcon: p.validating ? 'loader' : 'check' })}
          ${p.validating ? `<span class="m-hint">${ic('loader')}Validando el documento…</span>` : ''}
          ${c.field({ label: 'Identidad del usuario', value: docOk ? u.name.toUpperCase() : '', ph: 'Se completa al validar el documento', a: 'noop', cls: 'locked', noChev: true, hint: docOk ? 'Documento validado. Datos precargados.' : '', hintKind: 'ok', hintIcon: docOk ? 'check-circle' : '' })}`;
        foot = `<button class="m-btn pri" data-a="rNext" ${docOk && p.docType && p.country ? '' : 'disabled'}>Continuar</button>`;
      } else if (p.step === 2) {
        body = `${c.input({ label: 'Correo electrónico', id: 'r-mail', k: 'mail', value: p.mail || '', ph: 'Ingresa tu correo', mode: 'email', fill: p.mail ? null : { label: 'Usar de prueba', a: 'rMailFill' } })}
          ${c.input({ label: 'Verifica tu correo', id: 'r-mail2', k: 'mail2', value: p.mail2 || '', ph: 'Repite tu correo', mode: 'email' })}
          ${c.input({ label: 'Teléfono celular', id: 'r-tel', k: 'tel', value: p.tel || '', ph: '(000)-000-0000', mode: 'tel' })}
          ${c.input({ label: 'Teléfono adicional (opcional)', id: 'r-tel2', k: 'tel2', value: p.tel2 || '', ph: '(000)-000-0000', mode: 'tel' })}
          <div class="m-banner navy">${ic('mail')}<span class="col"><b>Validaremos tu cuenta por correo</b><p>${E.on('sec-otp') ? 'Te enviaremos un código de 6 dígitos al correo que escribiste.' : 'Te enviaremos un enlace al correo que escribiste para validar tu cuenta.'}</p></span></div>`;
        foot = `<button class="m-btn pri" data-a="rSend">Verificar</button>`;
      } else if (p.step === 3 && !E.on('sec-otp')) {
        body = `<div class="t-h1" style="margin-top:8px">Valida tu correo</div>
          <div class="m-banner navy">${ic('mail')}<span class="col"><b>Te enviamos un enlace</b><p>Ábrelo en ${esc(p.mail || u.email)} para activar tu cuenta. Si no lo ves, revisa el correo no deseado.</p></span></div>
          <button class="m-btn sec sm" data-a="rResendLink">${ic('refresh')}Reenviar el correo</button>`;
        foot = `<button class="m-btn ter" data-a="rBack2">Cambiar correo</button><button class="m-btn pri" data-a="rLinked">Ya validé mi correo</button>`;
      } else if (p.step === 3) {
        const code = p.otp || '';
        body = `<div class="t-h1" style="margin-top:8px">Confirma tu código</div>
          <p class="t-body" style="font-weight:600">Enviamos un código de 6 dígitos a tu correo ${esc(p.mail || u.email)}</p>
          <label style="position:relative;display:block;margin-top:8px">
            <div class="m-otp">${[0, 1, 2, 3, 4, 5].map(i => `<span class="${i === code.length ? 'cur' : ''} ${code.length === 6 ? 'ok' : ''}">${esc(code[i] || '')}</span>`).join('')}</div>
            <input id="r-otp" data-in="rOtp" inputmode="numeric" maxlength="6" value="${esc(code)}" aria-label="Código de verificación" style="position:absolute;inset:0;opacity:0;font-size:16px" autocomplete="one-time-code">
          </label>
          <button class="m-link" data-a="rOtpFill" style="height:30px">${ic('wand')}Usar código de prueba</button>
          <p class="t-xs" style="text-align:center" data-countdown>${p.left > 0 ? `Reenviar código en 0:${String(p.left).padStart(2, '0')}` : 'Ya puedes solicitar un nuevo código'}</p>
          <button class="m-btn sec sm" data-a="rResend" ${p.left > 0 ? 'disabled' : ''}>Reenviar</button>`;
        foot = `<button class="m-btn ter" data-a="rBack2">Cambiar correo</button><button class="m-btn pri" data-a="rVerify" ${code.length === 6 ? '' : 'disabled'}>Verificar</button>`;
      } else {
        body = `<div class="t-h1" style="margin-top:6px">Nueva contraseña</div>
          ${c.secure({ label: 'Digita tu contraseña', value: p.pwd ? '••••••••••' : '', ph: 'Ingresa tu contraseña', a: 'rPwd', fillLabel: 'Usar de prueba' })}
          ${c.secure({ label: 'Verifica tu contraseña', value: p.pwd2 ? '••••••••••' : '', ph: 'Repite tu contraseña', a: 'rPwd2', fillLabel: 'Usar de prueba' })}
          ${p.pwd ? `<div class="row" style="gap:6px;flex-wrap:wrap">${c.pill('8+ caracteres', 'p-ok')}${c.pill('Mayúscula', 'p-ok')}${c.pill('Número', 'p-ok')}${c.pill('Símbolo', 'p-ok')}</div>` : ''}
          ${E.on('sec-otp') ? '' : `<div class="t-h1" style="margin-top:6px">Preguntas de seguridad</div>${[0, 1, 2].map(i => c.field({ label: 'Pregunta ' + (i + 1), value: p.sq ? esc(SQ[i]) : '', ph: 'Elige una pregunta', a: 'rSqFill' }) + c.secure({ label: 'Respuesta ' + (i + 1), value: p.sq ? '••••••' : '', ph: 'Tu respuesta', a: 'rSqFill', fillLabel: 'Prueba' })).join('')}`}
          <div class="t-h1" style="margin-top:6px">Nombre de usuario</div>
          ${c.input({ label: 'Nombre de usuario', id: 'r-user', k: 'user', value: p.user == null ? u.user : p.user, ph: 'Ingresa tu usuario' })}
          <button class="row" data-a="rTerms" style="gap:12px;margin-top:4px"><span class="m-check ${p.terms ? 'on' : ''}">${p.terms ? ic('check') : ''}</span><span class="t-body" style="color:var(--a-t1)">Acepto los <span class="c-brand">términos y condiciones</span></span></button>`;
        foot = `<button class="m-btn pri" data-a="rCreate" ${p.pwd && p.pwd2 && p.terms && (E.on('sec-otp') || p.sq) ? '' : 'disabled'}>Validar y crear cuenta</button>`;
      }
      return `${c.topTitle('Crear cuenta', { backA: 'rBack' })}<div class="m-body has-foot">${c.steps(p.step, REG)}${body}</div><div class="m-foot flat">${foot}</div>`;
    },
    mount(app, view, p) {
      if (p.step === 3 && !app.still && p.left > 0 && !p._tick) {
        p._tick = true;
        const tick = () => {
          if (app.cur.p !== p || p.step !== 3) { p._tick = false; return; }
          p.left -= 1; const n = view.querySelector('[data-countdown]');
          if (p.left <= 0) { p._tick = false; app.render(null); return; }
          if (n) n.textContent = `Reenviar código en 0:${String(p.left).padStart(2, '0')}`;
          app.later(tick, 1000);
        };
        app.later(tick, 1000);
      }
    },
    actions: {
      rBack(app) { const p = app.cur.p; if (p.step > 1) app.set({ step: p.step - 1 }); else app.back(); },
      rDocType(app) { app.sheet('pick', { title: 'Tipo de documento', sub: 'Elige el documento con el que deseas continuar', value: app.cur.p.docType, items: app.data.catalogs.docTypes }, v => app.set({ docType: v })); },
      rCountry(app) { app.sheet('pick', { title: 'País del documento', sub: 'Elige el país con el que deseas continuar', value: app.cur.p.country, search: true, searchPh: 'Buscar país', tall: true, items: app.data.catalogs.countries }, v => app.set({ country: v })); },
      rDoc(app) {
        const p = app.cur.p; if (p.doc) return;
        app.set({ doc: true, validating: true, docType: p.docType || 'Cédula', country: p.country || 'República Dominicana' });
        app.later(() => { if (app.cur.p === p) app.set({ validating: false, validated: true }); }, app.still ? 0 : 1100);
      },
      rNext(app) { app.set({ step: 2 }); },
      rMailFill(app) { const u = app.data.user; app.set({ mail: u.email, mail2: u.email, tel: u.phone }); },
      rSend(app) { const p = app.cur.p; if (!p.mail) { const u = app.data.user; Object.assign(p, { mail: u.email, mail2: u.email, tel: u.phone }); } app.set({ step: 3, left: 58, otp: '' }); app.toast('Te enviamos un código a tu correo', 'mail'); },
      rOtp(app, ds, t) { const v = t.value.replace(/\D/g, '').slice(0, 6); app.set({ otp: v }); },
      rOtpFill(app) {
        const p = app.cur.p, code = '458213'; let i = (p.otp || '').length;
        const step = () => { if (app.cur.p !== p || i >= 6) return; i += 1; app.set({ otp: code.slice(0, i) }); app.later(step, 110); };
        if (app.still) app.set({ otp: code }); else step();
      },
      rResend(app) { app.set({ left: 58 }); app.toast('Código reenviado', 'send'); },
      rBack2(app) { app.set({ step: 2 }); },
      rLinked(app) { app.busy('Validando…', 600).then(() => { app.set({ step: 4 }); app.toast('Correo validado'); }); },
      rResendLink(app) { app.toast('Te reenviamos el enlace', 'mail'); },
      rSqFill(app) { app.set({ sq: true }); },
      rVerify(app) { app.busy('Verificando código…', 800).then(() => { app.set({ step: 4 }); app.toast('Código verificado'); }); },
      rPwd(app) { app.set({ pwd: true }); },
      rPwd2(app) { app.set({ pwd2: true }); },
      rTerms(app) { app.set({ terms: !app.cur.p.terms }); },
      rCreate(app) {
        app.busy('Creando tu cuenta…', 1200).then(() => {
          app.replace('registerContracts', {});
        });
      }
    }
  };
  /* Bienvenida: contratos encontrados a nombre del cliente o asociar el primero.
     Cada cuenta debe tener al menos un contrato asociado. */
  S.registerContracts = {
    noTabs: true,
    render(app, p) {
      const u = app.data.user;
      const found = p.none ? [] : app.data.contracts.filter(ct => ct.holder === u.name || ct.extra);
      if (p.sel === undefined) p.sel = found.map(ct => ct.nic);
      const n = p.sel.length;
      const head = `<div style="display:grid;justify-items:center;text-align:center;gap:8px;margin-top:6px">
          <span class="m-donecheck" style="margin:0">${ic('check')}</span>
          <div class="m-doneh">¡Bienvenida, ${esc(u.first)}!</div>
          <p class="t-body">Tu cuenta fue creada. Solo falta asociar tus contratos.</p></div>`;
      if (p.none) {
        const ok = E.assocReady(p);
        return `<div class="m-body has-foot no-tabs">${head}
          <div class="m-banner warn">${ic('search')}<span class="col"><b>No encontramos contratos a tu nombre</b><p>¿Qué contrato deseas asociar? Cada cuenta debe tener al menos un contrato asociado.</p></span></div>
          ${E.assocForm(app, p)}
        </div><div class="m-foot flat"><button class="m-btn pri" data-a="rcAssoc" ${ok ? '' : 'disabled'}>Asociar contrato y continuar</button></div>`;
      }
      return `<div class="m-body has-foot no-tabs">${head}
        <div class="m-card stack" style="gap:6px"><b class="t-h3">Encontramos ${found.length} contratos a tu nombre</b><span class="t-sm">¿Deseas asociarlos a tu cuenta? Puedes desmarcar los que no quieras gestionar desde la app.</span></div>
        <div class="row between"><span class="t-sm">${n} de ${found.length} seleccionados</span><button class="c-brand" style="font-weight:600;font-size:14px" data-a="rcAll">${n === found.length ? 'Quitar todos' : 'Seleccionar todos'}</button></div>
        ${found.map(ct => { const on = p.sel.includes(ct.nic); return `<button class="m-row ${on ? 'sel' : ''}" data-a="rcToggle" data-nic="${ct.nic}"><span class="m-check ${on ? 'on' : ''}">${on ? ic('check') : ''}</span>
          <span class="col"><b>${esc(ct.alias)}</b><small>${ct.nic} · ${esc(ct.address.replace(/\.\s*ZONA.*$/, ''))}</small></span>${E.typePill(ct)}</button>`; }).join('')}
        <button class="m-link" data-a="go" data-to="addContract" data-p="${E.j({ fromRegister: true })}" style="height:36px">${ic('plus')}Asociar otro contrato</button>
        ${n ? '' : `<span class="m-hint bad" style="justify-content:center">${ic('alert-circle')}Selecciona al menos un contrato para continuar</span>`}
      </div><div class="m-foot flat"><button class="m-btn pri" data-a="rcConfirm" ${n ? '' : 'disabled'}>Asociar ${n} contrato${n === 1 ? '' : 's'}</button></div>`;
    },
    actions: {
      rcToggle(app, ds) { const s = new Set(app.cur.p.sel); s.has(ds.nic) ? s.delete(ds.nic) : s.add(ds.nic); app.set({ sel: [...s] }); },
      rcAll(app) { const u = app.data.user, all = app.data.contracts.filter(ct => ct.holder === u.name || ct.extra).map(ct => ct.nic); app.set({ sel: app.cur.p.sel.length === all.length ? [] : all }); },
      rcConfirm(app) {
        const sel = app.cur.p.sel;
        app.busy('Asociando tus contratos…', 1000).then(() => {
          app.data.contracts = app.data.contracts.filter(ct => sel.includes(ct.nic));
          app.replace('registerDone', { count: sel.length });
        });
      },
      rcAssoc(app) {
        const p = app.cur.p;
        app.busy('Validando NIC y referencia de pago…', 1100).then(() => {
          app.data.contracts = [E.newAssocContract(app, p)];
          app.replace('registerDone', { count: 1 });
        });
      }
    }
  };
  S.registerDone = {
    noTabs: true,
    render(app, p) {
      const n = p.count || app.data.contracts.length;
      return `<div class="m-body no-tabs m-done" style="padding-top:60px">
        <span class="m-donecheck">${ic('check')}</span>
        <div class="m-doneh">¡Tu cuenta está lista!</div>
        <p class="t-body">Asociaste ${n} contrato${n === 1 ? '' : 's'}. Ya puedes pagar, recargar y reportar desde tu teléfono.</p>
        ${E.on('sec-biometria') ? `<div class="m-card" style="width:100%;text-align:left;display:flex;gap:14px;align-items:center;margin-top:10px">
          <span class="bolt maint">${ic('scan-face')}</span><span class="col"><b class="t-sub">Entra más rápido con Face ID</b><span class="t-sm">La próxima vez no tendrás que escribir tu contraseña.</span></span></div>
        <div style="flex:1"></div>
        <button class="m-btn pri" data-a="dFace">${ic('scan-face')}Activar Face ID</button>
        <button class="m-btn ghost" data-a="dLater">Ahora no</button>` : '<div style="flex:1"></div><button class="m-btn pri" data-a="dLater">Ir al inicio</button>'}</div>`;
    },
    actions: {
      dFace(app) { app.faceId().then(() => { app.s.prefs.faceId = true; app.login(); app.toast('Face ID activado'); }); },
      dLater(app) { app.login(); }
    }
  };

  /* ---------- Recuperar contraseña ---------- */
  S.recover = {
    noTabs: true,
    render(app, p) {
      const u = app.data.user; let body = '', foot = '';
      if (p.step === 1) {
        body = `<div class="t-h1" style="margin-top:8px">Recupera tu acceso</div>
          <p class="t-body">Ingresa tu documento o correo. ${E.on('sec-otp') ? 'Te enviaremos un código para confirmar que eres tú; ya no usamos preguntas de seguridad.' : 'Te enviaremos un enlace al correo de tu cuenta para crear una nueva contraseña.'}</p>
          ${c.secure({ label: 'Documento o correo', value: p.id ? u.email : '', ph: 'Cédula, pasaporte o correo', a: 'vId', fillLabel: 'Usar de prueba' })}`;
        foot = `<button class="m-btn pri" data-a="vSend" ${p.id ? '' : 'disabled'}>${E.on('sec-otp') ? 'Enviar código' : 'Enviar enlace'}</button>`;
      } else if (p.step === 2 && !E.on('sec-otp')) {
        body = `<div class="t-h1" style="margin-top:8px">Revisa tu correo</div>
          <div class="m-banner navy">${ic('mail')}<span class="col"><b>Te enviamos un enlace</b><p>Ábrelo desde este teléfono para crear tu nueva contraseña. Vence en 24 horas.</p></span></div>
          <button class="m-link" data-a="vLinked" style="height:30px">¿Sin acceso al correo? Responde tus preguntas de seguridad</button>`;
        foot = `<button class="m-btn pri" data-a="vLinked">Abrir el enlace (simular)</button>`;
      } else if (p.step === 2) {
        const code = p.otp || '';
        body = `<div class="t-h1" style="margin-top:8px">Confirma tu código</div>
          <p class="t-body" style="font-weight:600">Enviamos un código de 6 dígitos al ${esc(u.phone)}</p>
          <label style="position:relative;display:block;margin-top:8px"><div class="m-otp">${[0, 1, 2, 3, 4, 5].map(i => `<span class="${i === code.length ? 'cur' : ''} ${code.length === 6 ? 'ok' : ''}">${esc(code[i] || '')}</span>`).join('')}</div>
            <input id="v-otp" data-in="vOtp" inputmode="numeric" maxlength="6" value="${esc(code)}" aria-label="Código de verificación" style="position:absolute;inset:0;opacity:0;font-size:16px"></label>
          <button class="m-link" data-a="vFill" style="height:30px">${ic('wand')}Usar código de prueba</button>`;
        foot = `<button class="m-btn pri" data-a="vVerify" ${code.length === 6 ? '' : 'disabled'}>Verificar</button>`;
      } else {
        body = `<div class="t-h1" style="margin-top:8px">Crea una nueva contraseña</div>
          ${c.secure({ label: 'Nueva contraseña', value: p.pwd ? '••••••••••' : '', ph: 'Ingresa tu contraseña', a: 'vPwd', fillLabel: 'Usar de prueba' })}
          ${c.secure({ label: 'Verifica tu contraseña', value: p.pwd ? '••••••••••' : '', ph: 'Repite tu contraseña', a: 'vPwd', fillLabel: 'Usar de prueba' })}`;
        foot = `<button class="m-btn pri" data-a="vSave" ${p.pwd ? '' : 'disabled'}>Guardar contraseña</button>`;
      }
      return `${c.topTitle('Recuperar contraseña')}<div class="m-body has-foot">${body}</div><div class="m-foot flat">${foot}</div>`;
    },
    actions: {
      vId(app) { app.set({ id: true }); },
      vSend(app) { app.set({ step: 2 }); app.toast(E.on('sec-otp') ? 'Código enviado por SMS' : 'Te enviamos un enlace al correo', 'send'); },
      vLinked(app) { app.busy('Abriendo…', 500).then(() => app.set({ step: 3 })); },
      vOtp(app, ds, t) { app.set({ otp: t.value.replace(/\D/g, '').slice(0, 6) }); },
      vFill(app) { app.set({ otp: '731904' }); },
      vVerify(app) { app.busy('Verificando…', 700).then(() => app.set({ step: 3 })); },
      vPwd(app) { app.set({ pwd: true }); },
      vSave(app) { app.busy('Guardando…', 800).then(() => { app.back(); app.toast('Contraseña actualizada'); }); }
    }
  };

  /* ---------- Más información (sin sesión y desde Perfil) ---------- */
  S.moreInfo = {
    noTabs: false,
    render(app) {
      const ext = name => ({ a: 'ext', ds: `data-name="${name}"` });
      return `${c.topTitle('Más información')}<div class="m-body ${app.s.logged ? '' : 'no-tabs'}">
        <div class="m-24"><b>CENTRO DE ATENCIÓN 24/7</b><span class="num">809-683-9393 · también por WhatsApp</span>
          <button class="m-btn pri" data-a="call">${ic('phone')}Llamar ahora</button></div>
        <div class="sec-title">Información</div>
        ${c.menu([{ icon: 'map-pin', title: 'Canales de pago', sub: 'Oficinas, puntos de pago y bancos', to: 'channels' }])}
        <div class="sec-title">Informaciones generales</div>
        ${c.menu([{ icon: 'file-text', title: 'Servicios', sub: 'Trámites que puedes hacer con Edesur', to: 'servicesInfo' }, { icon: 'mail', title: 'Buzón de sugerencias', sub: 'Cuéntanos cómo mejorar', to: 'suggestions' }])}
        <div class="sec-title">Chat</div>
        ${c.menu([Object.assign({ icon: 'whatsapp', title: 'WhatsApp' }, ext('WhatsApp')), Object.assign({ icon: 'message-circle', title: 'Messenger' }, ext('Messenger'))])}
        <div class="sec-title">Redes sociales</div>
        ${c.menu([Object.assign({ icon: 'instagram', title: 'Instagram' }, ext('Instagram')), Object.assign({ icon: 'facebook', title: 'Facebook' }, ext('Facebook')), Object.assign({ icon: 'x-logo', title: 'X' }, ext('X'))])}
        <p class="m-version">VERSIÓN 2.0</p></div>`;
    },
    actions: {
      call(app) { app.dialog({ icon: 'phone', kind: 'ok', title: 'Centro de atención 24/7', text: 'En la app real este botón abre el marcador con el <b>809-683-9393</b>.', ok: 'Entendido', cancel: false }); },
      ext(app, ds) { app.toast(`En la app real se abre ${ds.name}`, 'external-link'); }
    }
  };
  S.channels = {
    render(app, p) {
      const kind = p.kind || 'of', q = (p.q || '').toLowerCase();
      const all = {
        of: [['Oficina Comercial Naco', 'Distrito Nacional', '1.2 km', 'Abierta · cierra 5:00 p.m.'], ['Oficina Comercial Herrera', 'Santo Domingo Oeste', '6.8 km', 'Abierta · cierra 5:00 p.m.'], ['Oficina Comercial San Cristóbal', 'San Cristóbal', '27 km', 'Abierta · cierra 5:00 p.m.'], ['Oficina Comercial Baní', 'Peravia', '61 km', 'Abierta · cierra 4:30 p.m.']],
        pp: [['Farmacia del sector', 'Ens. Naco', '0.4 km', 'Pagos y recargas'], ['Supermercado de la avenida', 'Piantini', '1.1 km', 'Pagos y recargas'], ['Colmado autorizado', 'Gazcue', '2.3 km', 'Recargas prepago']],
        bk: [['Banco Popular', 'App, internet y sucursales', '', 'Pago de facturas'], ['Banreservas', 'App, internet y sucursales', '', 'Pago de facturas'], ['Banco BHD', 'App e internet', '', 'Pago de facturas'], ['Qik Banco Digital', 'App', '', 'Pago de facturas']]
      }[kind].filter(r => !q || (r[0] + r[1]).toLowerCase().includes(q));
      return `${c.topTitle('Canales de pago')}<div class="m-body ${app.s.logged ? '' : 'no-tabs'}">
        <label class="m-search">${ic('search')}<input id="ch-q" data-in="field" data-k="q" value="${esc(p.q || '')}" placeholder="Buscar por nombre o sector" autocomplete="off"></label>
        ${c.seg([['of', 'Oficinas'], ['pp', 'Puntos de pago'], ['bk', 'Bancos']], kind, 'seg', 'kind')}
        <div class="m-list">${all.map(r => `<div class="m-row"><span class="bolt sm maint">${ic(kind === 'bk' ? 'building' : 'map-pin')}</span><span class="col"><b>${esc(r[0])}</b><small>${esc(r[1])}${r[2] ? ' · ' + r[2] : ''}</small><small class="c-ok" style="font-weight:600">${esc(r[3])}</small></span>${kind === 'bk' ? '' : `<button class="m-circ" style="position:static;margin:0" data-a="toast" data-msg="En la app real se abre la ruta en el mapa" aria-label="Cómo llegar">${ic('navigation')}</button>`}</div>`).join('') || c.empty('search', 'Sin resultados')}</div>
        <p class="t-xs" style="text-align:center">Ubicaciones de ejemplo para la demostración.</p></div>`;
    },
    actions: { field(app, ds, t) { app.set({ q: t.value }); } }
  };
  S.servicesInfo = {
    render(app) {
      const rows = [['file-plus', 'Nuevo contrato', 'Solicítalo desde la app con tus documentos'], ['users', 'Cambio de titular', 'Actualiza el titular de un contrato'], ['power', 'Reconexión', 'Restablece el servicio tras pagar'], ['gauge', 'Medidor prepago', 'Cambia tu contrato a prepago'], ['receipt', 'Factura digital', 'Recibe tu factura por correo']];
      return `${c.topTitle('Servicios')}<div class="m-body ${app.s.logged ? '' : 'no-tabs'}"><p class="t-body">Trámites que puedes hacer con Edesur. Los marcados como “En la app” se completan sin ir a una oficina.</p>
        <div class="m-list">${rows.map((r, i) => `<div class="m-row"><span class="bolt sm maint">${ic(r[0])}</span><span class="col"><b>${r[1]}</b><small>${r[2]}</small></span>${i < 2 ? c.pill('En la app', 'p-ok') : c.pill('Oficina', 'p-neu')}</div>`).join('')}</div></div>`;
    }
  };
  S.suggestions = {
    render(app, p) {
      return `${c.topTitle('Buzón de sugerencias')}<div class="m-body has-foot ${app.s.logged ? '' : 'no-tabs'}">
        ${c.field({ label: 'Tipo de mensaje', value: esc(p.kind || ''), ph: 'Selecciona', a: 'sKind' })}
        <div class="m-field"><span class="m-label">Mensaje</span><label class="m-inp area"><textarea id="s-msg" data-in="field" data-k="msg" placeholder="Escribe tu sugerencia">${esc(p.msg || '')}</textarea></label></div></div>
        <div class="m-foot flat"><button class="m-btn pri" data-a="sSend" ${p.kind ? '' : 'disabled'}>Enviar</button></div>`;
    },
    actions: {
      sKind(app) { app.sheet('pick', { title: 'Tipo de mensaje', value: app.cur.p.kind, items: [{ v: 'Sugerencia', icon: 'lightbulb' }, { v: 'Felicitación', icon: 'star' }, { v: 'Queja', icon: 'message-circle' }] }, v => app.set({ kind: v })); },
      sSend(app) { app.busy('Enviando…', 700).then(() => { app.back(); app.toast('Gracias. Recibimos tu mensaje'); }); }
    }
  };
})();
