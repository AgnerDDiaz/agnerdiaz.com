/* Avisos y expediente del cliente. */
(function (E, A) {
  'use strict';
  const { c, ic, esc, on } = E;
  for (const [k, icon] of [['usage', 'line-chart'], ['tariff', 'gauge']]) {
    E.NK[k] = { icon, bg: 'var(--a-warn-soft)', fg: 'var(--a-warn)' };
  }
  E.abrirAlerta = (app, id) => {
    app.data.notifications.forEach(n => { if (n.caso === id) n.unread = false; });
    app.goTab('servicios', 'alerta', { id });
  };
  E.demoAlerta = (app, accion, nic) => {
    app.closeSheet(true); app.closeModal();
    if (!app.s.logged) app.login();
    else if (app.cur.id === 'alerta' || app.cur.p.type === A.tipo) app.goTab('inicio');
    const n = A.demo(app.data, accion, nic, on, k => app.s.prefs.avisos?.[k] !== 0);
    clearTimeout(app._pt); app.el.push.innerHTML = '';
    if (accion === 'reset') { app.login(); return; }
    if (n) app.push({ ...n, onTap: a => E.abrirAlerta(a, n.caso) });
    else app.render(null);
  };
  E.avisoCaso = (app, ct) => {
    const x = app.data.casos?.[ct.nic];
    if (!A.visible(x, on) || ['descartado', 'cerrado'].includes(x.estado)) return '';
    return c.banner({ kind: 'navy', icon: 'line-chart', title: A.titulo(x), body: esc(A.identidad(x)), act: 'Ver caso', a: 'verAlerta', ds: 'data-id="' + esc(x.id) + '"' });
  };
  E.actions.verAlerta = (app, ds) => E.abrirAlerta(app, ds.id);
  E.sheets.tarifa = { render: (app, p) => ({ title: '¿Cómo se calcula?', body: A.tabla(p.caso, esc) }) };
  E.screens.alerta = {
    render(app, p) {
      const x = A.caso(app.data, p.id, on);
      if (!x) return E.screens.notifications.render(app);
      let principal = '';
      const contenido = A.vista(x, p, {
        esc, ic, on, abierta: A.inspeccion(app.data, x.nic),
        btn(label, v, kind = 'pri', disabled) {
          const html = '<button class="' + (kind === 'ter' ? 'm-link' : 'm-btn ' + kind) + '" data-a="al" data-v="' + v + '" ' + (disabled ? 'disabled' : '') + '>' + esc(label) + '</button>';
          if (kind !== 'pri') return html;
          principal = html;
          return '';
        },
        card: body => '<div class="m-card stack">' + body + '</div>',
        opcion: (i, t, d, sel) => '<button class="m-opt" role="checkbox" aria-checked="' + sel + '" data-a="al" data-v="elegir" data-i="' + i + '"><span class="m-check ' + (sel ? 'on' : '') + '">' + (sel ? ic('check') : '') + '</span><span><b>' + t + '</b><small>' + d + '</small></span></button>',
        timeline: (items, fin) => E.timeline('alerta', items.length - (fin ? 0 : 1), items)
      });
      return c.topTitle('Consumo') + '<div class="m-body has-foot">' + contenido + '</div><div class="m-foot flat">' + principal + '</div>';
    },
    actions: {
      al(app, ds) {
        const p = app.cur.p, x = A.caso(app.data, p.id, on);
        A.actuar(x, p, ds, {
          on, inicio: () => app.goTab('inicio'), dialog: (...args) => app.dialog(...args),
          paso: paso => app.go('alerta', { id: p.id, paso }), seleccion: seleccion => app.set({ seleccion }),
          tabla: () => app.sheet('tarifa', { caso: x }), consumo: () => app.go('consumption', { nic: x.nic }),
          reclamar() {
            const r = A.inspeccion(app.data, x.nic);
            if (r) return app.go('trackingDetail', { kind: 'reclamos', i: app.data.requests.reclamos.indexOf(r) });
            app.go('reclamo', { nic: x.nic, type: A.tipo });
          }
        });
      }
    }
  };
})(window.EDS, window.Alertas);
