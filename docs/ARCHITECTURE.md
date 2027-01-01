# Arquitectura

## Decisiones de P00

- **Astro estático** para HTML inicial y despliegue sencillo, sin servidor de aplicación.
- **React** reservado para interacciones futuras: `StartAssessment` se conserva, pero ninguna página lo usa y la portada no carga React.
- **TypeScript estricto** con comprobación Astro y `tsc`.
- **Zod** valida el nombre opcional; esa entrada no forma parte de ningún modelo financiero.
- **CSS propio** y tokens centralizados; Manrope se incluye en el paquete y se sirve desde el mismo origen.
- **Vitest** comprueba la regla de nombre y **Playwright** comprueba los recorridos y tamaños clave.

## Cuestionario (P01)

| Pieza                                                  | Responsabilidad                                            |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| `lib/assessment.ts`                                    | Modos, estados de respuesta y recuento                     |
| `lib/questionnaire/catalog.ts`                         | Preguntas, textos, condiciones y validación declarada      |
| `lib/questionnaire/engine.ts`                          | Pasos aplicables, validación, siguiente paso y completitud |
| `lib/questionnaire/totals.ts`                          | Sumas compartidas por cálculos y comprobaciones            |
| `lib/questionnaire/attribution.ts`                     | Reparto por porcentaje o importe                           |
| `lib/questionnaire/calculations.ts`                    | Resultados por perspectiva (P02)                           |
| `lib/questionnaire/analysis.ts`                        | Contradicciones                                            |
| `lib/questionnaire/money.ts`                           | Lectura de importes, normalización mensual y formato       |
| `components/app/ModeSelection.tsx`                     | Estado en memoria y navegación                             |
| `components/app/QuestionScreen.tsx`, `GroupScreen.tsx` | Pregunta suelta y preguntas relacionadas                   |
| `components/app/DiagnosisScreen.tsx`, `Report.tsx`     | Informe final y respuestas editables; solo dan formato     |
| `lib/questionnaire/layout.ts`                          | Qué preguntas comparten pantalla (solo presentación)       |

El dominio no importa React. La interfaz no decide qué se pregunta: pinta los pasos que devuelve el motor. Sin dependencias nuevas.

## Detección (P03)

`lib/detection` es un dominio aparte y puro: `detect(questionnaire)` lee respuestas y resultados de P02 y devuelve hallazgos. El cuestionario solo depende de `detection/triggers.ts` para decidir los seguimientos; las reglas no influyen en las preguntas. La interfaz pinta los hallazgos en `components/app/Findings.tsx`. Detalle en [P03-FINANCIAL-DETECTION.md](P03-FINANCIAL-DETECTION.md). Sin dependencias nuevas.

## Diagnóstico (P04)

No existe código. La propuesta es una capa pura sobre la salida de `detect()` y de P02, sin cambiar ninguno de los dos, sin almacenamiento ni red: `calculate` → `detect` → diagnóstico → interfaz. Contrato y límites en [P04.2-IMPLEMENTATION-SPEC.md](P04.2-IMPLEMENTATION-SPEC.md).

## Plan de mejora (P05.2)

`src/lib/plan` es TypeScript sin React: `planImprovement({ questionnaire, calculation, findings, diagnosis })` devuelve una vista por cada perspectiva y audiencia del diagnóstico.

- `catalogue.ts`: textos de las estrategias. `plan.ts`: activación, orden y aplazamientos. `liquidity.ts`: referencia de protección. `debt.ts` y `simulate.ts`: cálculos hipotéticos. `aids.ts`: ayudas públicas con fecha de verificación y caducidad.
- No modifica P02 ni el diagnóstico. Las vistas del hogar limitadas y las compartidas no leen respuestas personales.
- Interfaz (P05.3): `components/app/PlanReport.tsx` ordena lo que devuelve el motor y `PlanSimulations.tsx` recoge cifras y muestra resultados. No calculan nada por su cuenta. Lo escrito en las simulaciones vive en el estado del componente y no toca las respuestas.
- Gasto (P05.2A): `detection/spending.ts` clasifica y el plan lo expone en `PlanView.spending`.

## Flujo de datos

La portada es estática y no recoge datos. Sus scripts cierran el menú móvil y gestionan la instalación y el service worker. Las respuestas del cuestionario viven en el estado de React: sin cookies, almacenamiento, URL ni peticiones. El historial del navegador guarda solo un número de paso.

## PWA (P08)

- `scripts/pwa.mjs` es una integración de Astro que, al compilar, escribe `dist/sw.js` a partir de `src/lib/pwa/sw.js`. La versión es un hash del contenido.
- El service worker precarga páginas, manifiesto, `_astro/` y `brand/` al instalarse. No escribe en la caché durante el uso, así que no puede guardar respuestas ni informes.
- Páginas: red primero (5 s) y caché de reserva. `_astro/`: caché primero.
- Sin `skipWaiting`: la versión nueva se activa al cerrar todas las ventanas y borra las cachés anteriores.
- `src/lib/pwa/client.ts` registra el service worker (solo en producción), ofrece la instalación y actualiza el año del pie. Si el navegador restaura `/evaluacion` desde su caché de historial, la recarga.
- La aplicación instalada no activa ninguna función restringida: usa la misma compilación que la web.
- `scripts/serve-dist.mjs` sirve `dist` con las cabeceras de `netlify.toml` para las pruebas.

## Staging en Netlify

`netlify.toml` compila con `npm run build` y Node 24, publica `dist` y añade cabeceras: `noindex`, política de contenido (con `connect-src 'self'` en la cabecera, para que el service worker pueda precargar, y `connect-src 'none'` en una etiqueta `meta` de cada página compilada), protección frente a marcos y caché larga para `/_astro`. Es un sitio estático de varias páginas, sin reglas de SPA ni variables de entorno. `404.astro` genera la página de error. El prototipo se inyecta solo en `npm run dev` desde `astro.config.mjs`.

La configuración es **solo para staging**: antes de publicar en producción hay que quitar `X-Robots-Tag`. La política admite scripts en línea porque Astro los usa para iniciar React.

Despliegue continuo previsto: cada `git push` a la rama `staging` de GitHub publica en <https://enclaro-staging.netlify.app>. Las pull requests generan vistas previas. La conexión se hace en Netlify con su integración oficial de GitHub. En las demás ramas no se despliega nada salvo que se activen los despliegues de rama.

Sigue siendo posible subir un borrador a mano con `npx netlify-cli deploy --dir=dist`, sin `--prod`.

## Idiomas (I18N-01)

Español de España (referencia) e inglés en-GB, en `src/lib/i18n`.

- `es.ts` y `en.ts`: catálogos con identificadores estables y parámetros `{0}`. El tipo obliga a que `en` tenga las mismas claves.
- `t()` traduce al llamarse. `msg()` con `localised()` sirve para tablas creadas al cargar el módulo. Nunca se copia un texto traducido al cargar.
- `locale.ts`: idioma del navegador (español si no es compatible), elección guardada en `enclaro-lang` y formatos con `Intl`.
- `useLocale.ts` vuelve a pintar las islas React sin perder respuestas; `dom.ts` traduce las páginas estáticas con `data-i18n`.
- Los importes se leen y calculan en formato es-ES; `decimal.ts` solo intercambia separadores en los campos.
- El idioma no cambia cifras, reglas, moneda (EUR) ni mercado de referencia (España).

## Informe en PDF (REPORT-01)

- `components/app/PrintReport.tsx` y `styles/print.css`: el documento se monta fuera del árbol de la aplicación solo al pedirlo, y se imprime con `window.print()`. Sin librerías ni red.
- Se construye únicamente con la vista de diagnóstico y de plan en pantalla; nunca lee las respuestas.
- Permanece montado tras `print()` porque Android genera las páginas después y de nuevo al cambiar de papel.
- Limitación: en Android el diálogo no respeta `@page { size: A4 }` (observado en el Pixel 8 Pro); la persona elige A4.

## Financial manager (FM-02, FM-03, FM-06; disabled in public builds)

- **Activation:** `astro.config.mjs` defines `__MANAGER__` and injects `/gestor` (`src/manager/gestor.astro`) only in `npm run dev` or with `PUBLIC_MANAGER_PREVIEW=true`. A public build has no page and no manager code; its messages are still in the shared catalogue.
- **Domain** (`src/lib/manager`, no React, no clock): `model.ts` (Zod schema), `budget.ts` (derived budgets), `dataset.ts` (pure changes), `migrations.ts`, `backup.ts` (Web Crypto), `assessment.ts` (proposals from the assessment).
- **Storage:** `store.ts` is a port with an IndexedDB adapter. The whole dataset is one document with a revision number: writes are atomic and a stale window is refused. A native app can implement the same port with SQLite.
- **UI** (`src/components/manager`): consent, then Home, Budget and Settings; writes run one after another.
- **Assessment:** its engines do not change. `DiagnosisScreen` lazy-loads `ImportAssessment` only when the manager is enabled.
- Monthly granularity: integer cents and months, **no payment dates**; budgets are derived, never stored ([data model](FM-01-DATA-MODEL.md)).
- No new dependencies, backend or network requests; `connect-src 'none'` stays. TEMVI is deferred ([INT-01](INT-01-TEMVI-INTEGRATION.md)).

## Limitaciones conocidas

- El manifiesto de la aplicación instalada y los nombres oficiales de las fuentes siguen en español.
- El HTML compilado es español: en inglés puede verse un instante en español antes de cargar, y sin JavaScript no se traduce.
- El prototipo de desarrollo no está traducido.

## Organización

`pages` compone `layouts` y `components`; la lógica de validación reside en `lib`; el sistema visual en `styles`. Las futuras funciones de evaluación deberán añadirse de forma aislada y con pruebas específicas antes de conectarse a la interfaz.
