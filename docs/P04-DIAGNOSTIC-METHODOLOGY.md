# P04.1 — Metodología de diagnóstico financiero

**Estado: metodología aprobada con condiciones (D1–D11, 29 de diciembre de 2026). La capa está implementada según P04.2, sin interfaz.** Las condiciones y su desarrollo están en [P04.2](P04.2-IMPLEMENTATION-SPEC.md), que prevalece si difiere de este documento. No cambia P02, P03, el cuestionario ni la aplicación, no fija umbrales nuevos, no define puntuación y no contiene recomendaciones.

Fecha de redacción y consulta de fuentes: 29 de diciembre de 2026.

Procedencia de cada regla:

| Marca         | Significado                                                       |
| ------------- | ----------------------------------------------------------------- |
| **[P02/P03]** | Ya implementado y aprobado. Se reutiliza tal cual.                |
| **[Fuente]**  | Se apoya en una fuente externa del apartado 9, con sus límites.   |
| **[ENCLARO]** | Regla analítica propia propuesta aquí. No es un estándar oficial. |
| **[Aprobar]** | Decisión ya aprobada; ver el apartado 11.                         |

## 1. Modelo de diagnóstico

### 1.1. Qué añade sobre P02 y P03

P02 calcula cifras. P03 detecta hallazgos sueltos. El diagnóstico **no vuelve a calcular ni a detectar**: agrupa los hallazgos en dimensiones y problemas, separa síntomas de causas, ordena por dónde empezar y dice qué no se puede concluir.

```
respuestas → P02 calculate() → P03 detect() → diagnóstico (P04) → estrategia (fase posterior)
```

### 1.2. Principios [ENCLARO]

1. La ausencia de hallazgos no es salud. «Sin señales» exige que los datos mínimos de esa dimensión estén completos.
2. Desconocido nunca es cero; los repartos nunca se suponen.
3. Cada conclusión debe poder rastrearse hasta hallazgos, cifras y respuestas concretas.
4. Un intervalo que cruza el cero da «podría», no «sí» ni «no».
5. Una circunstancia estructural se comprueba antes de hablar de conducta.
6. Cada problema se cuenta una vez, aunque lo señalen varias reglas.
7. No hay veredicto global ni nota.

### 1.3. Contrato de entrada [P02/P03]

- **P02** (`calculate`): `individual` y `household` con `income`, `expenses`, `essentialExpenses`, `nonEssentialExpenses`, `irregularExpenses`, `debtService`, `cashFlow`, `debtServiceRatio`, `debtExposure`, `debtBalance`, `availableCash`, `restrictedCash`, `jointCash`, `termDeposits`, `essentialCoverage`, `essentialAndDebtCoverage`, `assets`, `liabilities`, `netWorth`; el hogar añade `incomeConcentration`. Además `incomes`, `items` y `dependants`. Cada resultado es `complete`, `partial` o `unavailable`.
- **P03** (`detect`): lista de `Finding` con `rule`, `perspective`, `member`, `status` (`problem`, `warning`, `insufficient`, `context`), `severity` (`critical`, `high`, `moderate`), `confidence` (`high`, `medium`, `low`), `evidence`, `missing`, `context`, `changes`, `impact` y `sources`.

El ingreso sostenible no existe en P02 (siempre `unavailable`). El diagnóstico no puede usarlo.

### 1.4. Estado de cada dimensión [ENCLARO, Aprobar D1]

| Estado                  | Condición                                                 |
| ----------------------- | --------------------------------------------------------- |
| **Necesita atención**   | Al menos un hallazgo `problem` de la dimensión.           |
| **A vigilar**           | Ningún `problem` y al menos un `warning`.                 |
| **Sin señales**         | Ningún `problem` ni `warning`, y datos mínimos completos. |
| **No se puede valorar** | Ningún `problem` ni `warning`, y falta algún dato mínimo. |

Los dos primeros estados pueden llevar la marca «incompleto» si además faltan datos mínimos. «Sin señales» se redacta siempre como «no vemos señales en lo que has contado», nunca como «está bien». Estos estados describen una dimensión; no se suman ni se promedian.

Las preguntas de seguimiento (vivienda, vehículo, tarjeta, gasto pequeño, suscripciones) son de la segunda etapa y solo aparecen si P03 abre esa línea de investigación. Si no se preguntó, el dato no puede exigirse ni darse por bueno: las dimensiones 2.4 y 2.8 quedan «no se puede valorar», no «sin señales».

## 2. Dimensiones y reglas de interpretación

Severidad y confianza son siempre las de P03; el diagnóstico no las sube ni las baja. La severidad de una dimensión es la mayor de sus hallazgos y su confianza es la del hallazgo que marca esa severidad.

### 2.1. Ingresos: suficiencia y estabilidad

- **P02:** `income`, `incomes` (actual, media de 3 y 12 meses, esperado), `incomeConcentration`, `cashFlow`.
- **P03:** `income.low_period`, `income.expected_drop`, `income.insecure`, `income.single_payer`, `income.season_unknown`, `household.single_income_dependency`. La insuficiencia se lee de `budget.essentials_uncovered`.
- **Datos mínimos:** ingreso actual completo de cada persona del alcance, regularidad y previsión de cambios.
- **Interpretación:** separar _suficiencia_ (ingresos frente a lo imprescindible y las cuotas) de _estabilidad_ (variación, temporada, caída prevista, pagador único). Un ingreso estable puede ser insuficiente y uno suficiente puede ser frágil.
- **Severidad:** la de P03. `insecure` y `single_payer` son contexto: no cambian el estado.
- **Confianza:** baja con los meses bajos sin dato o con contradicciones; media con intervalos o cifras irregulares.
- **Limitaciones:** tres meses no representan un año; no hay ingreso sostenible; no se valora la empleabilidad.
- **Consecuencias posibles:** impagos en meses bajos, uso de crédito, consumo del colchón.
- **Impide concluir:** ingresos irregulares sin meses, temporada baja desconocida, algún adulto sin ingreso facilitado (para el hogar).

### 2.2. Gastos imprescindibles y discrecionales

- **P02:** `expenses`, `essentialExpenses`, `nonEssentialExpenses`, `irregularExpenses`.
- **P03:** `budget.no_saving`; `budget.essentials_uncovered` como consecuencia.
- **Datos mínimos:** gastos por categoría completos y la parte imprescindible declarada.
- **Interpretación:** «imprescindible» es lo que la persona ha marcado. Se muestra la composición; **no hay proporción recomendada** entre imprescindible y discrecional.
- **Severidad y confianza:** las de P03.
- **Limitaciones:** los gastos anuales e irregulares no se clasifican; en modo combinado o con varios adultos no se calcula lo imprescindible individual (`contribution_not_classified`).
- **Consecuencias posibles:** ausencia de margen, imprevistos pagados con deuda.
- **Impide concluir:** gastos parciales (solo vale como mínimo: puede afirmar que no llega, nunca que llega).

### 2.3. Vivienda

- **P02:** `essentialExpenses`, `debtService`, `cashFlow`; el coste de vivienda sale de `exp_housing` y de las cuotas de hipoteca.
- **P03:** `housing.compromises_essentials`, `housing.high_effort`.
- **Datos mínimos:** alquiler o cuota e ingresos completos; el régimen de vivienda, cuando se haya preguntado.
- **Interpretación:** manda el efecto real (¿se cubre lo demás con y sin vivienda?) sobre la proporción. El 30 % es una señal orientativa [Fuente], no un límite de lo asequible.
- **Severidad:** crítica si la vivienda es lo que impide cubrir lo imprescindible; el aviso por esfuerzo alto no la agrava.
- **Confianza:** la de P03; baja si no se conoce el régimen.
- **Limitaciones:** P03 compara la cuota o el alquiler con ingresos netos; no incluye suministros ni gastos anuales de la vivienda, y no conoce el mercado local ni el coste de mudarse.
- **Consecuencias posibles:** atrasos de vivienda, pérdida del hogar, menor consumo básico.
- **Impide concluir:** ingresos incompletos o coste compartido sin saber quién lo paga.

### 2.4. Vehículo

- **P02:** `debtService`, `cashFlow` (el coste anual del vehículo no es un campo de P02; lo forma P03).
- **P03:** `vehicle.compromises_budget`, `vehicle.necessary_cost`, `vehicle.insufficient`.
- **Datos mínimos:** cuota, gasto de uso, costes fijos y si es necesario para trabajar, cuidar o acceder a servicios.
- **Interpretación:** un coste alto y necesario es una restricción, no un fallo. Solo es candidato a revisión el declarado prescindible cuando falta margen o ahorro.
- **Limitaciones:** no se conocen alternativas de transporte, valor de venta frente a deuda pendiente ni penalizaciones.
- **Consecuencias posibles:** falta de margen; si se elimina un vehículo necesario, pérdida de ingresos.
- **Impide concluir:** necesidad no declarada o costes incompletos.

### 2.5. Deuda y dependencia del crédito

- **P02:** `debtService`, `debtServiceRatio`, `debtBalance`, `debtExposure`, `liabilities`.
- **P03:** `debt.arrears`, `debt.credit_for_essentials`, `debt.revolving`, `debt.cash_advance`, `debt.high_burden`, `debt.insufficient`.
- **Datos mínimos:** qué deudas hay, saldo, cuota y atrasos de cada una.
- **Interpretación:** tres cosas distintas: _impago_ (ya ocurrió), _dependencia_ (crédito para vivir) y _carga_ (peso de las cuotas). Una carga alta sin las otras dos es un aviso, no una crisis.
- **Severidad y confianza:** las de P03.
- **Limitaciones:** el TAE se muestra pero no ordena las deudas ni define «deuda cara» (**[Aprobar D7]**); el 40 % de la fuente es sobre renta bruta.
- **Consecuencias posibles:** comisiones, intereses, reclamación, ejecución, dificultad para acceder a crédito.
- **Impide concluir:** atrasos desconocidos o deudas sin cuota.
- **Hueco detectado:** P03 no lee `other_liabilities` (impuestos o recibos atrasados). Hasta resolverlo (**D2**), esta dimensión no puede quedar «sin señales» si ese importe es mayor que cero o desconocido.

### 2.6. Liquidez y resistencia a imprevistos

- **P02:** `availableCash`, `restrictedCash`, `jointCash`, `termDeposits`, `essentialCoverage`, `essentialAndDebtCoverage`.
- **P03:** `liquidity.cannot_cover_shortfall`, `liquidity.low_buffer`, `liquidity.insufficient`.
- **Datos mínimos:** dinero disponible, parte no disponible, gasto imprescindible y cuotas.
- **Interpretación:** el patrimonio no sustituye a la liquidez. El colchón se lee en meses cubiertos, junto a la estabilidad de ingresos y los pagos próximos. La referencia de tres a seis meses es educativa [Fuente].
- **Severidad y confianza:** las de P03.
- **Limitaciones:** solo se evalúa la perspectiva principal (en hogar, no la liquidez de cada persona). `reserve`, `unexpected_cover`, `loss_months`, `drop30` y `support` se recogen pero no entran en ninguna regla (algunas solo en coherencia). Son autoinforme y podrían usarse como contraste (**D3**).
- **Consecuencias posibles:** pedir prestado ante cualquier imprevisto.
- **Impide concluir:** dinero disponible desconocido o gasto imprescindible incompleto.

### 2.7. Vulnerabilidades del hogar

- **P02:** vistas individual y del hogar, `incomeConcentration`, `debtExposure`, `dependants`.
- **P03:** `household.individual_vulnerability`, `household.member_shortfall`, `household.single_income_dependency`, `household.unequal_contribution`.
- **Datos mínimos:** ingresos y gastos propios por persona y aportaciones declaradas.
- **Interpretación y tratamiento:** apartado 5.
- **Limitaciones:** en modo combinado solo se conoce la aportación de quien responde.
- **Impide concluir:** reparto de ingresos, gastos o deudas sin declarar.

### 2.8. Gasto recurrente y fugas

- **P02:** `expenses`, `nonEssentialExpenses`.
- **P03:** `spending.small_recurring`, `subscriptions.unused_or_duplicate`, `spending.insufficient`, `subscriptions.insufficient`.
- **Datos mínimos:** importes, frecuencia y valor o intención que declara la persona.
- **Interpretación:** solo es «posible ahorro» lo que P03 marca como tal (`impact.kind = 'possible_saving'`). Un gasto que la persona valora no es una fuga. Se compara con el descuadre: si el ahorro posible no lo cubre, hay que decirlo.
- **Severidad:** nunca encabeza el diagnóstico si hay un problema de una dimensión de protección (apartado 4).
- **Limitaciones:** estimaciones de memoria; puede haber permanencias; no se ven extractos.
- **Impide concluir:** frecuencia o importe desconocidos.

### 2.9. Obligaciones y riesgos próximos

- **P02:** `irregularExpenses`, `debtService`.
- **P03:** `income.expected_drop`, `income.low_period`; `upcoming` aparece como contexto de liquidez.
- **Datos mínimos:** pagos grandes en tres meses, cambios previstos y temporada baja.
- **Interpretación:** ordenar por fecha conocida. Un pago próximo mayor que el dinero disponible es un hecho relevante, pero P03 no tiene regla para ello (**D4**).
- **Limitaciones:** `surprises` (imprevistos del año anterior) no se usa; no hay calendario de vencimientos; no se conocen fechas de fin de deudas ni cambios de tipo.
- **Impide concluir:** pagos próximos o fecha del cambio desconocidos.

### 2.10. Sostenibilidad global

- **P02:** `cashFlow`, `availableCash`, `netWorth`.
- **P03:** ninguno propio; se deriva de 2.1 a 2.9.
- **Interpretación:** no es una nota. Es una frase que responde en este orden: ¿se cubre lo imprescindible?, ¿sale más de lo que entra?, ¿cuánto aguanta?, ¿qué puede cambiar pronto?, ¿qué no sabemos?
- **Confianza:** la menor de las respuestas en que se basa.
- **Impide concluir:** margen mensual no calculable, o contradicciones sin resolver que lo afecten.

### 2.11. Matriz de interpretación [ENCLARO]

Combina hallazgos ya existentes; no añade umbrales.

| Margen mensual | Dinero disponible frente al descuadre | Atrasos | Lectura                                                                   |
| -------------- | ------------------------------------- | ------- | ------------------------------------------------------------------------- |
| Negativo       | No lo cubre                           | Sí o no | Protección inmediata: algún pago de este mes está en riesgo.              |
| Negativo       | Lo cubre                              | No      | Se está consumiendo ahorro: no es sostenible aunque hoy se pague todo.    |
| Negativo       | Lo cubre                              | Sí      | Atraso con dinero disponible: confirmar causa y fechas antes de concluir. |
| Cruza el cero  | Cualquiera                            | No      | Algunos meses podría faltar: depende de cifras o de la temporada.         |
| No negativo    | —                                     | Sí      | Atraso pendiente de una etapa anterior o datos incompletos: confirmar.    |
| No negativo    | Colchón corto                         | No      | Se llega, pero un imprevisto lo cambia.                                   |
| No negativo    | Sin aviso de colchón                  | No      | Sin señales de presión en lo declarado; revisar cambios previstos.        |
| Desconocido    | Cualquiera                            | Sí      | El atraso se afirma; la sostenibilidad no se puede valorar.               |
| Desconocido    | Cualquiera                            | No      | No se puede valorar.                                                      |

## 3. Causas

### 3.1. Capas

| Capa                  | Definición                                    | Ejemplos                                             | Qué exige para afirmarse                        |
| --------------------- | --------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| Síntoma               | Lo que se observa                             | margen negativo, atrasos, crédito para lo básico     | un hallazgo de P03                              |
| Causa estructural     | Compromiso que persiste sin decisiones nuevas | ingreso insuficiente, vivienda, cuotas               | cifra que por sí sola explica una parte         |
| Factor contribuyente  | Agrava, pero no basta                         | suscripciones, gasto pequeño, intereses              | importe declarado                               |
| Circunstancia externa | No depende de la voluntad inmediata           | caída de ingresos, temporada, dependientes, cuidados | respuesta explícita                             |
| Conducta declarada    | Hábito que la persona describe                | compras impulsivas, sin presupuesto                  | respuesta explícita **y** margen que lo permita |
| Información ausente   | Lo que falta para decidir                     | gasto parcial, atrasos sin responder                 | `missing` de P03                                |

### 3.2. Reglas de atribución [ENCLARO, Aprobar D5]

1. **Prueba estructural primero.** Si `budget.essentials_uncovered` está presente, ni el gasto discrecional ni la conducta pueden presentarse como causa principal.
2. **Prueba de explicación.** Para un descuadre D, un componente «puede explicarlo por sí solo» si su importe es al menos D; si es menor, «contribuye». Es aritmética, no un umbral, y **no implica que eliminarlo sea posible o conveniente**.
3. **Varias causas.** Si varios componentes superan D, o ninguno, se enumeran sin elegir una.
4. **Conducta.** Solo como factor, nunca como causa única, y redactada como «indicas que…». Sin respuesta, no se infiere de las cifras.
5. **Dirección causal.** Entre deuda y falta de dinero puede ir en ambos sentidos [Fuente: estudio UE]: se describe la relación, no se afirma el origen.
6. **Privacidad.** `hidden`, `overspend` y `avoidance` no se muestran en una vista que pueda leer otra persona del hogar. La aplicación se usa en un solo dispositivo, así que el aviso debe estar antes de mostrarlas (**D6**).

### 3.3. Del síntoma a las causas candidatas

| Síntoma                | Causas candidatas y evidencia                                                                                                                                                                | Qué las descarta o limita                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Margen negativo        | ingresos (`income`), vivienda (`housing.*`), vehículo (`vehicle.*`), cuotas (`debtService`), discrecional (`nonEssentialExpenses`), ingresos irregulares (`income.low_period`), dependientes | gastos puntuales tomados como mensuales; tarjeta contada dos veces |
| Atrasos                | falta de margen, caída de ingresos, calendario de cobros, gasto imprevisto                                                                                                                   | ya regularizados                                                   |
| Crédito para lo básico | motivo declarado en `credit_cause`: ingresos, irregularidad, imprevistos, fechas, gasto                                                                                                      | uso puntual y devuelto                                             |
| Colchón corto          | margen nulo, imprevistos recientes, inicio reciente de ingresos                                                                                                                              | ahorro accesible no declarado                                      |
| Sin ahorro con margen  | gastos no contados, pagos anuales, hábitos declarados                                                                                                                                        | ahorro fuera de lo preguntado                                      |

## 4. Priorización

### 4.1. Cuatro ejes separados

| Eje               | Origen    | Valores                                                                                                                                       |
| ----------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Severidad         | [P02/P03] | crítica, alta, moderada                                                                                                                       |
| Confianza         | [P02/P03] | alta, media, baja                                                                                                                             |
| Urgencia          | [ENCLARO] | **inmediata** (atrasos o pago de este mes en riesgo), **próxima** (fecha conocida o tres meses), **continua** (sin fecha), **sin determinar** |
| Impacto económico | [P02/P03] | descuadre mensual o `impact` (`cost` o `possible_saving`), mensual y anual                                                                    |

No se combinan en una puntuación. Un impacto desconocido no es cero y no rebaja la prioridad. `cost` y `possible_saving` no se suman entre sí.

### 4.2. Orden propuesto [Aprobar D8]

Se ordena por nivel; dentro del nivel, por urgencia, severidad y confianza, y por último el orden fijo que ya usa P03.

1. Necesidades básicas y pagos atrasados.
2. Flujo mensual negativo.
3. Liquidez insuficiente.
4. Deuda que se encarece (revolving, efectivo a crédito, crédito para lo básico) y carga alta.
5. Inestabilidad de ingresos y dependencia del hogar.
6. Eficiencias (suscripciones, gasto pequeño, falta de ahorro con margen).

Un problema de confianza baja no desaparece: se presenta como «confirma primero» en su nivel. Hoy P03 ordena por estado y severidad y degrada a `warning` un problema de confianza baja; el orden por niveles sería una capa nueva, sin cambiar P03.

### 4.3. Consolidación sin contar dos veces [ENCLARO]

Un **problema** reúne un hallazgo ancla y hallazgos asociados con un papel: _causa_, _mecanismo para cubrirlo_, _consecuencia_ o _oportunidad_.

| Problema               | Ancla (la primera presente)                                                       | Asociados                                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Falta de dinero        | `budget.essentials_uncovered`, `budget.deficit`, `budget.possible_deficit`        | causas: `housing.*`, `vehicle.compromises_budget`, `debt.high_burden`; consecuencias y mecanismos: `liquidity.cannot_cover_shortfall`, `debt.credit_for_essentials`, `debt.cash_advance` |
| Deuda                  | `debt.arrears`, `debt.revolving`                                                  | `debt.high_burden` si no es causa del anterior                                                                                                                                           |
| Colchón                | `liquidity.low_buffer`                                                            | cambios previstos y pagos próximos                                                                                                                                                       |
| Fragilidad de ingresos | `income.low_period`, `income.expected_drop`, `household.single_income_dependency` | `income.insecure`, `income.single_payer`                                                                                                                                                 |
| Persona vulnerable     | `household.individual_vulnerability`, `household.member_shortfall`                | `household.unequal_contribution`                                                                                                                                                         |
| Margen mejorable       | `budget.no_saving`                                                                | `spending.small_recurring`, `subscriptions.unused_or_duplicate`                                                                                                                          |

Reglas:

- Un hallazgo aparece en un solo problema; si puede ir en dos, va al de nivel más alto.
- El descuadre se cuantifica **una vez**, con la cifra del ancla. Los importes de las causas lo explican; no se le suman.
- Los ahorros posibles solo se suman entre gastos distintos. Si un gasto puede estar en dos (una suscripción contada como gasto pequeño), se muestran por separado sin total.
- La misma regla en perspectiva individual y del hogar es un problema con dos vistas, salvo que afecte a personas distintas.
- Sin ancla, los asociados forman su propio problema: unas cuotas altas sin descuadre siguen siendo visibles.

## 5. Persona y hogar

| Situación                         | Tratamiento                                                                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Persona y hogar sin señales       | Se dice para ambas, con sus datos mínimos.                                                                                                           |
| Hogar llega, persona no           | Problema propio, nunca oculto tras el total (`household.individual_vulnerability`).                                                                  |
| Hogar no llega, persona sí        | La persona queda expuesta por obligaciones compartidas; no se le asigna el descuadre.                                                                |
| Ni hogar ni persona               | Un problema, dos vistas; el descuadre no se duplica.                                                                                                 |
| Otro adulto no cubre lo suyo      | `household.member_shortfall`, sin juicio sobre esa persona.                                                                                          |
| Obligaciones compartidas          | Distinguir **quién paga** (cuota atribuida) de **quién responde** (`debtExposure`). Sin reparto declarado, queda sin atribuir.                       |
| Aportaciones desiguales           | Describir; no es un problema por sí mismo. Nunca se supone 50/50.                                                                                    |
| Ingresos concentrados             | Mostrar la concentración y la prueba de P03 sin un ingreso; no hay umbral de concentración.                                                          |
| Independencia financiera personal | Descripción en cuatro hechos: ingreso propio, dinero propio (`cash_own`), deudas de las que responde y cuotas que paga. Sin estado ni nota (**D9**). |

Cuidados: las cifras de otras personas son declaraciones de quien responde y deben presentarse así. No se infiere control ni abuso económico a partir del reparto. En modo personal no se concluye nada sobre el hogar.

## 6. Marco de estrategia de recuperación (solo estructura)

No es una recomendación ni se implementa. Las líneas orientan el orden; pueden solaparse.

| Línea                           | Se abre con                    | Tipos de acción a evaluar (no a recomendar)              | Costes, desventajas y riesgos que deben acompañarla                             |
| ------------------------------- | ------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1. Proteger lo imprescindible   | nivel 1                        | contactar con el acreedor, revisar ayudas y protecciones | aplazar suele encarecer; los requisitos pueden no cumplirse; afecta a avalistas |
| 2. Estabilizar el flujo mensual | nivel 2                        | calendario de pagos, ajuste de compromisos, más ingresos | plazos largos, disponibilidad real, efecto en prestaciones e impuestos          |
| 3. Reducir gasto recurrente     | ahorro posible de P03          | cancelar o cambiar lo que la persona no valora           | permanencias, penalizaciones, pérdida de cobertura, efecto sobre otras personas |
| 4. Gestionar la deuda           | dimensión 2.5                  | renegociar, cambiar de modalidad, unificar, vías legales | más plazo puede subir el coste total; comisiones; unificar sin margen empeora   |
| 5. Recuperar liquidez           | colchón corto                  | reservar margen, separar el dinero de imprevistos        | compite con amortizar deuda; sin margen no es factible                          |
| 6. Estabilizar ingresos         | fragilidad de ingresos         | diversificar, planificar temporadas, revisar coberturas  | tiempo, formación, cuidados; los seguros tienen carencias y exclusiones         |
| 7. Resistencia a largo plazo    | sin problemas de niveles 1 a 4 | planificación de pagos conocidos y colchón               | no abarca inversión en esta fase                                                |

**Ficha obligatoria de cada acción futura:** problema que aborda; evidencia necesaria; efecto económico esperado (rango aritmético o «desconocido», y en qué plazo); costes y desventajas; viabilidad (dependencias, terceros, plazos); riesgos; qué dato la invalidaría.

**Frenos [ENCLARO]:**

- Sin datos mínimos no se propone la acción; se pide el dato.
- «No cambiar nada» es un resultado válido.
- No se da por bueno cancelar gastos, vender bienes ni cambiar de vivienda o vehículo: cada uno exige comparar coste de salida, alternativa y necesidad.
- Impagos, ejecución o insolvencia se derivan a ayuda profesional o pública; ENCLARO no asesora legalmente (**D10**).

## 7. Puntuación futura 0-100 (conceptual, no se implementa)

**Dimensiones candidatas:** cobertura de lo imprescindible, flujo mensual, impagos, carga y dependencia del crédito, liquidez, estabilidad de ingresos. Vehículo, vivienda y gasto recurrente son sobre todo causas: puntuarlos aparte contaría dos veces.

**Datos mínimos:** ingresos, gastos, cuotas, atrasos y dinero disponible completos para el alcance. Sin ellos no hay nota, ni siquiera provisional.

**Ponderación:** no hay base para asignar pesos ni cortes. Las fuentes muestran asociaciones con dificultades, no un peso relativo. Cualquier peso exigiría validación con casos revisados y análisis de sensibilidad. Un promedio permitiría que un buen colchón compensara un impago; habría que impedirlo.

**Desconocidos:** no imputar ni tratar como cero o como neutro. Opciones: no puntuar, o mostrar el rango entre el mejor y el peor caso.

**Confianza:** informar aparte la cobertura de datos; una nota exacta con datos de confianza media transmite una precisión que no existe.

**Persona y hogar:** dos resultados separados, nunca promediados. La nota del hogar no puede sustituir ni ocultar la de una persona.

| Riesgo         | Ejemplos                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Falso positivo | tarjeta pagada entera contada dos veces; gasto anual tomado como mensual; mes atípico; coste alto pero necesario                                            |
| Falso negativo | gastos olvidados; deudas no declaradas; atrasos de recibos o impuestos (hoy sin regla); hogar sano con persona vulnerable; colchón en manos de otra persona |
| De uso         | leerla como solvencia o perfil crediticio; optimizar la nota en lugar de la situación                                                                       |

**Posición propuesta:** no construir la puntuación hasta validar el diagnóstico por dimensiones con casos reales (**D11**).

## 8. Condiciones generales de no conclusión

No se emite una conclusión fiable cuando:

- falta un dato mínimo de la dimensión (se dice cuál);
- una contradicción sin resolver toca las cifras usadas;
- el resultado depende de un reparto no declarado;
- el resultado cambia entre el mínimo y el máximo del intervalo (se dice «podría»);
- la conclusión depende de una fuente que mide otra magnitud (por ejemplo, renta bruta).

## 9. Fuentes

Ninguna fuente fija un criterio universal para diagnosticar un hogar concreto.

| Fuente                                                                                                                                                                                        | Tipo                                 | Qué aporta                                                                                                                                               | Límite para ENCLARO                                                                | Verificación                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [BdE, IEF primavera 2025, cap. 2](https://www.bde.es/f/webbe/Secciones/Publicaciones/InformesBoletinesRevistas/InformesEstabilidadFinancera/25/IEF_2025_1_Cap2.pdf)                           | Supervisor                           | Carga alta: más del 40 % de la renta bruta                                                                                                               | Criterio de estabilidad financiera; ENCLARO usa neto                               | Leída en P03                                                                                 |
| [BdE, IEF otoño 2025, recuadro 2.1](https://www.bde.es/f/webbe/Secciones/Publicaciones/InformesBoletinesRevistas/InformesEstabilidadFinancera/25/IEF_2025_2_Rec2_1.pdf)                       | Investigación                        | El consumo cae cuando alquiler o deuda superan el 30 % de la renta bruta                                                                                 | Correlación, no límite de asequibilidad                                            | Leída en P03                                                                                 |
| [Finanzas para Todos (BdE y CNMV), gestión de las finanzas personales](https://www.bde.es/f/webbe/INF/MenuHorizontal/AreasActuacion/conducta/ficheros/Sesion4Gestionfinanzaspersonales.pdf)   | Educativo                            | Colchón de 3 a 6 meses de gastos fijos                                                                                                                   | Orientativo; depende de cada caso                                                  | Leída en P03                                                                                 |
| [BdE, Cliente Bancario: tarjetas revolving](https://clientebancario.bde.es/pcb/es/blog/que-son-las-tarjetas-revolving.html)                                                                   | Educativo                            | Riesgo del pago aplazado                                                                                                                                 | No define cuándo una deuda es cara                                                 | Leída en P03                                                                                 |
| [BdE, colchón financiero de los hogares (16/04/2024)](https://clientebancario.bde.es/pcb/es/blog/colchon-financiero-de-los-hogares-espanoles.html)                                            | Estadística (encuesta ECF 2021)      | 57 % podría mantener su gasto más de seis meses sin su principal ingreso; 6 %, menos de una semana                                                       | Autoinforme de población; no es un objetivo individual                             | Leída 29/12/2026                                                                             |
| [INE, Encuesta de Condiciones de Vida 2025 (05/02/2026)](https://www.ine.es/dyngs/Prensa/ECV2025.htm)                                                                                         | Estadística oficial                  | 36,4 % de la población sin capacidad ante gastos imprevistos; 8,5 % llega a fin de mes con mucha dificultad                                              | Contexto, no regla. La nota no detalla el importe del imprevisto                   | Leída 29/12/2026                                                                             |
| [Comisión Europea, estudio sobre sobreendeudamiento](https://commission.europa.eu/system/files/2023-09/Study%20of%20consumer%20over-indebtedness_Main%20report_9.18.pdf)                      | Investigación                        | Definición operativa: dificultades persistentes para atender compromisos, incluidos alquiler y suministros; 8,8 % de hogares de la UE con atrasos (2020) | No hay definición aceptada generalmente; datos hasta 2020 y análisis correlacional | Extraída del PDF 29/12/2026                                                                  |
| [BCE, Financial Stability Review, noviembre 2022](https://www.ecb.europa.eu/pub/financial-stability/fsr/special/html/ecb.fsrart202211_02~8c5b8be620.en.html)                                  | Investigación (simulación de estrés) | «Ilíquido»: liquidez para menos de un mes de deuda y consumo básico; «en dificultad»: menos de doce meses con renta disponible negativa                  | Modelo de riesgo bancario, no diagnóstico de hogares                               | Resumen de la página, sin cita literal                                                       |
| [BdE, deudores hipotecarios en dificultades](https://clientebancario.bde.es/pcb/es/menu-horizontal/productosservici/financiacion/deudores-hipotecarios-sin-recursos/)                         | Información legal                    | Código de Buenas Prácticas del RDL 6/2012, de adhesión voluntaria y con requisitos                                                                       | No se han revisado los requisitos                                                  | Leída 29/12/2026                                                                             |
| [BdE, prórroga del código del RDL 19/2022](https://clientebancario.bde.es/pcb/en/blog/se-prorrogan-las-medidas-del-codigo-de-buenas-practicas-para-deudores-en-riesgo-de-vulnerabilidad.html) | Información legal                    | Aplicación hasta noviembre de 2025 (mayo de 2026 en zonas de la DANA)                                                                                    | Plazos ya pasados; no se ha comprobado si hay prórroga posterior                   | Leída 29/12/2026                                                                             |
| [BOE, texto consolidado BOE-A-2022-14580](https://boe.es/buscar/pdf/2022/BOE-A-2022-14580-consolidado.pdf)                                                                                    | Legal                                | Ley 16/2022: existe la exoneración del pasivo para personas físicas                                                                                      | Requisitos no revisados                                                            | Solo localizada                                                                              |
| [Eurostat, sobrecarga del coste de la vivienda](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Glossary:Housing_cost_overburden_rate)                                     | Indicador estadístico                | Coste de vivienda (con suministros, neto de ayudas) superior al 40 % de la renta disponible                                                              | Otra magnitud que la de P03                                                        | **No verificada**: servicio no disponible hasta el 4/01/2027; dato de un resumen de búsqueda |
| [OCDE/INFE, herramienta de medición (2026)](https://www.oecd.org/en/publications/oecd-infe-toolkit-for-measuring-financial-literacy-inclusion-and-well-being-2026_92f2d439-en.html)           | Metodología de encuesta              | Referencia para resiliencia y bienestar financiero                                                                                                       | No son umbrales de diagnóstico                                                     | No abierta                                                                                   |

CNMV: relevante sobre todo para inversión, fuera de esta fase; solo aparece como coimpulsora de Finanzas para Todos.

## 10. Incertidumbres metodológicas

### 10.1. Evidencia en conflicto o incompleta

| Tema                      | Discrepancia                                                                                                       | Por qué no justifica una regla definitiva                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Vivienda                  | 30 % de renta bruta (consumo, BdE) frente a 40 % de renta disponible con suministros (Eurostat)                    | Numerador, denominador y finalidad distintos                      |
| Colchón                   | 3 a 6 meses de gastos fijos (educativo), 1 y 12 meses de deuda y consumo básico (BCE), tramos de autoinforme (ECF) | No miden lo mismo ni buscan lo mismo                              |
| Carga de deuda            | 40 % bruto frente a ingresos netos declarados                                                                      | Falta la renta bruta                                              |
| Sobreendeudamiento        | Sin definición generalmente aceptada                                                                               | Se describe con hechos (atrasos, dependencia) en vez de etiquetar |
| Estadísticas de población | Describen proporciones, no la situación de una persona                                                             | Solo contexto                                                     |
| Causalidad                | Estudios correlacionales                                                                                           | No permiten atribuir origen                                       |

### 10.2. Límites del producto hoy

- `other_liabilities` (impuestos o recibos atrasados) no genera ningún hallazgo.
- `deficit_cover = unpaid` (se dejan pagos pendientes) solo aparece como contexto del descuadre.
- La liquidez individual dentro del hogar no se evalúa.
- `reserve`, `unexpected_cover`, `loss_months`, `drop30`, `drop30_first`, `support` y `surprises` no alimentan ninguna regla; son preguntas de detalle y algunas condicionadas, así que no sirven como datos mínimos.
- El diagnóstico hereda las preguntas adaptativas: lo que no se pregunta no se puede descartar.
- Nada de esto se ha validado con usuarios ni con profesionales de asesoramiento de deudas.

## 11. Decisiones aprobadas

| N.º | Decisión                      | Aprobado                                                                                          |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------- |
| D1  | Estado por dimensión          | Cuatro estados independientes, sin nota ni promedio                                               |
| D2  | Impuestos y recibos atrasados | Tratamiento propio; distinguir lo vencido de lo actual o futuro                                   |
| D3  | Resiliencia declarada         | Solo contexto, contrastado con las cifras                                                         |
| D4  | Pagos próximos                | Tres meses, frente a fondos, ingresos y gastos previstos                                          |
| D5  | Explicación de causas         | Cuantificar; nunca prueba de que un gasto sobre                                                   |
| D6  | Respuestas sensibles          | Fuera de vistas del hogar y combinadas compartidas; avisar de los límites del dispositivo         |
| D7  | Deuda cara                    | Mostrar TAE sin clasificar                                                                        |
| D8  | Orden y urgencia              | Seis niveles con excepciones de urgencia: necesidades básicas, atrasos y consecuencias inminentes |
| D9  | Independencia personal        | Hechos observables, sin juzgar acuerdos                                                           |
| D10 | Recursos de ayuda             | Sí, verificando vigencia y requisitos antes de mostrarlos                                         |
| D11 | Puntuación 0-100              | Pospuesta hasta validar con casos representativos                                                 |

Las decisiones que siguen abiertas (E1–E8) están en el apartado 15 de [P04.2](P04.2-IMPLEMENTATION-SPEC.md).

## 12. Antes de implementar

La capa de diagnóstico sería una función pura y determinista sobre `Finding[]` y la salida de P02, sin almacenamiento ni red. Debería probarse con casos sintéticos que cubran cada fila de 2.11, la consolidación de 4.3 (ningún importe contado dos veces) y las situaciones del apartado 5.
