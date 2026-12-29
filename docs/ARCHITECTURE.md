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

La portada es estática y no recoge datos. El único script cierra el menú móvil. Las respuestas del cuestionario viven en el estado de React: sin cookies, almacenamiento, URL ni peticiones. El historial del navegador guarda solo un número de paso.

## Staging en Netlify

`netlify.toml` compila con `npm run build` y Node 24, publica `dist` y añade cabeceras: `noindex`, política de contenido (con `connect-src 'none'`), protección frente a marcos y caché larga para `/_astro`. Es un sitio estático de varias páginas, sin reglas de SPA ni variables de entorno. `404.astro` genera la página de error. El prototipo se inyecta solo en `npm run dev` desde `astro.config.mjs`.

La configuración es **solo para staging**: antes de publicar en producción hay que quitar `X-Robots-Tag`. La política admite scripts en línea porque Astro los usa para iniciar React.

Despliegue continuo previsto: cada `git push` a la rama `staging` de GitHub publica en <https://enclaro-staging.netlify.app>. Las pull requests generan vistas previas. La conexión se hace en Netlify con su integración oficial de GitHub. En las demás ramas no se despliega nada salvo que se activen los despliegues de rama.

Sigue siendo posible subir un borrador a mano con `npx netlify-cli deploy --dir=dist`, sin `--prod`.

## Organización

`pages` compone `layouts` y `components`; la lógica de validación reside en `lib`; el sistema visual en `styles`. Las futuras funciones de evaluación deberán añadirse de forma aislada y con pruebas específicas antes de conectarse a la interfaz.
