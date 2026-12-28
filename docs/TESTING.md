# Pruebas

## Comandos

| Comando                | Comprueba                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`        | Tipos y componentes Astro                                                                                                                 |
| `npm run lint`         | Reglas ESLint para JS/TS/TSX                                                                                                              |
| `npm run format:check` | Formato, incluidos archivos Astro                                                                                                         |
| `npm test`             | Validación del nombre con Vitest                                                                                                          |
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

## Revisión manual pendiente antes de publicar

Recorrido completo solo con teclado, lector de pantalla, zoom al 200 %, contraste y comprobación de red en el alojamiento real. Los tests de ancho verifican desbordamiento, no validan por sí mismos cada detalle visual.
