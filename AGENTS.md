# ENCLARO — instrucciones para agentes

- Trabaja en este repositorio y conserva los cambios existentes. No hagas commits ni pushes salvo instrucción explícita.
- P00 es una base estática: Astro, React solo para interacciones necesarias, TypeScript estricto, CSS con tokens en `src/styles/global.css`, Zod, Vitest y Playwright.
- Mantén el contenido en español de España, la interfaz móvil primero y WCAG 2.2 AA como objetivo. Comprueba teclado, foco, contraste y anchos de 320, 375, 768 y escritorio al cambiar la interfaz.
- Conserva los originales de `docs/logos`; la marca visible usa el logo facilitado y la paleta documentada en `docs/DESIGN_SYSTEM.md`.
- No añadas registro, correo, teléfono, conexión bancaria, analítica, rastreo, backend ni base de datos. No transmitas datos financieros a servicios externos.
- El nombre opcional solo puede personalizar texto de la interfaz. Nunca debe influir en evaluaciones o cálculos. En P00 no se almacena.
- No implementes cuestionario, puntuación, cálculos financieros ni recomendaciones hasta una fase posterior aprobada.
- Antes de cerrar cambios: `npm run check`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` y `npm run test:e2e`. Declara los resultados reales.
- Consulta `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/PRIVACY.md`, `docs/ROADMAP.md`, `docs/STATUS.md` y `docs/TESTING.md` para el alcance y las decisiones.
