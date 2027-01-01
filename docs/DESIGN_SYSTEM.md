# Sistema de diseño

La identidad (logotipo, color, tipografía y tono) se define en [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md). Este documento describe cómo se aplica en el código.

## Estilos

| Archivo                     | Contenido                                        |
| --------------------------- | ------------------------------------------------ |
| `src/styles/tokens.css`     | Colores, radios, sombras, ancho y duración       |
| `src/styles/typography.css` | Manrope local, pesos, escala fluida y `.figure`  |
| `src/styles/global.css`     | Importa los anteriores y contiene la composición |

No se escriben colores literales fuera de `tokens.css`. Las excepciones son los metadatos (`theme-color`, manifiesto) y los propios SVG.

## Escala tipográfica

`--text-label` (12 px, mínimo), `--text-small`, `--text-body`, `--text-lead`, `--text-h3`, `--text-h2-card`, `--text-h2`, `--text-display` y `--text-figure`. Las fluidas combinan `rem` y `vw` dentro de `clamp()` para respetar el zoom.

## Componentes

- `BrandLogo`: variantes `horizontal`, `compact` y `stacked`; `inverse` para fondos oscuros; `href` lo convierte en enlace.
- `BrandIcon`: símbolo oficial; decorativo salvo que reciba `label`.
- `Button`: componente Astro. `StartAssessment`: React.

Botones con zona táctil de al menos 44 px.

- Radios: `--radius-control` en botones y campos, `--radius-card` en paneles.
- Tarjetas solo para elegir o para un hallazgo; las listas se separan con líneas.
- En las preguntas: pregunta, explicación, motivo, respuesta y, aparte, «No lo sé» o «Prefiero no responder».

## Lenguaje

Español de España, profesional y cercano: frases cortas, tuteo, sin expresiones infantiles, coloquiales, robóticas ni jerga. Directo sin juzgar; preciso sin prometer.

| Se usa                 | En lugar de                 |
| ---------------------- | --------------------------- |
| Ingresos netos         | Lo que entra, lo que cobras |
| Gastos esenciales      | Lo imprescindible           |
| Gastos prescindibles   | Gasto no imprescindible     |
| Deudas pendientes      | Lo que debes                |
| Cuotas mensuales       | Pagos de deudas             |
| Dinero disponible      | Dinero a mano               |
| Capacidad de ahorro    | Lo que se ahorra            |
| Colchón de seguridad   | Colchón para imprevistos    |
| Patrimonio neto        | Lo que tienes               |
| Estabilidad financiera | Flujo mensual               |

- Un término técnico (TAE, TIN, patrimonio neto) se explica en una frase solo donde haga falta.
- Los hábitos se preguntan por frecuencia y sin adjetivos.
- No se cambia el sentido financiero de un texto para acortarlo.

## Accesibilidad

Objetivo WCAG 2.2 AA: salto al contenido, landmarks, etiquetas explícitas, errores asociados, estado anunciado, foco visible (verde sobre claro, ámbar sobre oscuro) y respeto por el movimiento reducido. Las comprobaciones automatizadas no sustituyen una auditoría manual completa.

## Informe (UX-08)

- **Orden:** conclusión, margen y cobertura, ingresos y gastos, prioridades (con la ayuda), puntos fuertes y detalle.
- **Conclusión:** una frase sacada de las cifras. Si hay asuntos pendientes, nombra el primero. Los avisos críticos no se pliegan.
- **Indicadores:** tarjetas compactas en rejilla (`.report-tiles`), en una columna si no caben. Cada cifra indica si es al mes o al año.
- **Importes de resumen:** sin «,00» en euros enteros, con céntimos si los hay (`formatSummary`), y sin partirse (`.app-amount`). Las frases y evidencias del motor conservan el importe exacto.
- **Estados:** problema (borde rojo o ámbar y etiqueta de texto), punto fuerte (borde verde y ✓). El color nunca va solo.
- **Secciones:** «Diagnóstico», «Plan» y «Respuestas». Arriba en el navegador; fijas abajo en la aplicación instalada en un móvil. Las respuestas no se repiten bajo cada sección.
- **Texto muy grande:** en la barra inferior las etiquetas crecen solo hasta donde caben en una fila; es el único límite a la ampliación.
- **Escritorio (64 rem o más):** cuatro indicadores en fila y el informe en dos columnas. El cuestionario mantiene su ancho de lectura.
- **Teclado abierto:** la barra de «Continuar» se estrecha y, con muy poca altura, deja de ser fija.
- **Vista para compartir:** no se presenta como segura ni anónima; avisa de que las otras pestañas siguen accesibles.

## Gestor financiero (UX-09)

- **Cuatro secciones** en una barra inferior: Inicio, Presupuesto, Evolución y Ajustes.
- **Una cifra principal** por pantalla: lo que queda libre. «Previsto», «real» y «media mensual» se escriben con palabras; lo real incompleto no se suma como total.
- **Listas**, no tarjetas por fila ni tablas: un bloque con separadores; el detalle se despliega en la propia fila.
- **Alta:** tipo en cuatro segmentos, foco en el concepto, atajos de un toque y guardado desde el teclado.
- **Teclado abierto:** en pantalla táctil la barra deja de ser fija mientras se escribe.
- **Texto grande:** la barra y el selector de mes crecen solo hasta donde caben enteros; son los límites a la ampliación en estas pantallas.
- **Escritorio (64 rem o más):** Inicio en dos columnas y botones de ancho contenido.
