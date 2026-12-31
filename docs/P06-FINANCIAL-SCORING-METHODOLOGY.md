# P06 — Metodología de puntuación de salud financiera (experimental)

**Estado:** propuesta sin aprobar (31 de diciembre de 2026). Motor en `src/lib/score`, versión `p06-experimental-0.3` (P06.2A). La interfaz (P06.3) existe solo como vista previa de desarrollo; no está en staging ni en producción. Ni las ponderaciones ni los umbrales están validados.

## Qué mide y qué no

Salud financiera objetiva y presente, a partir de cifras y hechos declarados. No mide riqueza, posición social, solvencia para pedir crédito, rentabilidad, bienestar percibido, hábitos ni carácter.

## Fuentes

| Fuente                                                                                                                                                                | Qué aporta                                                                                                     | Verificación                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Financial Health Network, FinHealth Score Toolkit 2021](https://finhealthnetwork.org/wp-content/uploads/2021/11/FinHealthScoreToolkit-2021.pdf)                      | Ocho indicadores de encuesta (gastar, ahorrar, deber, planificar), medias simples; cortes 0–39, 40–79 y 80–100 | Leída                                                             |
| [Banco de España, Finanzas para Todos, sesión 4](https://www.bde.es/f/webbe/INF/MenuHorizontal/AreasActuacion/conducta/ficheros/Sesion4Gestionfinanzaspersonales.pdf) | Fondo de emergencia de tres a seis meses de gastos fijos, según cada caso                                      | Leída                                                             |
| Fuentes de P03 (`src/lib/detection/sources.ts`)                                                                                                                       | 40 % de cuotas como señal de cribado, sobre renta bruta                                                        | Ya documentada en P03                                             |
| [CFPB, Financial Well-Being Scale](https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-scale/)                                        | Escala de bienestar **subjetivo**                                                                              | Solo la portada y resúmenes de búsqueda; informe técnico no leído |
| [OECD/INFE Toolkit 2022](https://www.oecd.org/en/publications/oecd-infe-toolkit-for-measuring-financial-literacy-and-financial-inclusion-2022_cbc4114f-en.html)       | Bienestar con preguntas subjetivas y objetivas                                                                 | **No leída**                                                      |
| Banco de España, Encuesta de Competencias Financieras 2021                                                                                                            | Vulnerabilidad económica                                                                                       | **No leída**                                                      |

Las medidas subjetivas (CFPB y parte de la OCDE y del FinHealth Score) preguntan cómo se siente o se ve la persona. ENCLARO usa solo medidas objetivas declaradas. **Ninguna validación externa se traslada a esta fórmula.** Del FinHealth Score solo se toman los cortes de banda, que allí se aplican a otro cuestionario; el software comercial que lo implemente requiere licencia, y aquí no se usa su puntuación.

## Fórmula

```
base        = (40 · margen + 30 · liquidez) / 70
puntuación  = máx(0, base − 15 % · (100 − deuda) − 15 % · (100 − estabilidad))
```

Después se aplican, si corresponde, los tres límites de la tabla. Cada dimensión va de 0 a 100.

**Cambio principal de 0.3:** la deuda y la estabilidad **ya no suman**: solo restan. No tener un riesgo no compensa la falta de margen o de colchón. Los pesos son los de 0.2; no hay parámetros nuevos salvo reutilizar el −10 % de la curva de margen.

| Dimensión       | Papel           | Medida                                                               | Puntos (lineal entre valores)   | Límite conocido                                              |
| --------------- | --------------- | -------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------ |
| Balance mensual | Base, 40 partes | (ingresos − gastos − cuotas) / ingresos                              | −10 %→0 · 0→50 · 20 %→100       | El 20 % es una hipótesis (la sesión del BdE sugiere un 10 %) |
| Liquidez        | Base, 30 partes | (Dinero − pagos próximos) / (esenc. + cuotas)                        | 0→0 · 1→35 · 3→70 · 6→100 meses | La referencia de tres a seis meses es orientativa            |
| Deuda           | Resta hasta 15  | Cuotas / ingresos                                                    | 0→100 · 40 %→40 · 60 %→0        | El 40 % del BdE es sobre renta bruta; aquí es neta           |
| Estabilidad     | Resta hasta 15  | Mes de menos ingresos / (esenciales + cuotas). Ingreso estable = 100 | 0,5→0 · 1→60 · 1,25→100         | Umbrales propios, sin fuente                                 |

El balance cubre flujo de caja y capacidad de ahorro (el ahorro declarado no se suma aparte: sería contarlo dos veces). La liquidez cubre la resiliencia y las obligaciones próximas.

**Pesos:** juicio propio, sin validación.

**Ingresos irregulares:** el balance usa la media observada de tres meses; el peor mes solo cuenta en estabilidad.

**Estimaciones:** se calcula con el extremo desfavorable y con el favorable, y se da el intervalo.

### Límites

Solo quedan para hechos que las cifras no expresan bien:

| Condición                                  | Efecto                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Embargo, desahucio o concurso (declarado)  | Queda en el 20 % de lo calculado                                                                 |
| Pagos atrasados (declarado)                | Queda en el 30 % de lo calculado                                                                 |
| Ingresos que no cubren esenciales y cuotas | Gradual: de ningún efecto a quedar en el 20 %, cuando lo que falta llega al 10 % de los ingresos |

Al ser proporcionales, dos casos con el mismo límite siguen distinguiéndose. Se han retirado los máximos fijos por déficit, pagos próximos, colchón menor de un mes y mes bajo. Sin ellos, un margen nulo o negativo no pasa de 71 y un colchón de un mes o menos no llega a «Sólida» salvo que no haya cuotas, los ingresos sean estables y el margen sea amplio (máximo 72).

### Avisos

Se muestran con o sin puntuación, primero los **confirmados** (se dan con cualquier cifra posible) y después los **posibles**: proceso por deudas, atrasos, esenciales sin cubrir, pagos próximos sin cubrir y déficit (críticos); colchón menor de un mes y mes bajo. Los críticos confirmados se muestran además junto a la situación (por ejemplo, «Ajustada, con déficit cada mes») y antes de la cifra, aunque haya ahorros que lo cubran. No cambian la puntuación.

### Sin doble cuenta

| Excluido                                 | Por qué                                                           |
| ---------------------------------------- | ----------------------------------------------------------------- |
| Cobertura de esenciales como dimensión   | Es el mismo dato que el balance: actúa como límite                |
| Ahorro declarado                         | Ya está en el balance                                             |
| Gestión del gasto                        | Ya está en el balance; puntuar el ocio penalizaría gasto asumible |
| Resiliencia como dimensión               | Combina liquidez y estabilidad                                    |
| Peso de la vivienda y del vehículo       | Ya cuentan en gastos y cuotas                                     |
| Patrimonio e inversiones                 | Mide riqueza, no salud; no es dinero disponible                   |
| Hábitos, preferencias y percepciones     | Juicio moral o subjetivo                                          |
| Dependientes y hogar con un solo ingreso | Responsabilidades, no conducta                                    |
| Tarjeta pagada entera                    | Las compras ya están en los gastos                                |

Las cuotas intervienen en el balance y en la deuda: solapamiento conocido y aceptado, por eso su peso es bajo.

### Bandas

0–39 **Vulnerable**, 40–79 **Ajustada**, 80–100 **Sólida**. Nombres provisionales. Un intervalo puede abarcar dos.

## Información mínima y confianza

Hacen falta ingresos, gastos, cuotas, clasificación de esenciales, dinero disponible, pagos grandes próximos, saber si hay atrasos y, si los ingresos varían, cuánto en los meses bajos. Si falta algo **no hay puntuación**: nunca se trata como cero ni se reparten los pesos entre lo conocido. Cualquier contradicción de cifras sin resolver, o una respuesta «alguna cifra está mal», también la impide (las dudas sobre resiliencia declarada no, D3).

| Confianza | Cuándo                                                                |
| --------- | --------------------------------------------------------------------- |
| Alta      | Cifras exactas y coherentes (siempre declaradas, no comprobadas)      |
| Media     | Intervalos, ingresos irregulares o tarjeta sin describir cómo se paga |

La confianza no cambia la puntuación. Si el intervalo abarca dos situaciones no hay cifra (S5).

## Lecturas separadas de la cifra

| Salida        | Contenido                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------- |
| `stability`   | Margen de un mes típico                                                                      |
| `resilience`  | Meses cubiertos tras los pagos próximos y margen del mes más bajo declarado                  |
| `strengths`   | Dimensiones al máximo                                                                        |
| `warnings`    | Avisos confirmados y posibles, también sin puntuación                                        |
| `limitations` | Siempre: no garantiza el futuro. Hogar con varias personas adultas: no valora a cada miembro |

## Perspectivas y privacidad

Persona y hogar se puntúan por separado. La del hogar usa solo cifras del hogar y **no** baja por la vulnerabilidad de un miembro, porque eso la revelaría: repartir los mismos ingresos de otra forma da exactamente la misma salida (probado). El aviso de que no se valora a cada miembro aparece siempre que hay varias personas adultas, sin depender de sus cifras. En modo combinado **no hay puntuación individual**: no se piden los gastos esenciales propios cuando los comunes se comparten. Sí se conservan los avisos propios calculables (por ejemplo, déficit) en la salida individual.

## Ejemplos

2.000 € de ingresos, 1.800 € de salidas (400 € de cuotas), 1.200 € de esenciales y cuotas, 3.600 € disponibles. Balance 10 % → 75; liquidez 3 meses → 70; deuda 20 % → 70; estabilidad 100. Base (40·75 + 30·70) / 70 = 72,9; menos 15 % de 30 = 4,5. Total **68**.

### Antes (0.2) y después (0.3), datos inventados

| Caso                                          | 0.2            | 0.3            |
| --------------------------------------------- | -------------- | -------------- |
| Ingresos bajos sostenibles                    | 100            | 100            |
| Sin deudas / estable / un solo ingreso        | 100            | 100            |
| Patrimonio alto sin liquidez                  | 69             | 60             |
| Deuda compartida                              | 85             | 80             |
| Préstamo a plazos                             | 90             | 87             |
| Ingresos irregulares                          | 79             | 89             |
| Pagos próximos sin cubrir                     | 59             | 57             |
| Vehículo necesario / prescindible             | 32             | 31             |
| Tarjeta al mínimo                             | 30             | 27             |
| Deudas atrasadas                              | 19             | 14             |
| Ingresos altos con déficit                    | 19             | 12             |
| Vivienda que pesa demasiado                   | 22             | 5              |
| Esenciales sin cubrir                         | 11             | 0              |
| Margen cero con seis meses de colchón         | 80             | 71             |
| Justo un mes de colchón                       | 81             | 72             |
| Déficit del 5 % con cuatro meses de colchón   | 33             | 45             |
| Algún mes bajo con cinco meses de colchón     | 76             | 85             |
| Cifras contradictorias o esenciales sin datos | Sin puntuación | Sin puntuación |

Distribución de los 32 casos con puntuación:

| Banda                     | 0.2     | 0.3     |
| ------------------------- | ------- | ------- |
| 80–100 (de ellos, en 100) | 16 (10) | 15 (10) |
| 40–79                     | 8       | 10      |
| 0–39                      | 8       | 7       |

Para llegar a 100 hacen falta a la vez un margen del 20 % o más, seis meses de colchón tras los pagos próximos, ninguna cuota y un mes flojo que cubra 1,25 veces lo imprescindible. Los diez casos en 100 lo cumplen: no se han endurecido las curvas para repartir mejor la distribución.

## Validación

- Mismas proporciones con 1×, 3× y 10× de ingresos: misma puntuación.
- Monotonía: 3.087 combinaciones, con atrasos y mes bajo; subir ingresos o dinero, o bajar gastos o cuotas, nunca reduce la puntuación.
- Continuidad: al pasar de margen positivo a negativo, al dejar de cubrir lo imprescindible y alrededor de un mes de colchón, 1 € mueve como mucho 1 punto.
- Gastar lo mismo en ocio o en alimentación, o confesar un hábito, no cambia nada.
- Escenarios en `qa-04.fixtures.ts` y `score-scenarios.fixtures.ts`. Todos inventados: comprueban coherencia, no validez.

## Análisis de sensibilidad

| Cambio                                | Variación máxima | Cambios de banda            |
| ------------------------------------- | ---------------- | --------------------------- |
| Un peso ±10                           | 10               | Casos en 43 y 80–85 (bajan) |
| Curvas ±25 %                          | 11               | Casos en 77 (suben) y 80–87 |
| Límites ±10                           | 5                | Ninguno                     |
| Límite gradual completo al 5 % o 20 % | 1                | Ninguno                     |
| Ingresos o gastos ±1 %                | 3 (en 0.2: 41)   | Sin saltos                  |
| Dinero ±1 %                           | 0 (en 0.2: 12)   | Ninguno                     |
| Falta un dato esencial                | Sin puntuación   | —                           |

## Resultados inestables, injustos o contraintuitivos

1. **Saturación abajo:** los casos muy graves quedan en 0–5 y dejan de distinguirse.
2. **Saturación arriba:** 10 de 32 casos en 100. 100 significa «nada medido va mal», no «sin riesgos».
3. **Déficit con colchón** puede quedar en «Ajustada»: la situación dice «con déficit cada mes», pero hay que probar si se entiende.
4. **Mes bajo con colchón** puede quedar en «Sólida», con su aviso.
5. **Atrasos y procesos** siguen siendo saltos: son hechos de sí o no.
6. **Hogar 100 con un miembro vulnerable o un solo ingreso:** solo lo matizan las limitaciones.
7. **Autónomos y temporales** pueden perder puntos por estabilidad aunque tengan colchón.
8. **Pagos próximos:** se restan enteros del dinero aunque los ingresos futuros pudieran cubrirlos; criterio prudente.
9. **Intervalos:** con cifras aproximadas el rango puede ser ancho.

## Revisión experta necesaria

Pesos, curvas, límites y nombres de banda; ingresos netos frente a referencias en bruto; tratamiento de irregulares; contraste con datos reales y con personas usuarias; lectura de las fuentes no leídas.

## Decisiones de producto S1–S8

Aprobadas con condiciones por la persona propietaria del producto el 31 de diciembre de 2026. **No activan la puntuación ni sustituyen la revisión experta**, que sigue pendiente.

| Id  | Decisión y condición                                                                                            | Cómo se cumple                                                                                                  | Limitación                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| S1  | La puntuación numérica sigue desactivada al público                                                             | Solo vista previa de desarrollo                                                                                 | —                                                                                    |
| S2  | 0.3 sigue experimental a la espera de revisión                                                                  | Sin cambios de pesos ni cortes                                                                                  | Pesos sin validar                                                                    |
| S3  | Una situación crítica pesa más que un titular tranquilizador; el déficit confirmado se dice aunque haya ahorros | Sustituye a «Ajustada» o «Sólida» (con «Vulnerable» se añade); los titulares del diagnóstico nombran el déficit | La cifra no cambia                                                                   |
| S4  | Sin cifra con contradicciones que afecten a la fiabilidad                                                       | `inconsistent_figures`; las dudas de resiliencia declarada no bloquean (D3)                                     | —                                                                                    |
| S5  | Intervalo solo si informa; si no, «falta información»                                                           | Si el intervalo abarca dos situaciones, no hay cifra (`wide_range`). Sin umbrales nuevos                        | Un punto a cada lado de un corte la oculta; uno ancho dentro de una banda se muestra |
| S6  | Sin puntuación individual sin los datos esenciales                                                              | Ya era así                                                                                                      | En conjunto, «Tú» no tiene cifra                                                     |
| S7  | Ingreso concentrado y cargas del hogar son vulnerabilidades, no fallos                                          | No restan; el diagnóstico ya los señala y el componente remite a él                                             | La cifra no los refleja                                                              |
| S8  | Nombres de situación provisionales                                                                              | Rotulados «nombre provisional»                                                                                  | Pendiente de probar con personas                                                     |

Con S5 desaparece la confianza «Baja»: ese caso ya no da cifra.

## Interfaz (P06.3)

`ScorePanel` en el informe de diagnóstico: cifra o intervalo, situación, confianza, avisos confirmados y posibles, lo que suma y lo que falta para llegar a 100, resultado por áreas, cómo se calcula, límites y acceso al plan. Se recalcula en cada cambio. En «Para compartir» usa solo la puntuación del hogar.

**Interruptor:** solo en desarrollo (`import.meta.env.DEV`) y además pedido: `PUBLIC_SCORE_PREVIEW=true` al arrancar `npm run dev`, o `window.enclaroScorePreview = true` antes del diagnóstico. La compilación de producción no incluye ni el componente ni el motor.

## Preparación para publicar

**NO GO.** S1–S8 están decididas; faltan revisión experta y casos reales anonimizados con consentimiento o una prueba con personas. La activación la autoriza la persona propietaria del producto.
