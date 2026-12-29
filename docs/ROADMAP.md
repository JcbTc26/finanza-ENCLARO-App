# Hoja de ruta

1. **P00 — Base inicial:** portada, identidad, privacidad de base, estructura, calidad y pruebas. _Hecho._

   **MF-01 — Selección del modo:** pantalla y modelo de dominio para personal, hogar y combinado. _Hecho._

2. **P01 — Cuestionario adaptativo:** preguntas para los tres modos, motor de ramas, modelo de datos y comprobaciones de calidad. _Implementado; pendiente de revisión de producto y metodología._
3. **P02 — Motor de cálculo:** ingresos, gastos, deuda, liquidez y patrimonio con atribución real. _Implementado._

   **UX-03 — Cuestionario en dos etapas:** esencial, resumen provisional y detalle; importes agrupados. _Implementado y probado en un Pixel 8 Pro; pendiente de TalkBack, Safari, Firefox y prueba con personas._

4. **P03 — Detección de problemas:** hallazgos deterministas con evidencia, gravedad y confianza. _Implementado; pendiente de revisión metodológica y prueba con personas._ Sin puntuación ni clasificación global.
   **DEPLOY-01 y DEPLOY-02 — Staging:** tamaño de producción reducido y despliegue continuo en Netlify desde la rama `staging`. _Hecho._

   - **UX-05 — Menos esfuerzo en el cuestionario** (A: textos y lectura; B: pantallas compartidas; C: privacidad de hábitos y pantallas más cortas). _Implementado en local; pendiente de Pixel 8 Pro y prueba con personas._

5. **P04 — Resultados y orientación:** presentar resultados comprensibles, con revisión de contenido financiero y privacidad.
   - **P04.1 — Metodología de diagnóstico:** [documento](P04-DIAGNOSTIC-METHODOLOGY.md). _Aprobada con condiciones (D1–D11)._
   - **P04.2 — Capa de diagnóstico:** [especificación](P04.2-IMPLEMENTATION-SPEC.md). _Implementada en local; pendiente de revisión metodológica y textos._ Sin cambios en los cálculos de P02; sin interfaz, recomendaciones ni puntuación.
   - **P04.3 — Informe de diagnóstico:** pantalla final con situación, cifras, problemas, fortalezas, simulaciones y límites, en los tres modos. _Publicado en staging; pendiente de revisión de textos, TalkBack, Safari, Firefox y prueba con personas._

6. **P05 — Plan de mejora:** convertir el diagnóstico en un plan priorizado.
   - **P05.1 — Metodología:** [documento](P05.1-IMPROVEMENT-METHODOLOGY.md). _Aprobada con condiciones (M1–M9)._
   - **P05.2 — Motor del plan:** escrito y probado.
   - **P05.2A — Gasto según el contexto:** clasificación, hallazgo de asequibilidad y reducciones por categoría. _Publicado en staging; pendiente de revisión metodológica._
   - **P05.2B — Optimización del gasto:** detalle opcional de ocio, comida a domicilio, compras, electrónica y vacaciones; oportunidades sin doble cuenta. _Implementado en local; pendiente de revisión metodológica y prueba en móvil._
   - **P05.3 — Interfaz del plan:** etapas, prioridades, simulaciones y privacidad en los tres modos. _Publicado en staging; pendiente de revisión de textos, TalkBack, Safari, Firefox y prueba con personas._

   La puntuación sigue aplazada (D11). La revisión por una persona experta es obligatoria antes del lanzamiento público.

   **QA-04 — Coherencia de extremo a extremo:** matriz de escenarios sobre cuestionario, cálculos, hallazgos, diagnóstico, plan y simulaciones. _Hecha._

7. **P06 — Puntuación de salud financiera:** [metodología](P06-FINANCIAL-SCORING-METHODOLOGY.md).
   - **P06.1 y P06.2 — Metodología y prototipo interno:** _Escritos; sin aprobar. No se muestran._
   - **P06.2A — Correcciones y refinamiento:** tarjetas sin doble cuenta, prioridad de los pagos próximos y prototipo 0.2. _Hecho._
   - **P06.3 — Puntuación en la interfaz:** _No iniciada: requiere decisiones S1–S8 y revisión experta._

8. **P07 — Preparación de despliegue** (antes numerada P05 y P06): auditoría de accesibilidad, seguridad, rendimiento y políticas del alojamiento.

Las fases posteriores son propuestas, no funciones implementadas.

## Backlog (prioridad baja)

- **Experiencia PWA similar a una app nativa** (aprobada, sin planificar): instalación e iconos. No debe guardar respuestas financieras. Ver [MOBILE_UX.md](MOBILE_UX.md).
