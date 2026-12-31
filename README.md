# ENCLARO

**Tus finanzas, sin filtros.** Evaluación financiera personal y del hogar, clara y privada. Incluye portada, cuestionario adaptativo, cálculos y detección de problemas, sin puntuación ni recomendaciones. Estado en [docs/STATUS.md](docs/STATUS.md).

## Requisitos

- Node.js >= 22.23.4 (probado con Node.js 24.16.0)
- npm

## Desarrollo

```bash
npm install
npm run dev
```

En PowerShell con la ejecución de scripts deshabilitada, usa `npm.cmd` en lugar de `npm`.

## Verificación

```bash
npm run check
npm run lint
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Ejecuta las pruebas unitarias con `npm test`, no con `npx vitest`: en Windows, una terminal en `c:\...` (minúscula) hace fallar a Vitest si se llama directamente. `test:e2e` usa `.playwright-browsers` automáticamente si existe. Detalles en [TESTING.md](docs/TESTING.md).

## Estructura

- `src/pages`: rutas estáticas de Astro.
- `src/layouts`: estructura común y metadatos.
- `src/components`: componentes reutilizables; React reservado para la futura evaluación.
- `src/lib`: validación y lógica pequeña comprobada con Vitest.
- `src/styles`: tokens, tipografía y estilos globales.
- `public/brand`: logotipos vectoriales e iconos; ver [BRAND_GUIDELINES.md](docs/BRAND_GUIDELINES.md).
- `tests/e2e`: recorridos de Playwright.
- `docs`: producto, arquitectura, diseño, privacidad y estado.

El proyecto no dispone de servidor, base de datos ni integraciones de analítica. La fuente Manrope se empaqueta localmente. Consulta [PRIVACY.md](docs/PRIVACY.md).

## Puntuación experimental (solo desarrollo)

`PUBLIC_SCORE_PREVIEW=true` al arrancar `npm run dev` muestra la vista previa en el diagnóstico. No está aprobada y la compilación de producción no la incluye. Ver [P06](docs/P06-FINANCIAL-SCORING-METHODOLOGY.md).

## Apoyar el proyecto

ENCLARO es un proyecto independiente. Si te resulta útil y quieres contribuir voluntariamente a su mantenimiento y desarrollo, puedes hacerlo a través de Ko-fi.

**[Apoyar en Ko-fi](https://ko-fi.com/josecarlosdev)** · Jose Carlos Dev · pago con PayPal

Tu aportación es completamente opcional y no condiciona el acceso a ninguna funcionalidad. No hay recompensas ni ventajas. Ko-fi y PayPal tratan tus datos según sus propias políticas.

En la web está en «Acerca de» (`/acerca-de`). Está autorizado, pero staging y producción no lo muestran hasta cerrar los [requisitos legales, fiscales y de privacidad](docs/ROADMAP.md) (`SUPPORT_COMPLIANCE_VERIFIED` en `src/lib/support.ts`). No hay enlaces de pago en aplicaciones nativas.
