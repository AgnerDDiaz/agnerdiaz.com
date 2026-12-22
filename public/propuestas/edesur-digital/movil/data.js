/* Datos ficticios para el prototipo. Ninguno corresponde a un cliente real. */
window.EDS_DATA = {
  user: {
    first: "Carolina", name: "Carolina Peña Rosario", user: "cpena",
    docType: "Cédula", doc: "001-1234567-8", email: "carolina.pena@ejemplo.com", phone: "(809) 555-0142", phone2: "(829) 555-0187"
  },
  contracts: [
    { nic: "6100245", alias: "Casa de campo", tarifa: "BTS-1", type: "pospago", holder: "Carolina Peña Rosario",
      address: "C/ LAS PALMAS #12, LDO DER. ZONA URBANA", circuit: "maint", tele: true, circuitCode: ["MVIE107", "52856"],
      maint: { when: "Mañana, 15 de octubre", from: "9:00 a.m.", to: "1:00 p.m." },
      due: "24 de octubre", status: "Situación correcta",
      invoices: [ { n: "61002450137", amount: 4762.70, issued: "24 sep", dueShort: "24 oct", kind: "Consumo" } ],
      usage: [331, 318, 309, 322, 336, 351, 362, 344, 344, 397, 390, 388] },
    { nic: "6100318", alias: "Negocio", tarifa: "BTS-2", type: "prepago", holder: "Carolina Peña Rosario", email: "facturas.negocio@ejemplo.com",
      address: "AV. INDEPENDENCIA #418, ZONA METROPOLITANA", circuit: "off", circuitCode: ["MVIE107", "52811"],
      balance: 0.00, transit: 0, estimated: "14 de octubre", outage: true,
      usage: [612, 640, 598, 655, 702, 688, 731, 745, 760, 772, 739, 718] },
    { nic: "6100427", alias: "Apartamento de mamá", tarifa: "BTS-1", type: "prepago", holder: "Rosa Rosario de Peña",
      address: "C/ LOS TAÍNOS #23, LDO IZQ. ZONA URBANA", circuit: "on", circuitCode: ["MVIE104", "51077"],
      balance: 53.58, transit: 0, estimated: "14 de octubre",
      usage: [182, 176, 169, 171, 188, 195, 203, 214, 221, 209, 198, 192] },
    { nic: "6100536", alias: "Casa Alcarrizo", tarifa: "BTS-1", type: "pospago", holder: "Carolina Peña Rosario",
      address: "C/ DUARTE #7, LOS ALCARRIZOS. ZONA URBANA", circuit: "on", circuitCode: ["ALCA203", "50418"],
      due: "03 de noviembre", status: "Situación correcta",
      invoices: [
        { n: "61005360059", amount: 5586.20, issued: "03 jun", dueShort: "04 jul", kind: "Consumo" },
        { n: "61005360060", amount: 386.28, issued: "11 jul", dueShort: "11 jul", kind: "Interés de acuerdo" },
        { n: "61005360061", amount: 6485.40, issued: "03 jul", dueShort: "04 ago", kind: "Consumo" },
        { n: "61005360062", amount: 1050.00, issued: "11 ago", dueShort: "11 ago", kind: "Acuerdo de pago" },
        { n: "61005360063", amount: 177.95, issued: "11 ago", dueShort: "11 ago", kind: "Interés de acuerdo" }
      ],
      usage: [402, 395, 380, 377, 410, 433, 451, 468, 472, 459, 446, 461] },
    { nic: "6100611", alias: "Local Bella Vista", tarifa: "BTS-2", type: "pospago", holder: "Carolina Peña Rosario",
      address: "AV. SARASOTA #31, BELLA VISTA. ZONA URBANA", circuit: "on", circuitCode: ["BVIS110", "53021"],
      due: "28 de octubre", status: "Situación correcta", invoices: [],
      usage: [512, 498, 487, 503, 529, 548, 566, 571, 560, 554, 541, 537] },
    { nic: "6100734", alias: "Casa de la playa", tarifa: "BTS-1", type: "prepago", holder: "Carolina Peña Rosario",
      address: "C/ DUARTE #88, BOCA CHICA. ZONA URBANA", circuit: "off", circuitCode: ["BCHI201", "50977"],
      balance: 12.40, transit: 0, estimated: "14 de octubre",
      usage: [96, 88, 91, 104, 118, 131, 142, 150, 139, 121, 108, 99] },
    { nic: "6100852", alias: "Oficina Piantini", tarifa: "BTS-2", type: "pospago", holder: "Carolina Peña Rosario",
      address: "C/ GUSTAVO MEJÍA RICART #64, PIANTINI. ZONA URBANA", circuit: "maint", tele: true, circuitCode: ["PIAN302", "52200"],
      maint: { when: "Sábado, 18 de octubre", from: "7:00 a.m.", to: "11:00 a.m." },
      due: "30 de octubre", status: "Situación correcta",
      invoices: [ { n: "61008520091", amount: 8940.15, issued: "30 sep", dueShort: "30 oct", kind: "Consumo" } ],
      usage: [702, 688, 671, 690, 715, 742, 760, 771, 758, 749, 733, 728] }
  ],
  months: ["Nov", "Dic", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct"],
  monthsFull: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  rdPerKwh: 12.275,           /* tarifa de referencia solo para la demostración */
  prepaidRate: 10.86,         /* RD$ por kWh usado por el simulador de recarga (ejemplo) */
  cards: [
    { id: "c1", brand: "mc", last4: "4948", bank: "Banco BHD", kind: "Crédito", exp: "11/26", def: true, registered: "9 feb 2023", channel: "App móvil", status: "ok" },
    { id: "c2", brand: "visa", last4: "5225", bank: "Banco Popular", kind: "Crédito", exp: "06/27", def: false, registered: "15 mar 2024", channel: "Oficina Virtual", status: "ok" },
    { id: "c3", brand: "mc", last4: "6117", bank: "Banreservas", kind: "Débito", exp: "03/28", def: false, registered: "2 ago 2025", channel: "App móvil", status: "ok" },
    { id: "c4", brand: "visa", last4: "7731", bank: "Scotiabank", kind: "Crédito", exp: "09/29", def: false, registered: "13 oct 2026", channel: "App móvil", status: "pending", code: "7.43", tries: 3 }
  ],
  maxCards: 5,
  recurring: [
    { nic: "6100245", alias: "Casa de campo", holder: "Carolina Peña Rosario", days: 8, pending: 1, max: 4000, card: "c1", active: true },
    { nic: "6100536", alias: "Casa Alcarrizo", holder: "Carolina Peña Rosario", days: 5, pending: 5, max: 6000, card: "c1", active: true }
  ],
  payments: [
    { date: "30 sep 2026", nic: "6100245", alias: "Casa de campo", amount: 4598.15, approval: "81857526", channel: "Pago recurrente", card: "4948", type: "Pago (tarjeta registrada)", origin: "Pago a cuenta" },
    { date: "12 sep 2026", nic: "6100536", alias: "Casa Alcarrizo", amount: 2365.16, approval: "81524410", channel: "App móvil", card: "4948", type: "Pago (tarjeta registrada)", origin: "Pago a cuenta" },
    { date: "29 ago 2026", nic: "6100245", alias: "Casa de campo", amount: 4442.50, approval: "80993317", channel: "Pago recurrente", card: "4948", type: "Pago (tarjeta registrada)", origin: "Pago a cuenta" },
    { date: "14 ago 2026", nic: "6100777", alias: "Pago expreso", amount: 1850.00, approval: "80712258", channel: "App móvil", card: "5225", type: "Pago (tarjeta expresa)", origin: "Pago expreso" },
    { date: "30 jul 2026", nic: "6100245", alias: "Casa de campo", amount: 4210.85, approval: "80354901", channel: "Pago recurrente", card: "4948", type: "Pago (tarjeta registrada)", origin: "Pago a cuenta" },
    { date: "08 jul 2026", nic: "6100536", alias: "Casa Alcarrizo", amount: 2442.50, approval: "79988120", channel: "Oficina comercial", card: "—", type: "Efectivo", origin: "Oficina" }
  ],
  recharges: [
    { nic: "6100427", date: "12 oct 2026", time: "7:42 p.m.", amount: 500, approval: "91302877", status: "en", card: "4948" },
    { nic: "6100318", date: "28 sep 2026", time: "10:15 a.m.", amount: 2000, approval: "90877412", status: "en", card: "5225" },
    { nic: "6100427", date: "21 sep 2026", time: "6:03 p.m.", amount: 1000, approval: "90611095", status: "en", card: "4948" },
    { nic: "6100318", date: "05 sep 2026", time: "9:20 a.m.", amount: 1500, approval: "—", status: "ca", reason: "Tarjeta rechazada por el banco", card: "6117" },
    { nic: "6100427", date: "30 ago 2026", time: "8:11 p.m.", amount: 500, approval: "90120334", status: "en", card: "4948" }
  ],
  notifications: [
    { id: "n1", kind: "outage", title: "Se ha reportado una avería", body: "Se ha reportado una avería en el sector de su contrato 6100318 (Negocio).", ago: "Hace 25 min", nic: "6100318", unread: true },
    { id: "n2", kind: "maint", title: "Mantenimiento programado", body: "Mañana de 9:00 a.m. a 1:00 p.m. en su contrato 6100245 (Casa de campo).", ago: "Hace 8 horas", nic: "6100245", unread: true },
    { id: "n3", kind: "resolved", title: "Se ha resuelto la avería", body: "Se ha resuelto la avería en el sector de su contrato 6100427 (Apartamento de mamá).", ago: "Hace 3 días", nic: "6100427", unread: false },
    { id: "n4", kind: "invoice", title: "Factura disponible", body: "6100245 Casa de campo · RD$ 4,762.70, vence el 24 de octubre.", ago: "Hace 5 días", nic: "6100245", unread: false },
    { id: "n5", kind: "cut", title: "Evita un corte de energía", body: "Su contrato 6100536 (Casa Alcarrizo) tiene 5 facturas pendientes. Págalas a tiempo para evitar la suspensión.", ago: "Hace 5 días", nic: "6100536", unread: false }
  ],
  requests: {
    averias: [
      { id: "AV-204318", nic: "6100318", alias: "Negocio", motive: "Falta de energía", sub: "Sector sin servicio", date: "14 oct 2026 · 8:52 a.m.", status: "En proceso", step: 2 },
      { id: "AV-197702", nic: "6100427", alias: "Apartamento de mamá", motive: "Falta de energía", sub: "Vivienda sin servicio", date: "11 oct 2026 · 7:18 p.m.", status: "Resuelta", step: 4 }
    ],
    reclamos: [
      { id: "RE-1318202531625", nic: "6100245", alias: "Casa de campo", motive: "Facturación alta", date: "10 nov 2025", status: "Resuelta", step: 4 },
      { id: "RE-1318202406979", nic: "6100245", alias: "Casa de campo", motive: "Normalización de envío de factura", date: "8 abr 2024", status: "Resuelta", step: 4 }
    ],
    solicitudes: [
      { id: "SC-9467", nic: "—", alias: "Nuevo contrato · Bella Vista", motive: "Solicitud de nuevo contrato", date: "5 sep 2025", status: "Pendiente", step: 1 },
      { id: "SC-9454", nic: "6100427", alias: "Apartamento de mamá", motive: "Cambio de titular", date: "11 mar 2025", status: "En proceso", step: 2 }
    ]
  },
  maintenances: [
    { date: "Mañana · 15 oct", time: "9:00 a.m. – 1:00 p.m.", circuit: "MVIE107", nic: "6100245", alias: "Casa de campo", reason: "Sustitución de transformador y poda preventiva", state: "Aprobado" },
    { date: "Sábado · 18 oct", time: "7:00 a.m. – 11:00 a.m.", circuit: "ALCA203", nic: "6100536", alias: "Casa Alcarrizo", reason: "Mejoras en la red de media tensión", state: "Aprobado" }
  ],
  catalogs: {
    docTypes: [ { v: "Cédula", sub: "Documento de identidad dominicano" }, { v: "Pasaporte" }, { v: "RNC", sub: "Registro Nacional de Contribuyentes" }, { v: "Residencia legal" } ],
    countries: ["República Dominicana", "Argentina", "Bolivia", "Brasil", "Canadá", "Chile", "Colombia", "Costa Rica", "Cuba", "Ecuador", "El Salvador", "España", "Estados Unidos", "Francia", "Guatemala", "Haití", "Honduras", "Italia", "Jamaica", "México", "Nicaragua", "Panamá", "Paraguay", "Perú", "Portugal", "Puerto Rico", "Reino Unido", "Uruguay", "Venezuela"],
    averia: {
      "Falta de energía": ["Vivienda sin servicio", "Sector sin servicio", "Fase menos", "Bajo voltaje", "Explosión"],
      "Riesgo de vida": ["Poste roto", "Poste incendiado", "Transformador incendiándose", "Transformador botando aceite", "Conductor media tensión colgando", "Conductor secundario en el suelo", "Instalación energizada", "Alto voltaje"]
    },
    reclamos: [
      { v: "Inspección por consumo elevado", sub: "Pide que revisemos tu medidor y tu caso de consumo" },
      { v: "Facturación alta", sub: "Reclamación por factura con consumo por encima de su promedio regular." },
      { v: "Facturación baja", sub: "Reclamación por factura con consumo por debajo de su promedio regular." },
      { v: "Facturación sin uso de energía", sub: "Reclamación por factura emitida en un período sin uso de energía." },
      { v: "Facturación sin aplicar pagos realizados", sub: "Reclamación por pagos realizados que no se reflejan en la factura." },
      { v: "Normalización de envío de factura", sub: "Reclamación porque no recibe la factura mensualmente." }
    ],
    banks: ["Asociación Cibao de Ahorros y Préstamos", "Asociación La Nacional", "Asociación Popular de Ahorros y Préstamos", "Banco Ademi", "Banco Atlántico", "Banco BDI", "Banco BHD", "Banco Caribe", "Banco Lafise", "Banco López de Haro", "Banco Popular", "Banco Promerica", "Banco Santa Cruz", "Banco Vimenca", "Banesco", "Banreservas", "Citibank", "Qik Banco Digital", "Scotiabank"],
    provinces: {
      "Distrito Nacional": { "Santo Domingo de Guzmán": ["Bella Vista", "Ensanche Naco", "Gazcue", "Los Cacicazgos", "Mirador Sur", "Piantini", "Serrallés", "Zona Colonial"] },
      "Santo Domingo": { "Santo Domingo Oeste": ["Herrera", "Las Caobas", "Manoguayabo", "Buenos Aires de Herrera"], "Los Alcarrizos": ["Pueblo Nuevo", "Savica", "Los Americanos"] },
      "San Cristóbal": { "San Cristóbal": ["Centro", "Madre Vieja", "Lavapiés"], "Bajos de Haina": ["Piedra Blanca", "El Carril"] },
      "Peravia": { "Baní": ["Centro", "Pueblo Nuevo", "Villa Fundación"] },
      "Azua": { "Azua de Compostela": ["Centro", "Los Jovillos"] },
      "San Juan": { "San Juan de la Maguana": ["Centro", "Corbanito"] }
    },
    streets: ["Av. 27 de Febrero", "Av. Abraham Lincoln", "Av. Bolívar", "Av. Gustavo Mejía Ricart", "Av. Independencia", "Av. John F. Kennedy", "Av. Máximo Gómez", "Av. México", "Av. Núñez de Cáceres", "Av. Pedro Henríquez Ureña", "Av. Rómulo Betancourt", "Av. Sarasota", "Av. Tiradentes", "Av. Winston Churchill", "C/ Alberto Larancuent", "C/ Arzobispo Meriño", "C/ Bonaire", "C/ Caonabo", "C/ Cervantes", "C/ César Nicolás Penson", "C/ Conde", "C/ Duarte", "C/ Federico Geraldino", "C/ Fantino Falco", "C/ Hatuey", "C/ José Contreras", "C/ Las Palmas", "C/ Los Taínos", "C/ Manuel de Jesús Troncoso", "C/ Padre Billini", "C/ Paseo de los Locutores", "C/ Rafael Augusto Sánchez", "C/ Roberto Pastoriza", "C/ Sócrates Nolasco", "C/ Transversal 1", "C/ Transversal 5"]
  }
};
