/* Contenido común. Cada canal aporta sus componentes y navegación. */
(function (A) {
  'use strict';
  const { CONFIG, TARIFAS, factura, porcentaje, consejos, titulo } = A;
  const limite = CONFIG.limiteTarifa, dias = CONFIG.diasSeguimiento;
  const nota = '<small>Estimación de energía y cargo fijo. No es tu factura. No incluye otros cargos, ajustes ni deudas.</small>';
  const dinero = v => 'RD$ ' + Math.round(v).toLocaleString('en-US');
  const precio = n => 'RD$ ' + n.toFixed(2);
  const identidad = c => c.alias + ' · NIC ' + c.nic;
  function tabla(c, esc) {
    const t = TARIFAS[c.tarifa], v = TARIFAS.vigencia;
    let desde = 1;
    const fila = (a, b) => '<div class="al-fila"><span>' + a + '</span><b>' + precio(b) + '</b></div>';
    return '<div class="al"><b>' + esc(c.tarifa) + ' · Precio por kWh</b>' + t.tramos.map(([hasta, monto]) => {
      const html = fila(desde + ' a ' + hasta + ' kWh', monto);
      desde = hasta + 1;
      return html;
    }).join('') + fila('Desde ' + desde + ' kWh, todos los kWh', t.todo)
      + '<b>Cargo fijo mensual</b>' + t.fijo.map(([tope, monto], i) => fila(isFinite(tope) ? 'Hasta ' + tope + ' kWh' : i ? 'Desde ' + (t.fijo[i - 1][0] + 1) + ' kWh' : 'Todo consumo', monto)).join('')
      + '<small>Resolución ' + esc(v.resolucion) + ', artículos 2 y 4. Facturas emitidas del ' + esc(v.desde) + ' al ' + esc(v.hasta) + '.</small>' + nota + '</div>';
  }
  const barra = (label, valor, max, marca = 0) => '<div><div class="al-fila"><span>' + label + '</span><b>' + +valor.toFixed(1) + ' kWh</b></div><div class="al-bar"><i style="width:' + (100 * valor / max) + '%"></i>' + (marca ? '<em style="left:' + (100 * marca / max) + '%"></em>' : '') + '</div></div>';
  function vista(c, p, ui) {
    const { esc, ic, btn, card, timeline, on, abierta } = ui;
    const sigue = A.seguimiento(c, on);
    const tarifa = c.tariff && on('av-tarifa');
    const uso = c.usage && on('av-consumo');
    const r = sigue && c.resultado;
    const elegidas = p.seleccion || c.elegidas;
    const lista = c.elegidas.length ? card('<b>Lo que elegiste</b>' + c.elegidas.map(i => '<span>' + ic('check-circle') + ' ' + esc(consejos[i][0]) + '</span>').join('')) : '';
    const reclamar = (label, kind = 'ter') => btn(abierta ? 'Ver mi reclamación' : label, 'reclamar', kind);
    const inicio = btn('Volver al inicio', 'inicio', 'sec');
    const consumo = btn('Ver mi consumo', 'consumo');
    const aviso = (txt, icon = 'alert-triangle', color = 'warn') => '<div class="al-estado al-' + color + '">' + ic(icon) + '<strong>' + esc(txt) + '</strong></div>';
    const fecha = c.tele ? 'Te daremos el resultado el ' + c.fin + '.' : 'Compararemos tu consumo con la próxima lectura, prevista para el ' + c.fin + '.';
    const pasos = () => card('<b>Tu caso</b>' + timeline([['Alerta enviada', c.fecha], ...(c.elegidas.length ? [['Recomendaciones elegidas', c.elegidas.length + ' seleccionadas']] : []),
      [c.tele ? 'Seguimiento' : 'Próxima lectura', c.tele ? '15 al 21 oct 2026' : c.fin], ['Resultado', c.fin]], !!r));
    let html = '<div class="al"><b class="t-sm">' + esc(identidad(c)) + '</b>';
    const fin = acciones => html + '<div class="al-acciones">' + acciones + '</div></div>';
    if (['descartado', 'cerrado', 'reclamado'].includes(c.estado)) {
      html += aviso(titulo(c), 'check-circle', 'info') + card(esc(A.resumen(c)));
      return fin((abierta ? reclamar('', 'pri') : consumo) + inicio);
    }
    if (p.paso === 'consejos') {
      html += '<h2>¿Qué puedes hacer?</h2><p>Elige una o más opciones.</p>';
      if (tarifa) html += '<p>Estos cambios ayudan a gastar menos ahora y a evitar pasar el límite el próximo ciclo.</p>';
      html += consejos.map(([t, d], i) => ui.opcion(i, esc(t), esc(d), elegidas.includes(i))).join('');
      return fin(btn(sigue ? 'Guardar y dar seguimiento' : 'Guardar recomendaciones', 'guardar', 'pri', !elegidas.length) + reclamar('Reportar un problema'));
    }
    if (p.paso === 'confirmacion' && !r) {
      html += aviso(sigue && c.tele ? 'Vamos a revisar tu consumo durante ' + dias + ' días' : 'Guardamos tus recomendaciones', 'check-circle', 'info') + lista;
      if (sigue) html += '<p>' + esc(fecha) + ' Te avisaremos si bajó, se mantuvo o aumentó.</p>';
      return fin((sigue ? btn('Ver mi seguimiento', 'seguir') : consumo) + inicio + reclamar('Reclamar ahora'));
    }
    if (r) {
      const bajo = r.estado === 'bajo', estable = r.estado === 'estable';
      const alto = r.frente >= CONFIG.umbralConsumo;
      html += aviso(titulo(c), bajo ? 'trending-down' : estable ? 'gauge' : 'line-chart', bajo ? 'ok' : estable ? 'warn' : 'bad');
      const cambio = 'Usaste ' + porcentaje(r.cambio) + (r.cambio < 0 ? ' menos' : ' más') + (c.tele ? ' por día que cuando te avisamos.' : ' que en la factura anterior.');
      html += card('<b>' + esc(cambio) + '</b><p>' + (c.tele ? r.media.toFixed(1) + ' kWh al día' : r.media + ' kWh en la nueva lectura') + ' · ' + porcentaje(r.frente) + (r.frente < 0 ? ' por debajo de' : ' sobre') + ' tu promedio normal.</p>'
        + (estable ? '<p>' + (c.tele ? 'En estos ' + dias + ' días no' : 'Entre las dos lecturas no') + ' hubo un cambio importante. ¿Quieres que revisemos tu caso?</p>' : !bajo ? '<p>Te recomendamos pedir una inspección.</p>' : alto ? '<p>Aunque bajó, tu consumo sigue alto. Puedes solicitar una inspección.</p>' : '<p>¡Buen trabajo! Terminó el seguimiento.</p>'));
      html += lista + pasos();
      return fin(bajo ? consumo + reclamar(alto ? 'Solicitar inspección' : 'Reclamar ahora') : reclamar('Solicitar inspección', 'pri') + btn('Ahora no', 'cerrar', 'sec'));
    }
    if (sigue && (c.estado === 'seguimiento' || p.paso === 'seguimiento')) {
      html += aviso(c.tele ? 'Día 3 de ' + dias : 'Esperamos la próxima lectura', 'line-chart', 'info');
      if (c.tele) {
        const normal = c.normal / CONFIG.diasMes;
        html += card('<b>Lo normal por día · ' + normal.toFixed(1) + ' kWh</b>' + A.ejercicios.bajo.slice(0, 3).map((v, i) => barra(15 + i + ' oct', v, Math.max(16, normal * 1.2), normal)).join(''));
      }
      html += '<p>' + esc(fecha) + '</p>' + lista + pasos();
      return fin((!c.elegidas.length ? btn('Ver recomendaciones', 'consejos') : consumo) + reclamar('Reclamar ahora') + inicio);
    }
    if (uso) {
      html += aviso('Tu consumo está más alto de lo normal');
      const proy = factura(c.proyeccion, c.tarifa);
      html += card('<div><strong class="al-num">' + porcentaje(c.aumento) + '</strong> sobre tu promedio</div><p>' +
        (c.tele ? 'En los primeros ' + c.dias + ' días de tu ciclo' : 'En tu última factura') + ' usaste ' + c.kwh + ' kWh. Lo normal para ' + (c.tele ? 'esos días' : 'un mes') + ' es ' + Math.round(c.esperado) + ' kWh.</p>'
        + barra('Lo normal', c.esperado, c.kwh) + barra('Este ciclo', c.kwh, c.kwh)
        + (c.tele && proy !== null && !tarifa ? '<p>Si sigues así, tu factura sería de unos <b>' + dinero(proy) + '</b>. Con tu consumo normal serían ' + dinero(factura(c.normal, c.tarifa)) + '.</p>' + nota
          + (c.proyeccion > limite ? '<p>A este ritmo pasarías de ' + limite + ' kWh y todo tu consumo se cobraría al precio más alto.</p>' : '') : ''));
      if (sigue) html += '<p>' + (c.tele ? 'Revisaremos tu consumo desde el día siguiente al aviso, aunque no elijas recomendaciones. ' : '') + esc(fecha) + '</p>';
    }
    if (tarifa) {
      const k = c.kwhTarifa || c.kwh, base = factura(limite, c.tarifa), actual = factura(k, c.tarifa);
      html += aviso('Pasaste de ' + limite + ' kWh: cambió tu tarifa', 'gauge');
      html += card('<p>' + (c.tele ? 'Llevas ' + k + ' kWh en este ciclo.' : 'Tu factura registra ' + k + ' kWh.') + ' Desde ' + (limite + 1) + ' kWh pierdes el precio reducido de los primeros tramos y todo tu consumo del mes se cobra a ' + precio(TARIFAS[c.tarifa].todo) + ' por kWh.</p>'
        + barra('Límite de ' + limite + ' kWh', k, k * 1.08, limite)
        + '<p>Con ' + limite + ' kWh: ' + dinero(base) + '</p><b>Con tus ' + k + ' kWh: ' + dinero(actual) + '</b><strong>' + dinero(actual - base) + ' más.</strong>' + nota + btn('¿Cómo se calcula?', 'tabla', 'ter'));
      html += '<p>Si crees que este consumo no es tuyo, puedes pedir una revisión.</p>';
    }
    const acciones = tarifa ? btn('Revisar mi consumo', 'consumo') + btn('Ver recomendaciones', 'consejos', 'sec') : btn('Ver recomendaciones', 'consejos');
    return fin(acciones + (sigue ? btn('Ver mi seguimiento', 'seguir', 'ter') : '') + btn('Descartar', 'descartar', 'sec') + reclamar(tarifa ? 'Reclamar o pedir una inspección' : 'Reportar un problema'));
  }
  Object.assign(A, { vista, tabla, identidad });
})(window.Alertas);
