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

## Revisión manual pendiente antes de publicar

Recorrido completo solo con teclado, lector de pantalla, zoom al 200 %, contraste y comprobación de red en el alojamiento real. Los tests de ancho verifican desbordamiento, no validan por sí mismos cada detalle visual.
