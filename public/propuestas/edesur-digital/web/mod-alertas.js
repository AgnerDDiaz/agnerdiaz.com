/* Oficina Virtual: aviso en vivo, detalle y acciones del caso. */
(function (W, A) {
  'use strict';
  const { c, ic, esc, on } = W;
  W.NK.usage = ['line-chart', 'var(--a-warn-soft)', 'var(--a-warn)'];
  W.NK.tariff = ['gauge', 'var(--a-warn-soft)', 'var(--a-warn)'];
  W.avisos = () => W.data.notifications.filter(n => A.avisoVisible(W.data, n, on));
  W.abrirAlerta = id => {
    W.data.notifications.forEach(n => { if (n.caso === id) n.unread = false; });
    document.getElementById('al-live')?.remove();
    W.go('servicios/alerta', { id });
  };
  W.controlesAlerta = () => '<div class="grp"><b>Alertas de consumo</b><div class="bts">' +
    A.opciones.map(([k, t]) => (k === 'bajo' ? '<b>' + (W.data.contracts[0].tele ? 'Resultado a los 7 días' : 'Próxima lectura') + '</b>' : '') + '<button data-a="dPush" data-v="' + k + '">' + esc(t) + '</button>').join('') + '</div></div>';
  W.demoAlerta = (accion, nic) => {
    if (!W.embedded()) FASES.setPhase(A.fase(accion, FASES));
    W.closeSheet(); W.s.demo = false; W.s.pop = null; W.s.maint.global = false;
    if (!W.s.logged || W.routes[W.path]?.public || W.path === 'servicios/alerta' || W.p.type === A.tipo) { W.s.logged = true; W.go('inicio'); }
    document.getElementById('al-live')?.remove();
    const n = A.demo(W.data, accion, nic, on, k => W.s.prefs.avisos?.[k]?.app !== 0);
    if (accion === 'reset') { W.lastDone = null; W.go('inicio'); }
    if (n) {
      W.data.notifications.unshift(n);
      const b = document.createElement('button');
      b.id = 'al-live'; b.className = 'toast'; b.dataset.a = 'openAviso'; b.dataset.id = n.id;
      b.innerHTML = ic('bell') + '<span class="col"><b>' + esc(n.title) + '</b><span>' + esc(n.body) + '</span></span>';
      document.getElementById('toasts').appendChild(b);
      setTimeout(() => b.remove(), 6500);
    }
    W.render();
  };
  W.avisoCaso = ct => {
    const x = W.data.casos?.[ct.nic];
    if (!A.visible(x, on) || ['descartado', 'cerrado'].includes(x.estado)) return '';
    return c.banner({ icon: 'line-chart', title: esc(A.titulo(x)), body: esc(A.identidad(x)),
      acts: c.btn('Ver caso', { kind: 'sec', sm: true, a: 'verAlerta', ds: 'data-id="' + esc(x.id) + '"' }) });
  };
  W.actions.verAlerta = ds => W.abrirAlerta(ds.id);
  W.route('servicios/alerta', {
    sec: 'servicios', title: 'Consumo', nav: 'servicios/consumo', back: 'servicios/consumo',
    render(p, q) {
      const x = A.caso(W.data, q.id, on);
      if (!x) return W.routes['servicios/consumo'].render(p, q);
      return '<div class="al-web">' + c.ph('Consumo') + A.vista(x, p, {
        esc, ic, on, abierta: A.inspeccion(W.data, x.nic),
        btn: (label, v, kind = 'pri', disabled) => c.btn(esc(label), { kind, disabled, a: 'al', ds: 'data-v="' + v + '"' }),
        card: body => '<div class="card stack">' + body + '</div>',
        opcion: (i, t, d, sel) => '<button class="opt" role="checkbox" aria-checked="' + sel + '" data-a="al" data-v="elegir" data-i="' + i + '">' + c.check(sel) + '<span class="col"><b>' + t + '</b><small>' + d + '</small></span></button>',
        timeline: (items, fin) => c.tl(items.map(([t, d], i) => ({ t: esc(t), d: esc(d), done: fin || i < items.length - 2, cur: !fin && i === items.length - 2 })))
      }) + '</div>';
    }
  });
  W.actions.al = ds => {
    const x = A.caso(W.data, W.q.id, on);
    A.actuar(x, W.p, ds, {
      on, inicio: () => W.go('inicio'), dialog: W.dialog,
      paso(paso) { W.set({ paso, seleccion: null }); window.scrollTo(0, 0); },
      seleccion: seleccion => W.set({ seleccion }),
      tabla: () => W.sheet({ title: '¿Cómo se calcula?', body: A.tabla(x, esc) }),
      consumo: () => W.go('servicios/consumo', { nic: x.nic }),
      reclamar() {
        const r = A.inspeccion(W.data, x.nic);
        if (r) return W.actions.sgDet({ t: 'reclamos', i: W.data.requests.reclamos.indexOf(r) });
        W.go('servicios/reclamo', { nic: x.nic, caso: x.id });
      }
    });
  };
})(window.W, window.Alertas);
