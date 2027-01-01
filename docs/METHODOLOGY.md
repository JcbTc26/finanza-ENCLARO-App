# Metodología

Describe las reglas de recogida de datos y de la futura evaluación. **Hay cuestionario, comprobaciones de coherencia, cálculos, detección, diagnóstico y un plan con opciones educativas; no hay puntuación publicada, clasificación de riesgo global ni recomendaciones de productos o inversiones. El resumen provisional muestra cifras solo cuando están completas.** Detalle en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md), que incluye las decisiones pendientes de aprobación.

## Modos de evaluación

La persona elige el modo antes de empezar. No se preselecciona ninguno.

| Modo                         | Identificador | Perspectivas       | Análisis cruzado                           |
| ---------------------------- | ------------- | ------------------ | ------------------------------------------ |
| Mis finanzas personales      | `personal`    | Individual         | —                                          |
| Las finanzas de mi familia   | `household`   | Hogar              | —                                          |
| Mi economía y la de mi hogar | `combined`    | Individual y hogar | Comparación, dependencias y desequilibrios |

Las definiciones canónicas están en `src/lib/assessment.ts`, sin dependencia de React ni del navegador.

## Reglas

1. **Solo lo necesario:** cada modo pide únicamente la información de sus perspectivas.
2. **Modo combinado:** cada dato se recoge una sola vez. La perspectiva individual usa los datos propios y la parte declarada de lo común; la del hogar, los de todas las personas.
3. **Ingresos:** no se presupone que todas las personas del hogar los tengan.
4. **Reparto:** un gasto, deuda o bien compartido no se divide a partes iguales por defecto. El reparto es un dato más y puede ser desconocido.

## Información parcial

Cada dato tendrá uno de estos estados:

| Estado           | Significado                            |
| ---------------- | -------------------------------------- |
| `known`          | Se conoce; es el único que lleva valor |
| `unknown`        | No lo sabe                             |
| `declined`       | Prefiere no darlo                      |
| `not_applicable` | No le corresponde                      |

- Un dato ausente **nunca es cero** ni se rellena con estimaciones.
- La completitud y la confianza se registran **aparte** de la salud financiera: tener pocos datos no es tener una mala situación.
- Implementado: el recuento por estado, los datos críticos que faltan y los totales como intervalos. Pendiente: definir cómo se determina la confianza y cuándo faltan demasiados datos para dar un resultado.

## Cálculos (P02)

`calculateAssessment(modo, respuestas)` devuelve una vista individual, una del hogar, o ambas. Es determinista y no depende de la interfaz.

### Resultado de cada cálculo

| Estado        | Qué contiene                                                                |
| ------------- | --------------------------------------------------------------------------- |
| `complete`    | `value`: intervalo mínimo–máximo (iguales si la cifra es exacta)            |
| `partial`     | `knownSubtotal`: suma de lo conocido. **No es un total** y no tiene `value` |
| `unavailable` | `reason`: por qué no se puede calcular                                      |

Todos llevan `coverage` (datos conocidos de los necesarios), `missing` (identificadores de lo que falta) y `assumptions` (supuestos aplicados). Restas y proporciones solo se calculan con datos completos.

### Dinero y redondeo

- Todo en **céntimos enteros**. Los importes periódicos se agregan en céntimos **anuales** (×52, ×26, ×12, ×14, ×4, ×2, ×1 o el número de pagas indicado), sin decimales.
- Se divide entre 12 **una sola vez**, al final, redondeando la mitad hacia arriba en valor absoluto. Por eso un total puede diferir en un céntimo de la suma de sus partes ya redondeadas.
- Porcentajes en puntos básicos (20 % = 2000). Las partes que suman 100 % suman el total exacto: 1,01 € al 50/50 es 0,51 y 0,50.
- Se conservan el texto, la periodicidad y el periodo originales.

### Fórmulas

| Resultado                    | Fórmula                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| Ingreso                      | Ingreso principal + otros ingresos; en el hogar, de todas las personas y dependientes |
| Gasto del hogar              | Gasto común + anuales + gasto personal de cada persona                                |
| Gasto individual (combinado) | Gasto personal propio + aportación a lo común                                         |
| Cuotas                       | Lo que **paga** la persona o el hogar, no lo que debe                                 |
| Flujo de caja                | [ingreso mín − (gasto máx + cuota máx), ingreso máx − (gasto mín + cuota mín)]        |
| Cuotas sobre ingresos        | [cuota mín / ingreso máx, cuota máx / ingreso mín]; requiere ingreso mínimo > 0       |
| Concentración                | Mayor parte de una persona en el ingreso del hogar                                    |
| Dinero disponible            | Efectivo y cuentas − no disponible                                                    |
| Cobertura                    | Disponible / gasto imprescindible mensual, con y sin cuotas                           |
| Activos                      | Efectivo y cuentas + parte atribuida de cada bien                                     |
| Pasivos                      | Parte atribuida de cada saldo + otras obligaciones                                    |
| Patrimonio neto              | Activos − pasivos                                                                     |

El principal de una hipoteca cuenta una vez, como saldo. La cuota no se resta del patrimonio. La aportación a lo común es una transferencia interna y no se suma en el hogar.

### Titularidad, responsabilidad y pago

| Concepto                           | Pregunta                                | Efecto                                                                          |
| ---------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------- |
| Titularidad legal de un bien       | `asset_owner`                           | Si es de una persona, cuenta entero para ella                                   |
| Responsabilidad legal de una deuda | `debt_owner`, `debt_liable`             | `debtExposure`: una persona responde del saldo **completo** aunque sea conjunto |
| Parte económica                    | `*_part_*`                              | Activos, pasivos y patrimonio neto de cada persona                              |
| Pago real                          | `debt_payer`, `debt_share`, `debt_pays` | Cuota y flujo de caja                                                           |
| Acceso al dinero                   | `cash_own`, `cash_joint`, `restricted*` | El dinero conjunto y el no disponible van aparte                                |

- Nada desconocido se reparte: queda en `unattributed`. Nunca se supone un 50 %.
- En el hogar, lo compartido entre sus miembros cuenta entero una vez. Lo compartido con alguien de fuera solo cuenta por las partes declaradas.
- Convivir no implica compartir dinero.
- Ser titular de un bien no implica poder disponer de su valor: la liquidez se calcula solo con efectivo y cuentas.

**Supuestos aplicados** (figuran en `assumptions`): cuando no puede haber otra persona implicada, el bien o la deuda se atribuye a quien responde; un importe opcional dejado en blanco significa que no existe; los gastos anuales no se clasifican como imprescindibles ni prescindibles.

### Cuotas y gastos

Las preguntas de gasto piden no incluir cuotas de deudas ni compras a plazos: se preguntan aparte y se restan una vez. El motor no puede detectar una cuota escrita también como gasto.

**Tarjetas (P06.2A):** la cuota de una tarjeta que se paga entera cada mes no se suma: liquida compras que ya están en los gastos. Se sigue contando si se paga en parte o al mínimo, si no se ha dicho cómo se paga o si tiene atrasos; los préstamos y compras a plazos se cuentan siempre. El saldo sigue en las deudas. Por eso `card_payment` se pregunta en la fase esencial. Quien no describa el pago puede ver las compras contadas dos veces.

### Dinero no disponible

Si supera el dinero declarado, el disponible y la cobertura quedan como no calculables, con su motivo. Nunca se presentan como 0.

### Ingresos irregulares

El flujo de caja usa el intervalo entre el menor y el mayor de los tres últimos meses. Aparte se informa la media de tres meses, la de doce (si se da), el importe esperado y el actual (solo si es regular). **El ingreso sostenible no se calcula:** no hay criterio aprobado. Tres meses no recogen estacionalidad.

### Ejemplo verificado

Dos personas. A cobra 2.000 € al mes; B, 14 pagas de 1.400 €. Gastos comunes 1.600 € al mes (incluidos 1.200 € anuales); personales 300 € (A) y 200 € (B); A aporta 900 € a lo común. Hipoteca conjunta de 100.000 €, cuota 500 € (A paga 400), 40 % de A. Tarjeta de B de 500 €, cuota 50 €, que paga A. Dinero 10.000 € (3.000 solo de A; 1.000 no disponibles, 500 de A). Vivienda de 200.000 € (40 % de A), vehículo de A de 10.000 €. Otras deudas 300 € (100 de A).

| Resultado                        | Persona A  | Hogar      |
| -------------------------------- | ---------- | ---------- |
| Ingreso mensual                  | 2.000,00 € | 3.633,33 € |
| Gasto mensual                    | 1.200,00 € | 2.100,00 € |
| Cuotas pagadas                   | 450,00 €   | 550,00 €   |
| Flujo de caja                    | 350,00 €   | 983,33 €   |
| Cuotas sobre ingresos            | 22,50 %    | 15,14 %    |
| Responsabilidad legal por deudas | 100.000 €  | 100.500 €  |
| Saldo atribuido                  | 40.000 €   | 100.500 €  |
| Activos                          | 93.000 €   | 220.000 €  |
| Pasivos                          | 40.100 €   | 100.800 €  |
| Patrimonio neto                  | 52.900 €   | 119.200 €  |
| Dinero disponible                | 2.500 €    | 9.000 €    |

El hogar cubre 5,81 meses de gasto imprescindible (1.550 €) y 4,29 con cuotas. Comprobado en `src/lib/questionnaire/calculations.test.ts`.

### Qué se pregunta y cuándo (UX-03)

La selección de preguntas no cambia ninguna fórmula. Lo que alimenta las cifras se pregunta primero; el resto se pide por un hecho declarado o queda como opcional. Pendiente de decisión:

- Qué significa «poco ahorro»: solo se señala el ahorro 0.
- Si las preguntas que hoy quedan opcionales harán falta siempre.

### Detección de problemas (P03)

Separa problema, señal de alerta, falta de información y contexto, con gravedad y confianza independientes. Solo confirma un problema con aritmética sobre lo declarado; los porcentajes (40 % de cuotas, 30 % de vivienda, 3 meses de colchón) son orientativos, con fuente, y no pasan de aviso. Reglas, fórmulas, fuentes y límites en [P03-FINANCIAL-DETECTION.md](P03-FINANCIAL-DETECTION.md).

### Diagnóstico (P04.2, implementado sin interfaz)

`src/lib/diagnosis` agrupa los hallazgos de P03 y los cálculos de P02 en diez dimensiones, causas y prioridades. Aprobado con condiciones: estados sin nota ni promedio; lo desconocido no es cero ni salud; severidad, confianza, urgencia e impacto separados; nada contado dos veces; nada sensible en vistas compartidas; sin clasificar deuda cara; sin puntuación ni consejo legal, fiscal o de inversión. Metodología en [P04-DIAGNOSTIC-METHODOLOGY.md](P04-DIAGNOSTIC-METHODOLOGY.md) y contrato en [P04.2-IMPLEMENTATION-SPEC.md](P04.2-IMPLEMENTATION-SPEC.md).

### Limitaciones

- Concentración por persona, no por fuente: no se piden importes por fuente.
- El gasto imprescindible individual no se calcula en combinado: no se sabe qué parte de la aportación lo es.
- Los depósitos a plazo se informan aparte y no cuentan como disponibles.
- Los valores de bienes son los declarados; no se descuentan impuestos ni costes de venta.
- Las fechas de cambio de ingresos no se proyectan.

### Análisis del gasto según el contexto (P05.2A)

`src/lib/detection/spending.ts` clasifica cada gasto ya declarado. No cambia ningún cálculo de P02, no añade preguntas y no usa porcentajes ni umbrales de asequibilidad.

| Clase                         | Qué entra                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| Esencial                      | Vivienda, salud, educación, cuidados                                                  |
| Comprometido por contrato     | Cuotas de deudas; suscripciones con permanencia                                       |
| Necesario, con posible margen | Suministros, alimentación, transporte; vivienda si se indica una opción más barata    |
| Discrecional                  | Ocio, suscripciones, gasto personal no esencial, compras pequeñas                     |
| Difícil de sostener hoy       | Lo discrecional, cuando la situación es incompatible y no se ha marcado como esencial |
| Sin uso o repetido            | Suscripciones que la persona señala                                                   |
| Depende del caso              | Otros gastos y gastos anuales (mezclan cosas distintas)                               |

**Situación**, por perspectiva:

- **Incompatible:** esenciales sin cubrir, déficit, pagos atrasados, o pagos de los próximos tres meses mayores que el dinero disponible más tres meses de margen.
- **Frágil:** posible déficit algunos meses, poco colchón, sin capacidad de ahorro o ingresos irregulares.
- **Sin presión:** nada de lo anterior. No se señala ningún gasto, sea cual sea el importe.

**Margen de reducción:** confirmado por la persona (suscripción que sobra y se puede dar de baja; compras pequeñas que no merecen la pena), posible, marcado como esencial (depende del caso), sin datos, o no se propone recortar.

Reglas de prudencia:

- Alimentación, suministros, transporte, salud, educación, cuidados y vivienda no entran en la reducción propuesta aunque no se hayan marcado como esenciales.
- Las partidas incluidas en otras (suscripciones que sobran, compras pequeñas) se muestran y no se suman.
- Ningún porcentaje de ahorro se presenta como alcanzable: la persona escribe cuánto reduciría y el motor calcula el efecto mensual y anual.
- En la vista del hogar del modo combinado no se leen compras personales.

Con situación incompatible se emite `spending.affordability` como aviso; con situación frágil, como contexto. El diagnóstico lo cuelga del déficit cuando existe, sin abrir un segundo problema, y el plan usa la suma discrecional como máximo de la estrategia G3.

### Optimización del gasto (P05.2B)

**Preguntas:** bloque opcional de hasta nueve, en tres pantallas: salidas y comida a domicilio (importe y veces al mes); ropa y lujo, electrónica y vacaciones; compromisos y preferencias. Cada cantidad es parte de una categoría ya declarada (ocio, alimentación, otros o anuales) y solo se pregunta si esa categoría es mayor que cero. Con la línea de investigación de gasto abierta van en el detalle; si no, entre las opcionales. Nadie está obligado a desglosar.

**Lectura de cada parte:**

| Situación                  | Clase                                   |
| -------------------------- | --------------------------------------- |
| Sin presión                | Discrecional y asumible                 |
| Frágil                     | Discrecional                            |
| Incompatible               | Difícil de sostener hoy                 |
| Comprometida (lo indica)   | Comprometido por contrato, sin recorte  |
| Mayor que su categoría     | Faltan datos para clasificarlo; no suma |
| Repetida, sin uso o de más | Posible ineficiencia                    |

**Sin doble cuenta:** una parte dentro del ocio no se suma; una parte dentro de alimentación, otros o anuales (categorías que no se consideran discrecionales) sí entra en el máximo ajustable. Las partes que comparten categoría no pueden superarla juntas. En las simulaciones no se puede recortar a la vez una categoría y su detalle. Las compras pequeñas pueden solaparse con salidas y comida a domicilio y no se suman a ellas.

**Impacto:** solo aritmética sobre lo declarado. «Una vez menos al mes» es el importe mínimo dividido entre las veces indicadas. No hay porcentajes de ahorro supuestos. Todo es hipótesis, no ahorro conseguido.

**Con margen positivo:** se emite `spending.optimisation` como contexto (sin gravedad ni problema) y el plan ofrece la estrategia opcional G4 en consolidación. Lo que se quiere mantener no se propone recortar.

**Vehículo:** se muestra su coste como parte de otras categorías; no se suma ni se propone suprimirlo si es necesario.

**Sigue sin recogerse:** alcohol (no se infiere ningún hábito), permanencias de otros contratos y el uso de servicios distintos de las suscripciones.

## Correcciones de interpretación (QA-05)

Sin umbrales nuevos ni cambios en las fórmulas de P02.

- **Importes con nombre.** Cada «coste» de un problema dice de qué es. El gasto no imprescindible enumera sus categorías y nunca se presenta como coste de las suscripciones.
- **Meses bajos.** `income.low_period` avisa también cuando el mes normal cubre todos los gastos y cuotas declarados, el mes bajo cubre lo esencial pero no el total. Cualquier falta cuenta. No se supone duración ni importe.
- **Orden.** Con una falta conocida en meses bajos, la estrategia I1 pasa a «Estabilidad» y a la categoría de déficit, por delante de los ajustes pequeños. Cambia el orden de P05.1 y necesita revisión experta.
- **Ahorro simulado.** Lo apartado no es gasto: se muestra margen libre, apartado al mes y acumulado en 12 meses.
- **Colchón y pago próximo.** Objetivo, dinero disponible, falta, pago y suma van por separado. La suma solo vale si el pago es adicional al objetivo.
- **Sin «no hay señales»** cuando hay un mes bajo con falta o sin importe conocido.

## Puntuación (P06, sin aprobar)

La metodología experimental, sus decisiones pendientes y su sensibilidad están en [P06](P06-FINANCIAL-SCORING-METHODOLOGY.md) (`p06-experimental-0.3`). No forma parte de los resultados que ve el público.
