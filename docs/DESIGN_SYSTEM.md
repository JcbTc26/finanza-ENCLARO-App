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
