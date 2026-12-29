# Producto

ENCLARO quiere ayudar a personas y hogares a comprender su situación financiera con lenguaje claro y un trato respetuoso. Lema: **«Tus finanzas, sin filtros.»**

## Implementado

- Portada informativa estática en español, adaptada a móvil y escritorio.
- Los botones principales («Empezar evaluación») llevan a `/evaluacion`.
- Ejemplo de diagnóstico con contenido fijo (cifras de ejemplo y una señal de alerta, sin nota), rotulado «Datos ilustrativos. No es una evaluación de tus finanzas.».
- Identidad de marca y menú móvil.
- Selección del modo de evaluación en `/evaluacion`: personal, hogar o combinado.
- Cuestionario adaptativo en dos etapas con resumen provisional de cifras ([QUESTIONNAIRE.md](QUESTIONNAIRE.md)).
- Modelo de dominio de los modos y de la información parcial ([METHODOLOGY.md](METHODOLOGY.md)).

La portada no tiene formularios ni pide datos.

## Planificado, no implementado

- Motor de evaluación.
- Puntuación, clasificación global de riesgo, priorización de mejoras y recomendaciones. La detección de problemas concretos (P03) ya está en local.
- **Nombre opcional en la evaluación:** se podrá continuar sin él; solo personalizará textos de la interfaz y nunca influirá en evaluaciones o cálculos.
- Minimización de datos: pedir únicamente lo que cada paso necesite.

La regla de validación del nombre (`src/lib/name.ts`, con sus pruebas) y el componente `StartAssessment.tsx` se conservan para esa fase. Hoy ninguna página los usa.

## Fuera de alcance

Registro obligatorio, conexiones bancarias y recogida de correo o teléfono.

## Criterios de experiencia

- Comprensible y legible desde 320 px.
- Navegable con teclado, estados de foco visibles y estructura semántica.
- Lo que no existe se presenta como «en preparación», nunca como disponible.
