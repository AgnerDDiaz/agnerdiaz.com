/* Estado de sesión local a cada dispositivo. Sin reloj ni llamadas al servidor. */
(function (A) {
  'use strict';
  const { CONFIG, tipo, titulo, porcentaje, ejercicios } = A;
  const habilitada = on => on('av-consumo') || on('av-tarifa');
  const visible = (c, on) => !!c && ((c.usage && on('av-consumo')) || (c.tariff && on('av-tarifa')));
  const seguimiento = (c, on) => c.usage && on('av-consumo') && on('av-seguimiento');
  const inspeccion = (d, nic) => d.requests.reclamos.find(r => r.nic === nic && r.motive === tipo && r.step < 4);
  const caso = (d, id, on) => Object.values(d.casos || {}).find(c => c.id === id && visible(c, on));
  const avisoVisible = (d, n, on) => !n.caso || (caso(d, n.caso, on) && (!n.final || on('av-seguimiento')));
  const opciones = [['usage', 'Consumo alto'], ['bajo', 'Bajó'], ['estable', 'Se mantuvo'], ['aumento', 'Aumentó'], ['tariff', 'Cambio de tarifa'], ['reset', 'Reiniciar flujo']];
  function fase(accion, fa) {
    if (accion === 'reset') return fa.phase;
    return Math.max(fa.phase, fa.phaseOf(accion === 'tariff' ? 'av-tarifa' : 'av-consumo'), ejercicios[accion] ? fa.phaseOf('av-seguimiento') : 1);
  }
  function limpiar(d) {
    d.casos = {};
    d.notifications = d.notifications.filter(n => !n.caso);
    d.requests.reclamos = d.requests.reclamos.filter(r => !r.inspeccion);
  }
  function registrar(d, nuevo, on) {
    d.casos ||= {};
    const previo = d.casos[nuevo.nic];
    nuevo.usage &&= on('av-consumo');
    nuevo.tariff &&= on('av-tarifa');
    if (previo?.ciclo === nuevo.ciclo) {
      if (previo.estado === 'descartado') return;
      nuevo.usage &&= !previo.usage;
      nuevo.tariff &&= !previo.tariff;
    }
    if (previo?.estado === 'seguimiento') nuevo.usage = false;
    if (!nuevo.usage && !nuevo.tariff) return;
    if (previo?.ciclo === nuevo.ciclo) {
      if (previo.fecha === nuevo.fecha) Object.assign(previo, { usage: previo.usage || nuevo.usage, tariff: previo.tariff || nuevo.tariff });
      else if (nuevo.tariff) Object.assign(previo, { tariff: true, kwhTarifa: nuevo.kwh });
      else Object.assign(previo, nuevo, { tariff: previo.tariff, kwhTarifa: previo.kwh });
      return previo;
    }
    return d.casos[nuevo.nic] = nuevo;
  }
  function demo(d, accion, nic, on, permite, evento) {
    if (accion === 'reset') { limpiar(d); return; }
    const ct = d.contracts.find(x => x.nic === nic) || d.contracts[0];
    const nuevo = evento || A.escenario(ct, accion);
    const anterior = d.casos?.[ct.nic];
    const final = !!ejercicios[accion];
    // Los botones representan escenarios alternativos del mismo ciclo.
    if (anterior?.estado === 'descartado' && anterior.ciclo === nuevo.ciclo) return;
    if (!evento && anterior && (anterior.tariff !== nuevo.tariff || ['cerrado', 'reclamado'].includes(anterior.estado) || (!final && anterior.resultado))) {
      delete d.casos[ct.nic];
      d.notifications = d.notifications.filter(n => n.caso !== anterior.id);
    }
    const registrado = registrar(d, { ...nuevo }, on);
    if (!registrado && evento) return;
    const c = registrado || d.casos?.[ct.nic];
    if (!final && c?.estado === 'seguimiento' && !registrado) return;
    if (!visible(c, on) || ['descartado', 'cerrado', 'reclamado'].includes(c.estado)) return;
    if (final) {
      if (!seguimiento(c, on)) return;
      const valores = c.tele ? ejercicios[accion] : [Math.round(c.kwh * ({ bajo: 0.86, estable: 0.99, aumento: 1.1 })[accion])];
      c.resultado = A.resultado(c, valores);
      c.estado = c.resultado.estado;
    }
    const uso = c.usage && permite('usage');
    const tarifa = !final && c.tariff && permite('tariff');
    if (!uso && !tarifa) return;
    const kind = tarifa ? 'tariff' : 'usage';
    const id = c.id + (final ? '-resultado' : '-aviso');
    d.notifications = d.notifications.filter(n => n.id !== id);
    let detalle = uso ? porcentaje(c.aumento) + ' sobre tu promedio.' : '';
    if (tarifa) detalle += ' ' + (c.kwhTarifa || c.kwh) + ' kWh en este ciclo.';
    if (final) detalle = c.tele ? 'Ya tienes el resultado de los ' + CONFIG.diasSeguimiento + ' días.' : 'Ya comparamos tu nueva lectura.';
    return { id, caso: c.id, final, kind, title: titulo({ ...c, tariff: tarifa }), body: c.alias + ' · NIC ' + c.nic + ' · ' + detalle.trim(), nic: c.nic, ago: 'Ahora', unread: true, live: true };
  }
  function solicitud(d, nic, id, nota, on, facturas = []) {
    const c = d.casos?.[nic];
    const r = { id, nic, alias: d.contracts.find(x => x.nic === nic).alias, motive: tipo, inspeccion: true,
      status: 'Recibida', step: 1, date: '14 oct 2026', comentario: nota || '', facturas };
    if (visible(c, on)) {
      r.resumen = A.resumen(c);
      r.date = c.resultado ? c.fin : c.fecha;
      r.caso = c.id;
      c.estado = 'reclamado';
    }
    return r;
  }
  function actuar(c, p, ds, ui) {
    if (!c) return ui.inicio();
    switch (ds.v) {
      case 'consejos': return ui.paso('consejos');
      case 'elegir': {
        const i = +ds.i, sel = p.seleccion || c.elegidas;
        return ui.seleccion(sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]);
      }
      case 'guardar':
        if (!(p.seleccion || c.elegidas).length) return;
        c.elegidas = p.seleccion || c.elegidas;
        if (seguimiento(c, ui.on)) c.estado = 'seguimiento';
        return ui.paso('confirmacion');
      case 'seguir':
        c.estado = 'seguimiento';
        return ui.paso('seguimiento');
      case 'descartar':
        return ui.dialog({ title: '¿Descartar esta alerta?', text: 'Cerraremos el caso y no volveremos a avisarte en este ciclo.', ok: 'Descartar', cancel: 'Cancelar' },
          () => { c.estado = 'descartado'; ui.inicio(); });
      case 'cerrar': c.estado = 'cerrado'; return ui.inicio();
      case 'inicio': return ui.inicio();
      case 'tabla': return ui.tabla();
      case 'consumo': return ui.consumo();
      case 'reclamar': return ui.reclamar();
    }
  }
  Object.assign(A, { actuar, habilitada, visible, seguimiento, inspeccion, caso, avisoVisible, opciones, fase, registrar, demo, solicitud });
})(window.Alertas);
