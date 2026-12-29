# ENCLARO — instrucciones para agentes

- Trabaja en este repositorio y conserva los cambios existentes. No hagas commits ni pushes salvo instrucción explícita.
- Estado: portada (P00), selección de modo (MF-01), cuestionario adaptativo (P01), motor de cálculo (P02) y detección de problemas (P03) y motor de diagnóstico (P04.2) e informe de diagnóstico (P04.3), publicados en staging. El plan de mejora (P05.2 motor, P05.3 interfaz) y el análisis del gasto según el contexto (P05.2A) están en local, sin publicar. No hay puntuación ni recomendaciones de inversión o productos. Detalle en `docs/STATUS.md`.
- Base técnica: Astro, React solo para interacciones necesarias, TypeScript estricto, CSS con tokens en `src/styles/global.css`, Zod, Vitest y Playwright.
- Mantén el contenido en español de España, la interfaz móvil primero y WCAG 2.2 AA como objetivo. Comprueba teclado, foco, contraste y anchos de 320, 375, 768 y escritorio al cambiar la interfaz. La emulación no sustituye a la prueba en un móvil real.
- Conserva los originales de `docs/logos`; la marca visible usa el logo facilitado y la paleta documentada en `docs/DESIGN_SYSTEM.md`.
- No añadas registro, correo, teléfono, conexión bancaria, analítica, rastreo, backend ni base de datos. No transmitas datos financieros a servicios externos.
- Las respuestas financieras viven solo en memoria: nada de cookies, `localStorage`, `sessionStorage`, IndexedDB, URL ni service worker que las guarde. La interfaz avisa de que se pierden al recargar o cerrar.
- El nombre opcional solo puede personalizar texto de la interfaz. Nunca debe influir en evaluaciones o cálculos. Se pide tras elegir el modo, vive solo en memoria y no aparece en la vista para compartir.
- Aprobado: cuestionario, lógica adaptativa, modelo de datos, comprobaciones de coherencia y motor de cálculo determinista (`src/lib/questionnaire`; reglas en `docs/P01-QUESTIONNAIRE-SPEC.md` y `docs/METHODOLOGY.md`), y detección de problemas (`src/lib/detection`; reglas, umbrales orientativos y fuentes en `docs/P03-FINANCIAL-DETECTION.md`).
- Aprobado en P05: propuestas educativas de mejora según `docs/P05.1-IMPROVEMENT-METHODOLOGY.md` (decisiones M1–M9 y sus condiciones). Los hábitos son opcionales y sin juicio. La revisión por una persona experta es obligatoria antes del lanzamiento público. La interfaz (P05.3) está aprobada.
- No implementes puntuación, clasificación global de riesgo ni recomendaciones de inversión o de productos financieros. No inventes umbrales ni reglas financieras: déjalos como pendientes.
- El dato desconocido o no facilitado nunca es cero y los repartos nunca se suponen a partes iguales.
- Antes de cerrar cambios: `npm run check`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` y `npm run test:e2e`. Declara los resultados reales.
- Consulta `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/PRIVACY.md`, `docs/METHODOLOGY.md`, `docs/QUESTIONNAIRE.md`, `docs/ROADMAP.md`, `docs/STATUS.md` y `docs/TESTING.md` para el alcance y las decisiones.
