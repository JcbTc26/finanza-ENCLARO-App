# Producto

ENCLARO quiere ayudar a personas y hogares a comprender su situación financiera con lenguaje claro y un trato respetuoso. Lema: **«Tus finanzas, sin filtros.»**

## Implementado

- Portada informativa estática en español, adaptada a móvil y escritorio.
- Los botones principales («Descubrir cómo funciona») llevan a la sección explicativa.
- Ejemplo de diagnóstico con contenido fijo (72/100 y tres estados), rotulado «Datos ilustrativos. No es una evaluación de tus finanzas.».
- Identidad de marca y menú móvil.
- Selección del modo de evaluación en `/evaluacion`: personal, hogar o combinado. Aún no está enlazada desde la portada y no conduce a ningún cuestionario.
- Modelo de dominio de los modos y de la información parcial ([METHODOLOGY.md](METHODOLOGY.md)).

La portada no tiene formularios ni pide datos.

## Planificado, no implementado

- Cuestionario y motor de evaluación.
- Puntuación, detección de riesgos, priorización de mejoras y recomendaciones.
- **Nombre opcional en la evaluación:** se podrá continuar sin él; solo personalizará textos de la interfaz y nunca influirá en evaluaciones o cálculos.
- Minimización de datos: pedir únicamente lo que cada paso necesite.

La regla de validación del nombre (`src/lib/name.ts`, con sus pruebas) y el componente `StartAssessment.tsx` se conservan para esa fase. Hoy ninguna página los usa.

## Fuera de alcance

Registro obligatorio, conexiones bancarias y recogida de correo o teléfono.

## Criterios de experiencia

- Comprensible y legible desde 320 px.
- Navegable con teclado, estados de foco visibles y estructura semántica.
- Lo que no existe se presenta como «en preparación», nunca como disponible.
