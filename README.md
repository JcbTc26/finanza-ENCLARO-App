# ENCLARO

**Tus finanzas, sin filtros.** Evaluación financiera personal y del hogar, clara y privada. Web instalable, sin registro ni conexión bancaria. Lo que respondes vive solo en memoria. Desarrollo: Jose Carlos Dev.

## Qué hace

- **Evaluación** personal, del hogar o combinada, con un cuestionario adaptativo. Los gastos no mensuales y los fijos del vehículo se pueden dar como total o sumar por partes.
- **Diagnóstico:** situación, margen mensual, cobertura, prioridades con su evidencia, puntos fuertes y simulaciones.
- **Plan de mejora:** opciones educativas por etapas. No es asesoramiento ni recomienda productos.
- **Idiomas:** español de España e inglés (en-GB). Solo se guarda la preferencia de idioma; la moneda (EUR) y el mercado de referencia (España) no cambian.
- **Aplicación instalable (PWA):** funciona sin conexión tras la primera visita. La caché guarda solo archivos de la aplicación.

La puntuación y «Planificación y futuro financiero» no están publicadas: requieren revisión experta. Estado en [docs/STATUS.md](docs/STATUS.md) y pendientes en [docs/ROADMAP.md](docs/ROADMAP.md).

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
- `src/components`: componentes; React para la evaluación y el informe (`app/`).
- `src/lib`: dominio (cuestionario, cálculos, detección, diagnóstico, plan), comprobado con Vitest.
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

## Autoría y licencia

Jose Carlos Dev · desarrollo de software independiente · Madrid, España · [web](https://jcsosamedinadev.netlify.app/) · [GitHub](https://github.com/JcbTc26) · josec.devop@gmail.com

© 2026–2027 Jose Carlos Dev. Todos los derechos reservados. / All rights reserved.

Software propietario, sin licencia de código abierto. Alcance y limitaciones en [COPYRIGHT.md](COPYRIGHT.md); componentes de terceros en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
