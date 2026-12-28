# Estado

**Fase:** motor de cálculo (P02) implementado en local, sin despliegue. Los resultados no se muestran en la interfaz. No hay puntuación, riesgo ni recomendaciones.

El encargo de marca también se llamó «P01»; no es la fase P01 de [ROADMAP.md](ROADMAP.md).

## Verificación (28 de diciembre de 2026)

| Comprobación                               | Resultado            |
| ------------------------------------------ | -------------------- |
| `npm run check`                            | PASS                 |
| `npm run lint`                             | PASS                 |
| `npm run format:check`                     | PASS                 |
| `npm test` (Git Bash, PowerShell)          | PASS: 176 pruebas    |
| `npm run build`                            | PASS                 |
| `npm run test:e2e`                         | PASS: 47 pruebas     |
| SVG: XML válido, solo trazados, sin raster | PASS: 6 archivos     |
| Manrope 400–700 cargada                    | PASS                 |
| Anchos 320, 375, 390, 768, 861 y 1440 px   | PASS                 |
| axe WCAG 2.2 AA                            | PASS: 0 infracciones |
| Auditoría manual completa WCAG 2.2 AA      | NOT RUN              |
| Instalación PWA y dispositivos reales      | NOT RUN              |

### QA-01: fallo intermitente de `npm test`

Resuelto. La causa era la letra de unidad en minúscula (`c:`) heredada por la terminal, no `npm run check`; detalles en [TESTING.md](TESTING.md). Verificado en Git Bash heredando `c:` y `C:`: las seis comprobaciones y tres rondas de `check` + `test` con resultado PASS. En PowerShell, las seis comprobaciones PASS. En `cmd` desde `c:`, `npm test` PASS.

### UX-01: portada y mensajes

**Implementado:** portada estática con cabecera y menú móvil, ejemplo de diagnóstico, tres ventajas, aviso de evaluación en preparación, privacidad y pie. Los botones llevan a la explicación. Se retiró el formulario de nombre.

**Planificado:** cuestionario, evaluación, puntuación, riesgos y prioridades. El 72/100 es contenido fijo e ilustrativo.

Verificado sin desbordamiento ni infracciones de axe a 320, 375, 390, 768, 861 y 1440 px; recorrido con tabulador a 375 y 1440 px; movimiento reducido emulado. El enlace del logo mide 43 px de alto en móvil (supera el mínimo AA de 24 px).

### UX-02: experiencia móvil

**Implementado:** zonas seguras y objetivos de 44 px en la portada; componentes de app y prototipo de recorrido solo para desarrollo. **No implementado:** cuestionario, puntuación, service worker y aplicación nativa. Detalle en [MOBILE_UX.md](MOBILE_UX.md).

### MF-01: selección del modo

**Implementado:** pantalla `/evaluacion` con tres modos, resumen de temas de cada uno y modelo de dominio (`src/lib/assessment.ts`). **No implementado:** preguntas, cálculos, puntuación, riesgos, recomendaciones ni enlace desde la portada. El prototipo de desarrollo conserva su paso de ejemplo con dos opciones, que no representa estos modos. Capturas en [ux/MF-01](ux/MF-01/seleccion.png).

### P01: cuestionario adaptativo

**Implementado:** motor y catálogo (`src/lib/questionnaire`), una pregunta por pantalla en `/evaluacion`, aclaraciones y revisión editable. Recorridos probados a 320, 375, 390, 430, 768 y 1280 px con axe sin infracciones. Capturas en [ux/P01](ux/P01/money-390.png). Especificación en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md).

**No ejecutado:** dispositivos reales, teclado virtual, lector de pantalla, Safari y Firefox.

**Pendiente de decisión:** enlazar `/evaluacion` desde la portada (hoy no lo está), guardar o no el progreso, y los criterios metodológicos de la especificación.

### QA-02: validación en dispositivo real

**PASS** en un Google Pixel 8 Pro por ADB (28 de diciembre de 2026): Android 17, Chrome 159, 395 px CSS, vertical, navegación por tres botones y texto del sistema al 130 %. Los tres modos se recorrieron con toques y teclas reales. Detalle en [TESTING.md](TESTING.md).

Corregido:

- **En el Pixel:** al abrirse el teclado, el campo podía quedar hasta 48 px detrás de la barra inferior. Ahora se recoloca (`scroll-padding-bottom` y ajuste al cambiar la altura).
- En Chromium de escritorio, antes de conectar el móvil: con texto al 200 %, «Salir» quedaba fuera de la pantalla y una opción se salía de su tarjeta.
- Todas las pantallas del cuestionario avisan de que recargar o cerrar borra las respuestas.

Observado, sin corregir: con el zoom de Chrome al 200 % y el teclado abierto quedan 191 px de alto y la barra inferior ocupa cerca del 40 %; el campo y el botón siguen visibles.

Capturas del Pixel en [ux/QA-02](ux/QA-02/campo-visible.png).

Límites conocidos del modelo de datos en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md).

### P02: motor de cálculo

**Implementado:** cálculos por persona y por hogar, atribución de bienes y deudas, resultados completos, parciales o no disponibles, y preguntas nuevas de titularidad y pago. Reglas y ejemplo en [METHODOLOGY.md](METHODOLOGY.md).

**Validado (P02.1):** ejemplo comprobado de forma independiente y preguntas nuevas probadas en un Pixel 8 Pro; detalle en [TESTING.md](TESTING.md). Se corrigieron las cuotas que podían contarse dos veces y la liquidez imposible mostrada como 0.

**Pendiente de aprobación:** cómo tratar la tarjeta que se paga entera cada mes.

**Pendiente de decisión:** mostrar resultados, criterio de ingreso sostenible, liquidez de cada tipo de bien y cuántas preguntas sobre las partes de otras personas merecen la pena.

Pendiente: auditoría manual de accesibilidad, revisión del alojamiento y confirmación del logotipo frente al styleboard (ver [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md)).
