/* Acceso: inicio de sesión, registro (persona y gran cliente), recuperación y ayuda sin sesión. */
(function () {
  'use strict';
  const { c, ic, esc } = W;
  const u = () => W.data.user;

  const brand = (title, text) => `<section class="auth-brand">
      <img class="logo" src="img/logo-edesur-blanco.png" alt="Edesur Dominicana">
      <h1>${title}</h1><p>${text}</p>
      <div class="auth-links">
        <button data-a="infoSheet" data-k="canales">${ic('map-pin')}<span><b>Canales de pago</b><small>Oficinas, puntos y bancos</small></span></button>
        <button data-a="infoSheet" data-k="atencion">${ic('headset')}<span><b>Atención 24/7</b><small>809-683-9393</small></span></button>
        <button data-a="infoSheet" data-k="redes">${ic('whatsapp')}<span><b>WhatsApp y redes</b><small>Escríbenos cuando quieras</small></span></button>
        <button data-a="infoSheet" data-k="app">${ic('smartphone')}<span><b>Descarga la app</b><small>App Store y Google Play</small></span></button>
      </div>
    </section>`;
  const shell = (title, text, form) => `<div class="auth">${brand(title, text)}<section class="auth-form"><div class="top-acts"><button class="btn ter sm" data-a="theme">${ic('moon', 'sm')}Tema</button></div><div class="inner">${W.s.maint.notice ? c.banner({ kind: 'warn', icon: 'calendar-clock', title: 'Mantenimiento programado', body: 'Sábado 18 de octubre de 10:00 p. m. a 2:00 a. m. Realiza tus pagos antes.' }) + '<div style="height:18px"></div>' : ''}${form}</div><div class="bottom">Oficina Virtual 2.0 · prototipo con datos ficticios</div></section></div>`;

  /* ---------- Iniciar sesión ---------- */
  W.route('acceso', {
    public: true, title: 'Iniciar sesión',
    render(p) {
      const remembered = W.s.prefs.remember && !p.other;
      return shell('La oficina de Edesur, <em>igual en la web</em> que en tu celular.', 'Paga, recarga, reporta averías y da seguimiento a tus solicitudes desde cualquier dispositivo, con la misma cuenta y la misma experiencia.',
        `<h2>Iniciar sesión</h2><p class="t-body" style="margin-bottom:22px">${remembered ? `Hola de nuevo, <b>${esc(u().first)}</b>.` : 'Usa tu usuario o tu correo.'}</p>
        <div class="stack">
          ${remembered ? `<div class="opt on" style="cursor:default"><span class="w-avatar">CP</span><span class="col grow"><b>@${esc(u().user)}</b><small>Usuario recordado en este navegador</small></span><button class="btn ter sm" data-a="otherUser">Cambiar</button></div>` : c.input({ id: 'lg-user', label: 'Usuario o correo', value: p.user || '', ph: 'Ingresa tu usuario o correo', ac: 'username' })}
          ${c.input({ id: 'lg-pass', label: 'Contraseña', type: p.show ? 'text' : 'password', value: p.pass || '', ph: 'Ingresa tu contraseña', ac: 'current-password', after: `<button data-a="showPass" aria-label="Mostrar contraseña" class="c-t2">${ic(p.show ? 'eye' : 'lock', 'sm')}</button>` })}
          <div class="row between"><button class="row" data-a="remember" style="gap:10px">${c.check(W.s.prefs.remember)}<span>Recordar usuario</span></button><button class="btn ter sm" data-go="recuperar">¿Olvidaste tu contraseña?</button></div>
          ${p.err ? c.banner({ kind: 'bad', icon: 'alert-circle', title: 'Usuario o contraseña incorrectos', body: 'Te quedan 2 intentos antes de bloquear el acceso por 15 minutos.' }) : ''}
          ${c.btn('Iniciar sesión', { a: 'doLogin', block: true })}
          <button class="btn sec block" data-a="fillLogin">${ic('wand', 'sm')}Usar datos de prueba</button>
          <div class="row" style="justify-content:center;gap:6px;margin-top:6px"><span class="t-sm">¿No tienes cuenta?</span><button class="btn ter sm" data-go="registro">Crear cuenta</button></div>
          <div class="row" style="justify-content:center"><button class="btn ter sm" data-go="registro" data-q='{"tipo":"empresa"}'>${ic('building', 'sm')}Registro de grandes clientes</button></div>
        </div>`);
    }
  });
  Object.assign(W.actions, {
    otherUser() { W.set({ other: true }); },
    showPass() { W.set({ show: !W.p.show }); },
    remember() { W.s.prefs.remember = !W.s.prefs.remember; W.render(); },
    fillLogin() { W.set({ user: 'cpena', pass: '••••••••••', other: W.p.other }); },
    doLogin() {
      const p = W.p;
      if (!p.pass) { W.set({ err: true }); return; }
      W.busy('Validando…', 800).then(() => { W.s.logged = true; W.go('inicio'); W.later(() => W.toast(`Bienvenida, ${u().first}`, 'check-circle'), 300); });
    },
    infoSheet(ds) { W.info(ds.k); }
  });

  /* Información sin sesión: misma fuente para el login, Perfil › Ayuda y la app. */
  W.info = k => {
    const blocks = {
      canales: { title: 'Canales de pago', sub: 'Oficinas comerciales, puntos de pago y bancos', body: `<div class="stack8">${[['Oficina comercial Av. Independencia', 'Lun. a vie. 8:00 a. m. – 5:00 p. m.'], ['Oficina comercial Los Alcarrizos', 'Lun. a sáb. 8:00 a. m. – 4:00 p. m.'], ['Punto de pago Plaza Duarte', 'Todos los días 9:00 a. m. – 7:00 p. m.']].map(o => `<div class="opt">${ic('map-pin')}<span class="col"><b>${o[0]}</b><small>${o[1]}</small></span></div>`).join('')}<div class="t-sm" style="margin-top:6px">Bancos: ${W.data.catalogs.banks.slice(0, 8).join(', ')} y más.</div></div>` },
      atencion: { title: 'Atención 24/7', sub: 'Para averías y emergencias', body: `<div class="stack">${c.banner({ kind: 'brand', icon: 'phone', title: '809-683-9393', body: 'Disponible las 24 horas, los 7 días.' })}${c.banner({ icon: 'siren', kind: 'bad', title: '¿Cables caídos o fuego?', body: 'Aléjate del área y llama de inmediato.' })}</div>` },
      redes: { title: 'WhatsApp y redes', sub: 'Canales oficiales de Edesur', body: `<div class="menu">${[['whatsapp', 'WhatsApp', '809-683-9393'], ['message-circle', 'Messenger', 'Edesur Dominicana'], ['facebook', 'Facebook', '@EdesurRD'], ['instagram', 'Instagram', '@edesurrd'], ['x-logo', 'X', '@EdesurRD']].map(m => `<button><span class="mi">${ic(m[0], 'sm')}</span><span class="col"><b>${m[1]}</b><small>${m[2]}</small></span>${ic('external-link', 'sm chev')}</button>`).join('')}</div>` },
      app: { title: 'Descarga la app', sub: 'La misma cuenta en tu celular', body: `<div class="stack">${c.banner({ kind: 'brand', icon: 'smartphone', title: 'Edesur Móvil 2.0', body: 'Mismo diseño, mismas funciones y Face ID. Busca "Edesur" en App Store o Google Play.' })}</div>` }
    };
    W.sheet(blocks[k]);
  };

  /* ---------- Registro ---------- */
  const REG = () => !W.on('sec-otp') ? ['Documento', 'Contacto', 'Acceso', 'Validar correo'] : ['Documento', 'Contacto', 'Verificar correo', 'Acceso'];
  const SQ = ['¿Cuál fue el nombre de tu primera mascota?', '¿En qué ciudad naciste?', '¿Cuál es tu comida favorita?'];
  const found = () => W.data.contracts.filter(x => x.holder === u().name).slice(0, 4);
  W.route('registro', {
    public: true, title: 'Crear cuenta',
    render(p, q) {
      const emp = q.tipo === 'empresa';
      p.step = p.step || 1;
      let body = '';
      if (p.step === 1) body = `<div class="stack">
          ${c.field({ label: 'Tipo de documento', value: p.doc || (emp ? 'RNC' : 'Cédula'), a: 'regDocType' })}
          ${c.input({ id: 'rg-doc', label: emp ? 'Número de RNC' : 'Número de documento', value: p.docn || '', ph: emp ? '1-01-00000-0' : '000-0000000-0', mode: 'numeric', after: `<button class="btn ter sm" data-a="regValidate">Validar</button>`, state: p.valid ? 'ok' : '', hint: p.valid ? `${ic('check-circle', 'sm')}Documento válido: ${emp ? 'Comercial Peña SRL' : esc(u().name)}` : 'Validamos el documento con la Junta Central Electoral y precargamos tus datos.', hintKind: p.valid ? 'ok' : '' })}
          ${emp ? c.input({ id: 'rg-co', label: 'Persona de contacto', value: p.valid ? esc(u().name) : '', ph: 'Nombre y apellido' }) : ''}
          ${c.btn('Continuar', { a: 'regNext', block: true, disabled: !p.valid })}</div>`;
      if (p.step === 2) body = `<div class="stack">${c.input({ id: 'rg-mail', label: 'Correo electrónico', value: p.mail || u().email, mode: 'email' })}${c.input({ id: 'rg-mail2', label: 'Confirma tu correo', value: p.mail2 || u().email, mode: 'email', state: 'ok' })}<div class="fgrid">${c.input({ id: 'rg-cel', label: 'Celular', value: u().phone, mode: 'tel' })}${c.input({ id: 'rg-tel', label: 'Teléfono adicional (opcional)', value: '', ph: '(000) 000-0000', mode: 'tel' })}</div>${c.btn(!W.on('sec-otp') ? 'Continuar' : 'Enviar código al correo', { a: 'regNext', block: true, icon: !W.on('sec-otp') ? '' : 'send' })}</div>`;
      const otpBody = () => { const code = p.code || ''; return `<div class="stack"><p class="t-body">Enviamos un código de 6 dígitos a <b>${esc(p.mail || u().email)}</b>. Vence en 5 minutos.</p><div class="otp">${[0, 1, 2, 3, 4, 5].map(i => `<span class="${i === code.length ? 'f' : ''}">${code[i] || ''}</span>`).join('')}</div><button class="btn sec block" data-a="regCode">${ic('wand', 'sm')}Usar código de prueba</button>${c.btn('Verificar', { a: 'regNext', block: true, disabled: code.length < 6 })}</div>`; };
      const accBody = () => `<div class="stack">${c.input({ id: 'rg-user', label: 'Nombre de usuario', value: p.user || 'cpena', hint: `${ic('check-circle', 'sm')}Disponible`, hintKind: 'ok' })}<div class="fgrid">${c.input({ id: 'rg-p1', label: 'Contraseña', type: 'password', value: '••••••••••' })}${c.input({ id: 'rg-p2', label: 'Confirma la contraseña', type: 'password', value: '••••••••••', state: 'ok' })}</div><span class="hint ok">${ic('check-circle', 'sm')}Mínimo 8 caracteres, con letras y números</span>${sqBlock()}<button class="row" data-a="regTerms" style="gap:10px">${c.check(p.terms)}<span>Acepto los <a href="#" onclick="return false">términos y condiciones</a></span></button><div class="opt" style="max-width:300px">${c.check(p.robot)}<button data-a="regRobot" class="grow" style="text-align:left">No soy un robot</button><span class="t-xs">reCAPTCHA</span></div>${c.btn('Crear cuenta', { a: 'regFinish', block: true, disabled: !p.terms || !p.robot || (!W.on('sec-otp') && !(p.sq || []).filter(Boolean).length) })}</div>`;
      /* V1: el registro actual (Register/PostRegister) pide 3 preguntas de seguridad; se mantienen hasta que exista el código (fase 2). */
      const sqBlock = () => !W.on('sec-otp') ? `<div class="field"><span class="lbl">Preguntas de seguridad</span><div class="stack8">${[0, 1, 2].map(i => `<div class="fgrid">${c.field({ value: (p.sq || [])[i] ? esc(SQ[i]) : '', ph: 'Elige la pregunta ' + (i + 1), a: 'regSq', ds: `data-i="${i}"` })}${c.input({ id: 'rg-sa' + i, k: 'sa' + i, value: (p.sq || [])[i] ? 'respuesta' : '', ph: 'Respuesta', type: 'password' })}</div>`).join('')}</div><button class="btn ter sm" data-a="regSqFill" style="align-self:flex-start">${ic('wand', 'sm')}Usar respuestas de prueba</button></div>` : '';
      const linkBody = () => `<div class="stack"><div class="donecheck" style="background:var(--a-navy-soft);color:var(--a-navy)">${ic('mail')}</div><p class="t-body" style="text-align:center">Te enviamos un enlace de validación a <b>${esc(p.mail || u().email)}</b>. Ábrelo para activar tu cuenta.</p>${c.btn('Ya validé mi correo (simular el enlace)', { a: 'regLinked', block: true })}<button class="btn sec block" data-a="regResend">${ic('refresh', 'sm')}Reenviar el correo</button><span class="t-xs" style="text-align:center">¿No lo ves? Revisa la carpeta de correo no deseado.</span></div>`;
      if (p.step === 3) body = !W.on('sec-otp') ? accBody() : otpBody();
      if (p.step === 4) body = !W.on('sec-otp') ? linkBody() : accBody();
      if (p.step === 5) {
        const list = found(); p.pick = p.pick || list.map(x => x.nic);
        body = `<div class="stack"><div class="donecheck">${ic('check')}</div><h2 style="text-align:center;margin:0">Tu cuenta está lista</h2><p class="t-body" style="text-align:center">Encontramos ${list.length} contratos a tu nombre. Elige cuáles quieres ver en tu cuenta.</p>
          <div class="stack8">${list.map(x => `<button class="opt ${p.pick.includes(x.nic) ? 'on' : ''}" data-a="regPick" data-nic="${x.nic}">${c.check(p.pick.includes(x.nic))}${c.bolt(x, true)}<span class="col grow"><b>${esc(x.address.split(',')[0])}</b><small>NIC ${x.nic} · ${x.type === 'prepago' ? 'Prepago' : 'Pospago'}</small></span></button>`).join('')}</div>
          ${c.btn(`Asociar ${p.pick.length} contrato${p.pick.length === 1 ? '' : 's'} y entrar`, { a: 'regEnter', block: true, disabled: !p.pick.length })}
          <button class="btn sec block" data-go="perfil/contratos" data-q='{"add":1}' data-a="">Asociar otro con NIC y referencia de pago</button></div>`;
      }
      return shell(emp ? 'Registro de <em>grandes clientes</em>' : 'Crea tu cuenta en <em>minutos</em>.', emp ? 'Para empresas con RNC. Puedes agregar personas de contacto y gestionar todos los contratos de la empresa.' : 'Con tu documento te mostramos los contratos a tu nombre. Cada cuenta tiene al menos un contrato asociado.',
        `<div class="row between" style="margin-bottom:6px"><h2>${p.step === 5 ? 'Bienvenida' : emp ? 'Registro de empresa' : 'Crear cuenta'}</h2>${p.step < 5 ? c.seg([['persona', 'Persona'], ['empresa', 'Empresa']], emp ? 'empresa' : 'persona', 'regKind') : ''}</div>
        ${p.step < 5 ? c.steps(p.step, REG()) : ''}${body}
        ${p.step > 1 && p.step < 5 ? `<button class="btn ter sm" style="margin-top:12px" data-a="regBack">${ic('chevron-left', 'sm')}Atrás</button>` : ''}
        ${p.step === 1 ? `<div class="row" style="justify-content:center;gap:6px;margin-top:16px"><span class="t-sm">¿Ya tienes cuenta?</span><button class="btn ter sm" data-go="acceso">Iniciar sesión</button></div>` : ''}`);
    }
  });
  Object.assign(W.actions, {
    regKind(ds) { W.go('registro', ds.v === 'empresa' ? { tipo: 'empresa' } : undefined); },
    regDocType() { W.pick({ title: 'Tipo de documento', value: W.p.doc || 'Cédula', items: W.data.catalogs.docTypes.map(d => ({ v: d.v, sub: d.sub, icon: 'file-text' })) }, v => W.set({ doc: v })); },
    regValidate() { W.busy('Validando documento…', 700).then(() => W.set({ valid: true, docn: W.q.tipo === 'empresa' ? '1-31-45678-2' : u().doc })); },
    regNext() { W.set({ step: W.p.step + 1 }); },
    regBack() { W.set({ step: W.p.step - 1 }); },
    regCode() { let i = 0; const go = () => { if (i++ < 6) { W.set({ code: '482913'.slice(0, i) }); setTimeout(go, 90); } }; go(); },
    regTerms() { W.set({ terms: !W.p.terms }); },
    regRobot() { W.set({ robot: !W.p.robot }); },
    regFinish() { W.busy('Creando tu cuenta…', 900).then(() => W.set({ step: !W.on('sec-otp') ? 4 : 5 })); },
    regLinked() { W.busy('Validando…', 600).then(() => W.set({ step: 5 })); },
    regResend() { W.toast('Te reenviamos el correo de validación', 'mail'); },
    regSq(ds) { const i = +ds.i; W.pick({ title: 'Pregunta de seguridad ' + (i + 1), items: SQ.map((v, k) => ({ v: String(k), label: v, icon: 'help-circle' })) }, () => { W.p.sq = W.p.sq || []; W.p.sq[i] = true; W.render(); }); },
    regSqFill() { W.set({ sq: [true, true, true] }); },
    regPick(ds) { const a = W.p.pick; const i = a.indexOf(ds.nic); if (i < 0) a.push(ds.nic); else a.splice(i, 1); W.render(); },
    regEnter() { W.s.logged = true; W.go('inicio'); W.later(() => W.toast('Contratos asociados', 'check-circle'), 300); }
  });
  W.tours.register = () => { W.s.logged = false; W.go('registro'); setTimeout(() => W.set({ step: 5 }), 50); };

  /* ---------- Recuperar contraseña ---------- */
  W.route('recuperar', {
    public: true, title: 'Recuperar acceso',
    render(p) {
      p.step = p.step || 1;
      const code = p.code || '';
      const body = p.step === 1 ? `<div class="stack"><p class="t-body">Ingresa tu documento o tu correo. ${!W.on('sec-otp') ? 'Te enviaremos un enlace al correo de tu cuenta para crear una nueva contraseña.' : 'Te enviaremos un código para confirmar que eres tú; ya no usamos preguntas de seguridad.'}</p>${c.input({ id: 'rc-q', label: 'Documento o correo', value: p.q || '', ph: 'Cédula, pasaporte o correo' })}${c.btn(!W.on('sec-otp') ? 'Enviar enlace' : 'Enviar código', { a: 'rcNext', block: true, icon: 'send' })}</div>`
        : p.step === 2 && !W.on('sec-otp') ? `<div class="stack"><p class="t-body">Enviamos un enlace a <b>c•••••@ejemplo.com</b>. Ábrelo desde este dispositivo; vence en 24 horas.</p>${c.btn('Abrir el enlace (simular)', { a: 'rcNext', block: true })}<button class="btn ter sm" data-a="rcNext" style="align-self:center">¿No tienes acceso a tu correo? Responde tus preguntas de seguridad</button></div>`
        : p.step === 2 ? `<div class="stack"><p class="t-body">Enviamos un código de 6 dígitos a <b>c•••••@ejemplo.com</b>.</p><div class="otp">${[0, 1, 2, 3, 4, 5].map(i => `<span class="${i === code.length ? 'f' : ''}">${code[i] || ''}</span>`).join('')}</div><button class="btn sec block" data-a="rcCode">${ic('wand', 'sm')}Usar código de prueba</button>${c.btn('Continuar', { a: 'rcNext', block: true, disabled: code.length < 6 })}</div>`
        : p.step === 3 ? `<div class="stack">${c.input({ id: 'rc-p1', label: 'Nueva contraseña', type: 'password', value: '••••••••••' })}${c.input({ id: 'rc-p2', label: 'Confirma la contraseña', type: 'password', value: '••••••••••', state: 'ok' })}${c.btn('Guardar contraseña', { a: 'rcNext', block: true })}</div>`
        : `<div class="stack" style="text-align:center"><div class="donecheck">${ic('check')}</div><h2 style="margin:0">Contraseña actualizada</h2><p class="t-body">Ya puedes iniciar sesión con tu nueva contraseña.</p>${c.btn('Iniciar sesión', { go: 'acceso', block: true })}</div>`;
      return shell('Recupera tu acceso <em>sin llamar</em>.', !W.on('sec-otp') ? 'Te enviamos un enlace seguro a tu correo. Si tienes problemas, llama al 809-683-9393.' : 'Con un código de un solo uso confirmamos que eres tú. Si tienes problemas, llama al 809-683-9393.',
        `<h2>Recuperar acceso</h2>${p.step < 4 ? c.steps(p.step, ['Identifícate', !W.on('sec-otp') ? 'Enlace al correo' : 'Código', 'Nueva contraseña']) : ''}${body}${p.step < 4 ? `<button class="btn ter sm" style="margin-top:14px" data-go="acceso">${ic('chevron-left', 'sm')}Volver al inicio de sesión</button>` : ''}`);
    }
  });
  Object.assign(W.actions, {
    rcNext() { W.busy('Un momento…', 600).then(() => W.set({ step: W.p.step + 1 })); },
    rcCode() { let i = 0; const go = () => { if (i++ < 6) { W.set({ code: '305718'.slice(0, i) }); setTimeout(go, 90); } }; go(); }
  });

  /* ---------- Ayuda (con sesión) ---------- */
  W.route('ayuda', {
    sec: 'perfil', title: 'Ayuda y canales',
    render() {
      return c.ph('Ayuda y canales de atención', 'La misma información está disponible sin iniciar sesión, desde la pantalla de acceso.') + `<div class="grid g4">${[['canales', 'map-pin', 'Canales de pago', 'Oficinas, puntos y bancos'], ['atencion', 'headset', 'Atención 24/7', '809-683-9393'], ['redes', 'whatsapp', 'WhatsApp y redes', 'Canales oficiales'], ['app', 'smartphone', 'App móvil', 'La misma cuenta']].map(x => `<button class="qa" data-a="infoSheet" data-k="${x[0]}"><span class="qi">${ic(x[1])}</span><span class="col"><b>${x[2]}</b><small>${x[3]}</small></span></button>`).join('')}</div>
        <div class="card w-sec"><div class="card-h"><h2 class="w-h2">Preguntas frecuentes</h2></div><div class="menu">${['¿Cómo asocio un contrato?', '¿Qué es un abono y evita la suspensión?', '¿Cuánto tarda en acreditarse una recarga?', '¿Cómo valido una tarjeta nueva?'].map(t => `<button><span class="mi">${ic('help-circle', 'sm')}</span><b>${t}</b>${ic('chevron-down', 'sm chev')}</button>`).join('')}</div></div>`;
    }
  });
})();
