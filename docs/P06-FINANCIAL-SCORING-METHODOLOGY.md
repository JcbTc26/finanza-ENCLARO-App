# P06 — Metodología de puntuación de salud financiera (experimental)

**Estado:** propuesta sin aprobar (29 de diciembre de 2026). Prototipo interno en `src/lib/score`, versión `p06-experimental-0.2` (P06.2A). Ninguna pantalla lo usa. Ni las ponderaciones ni los umbrales están validados.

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

`puntuación = min(Σ peso·puntos / 100, límite · o / 100)`, donde `o` es la media ponderada de las dimensiones que **no** causan ese límite. Con `o = 100` es el máximo de la tabla; así dos casos bajo el mismo límite siguen distinguiéndose sin añadir parámetros. El modo anterior (máximo fijo) sigue disponible como `capMode: 'ceiling'`.

| Dimensión       | Peso | Medida                                                               | Puntos (lineal entre valores)   | Motivo                           | Límite conocido                                                                    |
| --------------- | ---- | -------------------------------------------------------------------- | ------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------- |
| Balance mensual | 40   | (ingresos − gastos − cuotas) / ingresos                              | −10 %→0 · 0→50 · 20 %→100       | Es lo que sostiene todo lo demás | El 20 % es una hipótesis (la sesión del BdE sugiere ahorrar un 10 %, que daría 75) |
| Liquidez        | 30   | (Dinero − pagos próximos) / (esenc. + cuotas)                        | 0→0 · 1→35 · 3→70 · 6→100 meses | Referencia de tres a seis meses  | La referencia es orientativa                                                       |
| Deuda           | 15   | Cuotas / ingresos                                                    | 0→100 · 40 %→40 · 60 %→0        | Rigidez de lo comprometido       | El 40 % del BdE es sobre renta bruta; aquí es neta                                 |
| Estabilidad     | 15   | Mes de menos ingresos / (esenciales + cuotas). Ingreso estable = 100 | 0,5→0 · 1→60 · 1,25→100         | Riesgo de meses malos            | Umbrales propios, sin fuente                                                       |

**Pesos:** juicio propio, sin validación. Mandan el balance y la liquidez (70) por ser lo que decide si se llega y si se aguanta un imprevisto.

**Ingresos irregulares:** el balance usa la media observada de tres meses; el peor mes solo cuenta en estabilidad.

**Estimaciones:** se calcula con el extremo desfavorable y con el favorable, y se da el intervalo.

### Restricciones por situación crítica

Dimensión que causa cada límite (excluida de `o`): sin cubrir y déficit, balance; pagos y colchón, liquidez; mes bajo, estabilidad; atrasos y embargo, ninguna.

| Condición                                      | Máximo |
| ---------------------------------------------- | ------ |
| Los ingresos no cubren esenciales y cuotas     | 20     |
| Embargo, desahucio o concurso                  | 20     |
| Pagos atrasados                                | 30     |
| Déficit estructural (sale más de lo que entra) | 39     |
| Pagos de tres meses sin cubrir                 | 59     |
| Menos de un mes de colchón                     | 69     |
| Algún mes no cubre esenciales y cuotas         | 79     |

Si la condición solo es posible (intervalo), se limita el extremo desfavorable. Cada límite está justo bajo un corte de banda para impedir que la renta, el patrimonio o el ahorro tapen la situación. Son decisiones propias.

### Sin doble cuenta

| Excluido                                 | Por qué                                                              |
| ---------------------------------------- | -------------------------------------------------------------------- |
| Cobertura de esenciales como dimensión   | Es el mismo dato que el balance: actúa como límite                   |
| Gestión del gasto                        | Ya está en el balance; puntuar el ocio penalizaría un gasto asumible |
| Resiliencia como dimensión               | Combina liquidez y estabilidad                                       |
| Peso de la vivienda y del vehículo       | Ya cuentan en gastos y cuotas                                        |
| Patrimonio e inversiones                 | Mide riqueza, no salud; no es dinero disponible                      |
| Hábitos, preferencias y percepciones     | Juicio moral o subjetivo                                             |
| Dependientes y hogar con un solo ingreso | Responsabilidades, no conducta                                       |

Las cuotas intervienen en el balance y en la dimensión de deuda: solapamiento conocido y aceptado, por eso su peso es bajo.

### Bandas

0–39 **Vulnerable**, 40–79 **Ajustada**, 80–100 **Sólida**. Nombres provisionales. Un intervalo puede abarcar dos.

## Información mínima y confianza

Hacen falta ingresos, gastos, cuotas, clasificación de esenciales, dinero disponible, pagos grandes próximos, saber si hay atrasos y, si los ingresos varían, cuánto en los meses bajos. Si falta algo **no hay puntuación**: nunca se trata como cero ni se reparten los pesos entre lo conocido. Cualquier contradicción de cifras sin resolver, o una respuesta «alguna cifra está mal», también la impide (las dudas sobre resiliencia declarada no, D3).

| Confianza | Cuándo                                                                |
| --------- | --------------------------------------------------------------------- |
| Alta      | Cifras exactas y coherentes (siempre declaradas, no comprobadas)      |
| Media     | Intervalos, ingresos irregulares o tarjeta sin describir cómo se paga |
| Baja      | El intervalo abarca dos bandas                                        |

La confianza no cambia la puntuación.

## Lecturas separadas de la cifra

| Salida            | Contenido                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `stability`       | Margen de un mes típico                                                                      |
| `resilience`      | Meses cubiertos tras los pagos próximos y margen del mes más bajo declarado                  |
| `strengths`       | Dimensiones al máximo                                                                        |
| `vulnerabilities` | Límites que aplican o pueden aplicar, también sin puntuación                                 |
| `limitations`     | Siempre: no garantiza el futuro. Hogar con varias personas adultas: no valora a cada miembro |

## Perspectivas y privacidad

Persona y hogar se puntúan por separado. La del hogar usa solo cifras del hogar y **no** baja por la vulnerabilidad de un miembro, porque eso la revelaría: repartir los mismos ingresos de otra forma da exactamente la misma salida (probado). El aviso de que no se valora a cada miembro aparece siempre que hay varias personas adultas, sin depender de sus cifras. En modo combinado **no hay puntuación individual**: no se piden los gastos esenciales propios cuando los comunes se comparten. Sí se conservan las vulnerabilidades propias calculables (por ejemplo, déficit) en la salida individual.

## Ejemplos

Cálculo: 2.000 € de ingresos, 1.800 € de salidas (400 € de cuotas), 1.200 € de esenciales y cuotas, 3.600 € disponibles. Balance 10 % → 75; liquidez 3 meses → 70; deuda 20 % → 70; estabilidad 100. (40·75 + 30·70 + 15·70 + 15·100) / 100 = **77**.

### Antes (0.1) y después (0.2), datos inventados

| Caso                                   | 0.1            | 0.2            | Motivo del cambio            |
| -------------------------------------- | -------------- | -------------- | ---------------------------- |
| Ingresos bajos sostenibles             | 100            | 100            | —                            |
| Sin deudas / estable / un solo ingreso | 100            | 100            | —                            |
| Deuda compartida                       | 85             | 85             | —                            |
| Préstamo a plazos                      | 90             | 90             | —                            |
| Ingresos irregulares                   | 79             | 79             | —                            |
| Patrimonio alto sin liquidez           | 69             | 69             | —                            |
| Pagos próximos sin cubrir              | 59             | 59             | —                            |
| Pagos próximos que consumen el colchón | 88             | 69             | Liquidez neta de pagos       |
| Tarjeta al mínimo                      | 39             | 30             | Límite dependiente del resto |
| Vehículo necesario / prescindible      | 39             | 32             | Límite dependiente del resto |
| Vivienda que pesa demasiado            | 34             | 22             | Límite dependiente del resto |
| Ingresos altos con déficit             | 36             | 19             | Límite dependiente del resto |
| Deudas atrasadas                       | 30             | 19             | Límite dependiente del resto |
| Esenciales sin cubrir                  | 20             | 11             | Límite dependiente del resto |
| Cifras contradictorias                 | 100 (baja)     | Sin puntuación | Contradicción                |
| Información esencial ausente           | Sin puntuación | Sin puntuación | —                            |

Fronteras: margen 0 → 80; un mes de colchón → 81; tres meses → 91; caso intermedio → 70; mes bajo → 76; pagos cubiertos → 100.

Distribución de los 32 casos con puntuación (de 35); la columna 0.1 se reconstruye aplicando sus reglas a las mismas cifras:

| Banda                     | 0.1     | 0.2     |
| ------------------------- | ------- | ------- |
| 80–100 (de ellos, en 100) | 17 (10) | 16 (10) |
| 40–79                     | 7       | 8       |
| 0–39                      | 8       | 8       |

## Validación

- Mismas proporciones con 1×, 3× y 10× de ingresos: misma puntuación.
- Monotonía: 2.058 combinaciones; subir ingresos o dinero, o bajar gastos o cuotas, nunca reduce la puntuación.
- Gastar lo mismo en ocio o en alimentación, o confesar un hábito, no cambia nada.
- Escenarios en `qa-04.fixtures.ts` y `score-scenarios.fixtures.ts`. Todos inventados: comprueban coherencia, no validez.

## Análisis de sensibilidad

| Cambio                      | Variación máxima | Cambios de banda                            |
| --------------------------- | ---------------- | ------------------------------------------- |
| Un peso ±10                 | 5                | Solo casos en 80–81 (bajan a 76–78)         |
| Curvas ±25 %                | 5                | Solo casos en 80–81                         |
| Límites −10                 | 10               | Ninguno                                     |
| Límites +10                 | 10               | Déficit (32–33→41), mes bajo (76→86, 79→89) |
| Máximo fijo (modo anterior) | 17               | Ninguno                                     |
| Ingresos o gastos ±1 %      | **41**           | Margen cero: 80→39                          |
| Dinero −1 %                 | 12               | Un mes justo: 81→69                         |
| Pagos próximos desconocidos | Sin puntuación   | —                                           |

## Resultados inestables, injustos o contraintuitivos

1. **Salto en el margen cero:** 2.000 € de ingresos y 2.000 € de salidas da 80 («Sólida»); con 1 € más de gasto, 39 («Vulnerable»). Es el defecto principal y bloquea la publicación.
2. **Margen cero puede ser «Sólida»:** el colchón, la ausencia de deuda y la estabilidad suman 80 por sí solos.
3. **Saturación:** deuda y estabilidad dan 30 puntos por ausencia de riesgo. 10 de 32 casos llegan a 100; 100 significa «nada medido va mal», no «sin riesgos».
4. **Salto en un mes de colchón:** 81 → 69.
5. **Intermedios apretados:** los casos con límite no pueden pasar de su máximo por mucho que mejore el resto.
6. **Hogar 100 con un miembro vulnerable o un solo ingreso:** correcto según las reglas; solo lo matizan las limitaciones.
7. **Autónomos y temporales** pueden quedar penalizados por la estabilidad aunque tengan colchón.
8. **Pagos próximos:** se restan enteros del dinero aunque los ingresos futuros pudieran cubrirlos; criterio prudente.

No se han añadido descuentos para que haya menos puntuaciones altas, ni dimensiones nuevas: ahorro, sostenibilidad del gasto y resiliencia ya están en balance, liquidez y estabilidad.

## Revisión experta necesaria

Pesos, curvas, límites y nombres de banda; ingresos netos frente a referencias en bruto; tratamiento de irregulares; contraste con datos reales y con personas usuarias; lectura de las fuentes no leídas.

## Decisiones que requieren aprobación

Ninguna está aprobada.

| Id  | Recomendación                        | Motivo                                  | Consecuencia financiera                    | Alternativa                                         | ¿Experto?           |
| --- | ------------------------------------ | --------------------------------------- | ------------------------------------------ | --------------------------------------------------- | ------------------- |
| S1  | No publicar (mantener D11)           | Sin validación y con saltos             | Nadie decide con una cifra frágil          | Publicar solo las lecturas (fortalezas, riesgos)    | Sí                  |
| S2  | Pesos y curvas solo como experimento | Juicio propio                           | Cambian bandas de los casos en 80          | Ajustar con casos revisados por una persona experta | Sí                  |
| S3  | Límite dependiente del resto         | Distingue casos sin parámetros nuevos   | Puntuaciones bajo límite más severas       | Máximo fijo; o límite gradual según el déficit      | Sí: decide el salto |
| S4  | Sin cifra con contradicciones        | No sería fiable                         | Menos personas reciben cifra               | Cifra con aviso                                     | No imprescindible   |
| S5  | Intervalo                            | No inventa precisión                    | Puede abarcar dos bandas (confianza baja)  | Solo el extremo desfavorable                        | No imprescindible   |
| S6  | Sin puntuación individual combinada  | Requiere preguntar más                  | Una persona vulnerable solo ve sus alertas | Pedir esenciales propios                            | Sí                  |
| S7  | No puntuar el ingreso único          | Es una circunstancia, no una conducta   | Un hogar de un ingreso puede dar 100       | Mostrarlo como vulnerabilidad aparte                | Sí                  |
| S8  | Probar nombres y avisos con personas | «Sólida» puede leerse como «sin riesgo» | Riesgo de falsa tranquilidad               | Sin bandas                                          | Sí, y usuarios      |

## Preparación para P06.3

**NO GO.** Antes: resolver el salto en el margen cero (S3), decidir S1–S8, revisión experta y casos reales anonimizados con consentimiento o una prueba con personas.
