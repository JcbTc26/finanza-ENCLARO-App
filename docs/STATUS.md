# Estado

**Fase:** portada informativa terminada en local (P00, identidad de marca y UX-01), sin commit ni despliegue. La evaluación no está implementada.

El encargo de marca se llamó «P01», pero la fase P01 de [ROADMAP.md](ROADMAP.md) (descubrimiento del cuestionario) sigue pendiente.

## Verificación (28 de diciembre de 2026)

| Comprobación                               | Resultado            |
| ------------------------------------------ | -------------------- |
| `npm run check`                            | PASS                 |
| `npm run lint`                             | PASS                 |
| `npm run format:check`                     | PASS                 |
| `npm test` (Git Bash, PowerShell)          | PASS: 6 pruebas      |
| `npm run build`                            | PASS                 |
| `npm run test:e2e`                         | PASS: 22 pruebas     |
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

Pendiente: auditoría manual de accesibilidad, revisión del alojamiento y confirmación del logotipo frente al styleboard (ver [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md)).
