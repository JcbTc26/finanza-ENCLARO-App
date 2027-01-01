# Pruebas

## Comandos

| Comando                | Comprueba                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`        | Tipos y componentes Astro                                                                                                                 |
| `npm run lint`         | Reglas ESLint para JS/TS/TSX                                                                                                              |
| `npm run format:check` | Formato, incluidos archivos Astro                                                                                                         |
| `npm test`             | Dominio, cuestionario y cálculos (Vitest)                                                                                                 |
| `npm run build`        | Generación estática de producción                                                                                                         |
| `npm run test:e2e`     | Enlaces principales, ausencia de formularios y almacenamiento, rótulo del ejemplo, menú móvil, anchos, teclado, axe y peticiones externas |

Antes de Playwright, instala Chromium con `npx playwright install chromium`. En PowerShell restringido usa `npm.cmd` y `npx.cmd`.

## Navegadores de Playwright

`npm run test:e2e` no necesita configurar la terminal:

| Situación                                   | Navegadores que se usan           |
| ------------------------------------------- | --------------------------------- |
| `PLAYWRIGHT_BROWSERS_PATH` definida         | Los de esa ruta                   |
| Sin definir y existe `.playwright-browsers` | Los de la carpeta del proyecto    |
| Sin definir y no existe la carpeta          | La ubicación global de Playwright |

La selección está en `playwright.config.ts`. La carpeta del proyecto no se versiona.

`npx playwright install chromium` no lee esa configuración e instala en la ubicación global. Tras actualizar Playwright, si existe `.playwright-browsers`, instala dentro de ella:

```powershell
# PowerShell, desde la raíz del proyecto
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.playwright-browsers"; npx.cmd playwright install chromium
```

```bash
# Git Bash, desde la raíz del proyecto
PLAYWRIGHT_BROWSERS_PATH="$(pwd -W)/.playwright-browsers" npx playwright install chromium
```

## Mayúsculas en la ruta (Windows)

**Ejecuta las pruebas unitarias con `npm test`, no con `npx vitest`.**

`npm test` pasa por `scripts/test.mjs`, que arranca Vitest desde la ruta tal como está escrita en disco.

Sin ese paso, una terminal situada en `c:\...` (minúscula) hace que Node cargue Vitest dos veces, desde `file:///c:/` y `file:///C:/`. La suite no llega a ejecutarse y muestra `Cannot read properties of undefined (reading 'config')`. Parecía intermitente porque depende de cómo se abrió la terminal; un `cd` fuera de la carpeta y de vuelta lo ocultaba.

`npx vitest` y la extensión del editor no usan el lanzador y pueden repetir el error desde una ruta con la unidad en minúscula. Si necesitas usarlos, abre la carpeta como `C:\...`.

Para pasar argumentos: `npm test -- -t "nombre"`.

Las pruebas de anchos cubren 320, 375, 390, 768, 861, 1280 y 1440 px. Playwright reutiliza un servidor ya abierto en el puerto 4321.

## Prueba en dispositivo real (QA-02)

Google Pixel 8 Pro (`husky`), Android 17, Chrome 159.0.8154.112, 28 de diciembre de 2026. Servidor de desarrollo a través de `adb reverse`. Toques y teclas con `adb shell input`; el estado de la página se leyó con la depuración remota de Chrome. Los guiones fueron temporales y no están en el repositorio.

| Comprobación                                      | Personal  | Hogar          | Combinado |
| ------------------------------------------------- | --------- | -------------- | --------- |
| Recorrido hasta la revisión (pantallas)           | PASS (50) | PASS (59)      | PASS (74) |
| Teclado numérico o decimal y botón visible encima | PASS      | PASS           | PASS      |
| Preguntas condicionales                           | PASS      | PASS           | PASS      |
| Aclaración de contradicciones                     | PASS      | PASS (déficit) | PASS      |
| Revisión final                                    | PASS      | PASS           | PASS      |

| Comprobación transversal                                                             | Resultado                                       |
| ------------------------------------------------------------------------------------ | ----------------------------------------------- |
| Importes: `1.800`, `1200,12`, intervalo, 14 pagas                                    | PASS                                            |
| Selectores nativos de periodicidad y de mes                                          | PASS                                            |
| Tecla de acción del teclado envía y cierra el teclado                                | PASS                                            |
| «Atrás» de Android (primero cierra el teclado) y de la cabecera, conservando valores | PASS                                            |
| Corregir y editar desde la revisión                                                  | PASS                                            |
| 45 s en segundo plano                                                                | PASS: respuestas conservadas                    |
| Aviso de Chrome al recargar con respuestas                                           | PASS                                            |
| Campo tapado por la barra al abrir el teclado                                        | FAIL, corregido y verificado                    |
| Zoom de Chrome al 200 % (recorrido personal, 50 pantallas)                           | PASS                                            |
| Texto del sistema al 200 %                                                           | Sin efecto en la página (Chrome sigue en 16 px) |
| Orientación vertical                                                                 | PASS                                            |
| Orientación horizontal                                                               | NOT RUN                                         |
| Descarte de la pestaña por Android, gesto de atrás, TalkBack, otros navegadores      | NOT RUN                                         |

El recorrido automatizado comprueba desbordamiento, botón visible y foco en cada pantalla, pero no sustituye a que una persona juzgue la comodidad. Solo se revisaron a ojo capturas de algunas pantallas.

Para repetirla: activar la depuración por USB, `adb devices -l`, `adb reverse tcp:4321 tcp:4321` y abrir `http://127.0.0.1:4321/evaluacion` en el móvil.

## Cálculos (P02)

`calculations.test.ts` compara con cifras calculadas a mano: repartos 20/80, 50/50, 100/0, parciales y desconocidos; periodicidades y redondeo; los tres modos; datos desconocidos, no dados o que no aplican; y errores de reparto. Las preguntas nuevas tienen dos recorridos E2E. **NOT RUN:** dispositivo real para P02.

### P02.1: validación (28 de diciembre de 2026)

**PASS:** las 26 cifras del ejemplo coinciden con un cálculo independiente, también con las respuestas tecleadas en el teléfono. Pruebas de invariantes: ningún dato desconocido produce otra cifra completa, los rangos cubren sus extremos, las cuotas se restan una vez, las transferencias internas no afectan al hogar y cada modo pregunta solo lo suyo.

**PASS en Pixel 8 Pro por ADB** (texto del sistema al 130 %, toques y teclas reales):

- Combinado: 93 pantallas con deudas conjuntas e individuales, partes en porcentaje y en euros, gasto imprescindible y dinero no disponible; cuentas conjuntas y pagador cambiados desde la revisión.
- Personal: 61 pantallas con ingreso irregular, 15 pagas, deuda compartida con alguien de fuera y cifras imposibles.
- Sin desbordamientos, errores de consola ni peticiones externas; foco en el título, «Continuar» visible y teclado sin tapar el botón. Atrás desde una edición conserva la respuesta anterior.

**NOT RUN:** modo hogar en el dispositivo, zoom al 200 %, TalkBack, Safari y Firefox.

Capturas en [ux/P02](ux/P02/deuda-responsable.png).

## Cuestionario en dos etapas (UX-03)

`flow.test.ts` recorre seis escenarios como lo hace la interfaz: sin preguntas repetidas ni omitidas, motivo en cada pregunta de detalle, cifras iguales antes y después del detalle y ninguna cifra incompleta en el resumen. Los E2E cubren las pantallas agrupadas y el resumen.

### En el Pixel 8 Pro (29 de diciembre de 2026)

Pixel 8 Pro (`husky`), Android 17, Chrome 159.0.8154.112, texto del sistema al 130 %, 395 px CSS en vertical. Servidor de desarrollo por `adb reverse`, toques y teclas con `adb shell input`, estado leído con la depuración remota. Guiones temporales, fuera del repositorio.

| Comprobación                                                             | Resultado |
| ------------------------------------------------------------------------ | --------- |
| Personal (48 pantallas), hogar (65) y combinado (63), completos          | PASS      |
| Pantallas agrupadas: teclado numérico, tecla «siguiente», campo visible  | PASS      |
| «Atrás» de Android con teclado (solo lo cierra), desde resumen y edición | PASS      |
| Selector de periodicidad e intervalo                                     | PASS      |
| Resumen: cifras iguales al cálculo a mano; «Completar» vuelve al resumen | PASS      |
| Sin cookies, almacenamiento, peticiones externas ni errores de consola   | PASS      |
| Aviso del navegador al recargar                                          | PASS      |
| Horizontal con teclado                                                   | PASS (1)  |
| Zoom de Chrome al 200 % (197 px CSS), combinado completo sin desbordar   | PASS (2)  |
| TalkBack, Safari, Firefox y pruebas con personas                         | NOT RUN   |

1. Quedan 96 px de alto: el campo se ve y «siguiente» funciona, pero la etiqueta sale de la vista.
2. Quedan 191 px de alto: la barra inferior deja de ser fija y hay que desplazarse para ver «Continuar»; la tecla del teclado también avanza.

El recorrido encontró y se corrigieron: «Faltan datos» sin nada que completar en el modo combinado, el total de temas que cambiaba al aparecer una aclaración y las opciones de estado pegadas al separador.

Capturas: [grupo con teclado](ux/UX-03/grupo-teclado.png), [resumen](ux/UX-03/resumen-provisional.png), [horizontal](ux/UX-03/horizontal-teclado.png) y [zoom al 200 %](ux/UX-03/zoom-200-continuar.png).

## Detección de problemas (P03)

`detect.test.ts` recorre el cuestionario real y compara los hallazgos con cifras calculadas a mano: escenarios representativos, valores en el límite de cada umbral, falsos positivos (tarjeta pagada entera, dato desconocido, confianza baja) y falsos negativos (gasto parcial, persona vulnerable en un hogar estable). Un E2E cubre un descuadre a 320 px, con seguimiento y explicación.

### En el Pixel 8 Pro (29 de diciembre de 2026)

Mismo método que UX-03. Modo personal, vertical, 395 px CSS, con presupuesto ajustado, vehículo, suscripciones y pequeños gastos.

| Comprobación                                                           | Resultado |
| ---------------------------------------------------------------------- | --------- |
| Recorrido completo: 56 pantallas, 16 seguimientos, todos con motivo    | PASS      |
| Hallazgos en el resumen y la revisión, detalle abierto con toques      | PASS      |
| Sin desbordamiento, objetivos de 44 px o más, campo visible al teclear | PASS      |
| «Atrás» de Android con teclado y desde la revisión                     | PASS      |
| Sin cookies, almacenamiento, peticiones externas ni errores de consola | PASS      |
| Hogar, combinado, horizontal, zoom 200 %, TalkBack, Safari y Firefox   | NOT RUN   |

El recorrido encontró viñetas anidadas que se pintaban como tarjetas; se corrigió y se comprobó con captura.

## Compilación de producción (DEPLOY-01, 29 de diciembre de 2026)

`dist` se sirvió en local con un servidor temporal que aplica las cabeceras de `netlify.toml`. No es Netlify: redirecciones, caché y cabeceras reales están sin comprobar.

| Comprobación                                                                    | Resultado |
| ------------------------------------------------------------------------------- | --------- |
| E2E de portada, modos y cuestionario contra `dist` (45)                         | PASS      |
| Portada, `/evaluacion/` y 404: fuentes cargadas, sin terceros ni bloqueos a 375 | PASS      |
| `fetch` bloqueado por `connect-src 'none'`                                      | PASS      |
| `/prototipo/evaluacion/` no existe en producción                                | PASS      |
| `dist` sin correos, rutas locales ni claves (búsqueda por patrones)             | PASS      |
| URL de staging, móvil real sobre `dist`                                         | NOT RUN   |

Las pruebas del prototipo solo corren contra el servidor de desarrollo.

## UX-04 (29 de diciembre de 2026)

Capturas temporales en Chromium a 188, 320, 360, 375, 390, 430, 768 y 1280 px, con comprobación de desbordamiento y de objetivos de 44 px. Encontraron desbordamiento de la portada a 188 px (equivale a zoom del 200 % en móvil), corregido.

En los E2E, axe analiza con la barra inferior sin fijar, porque contaba como objetivo pequeño lo que quedaba desplazado debajo. A cambio se comprueba que cada selector, al recibir el foco, queda por encima de la barra.

**NOT RUN:** Pixel 8 Pro.

## Informe de diagnóstico (P04.3, 29 de diciembre de 2026)

Pixel 8 Pro (`husky`), Android 17, Chrome 159, 395 px CSS, vertical, `adb reverse`. Guion temporal de Playwright conectado al Chrome del teléfono; los toques de cambio de vista y de un desplegable, con `adb shell input`.

| Comprobación                                                               | Resultado |
| -------------------------------------------------------------------------- | --------- |
| Personal, hogar y combinado hasta el informe                               | PASS      |
| Texto de 17 px o más, objetivos de 44 px, sin desbordamiento horizontal    | PASS      |
| axe en los tres informes y las tres vistas del combinado                   | PASS      |
| Cambio de vista y desplegable con toques reales                            | PASS      |
| TalkBack, horizontal, zoom al 200 %, Safari, Firefox y prueba con personas | NOT RUN   |

El recorrido encontró y se corrigieron: la barra inferior fija ocupaba un tercio de la pantalla del informe (ahora las acciones van al final) y «Tus cifras» en la vista para compartir. El último cambio, sobre el estado de «Tu hogar» en combinado, se comprobó con pruebas automatizadas, no en el teléfono.

Capturas: [inicio](ux/P04.3/inicio.png), [reparto](ux/P04.3/reparto.png), [problema](ux/P04.3/problema.png) y [para compartir](ux/P04.3/compartir.png).

## QA-03A, P05.2 y UX-06 (29 de diciembre de 2026)

- `npm run check`, `lint`, `format:check`, `build`: sin errores.
- `npm test`: 370 superadas (14 archivos). Regresión de QA-03A en `src/lib/diagnosis/qa-03a.test.ts`; plan en `src/lib/plan/*.test.ts`.
- `npm run test:e2e`: 52 superadas. Las búsquedas por texto se actualizaron a los textos de UX-06.

**Pixel 8 Pro por ADB** (395 px CSS, Chrome del teléfono, servidor de desarrollo, guion temporal de Playwright fuera del repositorio): escenario reportado en modo personal, con las preguntas opcionales contestadas. Margen 95,00 € (5 %), 1.140,00 € al año, 2,1 meses, dinero disponible 3.000,00 €, patrimonio neto 5.200,00 €, ahorro posible 180,00 € al año, déficit 445,00 € con un 30 % menos; sin almacenamiento local. Un botón midió 43,995 px (redondeo de 44 px). El cambio de alquiler a 700 € se comprobó en las pruebas unitarias, no en el móvil.

**NOT RUN:** modos hogar y combinado en el móvil (cubiertos por pruebas unitarias y de navegador); lector de pantalla; teclado real con toques.

## Revisión manual pendiente antes de publicar

Recorrido completo solo con teclado, lector de pantalla, zoom al 200 %, contraste y comprobación de red en el alojamiento real. Los tests de ancho verifican desbordamiento, no validan por sí mismos cada detalle visual.

## P05.3 y P05.2A (29 de diciembre de 2026)

- `npm test`: 384 superadas (15 archivos). Escenarios de gasto en `src/lib/detection/spending.test.ts`: déficit, margen holgado, atrasos, poco dinero, ingresos irregulares, necesidades sin marcar, ocio marcado como esencial, suscripciones, datos que faltan y privacidad del hogar.
- `npm run test:e2e`: 56 superadas. `tests/e2e/plan.spec.ts` cubre los tres modos a 320 px, simulaciones, edición y privacidad.
- Pixel 8 Pro por ADB: plan en modo personal, hogar y conjunto (vistas propia, del hogar y para compartir), y después lectura del gasto y reducción por categoría en modo personal. Sin desbordamiento. La lectura del gasto no se ha repetido en el teléfono en los modos hogar y conjunto.

## QA-04: coherencia de extremo a extremo (29 de diciembre de 2026)

Sobre el árbol de trabajo con P05.2B, sin publicar. Matriz en `src/lib/qa-04.fixtures.ts` y `src/lib/qa-04.test.ts`; las cifras esperadas se calcularon a mano.

| Escenario                                            | Resultado |
| ---------------------------------------------------- | --------- |
| Ingresos bajos con gasto sostenible                  | PASS      |
| Ingresos altos con déficit estructural               | PASS      |
| Esenciales por encima de los ingresos                | PASS      |
| Vivienda que pesa demasiado                          | PASS      |
| Vehículo necesario / prescindible                    | PASS      |
| Deudas y recibos vencidos                            | PASS      |
| Hogar sin deudas                                     | PASS      |
| Patrimonio alto sin liquidez                         | PASS      |
| Ingresos irregulares y estacionales                  | PASS      |
| Dependientes y un solo ingreso                       | PASS      |
| Hogar estable                                        | PASS      |
| Persona vulnerable en un hogar estable               | PASS      |
| Deuda compartida con titular externo                 | PASS      |
| Mismo gasto discrecional en distintas situaciones    | PASS      |
| Información ausente, estimada y contradictoria       | PASS      |
| Pagos extraordinarios próximos                       | PASS      |
| Edición de respuestas sin restos                     | PASS      |
| Privacidad: respuestas propias no cambian el hogar   | PASS      |
| Móvil: emulación a 320 px y más, teclado, foco, axe  | PASS      |
| Cabeceras y `noindex` de staging (versión `d9f47b2`) | PASS      |
| Artefacto compilado sin correos, claves ni rutas     | PASS      |
| Pixel 8 Pro por ADB                                  | BLOCKED   |
| TalkBack, Safari, Firefox, prueba con personas       | NOT RUN   |

**Pixel 8 Pro:** conectado y reconocido, pero con la pantalla bloqueada. No se ha intentado desbloquear.

**Defectos confirmados y corregidos:**

- Un detalle incluido en alimentación, otros o anuales se mostraba sin indicar «incluido en otro gasto» (introducido en P05.2B, corregido antes de publicar).
- El texto de las preguntas opcionales no mencionaba el detalle del gasto.

No se ha demostrado ningún defecto en los cálculos de P02.

**Limitaciones de metodología y decisiones para una persona experta:**

- Pagar la tarjeta entera y declararlo como cuota cuenta las compras dos veces (ya documentado en P02).
- Un pago próximo no cubierto se agrupa bajo el colchón reducido (nivel 3, urgencia «cercana», como fija P04.2): el titular no lo nombra. Decidir si debe encabezar.
- Con recibos vencidos y una deuda atrasada, el título nombra los recibos; el atraso de la deuda va como asunto relacionado.
- La bajada de temporada se evalúa como hallazgo, no entra en el margen mensual.
- Umbrales orientativos (30 %, 40 %, 3 meses) y textos sin revisión profesional.

**Verificación final (QA-04, P05.2B y P06.2):** `check`, `lint`, `format:check` y `build` sin errores; 460 pruebas unitarias superadas y 1 omitida a propósito (dinero propio, no aplica en modo hogar); 56 de navegador superadas. El prototipo de puntuación se describe en [P06](P06-FINANCIAL-SCORING-METHODOLOGY.md).

## P06.2A (29 de diciembre de 2026)

`check`, `lint`, `format:check` y `build` sin errores; 486 pruebas unitarias superadas y 1 omitida; 56 de navegador superadas.

- **Prueba omitida:** «el dinero propio no llega a la vista del hogar» se ejecuta en modo combinado y se omite en modo hogar (`it.runIf`), donde no existen preguntas de dinero propio y no hay nada que filtrar. No oculta ningún fallo.
- **Regresiones añadidas:** tarjeta entera, parcial, mínimo, sin describir y con atrasos; préstamo a plazos; pagos próximos seguros y posibles; puntuación en fronteras, salto del margen cero y privacidad del hogar.
- **Pixel 8 Pro:** BLOCKED. El teléfono dejó de aparecer en ADB antes de la prueba final. La prueba parcial anterior (versión previa a P06.2A) solo confirmó el teclado real sin tapar el campo y la vuelta atrás desde la primera pregunta.

## P06.2A, P06.3 y MON-01 (31 de diciembre de 2026)

| Comprobación                                      | Resultado |
| ------------------------------------------------- | --------- |
| `check`, `lint`, `format:check`, `build`          | PASS      |
| `npm test`: 489 superadas y 1 omitida a propósito | PASS      |
| `npm run test:e2e`: 60 superadas                  | PASS      |
| `dist` sin motor, componente ni enlace de apoyo   | PASS      |
| Pixel 8 Pro por ADB (pantalla bloqueada)          | BLOCKED   |
| Destino de Ko-fi (403 a la consulta automática)   | BLOCKED   |
| TalkBack, Safari, Firefox, prueba con personas    | NOT RUN   |

Regresiones nuevas: continuidad y monotonía de la puntuación, pagos próximos confirmados y posibles, recálculo tras editar, sin cifra cuando faltan datos, puntuación oculta si no se pide y puerta de activación del apoyo. La búsqueda en `dist` es manual: repítela tras cambiar el interruptor.

## RELEASE-03 (31 de diciembre de 2026)

Pixel 8 Pro real por ADB, Chrome, servidor de desarrollo, datos inventados. Sustituye al BLOCKED anterior del teléfono.

| Recorrido (personal, hogar y conjunto)                    | Resultado |
| --------------------------------------------------------- | --------- |
| Diagnóstico, plan y vista previa de la puntuación         | PASS      |
| Editar una respuesta recalcula                            | PASS      |
| «Tu hogar» y «Para compartir» sin datos propios           | PASS      |
| Sin desbordamiento, almacenamiento ni peticiones externas | PASS      |
| Teclado real sin tapar el campo (modo personal)           | PASS      |

- En el teléfono los objetivos táctiles miden a veces 43,995 px por redondeo; se admite desde 43,9.
- En conjunto, la vista «Tú» sigue sin cifra: no se piden los esenciales propios (S6).
- `connectOverCDP` de Playwright no conecta con muchas pestañas abiertas; se manejó una pestaña propia por el protocolo de depuración.

## P07.2 y MON-01B (31 de diciembre de 2026)

Regresiones nuevas: escenarios A–F de P07.1, tolerancia y conocimientos sin efecto sobre preparación o capacidad, vistas idénticas con y sin respuestas personales, diagnóstico y plan intactos, textos sin productos ni idoneidad, puerta del apoyo (cumplimiento y plataforma) y `tests/e2e/about.spec.ts` (menú y teclado a 320, 375, 768 y 1280 px, axe). Tras compilar, comprueba a mano que `dist` no contiene el motor, la puntuación ni Ko-fi.

## P07.3 (1 de enero de 2027)

Vista previa: `PUBLIC_READINESS_PREVIEW=true` al arrancar `npm run dev` (las pruebas usan `window.enclaroReadinessPreview`). `tests/e2e/future.spec.ts` comprueba que no aparece sin pedirla, las cuatro áreas, teclado, respuestas, orden de los temas, axe y tamaños a 320, 375, 768 y 1280 px, que no se guarda ni se envía nada y la privacidad en hogar y combinado.

| Comprobación                                          | Resultado |
| ----------------------------------------------------- | --------- |
| `check`, `lint`, `format:check`, `build`              | PASS      |
| `npm test` (516, 1 omitida) y `test:e2e` (71)         | PASS      |
| `dist` sin sección, motor, puntuación ni Ko-fi        | PASS      |
| Pixel 8 Pro físico (Chrome, tres modos y «Acerca de») | PASS      |

## P08: PWA instalable (1 de enero de 2027)

`check`, `lint`, `format:check`, `test` (520 correctas, 1 omitida), `build` y `test:e2e` (81 correctas). `tests/e2e/pwa.spec.ts` prueba la compilación de producción con sus cabeceras; para eso `test:e2e` compila y la sirve en el puerto 4322.

### En el Pixel 8 Pro (Chrome, compilación de producción en `localhost` por ADB)

| Comprobación                                                            | Resultado |
| ----------------------------------------------------------------------- | --------- |
| Instalación limpia desde el diálogo nativo (WebAPK) e icono de inicio   | PASS      |
| Apertura sin barra del navegador                                        | PASS      |
| Diagnóstico y plan en los tres modos                                    | PASS      |
| Vista para compartir sin datos individuales ni nombre                   | PASS      |
| «Atrás», teclado virtual, objetivos táctiles y ancho                    | PASS      |
| Servidor inaccesible: abre y completa la evaluación; reconexión         | PASS      |
| Versión nueva en espera sin recargar; activa al reabrir                 | PASS      |
| Reabrir o salir y volver atrás no recupera datos                        | PASS      |
| Caché solo con archivos de la aplicación; sin almacenamiento ni cookies | PASS      |
| Sin puntuación, P07.3 ni apoyo en la aplicación instalada               | PASS      |
| P07.3 en los tres modos y «Acerca de» (servidor de desarrollo)          | PASS      |

No probado: modo avión, orientación horizontal en el móvil (solo en Playwright, 844×390), HTTPS de staging, iOS, Safari, Firefox y TalkBack.

## RELEASE-04 (1 de enero de 2027)

Antes del commit `b926f30`: `check`, `lint`, `format:check` y `build` correctos; `npm test` 526 (1 omitida); `test:e2e` 83. La corrección `8b18534` (saludo con nombre en modo hogar) repitió solo `check`, `lint`, formato, `build` y `questionnaire.spec` (21).

Staging: los 16 archivos comparados coinciden con la compilación del commit; `noindex`, política de contenido, HSTS y resto de cabeceras; 404; sin puntuación, P07.3 ni apoyo. A 1280, 768, 375 y 320 px, sin desbordamiento ni errores de consola en portada, evaluación y «Acerca de».

Pixel 8 Pro, instalación desde staging por HTTPS:

| Comprobación                                                   | Resultado |
| -------------------------------------------------------------- | --------- |
| Instalación limpia y apertura sin barra del navegador          | PASS      |
| Versión 0.1.0, desarrollo y © 2027; sin Ko-fi                  | PASS      |
| Personal, hogar y combinado: diagnóstico y plan                | PASS      |
| Barra inferior, cifras enteras y texto al 200 % (inyectado)    | PASS      |
| Teclado numérico y paso entre campos                           | PASS      |
| Total por partes, incompleto y completo                        | PASS      |
| Sin red (emulada por depuración) y reconexión                  | PASS      |
| Actualización real: espera sin recargar y se activa al reabrir | PASS      |
| Caché solo con archivos de la aplicación; sin almacenamiento   | PASS      |
| Vista para compartir sin nombre ni respuestas                  | PASS      |

No probado: modo avión, horizontal en el móvil, iOS, Safari, Firefox, TalkBack y personas.

## Preparación consolidada (1 de enero de 2027)

| Comprobación                                                      | Resultado                                     |
| ----------------------------------------------------------------- | --------------------------------------------- |
| `check`, `lint`, `format:check`, `build`                          | PASS                                          |
| `npm test`                                                        | PASS: 559, 1 omitida                          |
| `test:e2e` (Chromium)                                             | 83 de 90; las 7 restantes pasan al repetirlas |
| Misma suite en Firefox y WebKit (180 ejecuciones)                 | 176 correctas; 4 explicadas abajo             |
| Pixel 8 Pro: tres modos, producción local, Chrome 159, Android 17 | PASS                                          |
| Pixel 8 Pro: sin conexión con modo avión y sin servidor           | PASS                                          |
| TalkBack                                                          | NOT RUN: no se puede manejar por ADB          |

**Las siete de Chromium** eran `future.spec.ts` (vista previa de desarrollo): la isla de React no llegó a activarse en el servidor de desarrollo recién arrancado. Repetido solo ese archivo, 7 de 7. La causa, un arranque en frío, es una suposición sin confirmar.

**Los cuatro fallos de Firefox y WebKit** no son de la aplicación: dos son la prueba de zona segura, que usa una API solo de Chromium; dos son de WebKit, que como Safari no enfoca enlaces con Tab. Con teclado se llega a las opciones, las flechas eligen y «Continuar» recibe el foco. WebKit en Windows no es Safari.

Para repetirlo: `npx playwright install firefox webkit` (en `.playwright-browsers`) y una configuración temporal con los proyectos `Desktop Firefox` y `Desktop Safari`.

**En el Pixel** (guiones temporales, fuera del repositorio):

- 24, 29 y 27 pantallas; cada una comprobada en español e inglés sin desbordamiento, textos sin traducir ni objetivos menores de 44 px.
- Informe, plan y respuestas en los dos idiomas con las mismas cifras y axe sin avisos.
- Editar una respuesta, responder las preguntas que abre y volver deja las cifras iniciales; una simulación no cambia el informe.
- Horizontal real y texto al 200 % (inyectado) sin desbordamiento.
- Almacenamiento: solo el idioma. Caché: 30 archivos de la aplicación. Sin errores ni peticiones externas.
- Manifiesto sin errores e instalable según Chrome. La instalación y la actualización se reutilizan de RELEASE-04.
- Sin conexión: abre portada, «Acerca de» y evaluación, la completa, cambia de idioma y no recupera datos al recargar.

**TalkBack, guion para una persona (unos 15 minutos):** elegir modo; contestar dos pantallas con importes; provocar un error de validación; llegar al informe; recorrer encabezados; abrir un detalle; cambiar de sección y de idioma. Anotar lo que no se anuncie, se lea dos veces o atrape el foco.

No probado: iOS, Safari real, Firefox para Android, TalkBack, personas e inglés por una persona nativa.

## I18N-01, CODE-DOC-01 y QA-05 (1 de enero de 2027)

| Comprobación                                                         | Resultado                                                                                                 |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `check`, `lint`, `format:check`, `build`                             | PASS                                                                                                      |
| `npm test`                                                           | PASS: 541, 1 omitida                                                                                      |
| `test:e2e`                                                           | 89 de 90 en la pasada completa; tras corregir una aserción desfasada, su archivo y QA-05 pasan (22 de 22) |
| Pixel 8 Pro (ADB, build local): QA-05, simulación y cambio de idioma | PASS                                                                                                      |
| Pixel 8 Pro: recarga sin servidor en inglés y español                | PASS                                                                                                      |

- `src/lib/qa-05.test.ts` y `tests/e2e/qa-05.spec.ts`: un caso por defecto.
- `src/lib/i18n/i18n.test.ts` y `tests/e2e/i18n.spec.ts`: traducciones completas, mismas cifras y cambio sin perder respuestas.
- En el Pixel, un botón mide 43,995 px por redondeo: se comprobó con tolerancia de décimas.
- Las capturas de elementos largos en Android repiten franjas; es un defecto de la captura.

No probado: iOS, Safari, Firefox, TalkBack, horizontal en el móvil, personas ni revisión del inglés por una persona nativa.

## REPORT-01 (1 de enero de 2027)

En local, sobre el código guardado en el commit de REPORT-01.

| Comprobación                                                                     | Resultado                          |
| -------------------------------------------------------------------------------- | ---------------------------------- |
| `check`, `lint`, `format:check`, `build`                                         | PASS                               |
| `npm test`                                                                       | PASS: 559, 1 omitida               |
| `test:e2e` (Chromium)                                                            | PASS: 94 de 94                     |
| PDF en Chromium: A4, sin nada más ancho que la página, 2 o 3 páginas             | PASS                               |
| Importes de nueve cifras y datos sin facilitar                                   | PASS                               |
| Personal, hogar y combinado (tres vistas); la compartida sin nombre              | PASS                               |
| Inglés sin conexión sobre la compilación de producción                           | PASS                               |
| Pixel 8 Pro: la impresión nativa abre en pestaña y en la app instalada (portada) | PASS                               |
| Pixel 8 Pro (Android 17, Chrome 159): informe completo desde una pestaña, hogar  | PASS: 2 páginas, sin texto cortado |
| Pixel 8 Pro: PDF guardado con tamaño A4 elegido a mano                           | PASS: 595 × 841 pt                 |
| Pixel 8 Pro: nombre del archivo sin datos personales                             | PASS                               |
| Pixel 8 Pro: generar con el servidor inaccesible                                 | PASS                               |
| Pixel 8 Pro: A4 propuesto por defecto                                            | FAIL: Android propone «Carta»      |
| Pixel 8 Pro: informe desde la PWA instalada                                      | NOT RUN                            |
| Pixel 8 Pro: PDF sin conexión en modo avión                                      | NOT RUN                            |
| Firefox, Safari, iOS, impresión en papel y lector de pantalla sobre el PDF       | NOT RUN                            |

- `tests/e2e/report.spec.ts` sustituye `window.print` y genera el PDF con `page.pdf`, que solo existe en Chromium: no prueba el diálogo de ningún sistema.
- Las páginas se revisaron visualmente en Chromium de escritorio.
- En Android el diálogo ignora el tamaño `A4` de la hoja de estilos. El texto junto al botón pide elegir A4; el documento cabe también en Carta.
- Con una herramienta de depuración conectada a la página, cambiar el papel dejaba la vista previa sin generar. Con un toque real funciona.

## FM-02 y FM-03 (1 de enero de 2027)

En local, sin push ni despliegue.

| Comprobación                                                             | Resultado            |
| ------------------------------------------------------------------------ | -------------------- |
| `check`, `lint`, `format:check`, `build`                                 | PASS                 |
| `npm test`                                                               | PASS: 575, 1 omitida |
| `test:e2e` (Chromium), con 7 pruebas del gestor                          | PASS: 103 de 103     |
| Compilación pública: sin página `/gestor` ni código del gestor           | PASS (1)             |
| Móvil real, Firefox, Safari, iOS, lector de pantalla, personas y experto | NOT RUN              |

1. El diccionario compartido sí incluye los textos del gestor.

- `src/lib/manager/manager.test.ts`: cálculos, cambios, migraciones, copia cifrada y propuestas desde la evaluación.
- `tests/e2e/manager.spec.ts`: nada guardado antes de aceptar; movimientos y presupuesto a 320, 375, 768 y 1280 px, en los dos idiomas; copia, borrado y restauración; ventana desactualizada; copia desde la evaluación; compilación pública sin gestor.

### En el Pixel 8 Pro

Pestaña de Chrome, compilación con `PUBLIC_MANAGER_PREVIEW=true` en `localhost` por ADB, datos inventados.

| Comprobación                                                  | Resultado          |
| ------------------------------------------------------------- | ------------------ |
| Consentimiento, movimientos, mes, año y cifras                | PASS               |
| Teclado numérico sin tapar los campos                         | PASS tras corregir |
| Descarga de la copia cifrada con un toque real                | PASS               |
| Borrado y restauración con el selector de archivos de Android | PASS               |
| Contraseña errónea no cambia nada                             | PASS               |
| Recarga sin servidor                                          | PASS tras corregir |
| Inglés                                                        | PASS               |
| Gestor desde la PWA instalada, modo avión, TalkBack           | NOT RUN            |

- Corregido: la barra de secciones se quedaba sobre el teclado (`manager.css`).
- Corregido: `/gestor` no estaba en la precarga y sin conexión daba «Esta página no existe» (`scripts/pwa.mjs`).
- Con el depurador conectado, Chrome daba la descarga por fallida; sin él, funciona.
- La aplicación no puede saber si la descarga terminó: por eso ya no dice «Copia creada», sino que pide comprobar el archivo en las descargas.
- Tras las correcciones: toda la batería repetida, `test:e2e` 103 de 103.

## FM-04 y UX-09 (1 de enero de 2027)

En local. Compilación con `PUBLIC_MANAGER_PREVIEW=true` para el teléfono.

### Pixel 8 Pro (Android 17, Chrome 159, 395 px CSS), datos inventados

| Comprobación                                                         | Resultado          |
| -------------------------------------------------------------------- | ------------------ |
| Crear el primer presupuesto                                          | PASS               |
| Cambiar un gasto recurrente desde ahora                              | PASS               |
| Cálculos del mes, del año y de la media                              | PASS               |
| Importes reales, confirmar el mes, categorías y evolución            | PASS               |
| Teclado: foco en concepto, numérico en importe, guardar con la tecla | PASS               |
| Español e inglés                                                     | PASS               |
| Texto al 200 % (inyectado)                                           | PASS tras corregir |
| Instalación como aplicación (WebAPK)                                 | PASS               |
| Modo avión en la app instalada: abrir y conservar los datos          | PASS               |
| Copia, borrado y restauración en modo avión                          | PASS               |
| Texto grande con el ajuste de letra de Android                       | NOT RUN (1)        |
| TalkBack y horizontal                                                | NOT RUN            |

1. Con la letra de Android al 200 % el texto web no cambió en este Chrome.

- Corregido: «Presupuesto» se partía en la barra y el selector recortaba el mes con texto al 200 %.
- Corregido: la app instalada no tenía ningún camino hasta el gestor (enlace en la portada).

### Esfuerzo para un presupuesto sencillo

Hogar con dos nóminas, alquiler, comida, luz y agua, internet y móvil, transporte, un seguro anual, un préstamo y ahorro mensual (10 movimientos), desde el consentimiento.

| Medida                                             | Valor          |
| -------------------------------------------------- | -------------- |
| Toques (contando la tecla de guardar)              | 38             |
| Cifras tecleadas                                   | 31             |
| Tiempo con personas                                | NOT RUN        |
| Estimación del tiempo, sin contar dudas ni lectura | unos 2 minutos |

La estimación supone 1,1 s por toque, 0,4 s por cifra y 1,35 s por decisión (tres por movimiento). **No es una prueba de uso**: no demuestra que una persona lo consiga en menos de cinco minutos.

### Comprobaciones automatizadas

| Comprobación                             | Resultado            |
| ---------------------------------------- | -------------------- |
| `check`, `lint`, `format:check`, `build` | PASS                 |
| `npm test`                               | PASS: 575, 1 omitida |
| `test:e2e` (Chromium)                    | PASS: 104 de 104     |
| Compilación pública sin gestor ni enlace | PASS                 |

La primera pasada de `test:e2e` falló en 3 pruebas: el enlace «Mi presupuesto» de la portada no llegaba a 44 px de alto. Corregido y repetida entera.

## UX-10, ABOUT-01, IP-01 y QA-07 (1 de enero de 2027)

| Comprobación                              | Resultado                                                    |
| ----------------------------------------- | ------------------------------------------------------------ |
| `check`, `lint`, `format:check`, `build`  | PASS                                                         |
| `npm test`                                | PASS: 583, 1 omitida                                         |
| `test:e2e` (Chromium)                     | PASS: 109 de 109 (dos pasadas previas: 1 fallo, año del pie) |
| Pixel 8 Pro: navegación entre funciones   | PASS                                                         |
| Pixel: actualizar desde `560c787`         | PASS: el presupuesto se conserva                             |
| Pixel: evaluación y copia                 | PASS: nada guardado antes de confirmar; sin duplicados       |
| Pixel: «Acerca de», español e inglés      | PASS (destinos de correo comprobados, no abiertos)           |
| Pixel: texto al 200 % inyectado y teclado | PASS                                                         |
| Pixel: app instalada y sin red            | PASS: modo avión y sin túnel USB                             |
| Pixel: compilación pública                | PASS: sin gestor, sin Ko-fi, `/gestor` 404                   |
| Pixel: filas de «Acerca de» y pie finales | NOT RUN: el móvil se bloqueó                                 |
| Informe PDF con el aviso, en el Pixel     | NOT RUN                                                      |
| Enlaces web y GitHub                      | PASS: 200                                                    |
| Enlace Ko-fi                              | BLOCKED: 403 antibots en la comprobación automática          |
| Temas                                     | Solo existe el claro                                         |
| TalkBack, Safari, iOS, Firefox, personas  | NOT RUN                                                      |

El número de páginas del informe en PDF sigue dentro de lo que exige su prueba.

## FM-04.1, SEO-01 y GEO-01 (1 de enero de 2027)

| Comprobación                                                   | Resultado                                                       |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| `check`, `lint`, `format:check`, `build`                       | PASS                                                            |
| `npm test`                                                     | PASS: 590, 1 omitida                                            |
| `test:e2e` (Chromium)                                          | PASS: 113 de 113 (una pasada previa: 9 fallos de zona táctil)   |
| Duplicados: pruebas de dominio y de extremo a extremo          | PASS                                                            |
| Compilación pública: sin gestor, Ko-fi, canónicas ni sitemap   | PASS                                                            |
| Con `PUBLIC_SITE_URL` de ejemplo: canónicas y sitemap          | PASS                                                            |
| Pixel 8 Pro: conservar, sustituir, repetir y conservar los dos | PASS (pestaña de Chrome; corregido un estilo que parecía botón) |
| Pixel: página de método en los dos idiomas, texto al 200 %     | PASS                                                            |
| Pixel: página de método sin acceso al servidor                 | PASS (túnel USB cerrado)                                        |
| Pixel: app instalada                                           | NOT RUN                                                         |
| Validadores de datos estructurados y de buscadores             | NOT RUN                                                         |
| TalkBack, Safari, iOS, Firefox, personas, revisión experta     | NOT RUN                                                         |

## GEO-02 y preparación de RELEASE-06 (1 de enero de 2027)

Solo pruebas afectadas; la batería completa no se repitió después del commit `67f6464`.

| Comprobación                             | Resultado                           |
| ---------------------------------------- | ----------------------------------- |
| Unidad: `seo`, `about`, `pwa`            | PASS: 13 de 13                      |
| `seo.spec.ts` (Chromium)                 | PASS: 3 de 3                        |
| `check`, `lint`, `format:check`, `build` | PASS                                |
| Revisión de la compilación pública       | PASS                                |
| `npm audit --omit=dev`                   | FAIL: 6 avisos, solo de compilación |
| Staging con esta versión                 | NOT RUN                             |
