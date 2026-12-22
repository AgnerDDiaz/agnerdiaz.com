# Edesur Digital 2.0 — comparativo App + Web por fases

Prototipo funcional para presentar. Muestra la app móvil y la Oficina Virtual web lado a lado, con las mismas funciones organizadas por fases. Usa datos ficticios.

## Cómo abrirlo

Doble clic en `C:\dev\edesur-movil-v2\iniciar-prototipo.cmd`, o desde la consola:

```bash
node C:/dev/edesur-movil-v2/servir-prototipo.js 8099 prototipo-conjunto
```

Abre <http://localhost:8099/>.

## Cómo se usa

- **Fases (arriba)**: al elegir una fase, la app y la web muestran solo lo que incluye esa fase y las anteriores.
- **Funciones (izquierda)**: al tocar una, las dos versiones van a esa pantalla. Las funciones de fases posteriores se ven atenuadas; al elegirlas se muestra la pantalla sin la función y el botón "Ver en Fase N".
- **Reasignar fases**: en el detalle de cada función, el selector "Fase de esta función" la mueve de fase en la app y en la web a la vez. El cambio se guarda en este navegador; "Restablecer fases" vuelve a la propuesta original.
- **Demostración**: mantenimiento (aviso programado, módulo Pagos, global y normal) y avisos de prueba. Los avisos de averías, recargas y mantenimientos se activan desde la fase 4.
- **Pantalla grande**: el botón de la cabecera (o el ícono junto a cada dispositivo) muestra la app o la web a pantalla completa. Se elige el prototipo y desde qué fase verlo, y arriba queda una barra para cambiar de prototipo o de fase sin salir. Esc o "Salir" vuelven al comparativo. La web se ve a tamaño real, con el ancho de la pantalla.
- **Enlace directo**: `?fase=2` abre el comparativo en esa fase; `?ver=app&fase=1` o `?ver=web&fase=3` abren ese prototipo en pantalla grande. El selector de pantalla grande copia el enlace.
- **Contratos: Uno · Varios**: muestra la cuenta con un solo contrato (el caso de la mayoría de los clientes) o con 7, en la app y en la web a la vez. Con uno, Inicio es ese contrato y ningún formulario pide elegirlo. `?contratos=1` abre directo así.
- **Pantalla web**: muestra la Oficina Virtual al tamaño real de un monitor (1920 × 1080), una laptop (1366 × 768), un iPad horizontal (1024 × 768) o vertical (820 × 1180) o un celular (390 × 844), y se escala para caber. «Ajustar» usa el espacio disponible. También está en la pantalla grande de la web, y `?ver=web&pantalla=1366` abre directo en ese tamaño.
- **Reportar una avería** está en los accesos rápidos de Inicio. Con varios contratos, elige el afectado al abrir el formulario. Con uno, el contrato ya viene seleccionado.
- **Botones**. El fondo gris indica una acción pendiente de completar datos. Al seleccionar una recomendación, Guardar toma el naranja de acción.
- **Tema**: claro u oscuro, aplicado a la página y a los dos dispositivos.
- **Atajos**: ← y → recorren las funciones; 1 a 4 cambian de fase; Esc sale de la pantalla grande.
- **En el celular**: el comparativo avisa que está hecho para verse en una computadora y ofrece ver la app en pantalla grande o un dispositivo a la vez.

## Presentar las alertas

1. En **Alertas de consumo**, elige Casa de campo y pulsa **Consumo alto**. En pantalla grande usa la campana de la barra del comparativo. Los botones avanzan a la fase necesaria y envían un aviso a cada canal. Toca el aviso o ábrelo desde la campana del dispositivo.
2. Elige una o varias recomendaciones, guarda y abre el seguimiento. El ejemplo muestra el día 3. Puedes omitir la selección. El botón de resultado simula que terminó el plazo.
3. Prueba **Bajó**, **Se mantuvo** o **Aumentó**. Para pedir la inspección basta con enviar el formulario precargado. Consulta su número y resumen desde Seguimiento o Mis solicitudes.
4. Usa **Reiniciar flujo** para borrar los casos, avisos e inspecciones de la simulación. Los demás trámites y las preferencias se conservan. Prueba **Cambio de tarifa** y abre **¿Cómo se calcula?** para consultar los tramos.
5. Con varios contratos, elige **Casa Alcarrizo** para simular la próxima factura. En [la web independiente](http://localhost:8099/web/index.html), el panel Demostración permite elegir un solo contrato y desactivar la telemedición.

Los escenarios de consumo alto y de tarifa usan históricos alternativos. Cada canal mantiene su propio estado en memoria. Si desactivas los avisos en Notificaciones, el caso sigue disponible desde el contrato y Consumo. Después de descartar, reinicia para repetir el ciclo. La cuenta de un solo contrato usa Casa de campo.

### Alcance y decisiones pendientes

La fase 4 incluye consumo alto desde el 15 %, seguimiento de siete días y tarifa por encima de 700 kWh. Sin seguimiento habilitado quedan las recomendaciones y la reclamación. En contratos sin telemedición se comparan facturas completas. No hay detección real ni envío externo.

La tabla de demostración BTS-1 y BTS-2 corresponde al trimestre octubre–diciembre de 2026, según los datos facilitados para el prototipo. No modifica facturas ni gráficas. Quedan fuera Pedernales, prepago, Bonoluz y el aviso previo al límite. BTD, BTH, MTD y MTH no reciben esta alerta de tarifa. Para producción hay que confirmar precios de enero de 2027, frecuencia de lecturas, costo y plazo de inspección y posible llamada. También están por validar 12 meses de histórico, mínimo de 6, base de 30 días, mínimo de 7 días del ciclo y margen de ±5 %. Ver ficha C-14 del anexo de backend.

## Fases propuestas

| Fase | Contenido | Dependencia |
|---|---|---|
| 1 · Base renovada | Todo lo que hoy tienen la app y la Oficina Virtual, rediseñado e igual en los dos canales, más el modo mantenimiento y avisos sencillos calculados en el frontend (factura emitida o por vencer, varias facturas pendientes). Cada contrato muestra el rayito de energizado o no energizado (sin el estado de mantenimiento). La recarga, el balance y el historial se hacen escribiendo el NIC, como hoy. | Sin cambios de backend |
| 2 · Seguridad | Face ID / huella, código de verificación en lugar de preguntas, dos pasos, dispositivos y sesiones, cambios de datos con código y protección técnica. | Backend + Seguridad |
| 3 · Contratos prepago | Contratos prepago guardados, tipo prepago / pospago, balance y energía en tránsito en Inicio y en las listas (hoy solo al consultar el NIC), código de aprobación en el historial y recarga con tarjeta expresa. | Ajustes de backend |
| 4 · Mantenimientos y avisos | Mantenimientos programados por circuito, circuito en mantenimiento, notificaciones de mantenimientos y averías, avería ya reportada en el sector, foto y "avísame", línea de tiempo e historial de avisos. | Programa nuevo + backend |

## Cómo está hecho

| Archivo | Papel |
|---|---|
| `fases.js` | **Catálogo único** de las 52 funciones: fase, módulo, descripción, situación de hoy y la pantalla que le corresponde en la app (`m`) y en la web (`w`). Lo leen el comparativo, la app y la web. |
| `index.html`, `comparativo.css`, `comparativo.js` | La página del comparativo. Controla los dos dispositivos con la misma interfaz (`PROTO.goto`, `refresh`, `maint`, `push`, `theme`). |
| `movil/` | La app (copia del prototipo móvil) con controles por fase (`E.on('id')`), `app.html` (solo la app, sin la presentación) y `fresh.css` (estilo renovado). |
| `web/` | La Oficina Virtual con controles por fase (`W.on('id')`) y la estructura 2.0, igual que la app (`composicion.css` y los módulos `mod-*.js`): una pantalla por trámite y las 17 en el menú lateral, que pasa a íconos entre 900 y 1279 px y a barra inferior por debajo de 900 px; Inicio de uno y de varios contratos; detalle del contrato con "Cambiar contrato"; teleconsumo a pedido; Mi cuenta como menú de botones y buscador de funciones (Ctrl+K). El panel de demostración elige si el contrato único es telemedido. Ver `docs/PROPUESTA-Composicion-Oficina-Virtual-2.0.md` (§12). |
| `icons.svg` | Íconos compartidos. |
| `alertas.js` y `alertas-casos.js` | Configuración, cálculos puros, escenarios y estado de sesión. |
| `alertas-vista.js`, `alertas.css`, `movil/screens-alertas.js` y `web/mod-alertas.js` | Presentación común y componentes de cada canal. |

Las pantallas no muestran notas de fases ni nombres de servicios: lo que llega en otra fase simplemente no aparece (con su título), y la explicación está en el panel del comparativo. Los colores de las fases son de la paleta de Edesur: naranja de acción `#CA5002`, azul institucional `#041E42`, azul secundario `#2B52B6` y naranja profundo `#A24002` (fuentes en `docs/AUDITORIA-Colores-Movil.md`).

Cada pantalla consulta `on('id-de-la-función')` para mostrar o esconder lo que depende de una fase. Así la app y la web cambian siempre juntas.

## Pruebas

Las pruebas del comparativo están en `herramientas/pruebas-prototipo`:

- `flowtest.js`: 134 verificaciones;
- `sweep.js`: 416 combinaciones;
- `contrast-scan.js`: contraste WCAG AA.

Se corren en un Edge sin ventana (`cdp.js`). Ver su `LEEME.md`.
