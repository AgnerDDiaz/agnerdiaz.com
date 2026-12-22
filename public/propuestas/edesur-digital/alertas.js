/* Cálculos de la demostración. Cada canal conserva sus propios casos. */
(function () {
  'use strict';
  const CONFIG = {
    umbralConsumo: 0.15, diasSeguimiento: 7, limiteTarifa: 700,
    // Pendientes de validar con Edesur.
    mesesHistorico: 12, minimoMeses: 6, minimoDiasCiclo: 7, margenEstable: 0.05,
    diasMes: 30, modalidades: ['pospago']
  };
  // Facturas emitidas en el trimestre indicado. Artículos 2 y 4, RD$.
  const TARIFAS = {
    vigencia: { desde: '2026-10-01', hasta: '2026-12-31', resolucion: 'SIE-121-2026-TF' },
    'BTS-1': { fijo: [[100, 42.10], [Infinity, 128.59]], tramos: [[200, 6.05], [300, 8.59], [700, 12.89]], todo: 13.09 },
    'BTS-2': { fijo: [[Infinity, 128.96]], tramos: [[200, 8.62], [300, 10.93], [700, 13.26]], todo: 13.43 }
  };
  const suma = a => a.reduce((s, v) => s + v, 0);
  function factura(kwh, codigo = 'BTS-1') {
    const t = TARIFAS[codigo];
    if (!t?.tramos) return null;
    const fijo = t.fijo.find(([tope]) => kwh <= tope)[1];
    if (kwh > CONFIG.limiteTarifa) return fijo + kwh * t.todo;
    let energia = 0, previo = 0;
    for (const [tope, precio] of t.tramos) {
      energia += Math.max(0, Math.min(kwh, tope) - previo) * precio;
      previo = tope;
    }
    return fijo + energia;
  }
  function evaluar(ct, kwh, dias, historia = ct.usage) {
    const meses = historia.slice(-CONFIG.mesesHistorico);
    const normal = meses.length ? suma(meses) / meses.length : 0;
    const esperado = ct.tele ? normal / CONFIG.diasMes * dias : normal;
    const aumento = esperado ? (kwh - esperado) / esperado : 0;
    const apto = CONFIG.modalidades.includes(ct.type);
    const usage = apto && meses.length >= CONFIG.minimoMeses && (!ct.tele || dias >= CONFIG.minimoDiasCiclo)
      && aumento >= CONFIG.umbralConsumo - Number.EPSILON;
    const tariff = apto && !!TARIFAS[ct.tarifa]?.tramos && kwh > CONFIG.limiteTarifa;
    return { usage, tariff, kwh, dias, normal, esperado, aumento, restante: Math.max(0, CONFIG.limiteTarifa - kwh),
      proyeccion: ct.tele && dias ? kwh / dias * CONFIG.diasMes : kwh };
  }
  function resultado(caso, valores) {
    const media = suma(valores) / valores.length;
    const base = caso.kwh / (caso.tele ? caso.dias : 1);
    const cambio = (media - base) / base, margen = CONFIG.margenEstable - Number.EPSILON;
    const estado = cambio <= -margen ? 'bajo' : cambio >= margen ? 'aumento' : 'estable';
    return { estado, valores, media, cambio, frente: media / (caso.normal / (caso.tele ? CONFIG.diasMes : 1)) - 1 };
  }
  const ejercicios = {
    bajo: [13, 12, 11, 12, 13, 11, 12], estable: [13, 12, 11, 15, 16, 15, 15], aumento: [13, 12, 11, 17, 18, 19, 18]
  };
  const historialTarifa = [641, 652, 638, 655, 668, 672, 681, 690, 676, 659, 648, 640];
  function escenario(ct, accion) {
    const tarifa = accion === 'tariff';
    const normal = evaluar(ct, 0, 0).normal;
    const kwh = tarifa ? 704 : ct.tele ? (ct.nic === '6100245' ? 140 : Math.ceil(normal * 0.4)) : Math.round(normal * 1.2);
    const datos = evaluar(ct, kwh, ct.tele ? (tarifa ? 29 : 10) : CONFIG.diasMes, tarifa ? historialTarifa : ct.usage);
    const ciclo = '2026-10-04';
    return { ...datos, ciclo, id: ct.nic + '-' + ciclo, nic: ct.nic, alias: ct.alias, tarifa: ct.tarifa, tele: !!ct.tele,
      fecha: !ct.tele ? '3 nov 2026' : tarifa ? '2 nov 2026' : '14 oct 2026',
      fin: ct.tele ? '22 oct 2026' : '3 dic 2026', estado: 'alerta', elegidas: [] };
  }
  const tipo = 'Inspección por consumo elevado';
  const consejos = [
    ['Usar menos el aire acondicionado', 'Prográmalo para que se apague de madrugada y ponlo a 24 °C o más.'],
    ['Programar el calentador de agua', 'Enciéndelo solo antes de usarlo.'],
    ['Revisar la instalación eléctrica de tu casa', 'Un electricista puede encontrar una fuga o una mala conexión. No abras el panel ni el medidor por tu cuenta.']
  ];
  const porcentaje = v => Math.round(Math.abs(v) * 100) + ' %';
  const titulos = { bajo: '¡Tu consumo bajó!', estable: 'Tu consumo sigue alto', aumento: 'Tu consumo siguió subiendo',
    seguimiento: 'Seguimiento activo', reclamado: 'Inspección solicitada', cerrado: 'Caso cerrado', descartado: 'Alerta descartada' };
  const titulo = c => titulos[c.estado] || (c.tariff ? 'Pasaste de ' + CONFIG.limiteTarifa + ' kWh: cambió tu tarifa' : 'Tu consumo está más alto de lo normal');
  function resumen(c) {
    const partes = ['Desde el 4 oct 2026 hasta el ' + c.fecha + ': ' + c.kwh + ' kWh.',
      c.usage ? porcentaje(c.aumento) + ' sobre tu promedio.' : '', c.tariff ? 'Cambio de tarifa ' + c.tarifa + '.' : '',
      c.elegidas.length ? 'Elegiste: ' + c.elegidas.map(i => consejos[i][0]).join(', ') + '.' : 'Sin recomendaciones elegidas.'];
    if (c.resultado) {
      const r = c.resultado;
      partes.push(c.fin + ' · ' + titulos[r.estado] + ' (' + suma(r.valores) + ' kWh, ' + porcentaje(r.cambio) + (r.cambio < 0 ? ' menos' : ' más') + ').');
    }
    else if (c.estado === 'seguimiento') partes.push('Resultado previsto el ' + c.fin + '.');
    return partes.filter(Boolean).join(' ');
  }
  window.Alertas = { CONFIG, TARIFAS, factura, evaluar, resultado, escenario, ejercicios, tipo, consejos, porcentaje, titulo, resumen };
})();
