/* Catálogo único de funciones por fase. Lo leen el comparativo, la app (movil/) y la web (web/).
   Cambiar aquí la fase de una función la mueve en los dos canales a la vez.
   m = pantalla en la app (E.PhoneApp), w = ruta en la web (W). La administración puede reasignar fases desde el comparativo. */
(function () {
  'use strict';
  const PHASES = [
    { n: 1, name: 'Fase 1', title: 'Base renovada', color: '#CA5002',
      desc: 'Todo lo que hoy tienen la app y la Oficina Virtual, rediseñado e igual en los dos canales. Se suman el modo mantenimiento y avisos sencillos calculados en el frontend. Sin cambios de backend.',
      dep: 'Sin cambios de backend' },
    { n: 2, name: 'Fase 2', title: 'Seguridad', color: '#041E42',
      desc: 'Lo necesario para la aprobación del área de Seguridad: Face ID / huella, código de verificación en lugar de preguntas, dos pasos, dispositivos de confianza y protección técnica.',
      dep: 'Backend + Seguridad' },
    { n: 3, name: 'Fase 3', title: 'Contratos prepago', color: '#2B52B6',
      desc: 'Guardar los contratos prepago y ver su información: tipo, balance, energía en tránsito, si están energizados y el historial con código de aprobación.',
      dep: 'Ajustes de backend' },
    { n: 4, name: 'Fase 4', title: 'Mantenimientos y avisos', color: '#A24002',
      desc: 'Nuevo sistema de mantenimientos programados y sus notificaciones, avisos de averías en el sector y el resto de mejoras personalizadas.',
      dep: 'Programa nuevo + backend' }
  ];
  const MODS = { acceso: 'Acceso', seguridad: 'Seguridad', inicio: 'Inicio', pagos: 'Pagos', recargas: 'Recargas', servicios: 'Servicios', perfil: 'Perfil', avisos: 'Mantenimientos y avisos' };
  const F = [
    // ---------- Fase 1 · Acceso ----------
    { id: 'acc-login', mod: 'acceso', phase: 1, name: 'Inicio de sesión renovado', desc: 'Usuario o correo, recordar usuario y acceso a canales sin iniciar sesión.', today: 'App y web', m: { auth: 1, scr: 'welcome' }, w: { pub: 1, route: 'acceso' } },
    { id: 'acc-info', mod: 'acceso', phase: 1, name: 'Información sin sesión', desc: 'Atención 24/7, canales de pago, WhatsApp y redes desde la bienvenida.', today: 'Hoy dentro de la sesión', m: { auth: 1, scr: 'moreInfo' }, w: { pub: 1, route: 'acceso', act: 'info' } },
    { id: 'acc-registro', mod: 'acceso', phase: 1, name: 'Registro guiado', desc: 'Valida el documento y precarga los datos; confirma el correo con un enlace y mantiene las preguntas de seguridad hasta la fase 2.', today: 'App y web', m: { auth: 1, scr: 'register' }, w: { pub: 1, route: 'registro' } },
    { id: 'acc-contratos', mod: 'acceso', phase: 1, name: 'Contratos a tu nombre al registrarte', desc: 'Al crear la cuenta se muestran los contratos del documento para asociarlos. El servicio ya existe en la web.', today: 'Web', m: { auth: 1, scr: 'registerContracts' }, w: { pub: 1, route: 'registro', p: { step: 5 } } },
    { id: 'acc-empresas', mod: 'acceso', phase: 1, name: 'Registro de grandes clientes', desc: 'Empresas con RNC y personas de contacto. Existe hoy en la web; se lleva a la app en la misma fase.', today: 'Web', m: { auth: 1, scr: 'register' }, w: { pub: 1, route: 'registro', q: { tipo: 'empresa' } } },
    { id: 'acc-recuperar', mod: 'acceso', phase: 1, name: 'Recuperar acceso', desc: 'Con un enlace al correo o con las preguntas de seguridad, como hoy.', today: 'App y web', m: { auth: 1, scr: 'recover' }, w: { pub: 1, route: 'recuperar' } },
    // ---------- Fase 1 · Inicio ----------
    { id: 'ini-resumen', mod: 'inicio', phase: 1, name: 'Inicio con tus contratos', desc: 'Contratos deslizables en la app y en cuadrícula en la web, con deuda, vencimiento y el rayito de energizado o no energizado; accesos rápidos.', today: 'App y web', m: { tab: 'inicio', scr: 'home' }, w: { route: 'inicio' } },
    { id: 'ini-buscar', mod: 'inicio', phase: 1, name: 'Buscar entre todos los contratos', desc: 'Por NIC, alias o dirección.', today: 'Mejora de interfaz', m: { tab: 'inicio', scr: 'contracts' }, w: { route: 'contratos' } },
    { id: 'ini-detalle', mod: 'inicio', phase: 1, name: 'Detalle del contrato y consumo', desc: 'Deuda, facturas, estado del circuito del contrato elegido y gráfica de consumo en kWh o RD$.', today: 'App y web', m: { tab: 'inicio', scr: 'contract', p: { nic: '6100536' } }, w: { route: 'contratos', q: { nic: '6100536' } } },
    { id: 'ini-avisos', mod: 'inicio', phase: 1, name: 'Avisos sencillos', desc: 'Factura emitida, factura por vencer y varias facturas pendientes, calculados con los datos que ya se cargan.', today: 'Nuevo (sin backend)', m: { tab: 'inicio', scr: 'notifications' }, w: { route: 'inicio', pop: 'notif' } },
    { id: 'ini-mant', mod: 'inicio', phase: 1, name: 'Modo mantenimiento', desc: 'Global, por módulo y aviso programado, controlado desde la configuración remota.', today: 'Nuevo (sin backend)', m: { tab: 'pagos', scr: 'pagosHub', maint: 'pagos' }, w: { route: 'pagos', maint: 'pagos' } },
    { id: 'ini-tema', mod: 'inicio', phase: 1, name: 'Modo claro y oscuro', desc: 'Claro, oscuro o según el dispositivo.', today: 'Mejora de interfaz', m: { tab: 'perfil', scr: 'appearance' }, w: { route: 'perfil/apariencia' } },
    // ---------- Fase 1 · Pagos ----------
    { id: 'pag-cuenta', mod: 'pagos', phase: 1, name: 'Pagar varios contratos a la vez', desc: 'Todas las facturas de uno o varios contratos en un solo pago.', today: 'App (pago rápido) y web', m: { act: 'quickPay' }, w: { route: 'pagos', q: { todo: 1 } } },
    { id: 'pag-abono', mod: 'pagos', phase: 1, name: 'Abono identificado', desc: 'El pago parcial se distingue y advierte que no evita la suspensión.', today: 'App y web (sin identificar)', m: { tab: 'pagos', scr: 'abono', p: { nic: '6100536' } }, w: { route: 'pagos', q: { nic: '6100536', abono: 1 } } },
    { id: 'pag-tarjeta', mod: 'pagos', phase: 1, name: 'Vencimiento y CVV en cada pago', desc: 'Edesur no guarda el vencimiento ni el CVV: el cliente los escribe al pagar o recargar.', today: 'App y web', m: { act: 'quickPay' }, w: { route: 'pagos', q: { nic: '6100245' } } },
    { id: 'pag-expreso', mod: 'pagos', phase: 1, name: 'Pago expreso', desc: 'Pagar el contrato de otra persona con una tarjeta digitada.', today: 'App y web', m: { tab: 'pagos', scr: 'expressPay' }, w: { route: 'pagos/expreso' } },
    { id: 'pag-recurrentes', mod: 'pagos', phase: 1, name: 'Pagos recurrentes', desc: 'Días antes del corte, monto máximo y tarjeta.', today: 'App y web', m: { tab: 'pagos', scr: 'recurring' }, w: { route: 'pagos/recurrentes' } },
    { id: 'pag-tarjetas', mod: 'pagos', phase: 1, name: 'Tarjetas registradas', desc: 'Registrar con la cédula, validar con el cargo y eliminar; máximo 5.', today: 'App y web', m: { tab: 'pagos', scr: 'cards' }, w: { route: 'pagos/tarjetas' } },
    { id: 'pag-historial', mod: 'pagos', phase: 1, name: 'Historial de pagos y transacciones', desc: 'Por contrato, con exportación en la web.', today: 'App y web', m: { tab: 'pagos', scr: 'paymentHistory' }, w: { route: 'pagos/historial' } },
    { id: 'pag-duplicados', mod: 'pagos', phase: 1, name: 'Duplicados de factura', desc: 'Descargar o imprimir la factura de cualquier mes.', today: 'App y web', m: { tab: 'pagos', scr: 'duplicates' }, w: { route: 'pagos/facturas', q: { nic: '6100245' } } },
    // ---------- Fase 1 · Recargas ----------
    { id: 'rec-recargar', mod: 'recargas', phase: 1, name: 'Recargar por NIC', desc: 'Se escribe el NIC, se valida y se recarga con tarjeta registrada. Nuevo en la web.', today: 'App', m: { tab: 'recargas', scr: 'recharge' }, w: { route: 'recargas' } },
    { id: 'rec-balance', mod: 'recargas', phase: 1, name: 'Consultar balance', desc: 'Un contrato a la vez, escribiendo el NIC.', today: 'App', m: { tab: 'recargas', scr: 'balance' }, w: { route: 'recargas/balance', q: { nic: '6100427' } } },
    { id: 'rec-historial', mod: 'recargas', phase: 1, name: 'Historial de recargas', desc: 'Fecha, estado, monto y reenvío de recargas pendientes.', today: 'App', m: { tab: 'recargas', scr: 'rechargeHistory' }, w: { route: 'recargas/historial', q: { nic: '6100427' } } },
    // ---------- Fase 1 · Servicios ----------
    { id: 'srv-averia', mod: 'servicios', phase: 1, name: 'Reportar avería', desc: 'Motivos y submotivos en paneles con buscador; riesgo de vida con llamada al 24/7.', today: 'App y web', m: { tab: 'servicios', scr: 'averia' }, w: { route: 'servicios/averia' } },
    { id: 'srv-reclamo', mod: 'servicios', phase: 1, name: 'Reclamación', desc: 'Tipo, facturas, detalle y adjuntos.', today: 'App y web', m: { tab: 'servicios', scr: 'reclamo' }, w: { route: 'servicios/reclamo' } },
    { id: 'srv-nuevo', mod: 'servicios', phase: 1, name: 'Solicitud de nuevo contrato', desc: 'Cuatro pasos, con calles y documentos.', today: 'App y web', m: { tab: 'servicios', scr: 'newContract' }, w: { route: 'servicios/nuevo-contrato' } },
    { id: 'srv-seguimiento', mod: 'servicios', phase: 1, name: 'Seguimiento de solicitudes', desc: 'Averías, reclamaciones y solicitudes en un solo lugar. Las averías muestran número, tipo y causa.', today: 'App y web (por separado)', m: { tab: 'servicios', scr: 'tracking' }, w: { route: 'servicios/solicitudes' } },
    { id: 'srv-consumo', mod: 'servicios', phase: 1, name: 'Consumo y teleconsumo', desc: 'Mensual y diario (telemedido).', today: 'App y web', m: { tab: 'servicios', scr: 'consumption' }, w: { route: 'servicios/consumo', q: { nic: '6100245' } } },
    // ---------- Fase 1 · Perfil ----------
    { id: 'per-cuenta', mod: 'perfil', phase: 1, name: 'Mi cuenta', desc: 'Datos, contraseña y eliminar cuenta.', today: 'App y web', m: { tab: 'perfil', scr: 'profile' }, w: { route: 'perfil' } },
    { id: 'per-contratos', mod: 'perfil', phase: 1, name: 'Contratos asociados', desc: 'Alias, correo de la factura, desasociar y asociar con NIC + referencia.', today: 'App y web', m: { tab: 'perfil', scr: 'contracts', p: { manage: true } }, w: { route: 'perfil/contratos' } },
    { id: 'per-notif', mod: 'perfil', phase: 1, name: 'Preferencias de avisos', desc: 'Qué avisos recibir y por qué medio. El servicio ya existe en la web.', today: 'Web', m: { tab: 'perfil', scr: 'notifPrefs' }, w: { route: 'perfil/notificaciones' } },
    // ---------- Fase 2 · Seguridad ----------
    { id: 'sec-biometria', mod: 'seguridad', phase: 2, name: 'Face ID / huella', desc: 'Entrar sin escribir la contraseña. En la web, recordar usuario.', today: 'Interruptor sin uso', m: { auth: 1, scr: 'welcome' }, w: { pub: 1, route: 'acceso' } },
    { id: 'sec-otp', mod: 'seguridad', phase: 2, name: 'Código de verificación', desc: 'Código de 6 dígitos al correo en el registro y la recuperación, en lugar del enlace y las preguntas.', today: 'No existe', m: { auth: 1, scr: 'register', p: { step: 2 } }, w: { pub: 1, route: 'registro', p: { step: 3, valid: true } } },
    { id: 'sec-2pasos', mod: 'seguridad', phase: 2, name: 'Verificación en dos pasos', desc: 'Código en pagos y cambios sensibles.', today: 'No existe', m: { tab: 'perfil', scr: 'security' }, w: { route: 'perfil/seguridad' } },
    { id: 'sec-dispositivos', mod: 'seguridad', phase: 2, name: 'Dispositivos y sesiones', desc: 'Ver dónde está abierta la cuenta y cerrar las demás sesiones.', today: 'No existe', m: { tab: 'perfil', scr: 'security' }, w: { route: 'perfil/seguridad' } },
    { id: 'sec-datos', mod: 'seguridad', phase: 2, name: 'Cambios de datos con código', desc: 'Correo y teléfonos se confirman con un código.', today: 'Solo el correo (web)', m: { tab: 'perfil', scr: 'myData' }, w: { route: 'perfil/datos' } },
    { id: 'sec-tecnica', mod: 'seguridad', phase: 2, name: 'Protección técnica', desc: 'Almacenamiento seguro, certificado fijado, detección de root y jailbreak, política de contenido en la web y prueba de penetración.', today: 'No existe', m: { tab: 'perfil', scr: 'security' }, w: { route: 'perfil/seguridad' } },
    // ---------- Fase 3 · Contratos prepago ----------
    { id: 'pre-guardados', mod: 'recargas', phase: 3, name: 'Contratos prepago guardados', desc: 'Recargar eligiendo un contrato propio, sin escribir el NIC.', today: 'No existe', m: { tab: 'recargas', scr: 'recharge', p: { pick: true } }, w: { route: 'recargas', q: { pick: 1 } } },
    { id: 'pre-tipo', mod: 'recargas', phase: 3, name: 'Prepago o pospago en cada contrato', desc: 'La etiqueta aparece en Inicio, en los selectores y en el detalle.', today: 'No existe', m: { tab: 'inicio', scr: 'home' }, w: { route: 'inicio' } },
    { id: 'pre-info', mod: 'recargas', phase: 3, name: 'Información del contrato prepago', desc: 'Balance, energía en tránsito y aviso de balance bajo en Inicio y en las listas.', today: 'Balance y energía en tránsito, solo escribiendo el NIC', m: { tab: 'inicio', scr: 'contract', p: { nic: '6100427' } }, w: { route: 'contratos', q: { nic: '6100427' } } },
    { id: 'pre-aprobacion', mod: 'recargas', phase: 3, name: 'Código de aprobación en el historial', desc: 'Cada recarga con su código de aprobación y el motivo si se canceló.', today: 'No existe', m: { tab: 'recargas', scr: 'rechargeHistory', p: { nic: '6100427' } }, w: { route: 'recargas/historial', q: { nic: '6100427' } } },
    { id: 'pre-expresa', mod: 'recargas', phase: 3, name: 'Recarga con tarjeta expresa', desc: 'Recargar el contrato de otra persona con una tarjeta digitada.', today: 'No existe', m: { tab: 'recargas', scr: 'rechargeExpress' }, w: { route: 'recargas' } },
    // ---------- Fase 4 · Mantenimientos y avisos ----------
    { id: 'man-programados', mod: 'avisos', phase: 4, name: 'Mantenimientos programados', desc: 'Trabajos futuros en el circuito de cada contrato, con fecha y hora.', today: 'No existe', m: { tab: 'servicios', scr: 'maintList' }, w: { route: 'servicios/mantenimientos' } },
    { id: 'man-estado', mod: 'avisos', phase: 4, name: 'Circuito en mantenimiento', desc: 'El contrato muestra cuándo su circuito estará en mantenimiento.', today: 'No existe', m: { tab: 'inicio', scr: 'contract', p: { nic: '6100245' } }, w: { route: 'contratos', q: { nic: '6100245' } } },
    { id: 'av-push', mod: 'avisos', phase: 4, name: 'Notificaciones de mantenimientos y averías', desc: 'Avisos push personalizados: mantenimiento, avería en el sector, avería resuelta, recarga acreditada.', today: 'No existe', m: { tab: 'inicio', scr: 'notifications' }, w: { route: 'inicio', pop: 'notif' } },
    { id: 'av-sector', mod: 'avisos', phase: 4, name: 'Avería ya reportada en tu sector', desc: 'Antes de reportar se informa que ya hay una avería en el sector, para evitar duplicados.', today: 'No existe', m: { tab: 'servicios', scr: 'averia', p: { nic: '6100318', motive: 'Falta de energía' } }, w: { route: 'servicios/averia', q: { nic: '6100318' }, p: { motive: 'Falta de energía' } } },
    { id: 'av-foto', mod: 'avisos', phase: 4, name: 'Foto y "avísame cuando se resuelva"', desc: 'Adjuntar una foto al reporte y recibir el aviso al restablecerse.', today: 'No existe', m: { tab: 'servicios', scr: 'averia', p: { nic: '6100245', motive: 'Riesgo de vida' } }, w: { route: 'servicios/averia', q: { nic: '6100245' }, p: { motive: 'Riesgo de vida' } } },
    { id: 'av-linea', mod: 'avisos', phase: 4, name: 'Línea de tiempo de averías', desc: 'Cada avería con su estado y su fecha: recibida, brigada asignada, en proceso y resuelta.', today: 'Solo número y causa', m: { tab: 'servicios', scr: 'trackingDetail', p: { kind: 'averias', i: 0 } }, w: { route: 'servicios/solicitudes', act: 'sgDet' } },
    { id: 'av-consumo', mod: 'avisos', phase: 4, name: 'Alerta de consumo alto', desc: 'Desde 15 % sobre tu promedio. Prueba Consumo alto en Alertas de consumo.', today: 'No existe', m: { tab: 'inicio', scr: 'notifications' }, w: { route: 'inicio', pop: 'notif' } },
    { id: 'av-seguimiento', mod: 'avisos', phase: 4, name: 'Seguimiento de 7 días', desc: 'Compara tu consumo tras el aviso. Elige un resultado en Alertas de consumo.', today: 'No existe', m: { tab: 'inicio', scr: 'notifications' }, w: { route: 'inicio', pop: 'notif' } },
    { id: 'av-tarifa', mod: 'avisos', phase: 4, name: 'Alerta de cambio de tarifa', desc: 'Al pasar de 700 kWh. Prueba Cambio de tarifa en Alertas de consumo.', today: 'No existe', m: { tab: 'inicio', scr: 'notifications' }, w: { route: 'inicio', pop: 'notif' } },
    { id: 'av-historial', mod: 'avisos', phase: 4, name: 'Historial de avisos', desc: 'Todas las notificaciones recibidas, leídas y por leer.', today: 'No existe', m: { tab: 'inicio', scr: 'notifications' }, w: { route: 'inicio', pop: 'notif' } }
  ];

  const store = { get(k) { try { return localStorage.getItem('fases.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('fases.' + k, v); } catch (e) { /* sin almacenamiento */ } } };
  let over = {}; try { over = JSON.parse(store.get('over') || '{}'); } catch (e) { over = {}; }
  const FASES = window.FASES = {
    PHASES, MODS, F,
    phase: +(store.get('phase') || 1),
    over,
    phaseOf(id) { const f = F.find(x => x.id === id); return f ? (this.over[id] || f.phase) : 1; },
    /* ¿La función está disponible en la fase que se está mostrando? */
    on(id) { return this.phaseOf(id) <= this.phase; },
    setPhase(n) { this.phase = n; store.set('phase', n); },
    setOver(id, n) { const f = F.find(x => x.id === id); if (!f) return; if (n === f.phase) delete this.over[id]; else this.over[id] = n; store.set('over', JSON.stringify(this.over)); },
    resetOver() { this.over = {}; store.set('over', '{}'); }
  };
  /* Si la página está dentro del comparativo, toma la fase y los cambios de fase del comparativo. */
  try {
    if (window.parent !== window && window.parent.FASES) {
      const P = window.parent.FASES;
      Object.defineProperty(FASES, 'phase', { get: () => P.phase });
      Object.defineProperty(FASES, 'over', { get: () => P.over });
      FASES.embedded = true;
    }
  } catch (e) { /* otro origen */ }
})();
