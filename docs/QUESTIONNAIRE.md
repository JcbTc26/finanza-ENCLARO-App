# Cuestionario

**Estado: primera versión funcional en `/evaluacion`, pendiente de revisión metodológica.** Todas las preguntas, ramas y validaciones están en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md).

## Recorrido (UX-03)

1. Elegir modo, ver los temas y empezar.
2. **Lo esencial:** ingresos, gastos, deudas, ahorro y hogar. Comparten pantalla dos o tres preguntas relacionadas ([grupos](../src/lib/questionnaire/layout.ts)); las que dependen de una respuesta aparecen ahí mismo.
3. **Resumen provisional:** solo cifras completas de P02; lo demás aparece como «Faltan datos», con acceso a la pregunta. Indica qué falta por preguntar y por qué. Se puede terminar aquí.
4. **Detalle:** titularidad, bienes y lo que las respuestas hagan relevante. Cada pantalla dice por qué se pregunta.
5. Revisión: contradicciones, pendientes, datos que faltan, preguntas opcionales y respuestas editables.

El progreso muestra la etapa, la sección y «tema n de N»; nunca el número de preguntas. Al empezar el ahorro se adelanta lo que queda al mes, solo si está completo y sin contradicciones. Reglas de selección en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md#etapas-ux-03).

Se puede volver atrás con el botón de la cabecera o con el del navegador. Corregir desde el resumen vuelve al resumen. Cada modo conserva sus respuestas mientras la pestaña siga abierta.

### Límites del resumen provisional

- No valora, no puntúa y no recomienda.
- No muestra patrimonio: se pregunta en el detalle.
- Con contradicciones sin aclarar, las cifras se marcan como no confirmadas.
- El doble recuento de la tarjeta que se paga entera sigue abierto ([METHODOLOGY.md](METHODOLOGY.md)) y se advierte cuando hay tarjeta.

### Seguimientos de detección (P03)

Tras el detalle, «Para entenderlo mejor» pregunta por vivienda, vehículo, gastos pequeños, suscripciones, tarjeta y temporada baja, solo si las respuestas esenciales abren esa línea; los pagos próximos se preguntan siempre. Cada pantalla dice por qué. Reglas en [P03-FINANCIAL-DETECTION.md](P03-FINANCIAL-DETECTION.md#preguntas-de-seguimiento). El resumen y la revisión muestran los hallazgos.

## Medición (29 de diciembre de 2026)

La tabla mide UX-03, **antes** de los seguimientos de P03. Con ellos, un caso sencillo suma hasta tres preguntas de vivienda y uno con tensión hasta unas dieciséis.

Seis escenarios inventados (`src/lib/questionnaire/scenarios.fixtures.ts`), ejecutados contra el motor anterior (commit `e553ac8`) y el nuevo. «Pantallas» equivale a pulsaciones de «Continuar»; las nuevas incluyen el resumen.

| Escenario                    | Preguntas antes → después | Pantallas antes → después | Hasta el resumen (preguntas / pantallas) | Pasan a opcionales | Críticos conocidos (igual antes y después) |
| ---------------------------- | ------------------------- | ------------------------- | ---------------------------------------- | ------------------ | ------------------------------------------ |
| Personal sencillo            | 40 → 29                   | 40 → 23                   | 26 / 19                                  | 9                  | 12/12                                      |
| Personal, deudas e irregular | 59 → 53                   | 59 → 42                   | 37 / 25                                  | 5                  | 22/22                                      |
| Hogar, gastos y deudas       | 79 → 62                   | 79 → 54                   | 46 / 37                                  | 14                 | 23/23                                      |
| Combinado, bienes            | 92 → 77                   | 92 → 68                   | 53 / 43                                  | 13                 | 30/30                                      |
| Falta información            | 40 → 30                   | 40 → 24                   | 26 / 19                                  | 9                  | 8/12                                       |
| Varias vulnerabilidades      | 61 → 58                   | 61 → 50                   | 34 / 25                                  | 2                  | 17/17                                      |

- Las cifras de P02 son idénticas antes y después en los seis escenarios.
- La mayor parte de la reducción de preguntas es por pasarlas a opcionales: quien las conteste todas responde casi las mismas que antes.
- Sin preguntas repetidas. Las respuestas del guion son válidas, así que no mide errores de validación de personas reales.
- **No hay pruebas con personas:** no se puede afirmar que mejore la finalización.

## Lo compartido (P02)

Titular o responsable, pagador y parte de cada persona se preguntan solo cuando puede haber otra persona implicada, o si es vivienda, hipoteca o préstamo personal. Cada dato se pide una vez y sirve para las dos perspectivas. Una hipoteca conjunta entre dos personas puede añadir hasta ocho preguntas.

## Pantalla de selección (`/evaluacion`)

- Título: «¿Qué situación financiera quieres analizar?»
- Descripción: «Elige el diagnóstico que mejor se adapte a tu situación.»
- Tres opciones excluyentes; «Continuar» se activa al elegir una.
- Al continuar se muestran los temas del modo y el botón «Empezar cuestionario».
- Todavía no está enlazada desde la portada.

## Temas por perspectiva

Son áreas de información, no preguntas.

| Perspectiva individual    | Perspectiva del hogar                          |
| ------------------------- | ---------------------------------------------- |
| Ingresos personales       | Miembros del hogar                             |
| Gastos personales         | Fuentes de ingresos de cada persona            |
| Deudas personales         | Gastos compartidos y personales                |
| Ahorro y liquidez         | Deudas individuales y compartidas              |
| Patrimonio y obligaciones | Ahorro del hogar                               |
|                           | Patrimonio individual y compartido             |
|                           | Personas dependientes y obligaciones del hogar |

El modo `combined` usa las dos columnas, por separado.

## Criterios de redacción

- Cada una admite «no lo sé», «prefiero no responder» y «no me corresponde» cuando proceda ([METHODOLOGY.md](METHODOLOGY.md)).
- Lenguaje directo, sin tecnicismos ni juicios. No se pide el nombre.
- Sobre otras personas del hogar se pide lo mínimo y se las identifica como «Adulto B» o «Dependiente 1».

## Totales por partes (UX-07)

«Gastos anuales o imprevistos» y «seguro, impuestos y taller» admiten el total o un desglose opcional, en la misma pantalla.

- La aplicación suma y muestra el equivalente al año y al mes, también con intervalos y periodicidades distintas.
- Una parte en blanco no vale cero: la suma se marca como incompleta y no se acepta como total. Se completa, se escribe el total o se elige «No lo sé».
- Se guarda un importe como cualquier otro. Las partes solo sirven para volver a editarlo y los cálculos no las leen.
