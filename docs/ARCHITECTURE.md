# Arquitectura

## Decisiones de P00

- **Astro estático** para HTML inicial y despliegue sencillo, sin servidor de aplicación.
- **React** reservado para interacciones futuras: `StartAssessment` se conserva, pero ninguna página lo usa y la portada no carga React.
- **TypeScript estricto** con comprobación Astro y `tsc`.
- **Zod** valida el nombre opcional; esa entrada no forma parte de ningún modelo financiero.
- **CSS propio** y tokens centralizados; Manrope se incluye en el paquete y se sirve desde el mismo origen.
- **Vitest** comprueba la regla de nombre y **Playwright** comprueba los recorridos y tamaños clave.

## Cuestionario (P01)

| Pieza                                                    | Responsabilidad                                            |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| `lib/assessment.ts`                                      | Modos, estados de respuesta y recuento                     |
| `lib/questionnaire/catalog.ts`                           | Preguntas, textos, condiciones y validación declarada      |
| `lib/questionnaire/engine.ts`                            | Pasos aplicables, validación, siguiente paso y completitud |
| `lib/questionnaire/totals.ts`                            | Sumas compartidas por cálculos y comprobaciones            |
| `lib/questionnaire/attribution.ts`                       | Reparto por porcentaje o importe                           |
| `lib/questionnaire/calculations.ts`                      | Resultados por perspectiva (P02)                           |
| `lib/questionnaire/analysis.ts`                          | Contradicciones                                            |
| `lib/questionnaire/money.ts`                             | Lectura de importes, normalización mensual y formato       |
| `components/app/ModeSelection.tsx`                       | Estado en memoria y navegación                             |
| `components/app/QuestionScreen.tsx`, `SummaryScreen.tsx` | Una pregunta por pantalla y revisión                       |

El dominio no importa React. La interfaz no decide qué se pregunta: pinta los pasos que devuelve el motor. Sin dependencias nuevas.

## Flujo de datos

La portada es estática y no recoge datos. El único script cierra el menú móvil. Las respuestas del cuestionario viven en el estado de React: sin cookies, almacenamiento, URL ni peticiones. El historial del navegador guarda solo un número de paso.

## Organización

`pages` compone `layouts` y `components`; la lógica de validación reside en `lib`; el sistema visual en `styles`. Las futuras funciones de evaluación deberán añadirse de forma aislada y con pruebas específicas antes de conectarse a la interfaz.
