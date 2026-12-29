# P01 — Especificación del cuestionario adaptativo

Primera versión funcional. Recoge datos, adapta las preguntas y comprueba su calidad. **No calcula puntuación ni riesgo y no recomienda nada.**

La fuente de verdad es `src/lib/questionnaire/catalog.ts`. La sección «Preguntas» se generó a partir de él; una prueba exige que cada identificador aparezca en este documento.

## Motor

- Determinista y sin React ni navegador: `buildQuestionnaire(modo, respuestas)` devuelve los pasos aplicables, las respuestas activas y las contradicciones.
- Identificador de paso: `pregunta` o `pregunta:instancia` (`a1`, `d1`, `credit_card-1`, `vehicle`). La instancia `a1` es quien responde en los modos personal y combinado.
- Una condición solo mira respuestas anteriores. Las respuestas de ramas que dejan de aplicar se conservan en memoria, pero **no se usan**.
- Personas anónimas: «Tú», «Adulto A/B…», «Dependiente 1…». No se piden nombres.
- Modo combinado: cada dato se pide una vez. Tu parte = tus gastos personales + tu aportación a lo común + tu parte de cada deuda compartida + lo tuyo del dinero y del ahorro. Nunca se reparte a partes iguales.

## Etapas (UX-03)

El catálogo declara la etapa de cada pregunta (`detail` y `redundant`). Las ramas de abajo no cambian.

| Etapa                           | Cuándo se pregunta                                       | Preguntas                                                                                                                                                                                                                                                                                 |
| ------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Esencial                        | Siempre que la rama aplique                              | Hogar y dependientes; situación laboral, ingresos, estabilidad y cambios; gastos; tipos de deuda, saldo, cuota, pagador y atrasos; otras deudas y vencidos; crédito para lo básico; dinero, ahorro y no disponible                                                                        |
| Detalle, siempre                | Falta la información o la rama lo exige                  | Titularidad y partes; bienes; `debt_rate`; `loss_months`, `drop30`, `drop30_first`; `dependant_duties`; `credit_amount`, `credit_cause`; `income_year`, `income_change_when`, `income_expected`; `earner_backup`; `upcoming`; `organisation` (solo combinado con varias personas adultas) |
| Detalle si hay tensión          | Déficit, crédito para lo básico, atrasos o ahorro 0      | `impulse`, `unneeded`, `avoidance`, `budget`, `hidden`, `credit_compare`, `distress`; y también `reserve`, `unexpected_cover`, `support`, `surprises`                                                                                                                                     |
| Detalle si el ingreso es frágil | Irregular, se espera que baje o una sola persona ingresa | `income_sources`, `one_payer`, `reserve`, `unexpected_cover`, `support`, `surprises`                                                                                                                                                                                                      |
| Opcional                        | No se da el motivo anterior; se ofrece en la revisión    | Las de esas dos filas, `shared_duties` y `organisation` en modo hogar                                                                                                                                                                                                                     |
| Se omite                        | La respuesta ya es una cifra                             | `overspend`, salvo que falten datos de ingresos, gastos o cuotas                                                                                                                                                                                                                          |

- Ningún motivo de las filas anteriores usa porcentajes ni umbrales: solo hechos declarados. Las preguntas de seguimiento de [Q11](#q11--para-entenderlo-mejor-p03) usan además las señales orientativas de P03.
- Los motivos dependen únicamente de respuestas esenciales, así que contestar el detalle no añade preguntas por detrás de la actual.
- Una aclaración se pregunta en la etapa del dato al que se refiere.
- Comparten pantalla las preguntas vecinas del mismo tema, persona y etapa (grupos en `src/lib/questionnaire/layout.ts`), sin cambiar su orden. Las que dependen de una respuesta aparecen en la misma pantalla, y ninguna pregunta visible desaparece al responder. Cada dato conserva su respuesta.

## Ramas principales

| Situación                                                                          | Efecto                                                                     |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Sin deudas                                                                         | No se pregunta el detalle de deudas                                        |
| Tarjeta de crédito                                                                 | Saldo, cuota y si se paga entera                                           |
| Crédito para lo básico                                                             | Frecuencia, cantidad y causa                                               |
| Ingresos irregulares                                                               | Tres últimos meses, año (opcional) y cambios previstos                     |
| Se esperan cambios en los ingresos                                                 | Mes e importe esperado (opcionales)                                        |
| Los gastos superan a los ingresos                                                  | Cómo se cubre: ahorros, crédito, ayuda, impagos o cifra errónea            |
| Hay dependientes                                                                   | Responsabilidades y gasto en cuidados                                      |
| Una sola persona con ingresos (confirmado)                                         | Si otra persona podría empezar a ingresar                                  |
| Puede haber otras personas implicadas, o es vivienda, hipoteca o préstamo personal | Titular o responsable y, en deudas, quién paga                             |
| Bien o deuda compartidos                                                           | Parte de cada persona, en porcentaje o en euros                            |
| Cuota pagada entre varias personas                                                 | Cuánto paga cada una                                                       |
| Contradicción                                                                      | Pregunta de aclaración; el indicador queda como no fiable hasta resolverla |

## Tipos de respuesta y calidad del dato

- Estados: `known`, `unknown` («No lo sé»), `declined` («Prefiero no responder») y `not_applicable` («No me corresponde»). Solo `known` lleva valor.
- Se guarda la respuesta original (texto y periodicidad). El valor normalizado se deriva aparte, en céntimos y por mes: semanal ×52/12, quincenal ×26/12, 14 pagas ×14/12, trimestral ×4/12, semestral ×2/12, anual ×1/12, u otro número de pagas (1–366).
- Formato español: `1.250,50`. Un punto seguido de tres cifras separa millares; seguido de una o dos, decimales.
- Los totales son intervalos sobre lo conocido y anotan lo que falta. Un dato desconocido o no dado nunca cuenta como cero.
- Ingresos irregulares: el intervalo va del menor al mayor de los tres meses.
- Las preguntas de ingresos excluyen el dinero que se pasan entre personas del hogar; las de gastos excluyen las cuotas de deuda.

## Comprobaciones de coherencia (Q09)

Solo saltan cuando la contradicción es segura para todos los valores posibles; no usan márgenes de tolerancia. Hay dos niveles: **error** (las cifras no pueden ser ciertas a la vez; no admite «Son correctas») y **posible** incoherencia.

| Identificador                                                                                                            | Nivel   | Condición                                                                          |
| ------------------------------------------------------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------- |
| `shares_*`                                                                                                               | Error   | Las partes suman más del 100 % o más que el total                                  |
| `payers_*`                                                                                                               | Error   | Lo que paga cada persona supera la cuota                                           |
| `cash_split`                                                                                                             | Error   | Dinero propio + conjunto > total del hogar                                         |
| `essential_*`                                                                                                            | Error   | Los gastos esenciales de una persona supera sus gastos personales                  |
| `deficit_*`                                                                                                              | Posible | Gastos + cuotas pagadas > ingreso máximo (ingresos completos)                      |
| `saving_*`                                                                                                               | Posible | Ahorro mensual > ingreso máximo − gastos y cuotas conocidas                        |
| `nopayment_*`                                                                                                            | Posible | Saldo pendiente, cuota 0 y sin atrasos                                             |
| `overpayment_*`                                                                                                          | Posible | Cuota mayor que el saldo                                                           |
| `credit_without_debt`                                                                                                    | Posible | Crédito habitual para lo básico y ninguna deuda                                    |
| `food_zero`                                                                                                              | Posible | Alimentación 0 sin gastos personales aparte                                        |
| `contribution_shared`, `contribution_income`                                                                             | Posible | Aportación mayor que los gastos comunes o que los ingresos propios                 |
| `cash_own`, `saving_own`, `reserve`, `restricted`, `restricted_own`, `restricted_cash_own`, `liabilities_own`, `cushion` | Posible | Una parte mayor que el total                                                       |
| `months_cover`                                                                                                           | Posible | El tiempo sin ingresos declarado exige más dinero del que hay y no hay inversiones |
| `duplicate_*`                                                                                                            | Posible | Dos deudas o bienes del mismo tipo con las mismas cifras                           |

Una explicación («Son correctas») vale solo para las cifras sobre las que se dio; si cambian, caduca. «Quiero corregir» lleva a la pregunta afectada.

## Completitud (Q10)

La revisión final muestra datos que no cuadran, preguntas pendientes, datos **críticos** que faltan con lo que impiden, el recuento por estado y todas las respuestas, editables. Nada obliga a dar un dato: las preguntas numéricas y de elección sobre datos admiten no darlo.

## Atribución y cálculo

Ver [METHODOLOGY.md](METHODOLOGY.md).

## Pendiente de aprobación metodológica

1. Clasificación de liquidez: efectivo y cuentas = líquido; acciones, fondos y cripto = realizable con riesgo de precio; depósitos a plazo = restringido; inmuebles, vehículos y otros = ilíquido.
2. Lista de preguntas marcadas como críticas.
3. Intervalo de ingresos irregulares (mínimo–máximo de tres meses) como base del flujo de caja.
4. La caída del 30 % es el escenario del encargo; no hay umbral que lo interprete.
5. Colchón de emergencia, ratios de endeudamiento, niveles de riesgo, ingreso sostenible y confianza mínima: **no definidos**.
6. Frecuencias de hábitos (Q07): escala propuesta, sin validar.

## Cambios de P02

Preguntas nuevas: importe esperado, gasto esencial, responsable y pagador de cada deuda, parte de cada persona en lo compartido, número de bienes por tipo, cuentas conjuntas y dinero propio no disponible. La tabla de la revisión de QA-02 queda resuelta en titularidad, porcentajes, deudas conjuntas y consolidación; siguen los límites siguientes.

## Límites conocidos

- Máximo 8 personas adultas, 12 dependientes y 6 deudas o bienes por tipo.
- Vivienda habitual, fondos y criptomonedas se piden como un único bien por tipo.
- El ahorro y el efectivo se piden en total; por persona solo se conoce la parte propia en modo combinado.
- Las preguntas de hábitos se refieren a quien responde.
- Las respuestas se pierden al recargar o cerrar (ver [PRIVACY.md](PRIVACY.md)).

## Lenguaje (UX-06)

Los textos vigentes son los de `src/lib/questionnaire/catalog.ts`; si una ayuda de esta lista difiere, prevalece el catálogo. Criterios en [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md#lenguaje). La revisión no cambia identificadores, opciones internas, validaciones ni ramas.

- La pantalla inicial pregunta «¿Qué situación financiera quieres evaluar?»: Finanzas personales, Finanzas familiares, Evaluación personal y familiar.
- Los grupos de gasto nombran sus categorías en lugar de «lo básico», «el día a día» y «todo lo demás».
- Los hábitos se preguntan por frecuencia, sin juicio («¿Con qué frecuencia…?»).

## Preguntas

Además de estas, cada contradicción genera una pregunta `clarify_<identificador>` de selección única («Quiero corregir las cifras», «Son correctas», «No lo tengo claro»), obligatoria, en la sección Q09.

### Q01 — Tu hogar

#### `adults`

- **Pregunta:** «¿Cuántas personas adultas hay en casa?» / «Contando contigo, ¿cuántas personas adultas sois en casa?»
- **Ayuda:** No hacen falta nombres.
- **Tipo:** Número entero. Obligatoria, **crítica**.
- **Validación:** Entero entre 1 y 8.
- **Se muestra:** Modos hogar y combinado.
- **Sin dato:** admite «Prefiero no responder». Solo se preguntará por una persona y el hogar quedará incompleto.
- **Relevancia:** Define los miembros del hogar.

#### `living`

- **Pregunta:** «¿Con quién vives?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Sin nadie más; Con mi pareja; Con mi familia; En un piso compartido.
- **Validación:** Una opción de la lista.
- **Se muestra:** Modo personal, o una sola persona adulta.
- **Sin dato:** admite «Prefiero no responder». No se preguntará por lo compartido en el modo personal.
- **Relevancia:** Determina si puede haber gastos o deudas compartidos.

#### `dependants`

- **Pregunta:** «¿Cuántas personas dependen de tu dinero?» / «¿Cuántas personas dependen del dinero de casa?»
- **Ayuda:** Hijas, hijos o personas mayores a cargo. Pon 0 si no hay ninguna.
- **Tipo:** Número entero. Obligatoria, **crítica**.
- **Validación:** Entero entre 0 y 12.
- **Se muestra:** Siempre.
- **Sin dato:** admite «Prefiero no responder». No se preguntará por los costes de cuidado.
- **Relevancia:** Obligaciones que no se pueden reducir fácilmente.

#### `dependant_duties`

- **Pregunta:** «¿Qué gastos hay por esas personas?»
- **Tipo:** Selección múltiple. Obligatoria.
- **Opciones:** Cuidado infantil; Estudios; Atención a mayores o personas con discapacidad; Pensión o manutención que se paga; Ninguna de estas (excluyente).
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Hay al menos una persona dependiente.
- **Sin dato:** admite «Prefiero no responder». Las obligaciones familiares quedan sin identificar.
- **Relevancia:** Identifica obligaciones fijas.

#### `organisation`

- **Pregunta:** «¿Cómo organizáis el dinero en casa?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Todo en común; Una parte en común y otra separada; Cada cual lo suyo.
- **Validación:** Una opción de la lista.
- **Se muestra:** No vive sin nadie más, o el hogar tiene dos o más personas adultas.
- **Sin dato:** admite «Prefiero no responder», «No me corresponde». No se sabrá cuánto depende cada persona de las demás.
- **Relevancia:** Distingue finanzas individuales y compartidas.

#### `shared_duties`

- **Pregunta:** «¿Hay gastos o deudas a nombre de varias personas?»
- **Ayuda:** Por ejemplo, un alquiler o un préstamo a nombre de varias personas.
- **Tipo:** Sí / No. Obligatoria.
- **Validación:** Sí o No.
- **Se muestra:** No vive sin nadie más, o el hogar tiene dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá valorar la responsabilidad compartida.
- **Relevancia:** Responsabilidad compartida ante terceros.

### Q02 — Ingresos

#### `employment`

- **Pregunta:** «¿Cuál es tu situación laboral?» / «¿Cuál es la situación laboral de Tú?»
- **Tipo:** Selección única. Obligatoria, por cada persona adulta.
- **Opciones:** Contrato indefinido; Contrato temporal; Trabajo por cuenta propia; En desempleo; Jubilación; Estudios; Otra.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá valorar la estabilidad laboral.
- **Relevancia:** Estabilidad de los ingresos.

#### `income_has`

- **Pregunta:** «¿Tienes ingresos?» / «¿Tiene ingresos Tú?»
- **Ayuda:** No cuentes el dinero que os pasáis entre personas del hogar.
- **Tipo:** Sí / No. Obligatoria, **crítica**, por cada persona adulta.
- **Validación:** Sí o No.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se pueden comparar ingresos y gastos.
- **Relevancia:** Base de cualquier comparación.

#### `income_sources`

- **Pregunta:** «¿De dónde vienen tus ingresos?» / «¿De dónde vienen los ingresos de Tú?»
- **Tipo:** Selección múltiple. Obligatoria, por cada persona adulta.
- **Opciones:** Nómina; Negocio o actividad propia; Pensión; Prestaciones o ayudas; Alquileres; Otra fuente.
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** La persona tiene ingresos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá valorar la dependencia de una sola fuente.
- **Relevancia:** Concentración de ingresos.

#### `income_regularity`

- **Pregunta:** «¿Cobras una cantidad parecida cada mes?» / «¿Cobra Tú una cantidad parecida cada mes?»
- **Tipo:** Selección única. Obligatoria, **crítica**, por cada persona adulta.
- **Opciones:** Sí, es parecida; No, cambia bastante.
- **Validación:** Una opción de la lista.
- **Se muestra:** La persona tiene ingresos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se preguntan importes y los ingresos quedan sin conocer.
- **Relevancia:** Decide si basta un importe o hace falta el historial.

#### `income_net`

- **Pregunta:** «¿Cuáles son tus ingresos netos?» / «¿Cuáles son los ingresos netos de Tú?»
- **Ayuda:** El ingreso principal, tal como llega a la cuenta.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada persona adulta.
- **Periodicidad:** al mes, por paga (14 al año), a la semana, cada dos semanas, al año, por paga (otro número al año).
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Ingresos regulares.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se pueden comparar ingresos y gastos.
- **Relevancia:** Ingreso mensual neto.

#### `income_month1`

- **Pregunta:** «¿Cuánto cobraste el mes pasado?» / «¿Cuánto cobró Tú el mes pasado?»
- **Ayuda:** Importe neto, después de impuestos. Un mes sin cobrar es 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada persona adulta.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Ingresos irregulares.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El ingreso irregular queda incompleto.
- **Relevancia:** Variabilidad de los ingresos.

#### `income_month2`

- **Pregunta:** «¿Cuánto cobraste hace dos meses?» / «¿Cuánto cobró Tú hace dos meses?»
- **Ayuda:** Importe neto, después de impuestos. Un mes sin cobrar es 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada persona adulta.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Ingresos irregulares.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El ingreso irregular queda incompleto.
- **Relevancia:** Variabilidad de los ingresos.

#### `income_month3`

- **Pregunta:** «¿Cuánto cobraste hace tres meses?» / «¿Cuánto cobró Tú hace tres meses?»
- **Ayuda:** Importe neto, después de impuestos. Un mes sin cobrar es 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada persona adulta.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Ingresos irregulares.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El ingreso irregular queda incompleto.
- **Relevancia:** Variabilidad de los ingresos.

#### `income_year`

- **Pregunta:** «¿Cuánto ingresaste en los últimos doce meses?» / «¿Cuánto ingresó Tú en los últimos doce meses?»
- **Ayuda:** Opcional. Ayuda a ver si los últimos tres meses son normales.
- **Tipo:** Importe (exacto o intervalo). Opcional, por cada persona adulta.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Ingresos irregulares.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Solo se conocerán los tres últimos meses.
- **Relevancia:** Contexto histórico de los ingresos irregulares.

#### `income_extra`

- **Pregunta:** «¿Tienes algún otro ingreso?» / «¿Tiene Tú algún otro ingreso?»
- **Ayuda:** Opcional. Pagas extra no incluidas, alquileres o ayudas.
- **Tipo:** Importe (exacto o intervalo). Opcional, por cada persona adulta.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** La persona tiene ingresos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». Se considera solo el ingreso principal.
- **Relevancia:** Ingresos adicionales.

#### `income_stability`

- **Pregunta:** «¿Cómo valoras la estabilidad de tus ingresos?» / «¿Cómo de seguros son los ingresos de Tú?»
- **Tipo:** Selección única. Obligatoria, por cada persona adulta.
- **Opciones:** Seguros; Con cierta incertidumbre; Poco seguros.
- **Validación:** Una opción de la lista.
- **Se muestra:** La persona tiene ingresos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá la estabilidad percibida.
- **Relevancia:** Riesgo percibido de perder ingresos.

#### `income_change`

- **Pregunta:** «¿Esperas que cambien tus ingresos?» / «¿Se esperan cambios en los ingresos de Tú?»
- **Tipo:** Selección única. Obligatoria, por cada persona adulta.
- **Opciones:** Van a subir; Van a bajar; Sin cambios.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se tendrán en cuenta cambios futuros.
- **Relevancia:** Cambios previstos.

#### `income_change_when`

- **Pregunta:** «¿Desde qué mes?»
- **Ayuda:** Opcional.
- **Tipo:** Mes (AAAA-MM). Opcional, por cada persona adulta.
- **Validación:** Formato AAAA-MM.
- **Se muestra:** Se espera que los ingresos suban o bajen.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá cuándo ocurre.
- **Relevancia:** Momento del cambio.

#### `income_expected`

- **Pregunta:** «¿Cuánto esperas cobrar después del cambio?» / «¿Cuánto se espera que cobre Tú después del cambio?»
- **Ayuda:** Opcional. Importe neto, después de impuestos.
- **Tipo:** Importe (exacto o intervalo). Opcional, por cada persona adulta.
- **Periodicidad:** al mes, por paga (14 al año), a la semana, cada dos semanas, al año, por paga (otro número al año).
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Se espera que los ingresos suban o bajen.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No habrá una cifra de ingreso esperado.
- **Relevancia:** Ingreso esperado, distinto del actual.

#### `dependant_income`

- **Pregunta:** «¿Aporta Dependiente 1 algún dinero en casa?»
- **Ayuda:** Opcional. Por ejemplo, una pensión.
- **Tipo:** Importe (exacto o intervalo). Opcional, por cada dependiente.
- **Periodicidad:** al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Modos hogar y combinado, por cada dependiente.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». No se suma ningún ingreso de esta persona.
- **Relevancia:** Ingresos del hogar.

### Q03 — Gastos

#### `exp_housing`

- **Pregunta:** «¿Cuánto pagas tú en vivienda (alquiler o comunidad, sin la hipoteca)?» / «¿Cuánto gasta el hogar en común en vivienda (alquiler o comunidad, sin la hipoteca)?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_utilities`

- **Pregunta:** «¿Cuánto pagas tú en suministros (luz, agua, gas, internet y móvil)?» / «¿Cuánto gasta el hogar en común en suministros (luz, agua, gas, internet y móvil)?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_food`

- **Pregunta:** «¿Cuánto pagas tú en alimentación?» / «¿Cuánto gasta el hogar en común en alimentación?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_transport`

- **Pregunta:** «¿Cuánto pagas tú en transporte?» / «¿Cuánto gasta el hogar en común en transporte?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_health`

- **Pregunta:** «¿Cuánto pagas tú en salud?» / «¿Cuánto gasta el hogar en común en salud?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_education`

- **Pregunta:** «¿Cuánto pagas tú en educación?» / «¿Cuánto gasta el hogar en común en educación?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_subscriptions`

- **Pregunta:** «¿Cuánto pagas tú en suscripciones?» / «¿Cuánto gasta el hogar en común en suscripciones?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_leisure`

- **Pregunta:** «¿Cuánto pagas tú en ocio?» / «¿Cuánto gasta el hogar en común en ocio?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_care`

- **Pregunta:** «¿Cuánto pagas tú en cuidado de personas dependientes?» / «¿Cuánto gasta el hogar en común en cuidado de personas dependientes?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Hay al menos una persona dependiente.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_other`

- **Pregunta:** «¿Cuánto pagas tú en otros gastos que no hayan salido?» / «¿Cuánto gasta el hogar en común en otros gastos que no hayan salido?»
- **Ayuda:** Si compartes el gasto, indica solo la parte que pagas. / Solo gastos compartidos. Los personales se preguntan después.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto total queda incompleto y el margen puede parecer mayor.
- **Relevancia:** Parte del gasto mensual y del margen disponible.

#### `exp_annual`

- **Pregunta:** «¿Cuánto suman tus gastos anuales o imprevistos?» / «¿Cuánto suman los gastos anuales o imprevistos del hogar?»
- **Ayuda:** Seguros, impuestos, reparaciones o vacaciones que no hayas contado.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al año, al trimestre, al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El gasto real puede ser mayor que el declarado.
- **Relevancia:** Gastos que suelen olvidarse en el presupuesto mensual.

#### `exp_essential`

- **Pregunta:** «¿Cuáles de estos gastos son esenciales?»
- **Ayuda:** Lo decides tú. Sin marcarlos no se separan.
- **Tipo:** Selección múltiple. Opcional.
- **Opciones:** Vivienda; Suministros; Alimentación; Transporte; Salud; Educación; Suscripciones; Ocio; Otros gastos que no hayan salido; Ninguno (excluyente).
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Siempre.
- **Sin dato:** No se calcula la cobertura de gastos esenciales.
- **Relevancia:** Separa gasto esencial del resto.

#### `exp_personal`

- **Pregunta:** «¿Cuánto gastas al mes en cosas solo tuyas?» / «¿Cuánto gasta Tú en cosas solo suyas?»
- **Ayuda:** Lo que no hayáis contado como gasto común.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada persona adulta.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Hogar o combinado con dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El gasto del hogar queda incompleto.
- **Relevancia:** Separa lo personal de lo compartido.

#### `exp_personal_essential`

- **Pregunta:** «De tus gastos personales, ¿cuánto es esencial?» / «De los gastos de Tú, ¿cuánto es esencial?»
- **Ayuda:** Opcional.
- **Tipo:** Importe (exacto o intervalo). Opcional, por cada persona adulta.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Hogar o combinado con dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se calcula la cobertura de gastos esenciales.
- **Relevancia:** Separa gasto esencial del resto.

#### `exp_contribution`

- **Pregunta:** «¿Cuánto aportas tú a los gastos comunes?»
- **Ayuda:** La cantidad real, aunque no sea a partes iguales.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**.
- **Periodicidad:** al mes, a la semana, cada dos semanas, al trimestre, cada seis meses, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Combinado con dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se puede calcular tu gasto individual.
- **Relevancia:** Gasto individual sin suponer un reparto.

### Q04 — Deudas

#### `debt_types`

- **Pregunta:** «¿Qué deudas pendientes tienes?» / «¿Qué deudas pendientes hay en el hogar?»
- **Ayuda:** Incluye lo que debas a familiares y las compras a plazos.
- **Tipo:** Selección múltiple. Obligatoria, **crítica**.
- **Opciones:** Hipoteca; Préstamo personal; Tarjeta de crédito; Compra a plazos; Préstamo de familiares o conocidos; Otra deuda; Ninguna (excluyente).
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Las deudas quedan sin conocer; no se supone que no haya.
- **Relevancia:** Obligaciones de pago.

#### `debt_count_mortgage`

- **Pregunta:** «¿Cuántas deudas de este tipo hay: hipoteca?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Hipoteca».
- **Sin dato:** admite «Prefiero no responder». Se preguntará por una sola.
- **Relevancia:** Distingue deudas individuales y compartidas.

#### `debt_count_personal_loan`

- **Pregunta:** «¿Cuántas deudas de este tipo hay: préstamo personal?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Préstamo personal».
- **Sin dato:** admite «Prefiero no responder». Se preguntará por una sola.
- **Relevancia:** Distingue deudas individuales y compartidas.

#### `debt_count_credit_card`

- **Pregunta:** «¿Cuántas deudas de este tipo hay: tarjeta de crédito?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Tarjeta de crédito».
- **Sin dato:** admite «Prefiero no responder». Se preguntará por una sola.
- **Relevancia:** Distingue deudas individuales y compartidas.

#### `debt_count_deferred`

- **Pregunta:** «¿Cuántas deudas de este tipo hay: compra a plazos?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Compra a plazos».
- **Sin dato:** admite «Prefiero no responder». Se preguntará por una sola.
- **Relevancia:** Distingue deudas individuales y compartidas.

#### `debt_count_private`

- **Pregunta:** «¿Cuántas deudas de este tipo hay: préstamo de familiares o conocidos?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Préstamo de familiares o conocidos».
- **Sin dato:** admite «Prefiero no responder». Se preguntará por una sola.
- **Relevancia:** Distingue deudas individuales y compartidas.

#### `debt_count_other_debt`

- **Pregunta:** «¿Cuántas deudas de este tipo hay: otra deuda?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Otra deuda».
- **Sin dato:** admite «Prefiero no responder». Se preguntará por una sola.
- **Relevancia:** Distingue deudas individuales y compartidas.

#### `debt_balance`

- **Pregunta:** «¿Cuál es el importe pendiente de: [deuda]?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada deuda.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El endeudamiento total queda incompleto.
- **Relevancia:** Pasivo pendiente.

#### `debt_payment`

- **Pregunta:** «¿Cuál es la cuota de: [deuda]?»
- **Ayuda:** La cuota completa. Si ahora no se paga nada, pon 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada deuda.
- **Periodicidad:** al mes, al trimestre, al año.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá la carga mensual de deuda.
- **Relevancia:** Carga mensual de la deuda.

#### `debt_rate`

- **Pregunta:** «¿Qué interés (TAE) tiene: [deuda]?»
- **Ayuda:** Opcional. Suele figurar en el contrato o en el extracto.
- **Tipo:** Porcentaje. Opcional, por cada deuda.
- **Validación:** Número no negativo con hasta dos decimales; las partes, de 0 a 100.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá valorar lo cara que es la deuda.
- **Relevancia:** Coste del crédito.

#### `debt_owner`

- **Pregunta:** «¿Quién responde legalmente de: [deuda]?»
- **Ayuda:** A nombre de quién está la deuda.
- **Tipo:** Selección única. Obligatoria, **crítica**, por cada deuda.
- **Opciones:** Solo tuya; Compartida con otra persona; Tuya; De Adulto B; Compartida en el hogar; Compartida con alguien de fuera.
- **Validación:** Una opción de la lista.
- **Se muestra:** Hay otras personas en casa o en el hogar, o es vivienda, hipoteca o préstamo personal.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se asigna a nadie ni se reparte.
- **Relevancia:** Responsabilidad legal.

#### `debt_liable`

- **Pregunta:** «¿Qué personas del hogar responden de: [deuda]?»
- **Tipo:** Selección múltiple. Obligatoria, por cada deuda.
- **Opciones:** Tú; Adulto B.
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Hogar con varias personas adultas y deuda compartida con alguien de fuera, o entre tres o más.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá a quién se puede exigir.
- **Relevancia:** Responsabilidad legal de cada persona.

#### `debt_payer`

- **Pregunta:** «¿Quién paga habitualmente la cuota de: [deuda]?»
- **Ayuda:** Puede no ser quien responde de la deuda.
- **Tipo:** Selección única. Obligatoria, **crítica**, por cada deuda.
- **Opciones:** La pago yo; La pagamos entre varias personas; La paga otra persona; La paga Adulto B; Entre varias personas del hogar; A medias con alguien de fuera.
- **Validación:** Una opción de la lista.
- **Se muestra:** Hay otras personas en casa o en el hogar, o es vivienda, hipoteca o préstamo personal.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá quién soporta la cuota.
- **Relevancia:** Carga mensual de cada persona.

#### `debt_share`

- **Pregunta:** «¿Cuánto pagas tú de esa cuota al mes?»
- **Ayuda:** No se supone que sea la mitad.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**, por cada deuda.
- **Periodicidad:** al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** La cuota se paga entre varias personas (personal o combinado).
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Tu carga de deuda queda incompleta.
- **Relevancia:** Tu carga individual.

#### `card_payment`

- **Pregunta:** «¿Cómo pagas normalmente esta tarjeta?»
- **Tipo:** Selección única. Obligatoria, por cada deuda.
- **Opciones:** Todo el saldo cada mes; Una parte; Solo el mínimo.
- **Validación:** Una opción de la lista.
- **Se muestra:** La deuda es una tarjeta de crédito.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si la tarjeta genera intereses.
- **Relevancia:** Deuda revolvente.

#### `debt_arrears`

- **Pregunta:** «¿Hay pagos atrasados en: [deuda]?»
- **Tipo:** Sí / No. Obligatoria, **crítica**, por cada deuda.
- **Validación:** Sí o No.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá saber si hay impagos.
- **Relevancia:** Impagos.

#### `debt_part_basis`

- **Pregunta:** «¿Cómo sabes qué parte te corresponde de: [deuda]?» / «¿Cómo sabes qué parte corresponde a [persona] de: [deuda]?»
- **Ayuda:** No se supone ningún reparto.
- **Tipo:** Selección única. Obligatoria, por cada deuda compartida y persona adulta.
- **Opciones:** En porcentaje; En euros.
- **Validación:** Una opción de la lista.
- **Se muestra:** Compartido; por cada persona adulta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Esa parte queda sin atribuir; no se reparte.
- **Relevancia:** Parte económica de cada persona.

#### `debt_part_pct`

- **Pregunta:** «¿Qué porcentaje te corresponde de: [deuda]?» / «¿Qué porcentaje corresponde a [persona] de: [deuda]?»
- **Tipo:** Porcentaje. Obligatoria, por cada deuda compartida y persona adulta.
- **Validación:** Número no negativo con hasta dos decimales; las partes, de 0 a 100.
- **Se muestra:** Se conoce en porcentaje.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Esa parte queda sin atribuir; no se reparte.
- **Relevancia:** Parte económica de cada persona.

#### `debt_part_amount`

- **Pregunta:** «¿Cuántos euros te corresponde de: [deuda]?» / «¿Cuántos euros corresponde a [persona] de: [deuda]?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria, por cada deuda compartida y persona adulta.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Se conoce en euros.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Esa parte queda sin atribuir; no se reparte.
- **Relevancia:** Parte económica de cada persona.

#### `debt_pays`

- **Pregunta:** «¿Cuánto paga [persona] al mes de: [deuda]?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria, por cada deuda compartida y persona adulta.
- **Periodicidad:** al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** La cuota se paga entre varias personas; en hogar y combinado, por cada otra persona adulta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». La cuota que asume el hogar queda incompleta.
- **Relevancia:** Carga de cada persona.

#### `other_liabilities`

- **Pregunta:** «¿Tienes otros importes pendientes, como impuestos o recibos?»
- **Ayuda:** Lo que falte por contar, haya vencido o no. Si no hay nada más, pon 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Puede haber obligaciones sin contar.
- **Relevancia:** Pasivo no financiero.

#### `other_liabilities_own`

- **Pregunta:** «De eso, ¿cuánto debes tú?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Combinado con varias personas adultas y hay otras deudas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Tu patrimonio neto queda incompleto.
- **Relevancia:** Pasivo individual.

#### `other_overdue`

- **Pregunta:** «¿Tienes algún impuesto o recibo vencido y sin pagar?» / «¿Hay en casa algún impuesto o recibo vencido y sin pagar?»
- **Ayuda:** Uno cuyo plazo ya ha pasado. Las deudas ya indicadas van aparte.
- **Tipo:** Sí / No. Obligatoria, **crítica**.
- **Validación:** Sí o No.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si hay pagos vencidos.
- **Relevancia:** Distingue lo atrasado de lo pendiente.

#### `other_overdue_amount`

- **Pregunta:** «¿Cuánto suma lo vencido?»
- **Ayuda:** Es parte de lo que debes además: no se suma otra vez.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales; en intervalo, máximo ≥ mínimo. Si supera `other_liabilities`, se pide revisarlo.
- **Se muestra:** Hay algún impuesto o recibo vencido.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá cuánto está vencido.
- **Relevancia:** Importe atrasado.

#### `credit_essentials`

- **Pregunta:** «¿Recurres al crédito para pagar gastos básicos, como alimentación o recibos?»
- **Tipo:** Selección única. Obligatoria, **crítica**.
- **Opciones:** Nunca; Alguna vez; Varias veces al año; Casi todos los meses.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se detectará el uso de crédito para lo básico.
- **Relevancia:** Señal de que el presupuesto no alcanza.

#### `credit_amount`

- **Pregunta:** «El mes que pasa, ¿cuánto pagas así?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Usa crédito para gastos básicos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá cuánto falta.
- **Relevancia:** Tamaño del descuadre.

#### `credit_cause`

- **Pregunta:** «¿Cuál suele ser el motivo de la falta de dinero?»
- **Tipo:** Selección múltiple. Obligatoria.
- **Opciones:** Los ingresos no alcanzan; Los ingresos cambian; Gastos imprevistos; Las fechas de cobro y pago no coinciden; Gasto más de lo previsto.
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Usa crédito para gastos básicos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá la causa.
- **Relevancia:** Origen del descuadre.

### Q05 — Ahorro

#### `cash`

- **Pregunta:** «¿Cuánto dinero tienes en cuentas y efectivo?» / «Entre todos, ¿cuánto dinero hay en cuentas y efectivo?»
- **Ayuda:** Sin contar depósitos a plazo ni inversiones.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, **crítica**.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá valorar la liquidez.
- **Relevancia:** Liquidez inmediata.

#### `cash_own`

- **Pregunta:** «De esa cantidad, ¿cuánto es solo tuyo?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Combinado con dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá tu liquidez propia.
- **Relevancia:** Liquidez individual.

#### `cash_joint`

- **Pregunta:** «Aparte, ¿cuánto hay en cuentas conjuntas que puedas usar?» / «De esa cantidad, ¿cuánto está en cuentas conjuntas?»
- **Ayuda:** Opcional. No se atribuye a nadie.
- **Tipo:** Importe (exacto o intervalo). Opcional.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Combinado con varias personas adultas, o personal sin vivir solo.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se distinguirá el dinero conjunto.
- **Relevancia:** Dinero accesible pero compartido.

#### `saving_monthly`

- **Pregunta:** «¿Cuánto ahorras en un mes normal?» / «¿Cuánto ahorra el hogar en un mes normal?»
- **Ayuda:** Si no queda nada, pon 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá contrastar el ahorro con el margen.
- **Relevancia:** Capacidad de ahorro declarada.

#### `saving_own`

- **Pregunta:** «De ese ahorro mensual, ¿cuánto es tuyo?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Periodicidad:** al mes.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Combinado con dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá tu ahorro propio.
- **Relevancia:** Ahorro individual.

#### `reserve`

- **Pregunta:** «De ese dinero, ¿cuánto está guardado para emergencias?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se distinguirá el colchón del resto.
- **Relevancia:** Colchón separado del gasto corriente.

#### `unexpected_cover`

- **Pregunta:** «Ante un imprevisto hoy, ¿hasta cuánto podrías pagar sin pedir prestado?»
- **Ayuda:** La cantidad máxima. Si ninguno, pon 0.
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá valorar la respuesta a un imprevisto.
- **Relevancia:** Respuesta ante imprevistos.

#### `restricted`

- **Pregunta:** «¿Hay parte de ese dinero que no esté disponible de inmediato?»
- **Ayuda:** Por ejemplo, dinero bloqueado o con penalización.
- **Tipo:** Sí / No. Obligatoria.
- **Validación:** Sí o No.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Se desconoce si todo el ahorro está disponible.
- **Relevancia:** Disponibilidad real del ahorro.

#### `restricted_amount`

- **Pregunta:** «¿Cuánto dinero no está disponible?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Hay ahorro no disponible.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». La liquidez disponible queda sin precisar.
- **Relevancia:** Liquidez efectiva.

#### `restricted_own`

- **Pregunta:** «¿Cuánto de lo no disponible es tuyo?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Combinado con varias personas adultas y dinero no disponible.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá tu dinero disponible.
- **Relevancia:** Liquidez individual.

### Q06 — Bienes

#### `asset_types`

- **Pregunta:** «¿Qué bienes o inversiones tienes?» / «¿Qué bienes o inversiones hay en el hogar?»
- **Ayuda:** El dinero en cuentas ya está contado.
- **Tipo:** Selección múltiple. Obligatoria.
- **Opciones:** Vivienda habitual; Otros inmuebles; Vehículos; Depósitos a plazo; Acciones y fondos; Criptomonedas; Otros bienes de valor; Ninguno (excluyente).
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El patrimonio queda sin conocer.
- **Relevancia:** Patrimonio, separando lo líquido de lo que no lo es.

#### `asset_count_property`

- **Pregunta:** «¿Cuántos hay de este tipo: otros inmuebles?»
- **Ayuda:** Opcional. Útil si son de personas distintas.
- **Tipo:** Número entero. Opcional.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Otros inmuebles» y hay otras personas implicadas.
- **Sin dato:** Se preguntará por uno solo, con su valor total.
- **Relevancia:** Permite titulares distintos.

#### `asset_count_vehicle`

- **Pregunta:** «¿Cuántos hay de este tipo: vehículos?»
- **Ayuda:** Opcional. Útil si son de personas distintas.
- **Tipo:** Número entero. Opcional.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Vehículos» y hay otras personas implicadas.
- **Sin dato:** Se preguntará por uno solo, con su valor total.
- **Relevancia:** Permite titulares distintos.

#### `asset_count_term_deposit`

- **Pregunta:** «¿Cuántos hay de este tipo: depósitos a plazo?»
- **Ayuda:** Opcional. Útil si son de personas distintas.
- **Tipo:** Número entero. Opcional.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Depósitos a plazo» y hay otras personas implicadas.
- **Sin dato:** Se preguntará por uno solo, con su valor total.
- **Relevancia:** Permite titulares distintos.

#### `asset_count_other_asset`

- **Pregunta:** «¿Cuántos hay de este tipo: otros bienes de valor?»
- **Ayuda:** Opcional. Útil si son de personas distintas.
- **Tipo:** Número entero. Opcional.
- **Validación:** Entero entre 1 y 6.
- **Se muestra:** Se ha marcado «Otros bienes de valor» y hay otras personas implicadas.
- **Sin dato:** Se preguntará por uno solo, con su valor total.
- **Relevancia:** Permite titulares distintos.

#### `asset_value`

- **Pregunta:** «¿Qué valor aproximado tiene: [bien]?»
- **Ayuda:** Valor total, aunque sea compartido. No restes las deudas.
- **Tipo:** Importe (exacto o intervalo). Obligatoria, por cada bien.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El patrimonio queda incompleto.
- **Relevancia:** Activo del patrimonio.

#### `asset_owner`

- **Pregunta:** «¿A nombre de quién está: [bien]?»
- **Tipo:** Selección única. Obligatoria, por cada bien.
- **Opciones:** Solo tuyo; Compartido con otra persona; Tuyo; De Adulto B; Compartido en el hogar; Compartido con alguien de fuera.
- **Validación:** Una opción de la lista.
- **Se muestra:** Hay otras personas en casa o en el hogar, o es vivienda, hipoteca o préstamo personal.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se asigna a nadie ni se reparte.
- **Relevancia:** Titularidad legal.

#### `asset_part_basis`

- **Pregunta:** «¿Cómo sabes qué parte te corresponde de: [bien]?» / «¿Cómo sabes qué parte corresponde a [persona] de: [bien]?»
- **Ayuda:** No se supone ningún reparto.
- **Tipo:** Selección única. Obligatoria, por cada bien compartido y persona adulta.
- **Opciones:** En porcentaje; En euros.
- **Validación:** Una opción de la lista.
- **Se muestra:** Compartido; por cada persona adulta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Esa parte queda sin atribuir; no se reparte.
- **Relevancia:** Parte económica de cada persona.

#### `asset_part_pct`

- **Pregunta:** «¿Qué porcentaje te corresponde de: [bien]?» / «¿Qué porcentaje corresponde a [persona] de: [bien]?»
- **Tipo:** Porcentaje. Obligatoria, por cada bien compartido y persona adulta.
- **Validación:** Número no negativo con hasta dos decimales; las partes, de 0 a 100.
- **Se muestra:** Se conoce en porcentaje.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Esa parte queda sin atribuir; no se reparte.
- **Relevancia:** Parte económica de cada persona.

#### `asset_part_amount`

- **Pregunta:** «¿Cuántos euros te corresponde de: [bien]?» / «¿Cuántos euros corresponde a [persona] de: [bien]?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria, por cada bien compartido y persona adulta.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido. En «otro número al año», de 1 a 366 pagas.
- **Se muestra:** Se conoce en euros.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Esa parte queda sin atribuir; no se reparte.
- **Relevancia:** Parte económica de cada persona.

### Q07 — Hábitos

#### `impulse`

- **Pregunta:** «¿Con qué frecuencia haces compras no planificadas?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Nunca; A veces; A menudo; Casi siempre.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará este hábito.
- **Relevancia:** Gasto no planificado.

#### `unneeded`

- **Pregunta:** «¿Con qué frecuencia compras algo que después apenas utilizas?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Nunca; A veces; A menudo; Casi siempre.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará este hábito.
- **Relevancia:** Gasto prescindible.

#### `overspend`

- **Pregunta:** «¿Con qué frecuencia tus gastos superan tus ingresos?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Nunca; A veces; A menudo; Casi siempre.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará este hábito.
- **Relevancia:** Gasto por encima del ingreso.

#### `avoidance`

- **Pregunta:** «¿Con qué frecuencia pospones revisar tus cuentas o las cartas del banco?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Nunca; A veces; A menudo; Casi siempre.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará este hábito.
- **Relevancia:** Evitación financiera.

#### `hidden`

- **Pregunta:** «¿Hay compras o deudas tuyas que en casa no se conocen?»
- **Ayuda:** Solo sobre ti. No se comparte con nadie.
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Nunca; A veces; A menudo; Casi siempre.
- **Validación:** Una opción de la lista.
- **Se muestra:** No vive sin nadie más, o el hogar tiene dos o más personas adultas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará este hábito.
- **Relevancia:** Obligaciones ocultas que afectan al hogar.

#### `budget`

- **Pregunta:** «¿Sigues un presupuesto?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Sí, y lo cumplo; A medias; No tengo.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará la planificación.
- **Relevancia:** Planificación del gasto.

#### `credit_compare`

- **Pregunta:** «Antes de pedir crédito, ¿comparas lo que cuesta en total?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Siempre; A veces; No.
- **Validación:** Una opción de la lista.
- **Se muestra:** Hay alguna deuda.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». No se valorará este hábito.
- **Relevancia:** Forma de decidir sobre el crédito.

### Q08 — Imprevistos

#### `loss_months`

- **Pregunta:** «Sin ingresos, ¿cuánto tiempo podrías cubrir tus gastos?» / «Sin ingresos, ¿cuánto tiempo podría el hogar cubrir sus gastos?»
- **Tipo:** Selección única. Obligatoria, **crítica**.
- **Opciones:** Menos de un mes; Entre uno y tres meses; Entre tres y seis meses; Más de seis meses.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá la resistencia percibida.
- **Relevancia:** Resistencia ante la pérdida de ingresos.

#### `drop30`

- **Pregunta:** «Si los ingresos bajaran un 30 %, ¿qué pasaría?»
- **Tipo:** Selección única. Obligatoria, **crítica**.
- **Opciones:** Se podría pagar todo; Habría que recortar gastos no básicos; Costaría pagar gastos básicos; No se podrían pagar las deudas.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará el escenario de caída de ingresos.
- **Relevancia:** Escenario adverso.

#### `drop30_first`

- **Pregunta:** «¿Qué pagos costaría más mantener?»
- **Tipo:** Selección múltiple. Obligatoria.
- **Opciones:** Vivienda; Suministros; Alimentación; Deudas; Cuidado de dependientes; Otros.
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Con un 30 % menos costaría pagar lo básico o las deudas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá qué pagos peligran.
- **Relevancia:** Obligaciones en riesgo.

#### `support`

- **Pregunta:** «En una emergencia, ¿alguien podría ayudarte con dinero?»
- **Tipo:** Sí / No. Obligatoria.
- **Validación:** Sí o No.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se tendrá en cuenta ningún apoyo.
- **Relevancia:** Apoyo externo.

#### `surprises`

- **Pregunta:** «En el último año, ¿cuántos gastos imprevistos importantes hubo?»
- **Tipo:** Selección única. Obligatoria.
- **Opciones:** Ninguno; Uno; Varios.
- **Validación:** Una opción de la lista.
- **Se muestra:** Siempre.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerá la frecuencia de imprevistos.
- **Relevancia:** Frecuencia de imprevistos.

#### `distress`

- **Pregunta:** «¿Hay en marcha alguna de estas situaciones?»
- **Ayuda:** Es opcional. Con hogar: lo que marques puede verse en los resultados del hogar.
- **Tipo:** Selección múltiple. Opcional.
- **Opciones:** Un embargo; Un desahucio, una ejecución o una demanda por impago; Un concurso o una exoneración de deudas; Ninguna (excluyente).
- **Validación:** Las excluyentes no se combinan.
- **Se muestra:** Siempre; en el detalle si hay tensión y, si no, como voluntaria.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se tendrán en cuenta.
- **Relevancia:** Situaciones graves que requieren ayuda especializada.

#### `one_payer`

- **Pregunta:** «¿Todos esos ingresos proceden de una sola empresa, cliente o pagador?»
- **Tipo:** Sí / No. Obligatoria.
- **Validación:** Sí o No.
- **Se muestra:** Modo personal con ingresos de una sola fuente.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se valorará la concentración.
- **Relevancia:** Concentración de ingresos.

#### `earner_backup`

- **Pregunta:** «¿Podría otra persona del hogar empezar a ingresar pronto?»
- **Tipo:** Sí / No. Obligatoria.
- **Validación:** Sí o No.
- **Se muestra:** Hogar con dos o más personas adultas y una sola con ingresos (las demás sin ellos, confirmado).
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se tendrá en cuenta otra fuente.
- **Relevancia:** Capacidad de reacción.

### Q11 — Para entenderlo mejor (P03)

Preguntas de seguimiento del motor de detección. Salvo `upcoming`, que se hace siempre, solo aparecen cuando las respuestas esenciales abren su línea de investigación ([P03-FINANCIAL-DETECTION.md](P03-FINANCIAL-DETECTION.md#preguntas-de-seguimiento)). Los importes desglosan cifras ya declaradas y nunca se suman a ningún total.

#### `home_tenure`

- **Pregunta:** «¿En qué situación está la vivienda habitual?»
- **Tipo:** Elección única. Obligatoria.
- **Opciones:** De alquiler; En propiedad, con hipoteca; En propiedad, sin hipoteca; Cedida o sin coste.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «vivienda» abierta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si el pago de vivienda es alquiler o propiedad.
- **Relevancia:** Distingue alquiler y propiedad.

#### `home_annual`

- **Pregunta:** «De los gastos anuales que has indicado, ¿cuánto es de la vivienda?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «vivienda» abierta. La vivienda no es cedida.
- **Sin dato:** admite «No lo sé», «Prefiero no responder», «No me corresponde». El coste completo de la vivienda queda incompleto.
- **Relevancia:** Coste completo de la vivienda.

#### `home_alternative`

- **Pregunta:** «¿Hay una opción de vivienda más barata que sea realista?»
- **Tipo:** Sí o no. Obligatoria.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «vivienda» abierta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si hay margen para cambiar.
- **Relevancia:** Contexto: no todo coste alto se puede cambiar.

#### `card_advance`

- **Pregunta:** «¿Sacas dinero en efectivo a crédito con esta tarjeta?»
- **Tipo:** Sí o no. Obligatoria.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «tarjeta» abierta. La deuda es una tarjeta de crédito.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si se saca efectivo a crédito.
- **Relevancia:** Disposiciones de efectivo a crédito.

#### `vehicle_need`

- **Pregunta:** «¿Para qué hace falta el vehículo?»
- **Tipo:** Elección única. Obligatoria.
- **Opciones:** Para trabajar, sin otra alternativa; Para cuidar o llevar a otras personas, sin alternativa; Por movilidad o discapacidad; Hay alternativas razonables.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «vehículo» abierta. Hay algún vehículo.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si el vehículo es esencial.
- **Relevancia:** Contexto antes de valorar su coste.

#### `vehicle_loan`

- **Pregunta:** «De las cuotas, ¿cuánto al mes es por vehículos?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «vehículo» abierta. Hay algún vehículo.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El coste del vehículo queda incompleto.
- **Relevancia:** Separa la financiación del coste de uso.

#### `vehicle_running`

- **Pregunta:** «¿Cuánto cuesta usar el vehículo?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «vehículo» abierta. Hay algún vehículo.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El coste del vehículo queda incompleto.
- **Relevancia:** Coste de uso del vehículo.

#### `vehicle_fixed`

- **Pregunta:** «¿Cuánto suman el seguro, los impuestos y el taller?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «vehículo» abierta. Hay algún vehículo.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El coste del vehículo queda incompleto.
- **Relevancia:** Coste fijo del vehículo.

#### `small_count`

- **Pregunta:** «En una semana normal, ¿cuántas compras pequeñas haces?»
- **Tipo:** Número entero. Obligatoria.
- **Validación:** Entero entre 0 y 100.
- **Se muestra:** con la línea de investigación «gastos pequeños» abierta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se revisarán las compras pequeñas.
- **Relevancia:** Gasto pequeño que se repite.

#### `small_each`

- **Pregunta:** «¿Cuánto suele costar cada una?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «gastos pequeños» abierta. Hay compras pequeñas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se puede calcular cuánto suman.
- **Relevancia:** Importe del gasto pequeño.

#### `small_value`

- **Pregunta:** «¿Te merecen la pena esas compras?»
- **Tipo:** Elección única. Obligatoria.
- **Opciones:** Sí; Solo en parte; No.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «gastos pequeños» abierta. Hay compras pequeñas.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si hay margen ahí.
- **Relevancia:** No todo gasto pequeño sobra.

#### `subs_issues`

- **Pregunta:** «¿Se da alguna de estas situaciones con las suscripciones?»
- **Tipo:** Elección múltiple. Obligatoria.
- **Opciones:** Hay servicios repetidos; Alguna casi no se usa; Se paga un plan superior al necesario; Nada de esto.
- **Validación:** Al menos una; «Nada de esto» no se combina.
- **Se muestra:** con la línea de investigación «suscripciones» abierta.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se revisarán las suscripciones.
- **Relevancia:** Suscripciones que sobran.

#### `subs_waste`

- **Pregunta:** «¿Cuánto suman al mes las que sobran o lo que se paga de más?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «suscripciones» abierta. Hay suscripciones repetidas, sin uso o por encima.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se puede calcular cuánto es.
- **Relevancia:** Importe que podría sobrar.

#### `subs_cancel`

- **Pregunta:** «¿Se pueden dar de baja o cambiar?»
- **Tipo:** Elección única. Obligatoria.
- **Opciones:** Sí, sin coste; Más adelante: hay permanencia; No.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «suscripciones» abierta. Hay suscripciones repetidas, sin uso o por encima.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se estimará ningún ahorro.
- **Relevancia:** Solo cuenta como ahorro lo que se puede cambiar.

### Detalle del gasto (P05.2B)

Bloque opcional. Las cantidades son parte de categorías ya declaradas y nunca se suman a los gastos. Si superan su categoría, no se usan.

#### `out_amount`

- **Pregunta:** «Del ocio, ¿cuánto es en bares, restaurantes y salidas?»
- **Tipo:** Importe al mes o a la semana. Opcional.
- **Validación:** Cantidad de 0 o más; no se suma a ningún total.
- **Se muestra:** Hay gasto en ocio. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El ocio se lee en conjunto.
- **Relevancia:** Detalle del ocio.

#### `out_times`

- **Pregunta:** «¿Cuántas salidas son al mes, aproximadamente?»
- **Tipo:** Número. Opcional.
- **Validación:** Número entero de 0 a 100.
- **Se muestra:** Hay gasto en salidas. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se calculará el efecto.
- **Relevancia:** Permite calcular lo que supone una salida menos.

#### `delivery_amount`

- **Pregunta:** «De la alimentación, ¿cuánto es comida a domicilio?»
- **Tipo:** Importe al mes o a la semana. Opcional.
- **Validación:** Cantidad de 0 o más; no se suma a ningún total.
- **Se muestra:** Hay gasto en alimentación. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». La alimentación se lee en conjunto.
- **Relevancia:** Separa la comida básica de la comida a domicilio.

#### `delivery_times`

- **Pregunta:** «¿Cuántos pedidos son al mes, aproximadamente?»
- **Tipo:** Número. Opcional.
- **Validación:** Número entero de 0 a 100.
- **Se muestra:** Hay comida a domicilio. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se calculará el efecto.
- **Relevancia:** Permite calcular lo que supone un pedido menos.

#### `shopping_amount`

- **Pregunta:** «De «otros gastos», ¿cuánto es ropa, accesorios o artículos de lujo?»
- **Tipo:** Importe al mes o al año. Opcional.
- **Validación:** Cantidad de 0 o más; no se suma a ningún total.
- **Se muestra:** Hay otros gastos. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Se leen en conjunto.
- **Relevancia:** Detalle de otros gastos.

#### `tech_amount`

- **Pregunta:** «De «otros gastos», ¿cuánto es electrónica?»
- **Tipo:** Importe al mes o al año. Opcional.
- **Validación:** Cantidad de 0 o más; no se suma a ningún total.
- **Se muestra:** Hay otros gastos. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Se leen en conjunto.
- **Relevancia:** Detalle de otros gastos.

#### `holiday_amount`

- **Pregunta:** «De los gastos anuales, ¿cuánto son vacaciones?»
- **Tipo:** Importe al año o al mes. Opcional.
- **Validación:** Cantidad de 0 o más; no se suma a ningún total.
- **Se muestra:** Hay gastos anuales. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Se leen en conjunto.
- **Relevancia:** Separa las vacaciones de seguros e impuestos.

#### `spend_committed`

- **Pregunta:** «¿Alguno está ya comprometido?»
- **Tipo:** Elección múltiple. Opcional.
- **Opciones:** las partidas detalladas; Ninguno.
- **Se muestra:** Hay compras, electrónica o vacaciones detalladas. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». Se tratará como no comprometido.
- **Relevancia:** Lo comprometido no se puede recortar ahora.

#### `spend_valued`

- **Pregunta:** «¿Cuáles quieres mantener como están?»
- **Tipo:** Elección múltiple. Opcional.
- **Opciones:** las partidas detalladas; Ninguno.
- **Se muestra:** Hay algún gasto detallado. Con el dinero sin alcanzar va en el detalle; si no, entre las opcionales.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se conocerán las preferencias.
- **Relevancia:** No se propone recortar lo asumible que se valora.

#### `upcoming`

- **Pregunta:** «¿Cuánto suman los pagos grandes de los próximos tres meses?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** Siempre, en el detalle (P04.2).
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se sabrá si hay pagos grandes a la vista.
- **Relevancia:** Obligaciones próximas.

#### `season_low`

- **Pregunta:** «¿Hay épocas del año en las que ingresas bastante menos?»
- **Tipo:** Sí o no. Obligatoria.
- **Validación:** Una de las opciones.
- **Se muestra:** con la línea de investigación «temporada» abierta. Con ingresos irregulares, temporales o por cuenta propia.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se tendrá en cuenta la temporada baja.
- **Relevancia:** Estacionalidad que tres meses no recogen.

#### `season_income`

- **Pregunta:** «En esos meses, ¿cuánto ingresas al mes?»
- **Tipo:** Importe (exacto o intervalo). Obligatoria.
- **Validación:** Cifra no negativa con hasta dos decimales, máximo 1.000.000.000 €; en intervalo, máximo ≥ mínimo. 0 es válido.
- **Se muestra:** con la línea de investigación «temporada» abierta. Hay temporada baja.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». No se podrá comparar la temporada baja con los gastos.
- **Relevancia:** Ingreso en temporada baja.

### Q09 — Aclaraciones

#### `deficit_cover`

- **Pregunta:** «Los gastos y cuotas superan a los ingresos. ¿Cómo se cubre la diferencia?»
- **Ayuda:** No es un juicio: sirve para entender la situación.
- **Tipo:** Selección múltiple. Obligatoria.
- **Opciones:** Con ahorros; Con crédito; Con ayuda de otras personas; Quedan pagos pendientes; No se cubre: alguna cifra está mal (excluyente).
- **Validación:** Al menos una opción; las excluyentes no se combinan.
- **Se muestra:** Los gastos y cuotas declarados superan con seguridad a los ingresos.
- **Sin dato:** admite «No lo sé», «Prefiero no responder». El indicador de margen queda como no fiable.
- **Relevancia:** Retiradas de ahorro, endeudamiento e impagos.
