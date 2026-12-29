# P03 — Detección de problemas financieros

**Estado: implementado en local, pendiente de revisión metodológica.** Detecta problemas y señales a partir de lo declarado. No pone nota, no clasifica el riesgo global y no recomienda nada. No usa IA generativa.

## Arquitectura

| Pieza (`src/lib/detection`) | Responsabilidad                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `triggers.ts`               | Qué merece investigarse. Lo usa el cuestionario para decidir las preguntas           |
| `base.ts`                   | Cifras por perspectiva (de P02) y salvaguardas comunes: confianza, gravedad y estado |
| `budget.ts`, `debt.ts`      | Presupuesto, deudas, crédito y liquidez                                              |
| `costs.ts`                  | Vivienda, vehículo, gastos pequeños y suscripciones                                  |
| `people.ts`                 | Ingresos y equilibrio del hogar                                                      |
| `detect.ts`                 | Ejecuta las reglas y ordena los hallazgos                                            |
| `sources.ts`, `types.ts`    | Fuentes, valores orientativos y modelo de salida                                     |

`detect(questionnaire)` es una función pura: mismas respuestas, mismo resultado. No guarda ni envía nada. P02 no cambia.

## Modelo de salida

Cada hallazgo (`Finding`) lleva `id` estable (`regla:perspectiva[:persona]`), categoría, perspectiva, estado, gravedad, confianza, título, qué ocurre, por qué importa, evidencia, respuestas y cálculos usados, datos que faltan, contexto, qué cambiaría la conclusión, preguntas pendientes, impacto estimado y fuentes. `personal` recoge hábitos declarados por quien responde: solo existe en la perspectiva individual.

| Estado         | Significado                                    |
| -------------- | ---------------------------------------------- |
| `problem`      | Se sigue de las cifras o de un hecho declarado |
| `warning`      | Señal orientativa o algo que podría ocurrir    |
| `insufficient` | No se puede comprobar; dice qué falta          |
| `context`      | Conviene saberlo, pero no es un problema       |

**Gravedad** (`critical`, `high`, `moderate`): cuánto importa si es cierto. Solo en `problem` y `warning`. No se muestra al usuario; ordena.

**Confianza** (`high`, `medium`, `low`): cuánto se puede fiar de los datos, no una probabilidad.

- `medium`: intervalos, ingresos irregulares, estimaciones propias o una señal orientativa.
- `low`: datos que no cuadran, posible doble recuento o régimen de vivienda desconocido.
- Con confianza `low`, un `problem` se rebaja a `warning`. La gravedad no cambia.

## Reglas

Con intervalos, un `problem` exige que la condición se cumpla en el caso más favorable. «Imprescindible» es lo que la persona marca; los gastos anuales no se clasifican.

| Regla                                    | Condición                                                               | Estado y gravedad                                   |
| ---------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------- |
| `budget.essentials_uncovered`            | Ingreso máximo < imprescindible + cuotas                                | Problema, crítica                                   |
| `budget.deficit`                         | Margen máximo < 0                                                       | Problema, alta                                      |
| `budget.possible_deficit`                | Margen mínimo < 0 ≤ máximo                                              | Aviso, alta                                         |
| `budget.no_saving`                       | Margen ≥ 0 y ahorro declarado 0                                         | Aviso, moderada                                     |
| `debt.arrears`                           | Algún pago atrasado                                                     | Problema, crítica                                   |
| `debt.overdue_bills`                     | Impuesto o recibo vencido y sin pagar (P04.2)                           | Problema, crítica                                   |
| `debt.credit_for_essentials`             | Crédito para lo básico                                                  | Varias veces o más: problema; alguna vez: aviso     |
| `debt.revolving`                         | Tarjeta pagada en parte o al mínimo                                     | Problema; mínimo: alta                              |
| `debt.cash_advance`                      | Se saca efectivo a crédito                                              | Aviso, alta                                         |
| `debt.high_burden`                       | Cuotas (sin tarjeta pagada entera) > 40 % de ingresos netos             | Aviso, alta                                         |
| `liquidity.cannot_cover_shortfall`       | Hay descuadre y el dinero no cubre un mes de él                         | Problema, crítica                                   |
| `liquidity.low_buffer`                   | Dinero < 3 meses de imprescindible y cuotas                             | Aviso; menos de un mes: alta                        |
| `housing.compromises_essentials`         | Sin la vivienda, los ingresos cubrirían lo imprescindible; con ella, no | Problema, crítica                                   |
| `housing.high_effort`                    | Alquiler o cuota hipotecaria > 30 % de ingresos netos                   | Aviso                                               |
| `vehicle.compromises_budget`             | Falta dinero o no se ahorra, y hay alternativas al vehículo             | Falta dinero: problema; sin ahorro: aviso           |
| `vehicle.necessary_cost`                 | Igual, pero el vehículo es necesario                                    | Contexto                                            |
| `spending.small_recurring`               | Compras pequeñas declaradas                                             | Aviso; si merecen la pena: contexto                 |
| `subscriptions.unused_or_duplicate`      | La persona dice que sobran                                              | Falta dinero o no se ahorra: problema; si no, aviso |
| `income.low_period`                      | El peor mes o la temporada baja no cubre lo imprescindible              | Aviso; sin dinero para cubrirlo: problema           |
| `income.expected_drop`                   | Se espera cobrar menos                                                  | Por debajo de lo imprescindible: aviso              |
| `income.insecure`, `income.single_payer` | Ingresos poco seguros o de un solo pagador                              | Contexto                                            |
| `household.single_income_dependency`     | Sin el ingreso mayor, el resto no cubre lo imprescindible               | Aviso, alta                                         |
| `household.individual_vulnerability`     | El hogar no tiene déficit, quien responde sí                            | Problema, alta                                      |
| `household.member_shortfall`             | Ingreso de una persona < sus gastos propios y las cuotas que paga       | Aviso, moderada                                     |
| `household.unequal_contribution`         | Parte de lo común > parte de los ingresos del hogar                     | Contexto                                            |

Además hay hallazgos `insufficient` para presupuesto, deudas, liquidez, vehículo, gastos pequeños, suscripciones y temporada baja.

### Salvaguardas

- **Gasto incompleto:** si no se puede calcular el margen pero lo imprescindible y las cuotas ya conocidos superan los ingresos, `budget.essentials_uncovered` se afirma como mínimo (P04.2).
- **Dato desconocido:** nunca es cero. Si falta parte del gasto imprescindible, las comparaciones de «no llega» usan la suma conocida (un suelo) y lo dicen. Ese suelo nunca sirve para afirmar que sí llega.
- **Tarjeta pagada entera:** su cuota puede repetir compras ya contadas. No se suma a lo que hay que pagar; si el descuadre solo existe contándola, queda en aviso con confianza baja.
- **Desgloses:** vivienda, vehículo, compras pequeñas y suscripciones son partes de cifras ya declaradas. Nunca se suman a ningún total.
- **Hogar e individuo:** cada hallazgo indica su perspectiva. No se supone que nadie aporte nada ni que se reparta a partes iguales.
- **Patrimonio:** viviendas, vehículos, inversiones y criptomonedas no cuentan como dinero disponible.

### Orden

Problema, aviso, falta de información y contexto; dentro, por gravedad; después por riesgo para lo imprescindible, impagos, margen negativo, falta de dinero y tamaño del efecto (lista fija en `detect.ts`); por último, por confianza.

## Fórmulas

| Cifra                      | Cálculo                                                                     |
| -------------------------- | --------------------------------------------------------------------------- |
| Imprescindible y cuotas    | Gasto imprescindible + cuotas − cuota de tarjetas pagadas enteras           |
| Compras pequeñas al mes    | compras por semana × importe × 52 / 12                                      |
| Coste del vehículo al mes  | financiación + uso + (seguro, impuestos y mantenimiento)                    |
| Coste de vivienda conocido | hipoteca + alquiler o comunidad + suministros + gastos anuales de casa      |
| Impacto anual              | impacto mensual × 12                                                        |
| Mes bajo                   | mínimo de los tres meses, con la temporada baja en lugar del de esa persona |

Un **ahorro posible** solo se muestra si la persona dice que las compras no le merecen la pena o que la suscripción se puede dar de baja sin coste. No se supone que vaya a hacerlo.

## Valores orientativos y fuentes

Consultadas el 29 de diciembre de 2026.

| Valor                  | Lo que dice la fuente                                                                                                  | Fuente                                                                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cuotas > 40 %          | El Banco de España llama elevada a una carga (interés y amortización) superior al 40 % de la renta **bruta** del hogar | [IEF primavera 2025](https://www.bde.es/f/webbe/Secciones/Publicaciones/InformesBoletinesRevistas/InformesEstabilidadFinancera/25/IEF_2025_1_Cap2.pdf)             |
| Vivienda > 30 %        | El consumo se resiente sobre todo cuando alquiler o deuda superan el 30 % de la renta **bruta**. Es correlación        | [IEF otoño 2025, recuadro 2.1](https://www.bde.es/f/webbe/Secciones/Publicaciones/InformesBoletinesRevistas/InformesEstabilidadFinancera/25/IEF_2025_2_Rec2_1.pdf) |
| Colchón < 3 meses      | Recomienda de tres a seis meses de gastos fijos y avisa de que depende de cada caso                                    | [Finanzas para Todos](https://www.bde.es/f/webbe/INF/MenuHorizontal/AreasActuacion/conducta/ficheros/Sesion4Gestionfinanzaspersonales.pdf)                         |
| Revolving (sin umbral) | Una cuota baja puede no cubrir los intereses y la deuda seguir creciendo                                               | [Portal del Cliente Bancario, 2020](https://clientebancario.bde.es/pcb/es/blog/que-son-las-tarjetas-revolving.html)                                                |

Límites comunes:

- ENCLARO recoge ingresos **netos**; el 40 % y el 30 % se miden sobre brutos. Sobre netos salen más avisos, así que nunca pasan de aviso.
- El 40 % es un indicador estadístico sobre la población, no un límite para un hogar concreto.
- En la vivienda, el 30 % se aplica solo al alquiler o la cuota, sin suministros ni comunidad de quien tiene casa propia.
- El resto de condiciones es aritmética sobre lo declarado. «Menos de un mes» solo sube la gravedad.

**No verificado y no usado:** la sobrecarga de gastos de vivienda de Eurostat (40 %). Su web estaba en mantenimiento. No se han usado datos del INE ni de la CNMV.

## Preguntas de seguimiento

Sección Q11, etapa de detalle, con su motivo a la vista. Los disparadores solo leen respuestas esenciales. «Tensión» = déficit, crédito para lo básico, atrasos o ahorro 0.

| Línea           | Se abre si…                                           | Preguntas                                        | Efecto en el análisis                                                 |
| --------------- | ----------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| Vivienda        | Tensión, o alquiler o hipoteca > 30 % de los ingresos | `home_tenure`, `home_annual`, `home_alternative` | Distingue alquiler y propiedad (confianza), coste completo y contexto |
| Tarjeta         | Tensión y tarjeta                                     | `card_advance`                                   | Regla de efectivo a crédito                                           |
| Vehículo        | Tensión y algún vehículo                              | `vehicle_need`, `_loan`, `_running`, `_fixed`    | Necesidad y coste total                                               |
| Gastos pequeños | Tensión                                               | `small_count`, `_each`, `_value`                 | Total mensual y anual; si hay margen                                  |
| Suscripciones   | Hay gasto en suscripciones                            | `subs_issues`, `_waste`, `_cancel`               | Lo que sobra y si es ahorro posible                                   |
| Temporada       | Ingreso irregular, temporal o por cuenta propia       | `season_low`, `season_income`                    | Mes bajo                                                              |

`upcoming` se pregunta siempre desde P04.2, sin línea de investigación. El conjunto es cerrado: cada pregunta se hace una vez y ninguna abre una línea nueva. Cuanta más tensión, más preguntas: en el caso probado en el Pixel fueron 16.

## En la interfaz

El resumen provisional muestra los hallazgos hasta ese momento y la revisión, los definitivos para lo respondido. Cada tarjeta enseña el estado y la categoría; el detalle, plegado, el resto. Lo no comprobado va aparte. Sin hallazgos se dice que no significa que todo vaya bien.

## Escenarios de prueba

`src/lib/detection/detect.test.ts` recorre el cuestionario real y compara con cifras hechas a mano.

| Escenario                                  | Resultado esperado                                      |
| ------------------------------------------ | ------------------------------------------------------- |
| Ingresos bajos, gastos asumibles           | Ningún hallazgo                                         |
| Ingresos altos, compromisos excesivos      | Déficit, cuotas altas y colchón corto                   |
| Vehículo caro con alternativas             | Problema, 650 € al mes                                  |
| Vehículo necesario                         | Contexto, no problema                                   |
| Alquiler alto con margen                   | Solo aviso                                              |
| Alquiler alto sin cubrir lo imprescindible | Problema de vivienda y de presupuesto                   |
| Compras pequeñas frecuentes                | 234 € al mes; ahorro posible solo si no merecen la pena |
| Suscripciones repetidas                    | Ahorro posible solo si se pueden dar de baja            |
| Tarjeta pagada entera                      | Ningún hallazgo de deuda ni de colchón                  |
| Revolving                                  | Problema                                                |
| Crédito para lo básico                     | Problema o aviso según frecuencia                       |
| Patrimonio positivo sin liquidez           | Aviso de colchón                                        |
| Ingreso estacional                         | Aviso, o problema sin dinero                            |
| Un solo ingreso en el hogar                | Aviso                                                   |
| Aportaciones desiguales                    | Contexto                                                |
| Una persona vulnerable en un hogar estable | Problema individual, sin duplicar el déficit            |
| Datos ausentes o contradictorios           | Falta información; nunca problema confirmado            |

También se prueban los bordes (30 %, 40 % y tres meses exactos), la confianza frente a la gravedad y que los seguimientos no cambian las preguntas esenciales ni las cifras de P02.

## Límites

- No se pregunta por ingresos brutos, localidad, precios de alternativas, depreciación ni valor de venta neto del vehículo.
- Los vehículos financiados no tienen tipo de deuda propio; la cuota se desglosa a mano.
- Las compras aplazadas cuentan como deuda, sin regla propia.
- Los gastos pequeños y la temporada baja son estimaciones de memoria.
- En hogares con varias personas adultas, el gasto imprescindible personal es opcional; si se deja en blanco, algunas conclusiones usan el suelo conocido y otras no salen.
- Las reglas no se han contrastado con casos reales ni con una persona experta.

## Pendiente de decisión

1. Si los valores orientativos (30 %, 40 %, 3 meses) son los que ENCLARO quiere usar, o si conviene pedir ingresos brutos.
2. Si hace falta una regla de «vivienda inasumible» además de la aritmética.
3. Si se debe mostrar la confianza y, en su caso, la gravedad.
4. Cómo tratar en P02 la tarjeta que se paga entera (hoy solo lo compensa P03).
5. Si el gasto imprescindible personal debe ser obligatorio en hogares.
6. Cómo pasar de hallazgos a diagnóstico y recomendaciones (fase posterior).

## Gasto y asequibilidad (P05.2A)

Regla `spending.affordability`, evaluada después de las demás porque lee sus resultados. Aviso si la situación es incompatible; contexto si es frágil; nada si no hay presión. Criterios en [METHODOLOGY.md](METHODOLOGY.md).
