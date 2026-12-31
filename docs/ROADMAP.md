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
   - **P06.2A — Correcciones y refinamiento:** tarjetas sin doble cuenta, prioridad de los pagos próximos y motor 0.3 (sin saltos por cifras). _Hecho; sin aprobar._
   - **P06.3 — Puntuación en la interfaz:** _Vista previa de desarrollo. S1–S8 decididas; publicarla requiere revisión experta y autorización._

8. **P07 — Preparación financiera y riesgo para el largo plazo** (opcional para quien usa la app):
   - **P07.1 — Metodología:** [documento](P07.1-RISK-AND-FINANCIAL-READINESS.md). _Propuesta; pendiente de R1–R7 y revisión experta y legal._
   - **P07.2 — Motor de preparación:** _No iniciado: requiere R1, R2 y R5._

9. **P08 — Preparación de despliegue** (antes numerada P05, P06 y P07): auditoría de accesibilidad, seguridad, rendimiento y políticas del alojamiento.

10. **MON-01 — Apoyo voluntario:** enlace a [Ko-fi](https://ko-fi.com/josecarlosdev) (PayPal), sin recompensas, en el pie de la web. _Preparado; desactivado en producción._

**Bloqueos para activarlo** (consultas del 31 de diciembre de 2026):

- **Destino:** Ko-fi rechaza la consulta automática (403) y el buscador no lo encuentra. La persona propietaria debe abrirlo y confirmar que es su página y que PayPal está configurado.
- **Fiscal:** sin resolver cómo tributan estas aportaciones en España (IRPF, IVA, posible alta de actividad). No se encontró un criterio específico de la DGT: consultar a una asesoría.
- **Aviso legal:** comprobar si recibir aportaciones activa obligaciones de identificación (LSSI-CE, artículo 10). No verificado.
- **Privacidad:** según sus [condiciones](https://more.ko-fi.com/terms) y su [política](https://more.ko-fi.com/privacy), Ko-fi y quien recibe el apoyo son responsables independientes de los datos de quien aporta. Hay que informar de ello y decidir qué se conserva.
- **Autorización** expresa; entonces, `SUPPORT_AUTHORISED = true`.

**Aplicaciones nativas (no existen):** es otra decisión y el enlace web no se traslada. [Google Play](https://support.google.com/googleplay/android-developer/answer/10281818) no exige su facturación para propinas que llegan íntegras y no desbloquean nada, pero también prohíbe llevar desde la app a otros métodos de pago fuera de sus excepciones. [Apple](https://developer.apple.com/app-store/review/guidelines/) (3.1.1, 3.2.1 y 3.2.2; lectura parcial) trata las propinas con compra integrada. Hasta aclararlo, sin enlace en apps.

Las fases posteriores son propuestas, no funciones implementadas.

## Backlog (prioridad baja)

- **Experiencia PWA similar a una app nativa** (aprobada, sin planificar): instalación e iconos. No debe guardar respuestas financieras. Ver [MOBILE_UX.md](MOBILE_UX.md).
