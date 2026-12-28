# Cuestionario

**Estado: primera versión funcional en `/evaluacion`, pendiente de revisión metodológica.** Todas las preguntas, ramas y validaciones están en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md).

## Recorrido

1. Elegir modo.
2. Ver los temas y empezar.
3. Una pregunta por pantalla, con la sección («Sección n de 10») y la persona o deuda a la que se refiere.
4. Aclaraciones, si hay datos que no cuadran. Los errores (partes que superan el total, por ejemplo) no se pueden dar por buenos.
5. Revisión: datos que faltan, contradicciones y respuestas editables.

Se puede volver atrás con el botón de la cabecera o con el del navegador. Cada modo conserva sus respuestas mientras la pestaña siga abierta.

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
