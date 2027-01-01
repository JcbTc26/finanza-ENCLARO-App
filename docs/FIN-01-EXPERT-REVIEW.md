# FIN-01 — Dosier para revisión financiera experta

**Estado: preparado el 1 de enero de 2027, sin revisar.** Nadie con cualificación financiera ha validado la metodología, los escenarios ni los textos. Que las pruebas automáticas pasen demuestra que el programa hace lo que dice este documento, no que sea correcto financieramente.

## 1. Qué se pide revisar

ENCLARO es una herramienta educativa y gratuita para España. La persona declara sus cifras y recibe cálculos, señales, prioridades y opciones de mejora. No recomienda productos ni inversiones, no decide solvencia ni da asesoramiento legal o fiscal. Todo se calcula en el dispositivo.

| Parte                             | Estado actual                                | ¿Bloquea la publicación? |
| --------------------------------- | -------------------------------------------- | ------------------------ |
| Cálculos, detección y diagnóstico | En staging                                   | Sí                       |
| Plan de mejora                    | En staging                                   | Sí                       |
| Puntuación (P06)                  | Desactivada; solo vista previa de desarrollo | No, mientras siga así    |
| Preparación financiera (P07)      | Desactivada; solo vista previa de desarrollo | No, mientras siga así    |

## 2. Metodología consolidada

El detalle y las fórmulas están en [METHODOLOGY.md](METHODOLOGY.md), [P03](P03-FINANCIAL-DETECTION.md), [P04](P04-DIAGNOSTIC-METHODOLOGY.md) y [P05.1](P05.1-IMPROVEMENT-METHODOLOGY.md).

### Datos

- Un dato desconocido o no dado **nunca es cero**. Un total incompleto no se presenta como total.
- Nunca se reparte a partes iguales lo compartido si no se ha declarado el reparto.
- Importes en céntimos; lo periódico se suma en anual y se divide entre 12 una sola vez.

### Cálculos

- Margen = ingresos netos − gastos − cuotas pagadas.
- Dinero disponible = efectivo y cuentas − no disponible. La vivienda, el vehículo y las inversiones no son dinero disponible.
- Meses cubiertos = disponible / (gasto imprescindible + cuotas).
- La tarjeta que se paga entera no se suma como cuota: esas compras ya están en los gastos.

### Señales y umbrales

Solo la aritmética sobre lo declarado confirma un problema. Los porcentajes son señales de aviso.

| Señal                   | Valor     | Fuente (texto comprobado el 1 de enero de 2027)                                             | Salvedad                              |
| ----------------------- | --------- | ------------------------------------------------------------------------------------------- | ------------------------------------- |
| Cuotas sobre ingresos   | > 40 %    | Banco de España, Informe de Estabilidad Financiera, primavera 2025, capítulo 2              | La fuente usa renta **bruta**         |
| Vivienda sobre ingresos | > 30 %    | Banco de España, IEF otoño 2025, recuadro 2.1 (relación observada con el consumo)           | Renta **bruta**; correlación          |
| Colchón                 | < 3 meses | Finanzas para Todos, sesión 4: de tres a seis meses de gastos fijos, «depende» de cada caso | El plan sube a seis con inestabilidad |

ENCLARO pide ingresos **netos**, así que estas señales saltan antes que con brutos.

### Prioridad

1. Necesidades básicas sin cubrir, pagos atrasados o proceso por deudas.
2. Pagos próximos sin cubrir y déficit.
3. Colchón, ingresos inestables, dependencia de un ingreso.
4. Gasto no imprescindible y consolidación.

Con algo urgente abierto no se propone nada de largo plazo. Las deudas no se clasifican como «caras». Las cifras de ahorro de deuda exigen tipo nominal (TIN); la TAE sola no se usa para calcularlas.

## 3. Escenarios representativos

Datos inventados, cifras al mes en euros. Definidos en `src/lib/qa-04.fixtures.ts`; cifras calculadas a mano y comprobadas en `qa-04.test.ts`; conclusiones fijadas en `fin-01.test.ts`. «Margen» = ingresos − gastos − cuotas.

### Cifras esperadas

| Id  | Situación                                            | Ingresos  | Gastos | Cuotas | Margen       | Disponible | Meses cubiertos | Patrimonio neto |
| --- | ---------------------------------------------------- | --------- | ------ | ------ | ------------ | ---------- | --------------- | --------------- |
| E1  | Ingresos bajos sostenibles                           | 1.000     | 660    | 0      | 340          | 4.000      | 6,9             | 4.000           |
| E2  | Ingresos altos con déficit                           | 5.000     | 3.900  | 1.400  | −300         | 2.000      | 0,45            | −38.000         |
| E3  | Imprescindible sin cubrir                            | 1.200     | 1.500  | 0      | −300         | 200        | 0,14            | 200             |
| E4  | Vivienda muy pesada                                  | 1.500     | 1.700  | 0      | −200         | 500        | 0,33            | 500             |
| E5  | Vehículo necesario                                   | 1.500     | 1.420  | 350    | −270         | 6.000      | 4,38            | 3.000           |
| E6  | Vehículo prescindible                                | 1.500     | 1.420  | 350    | −270         | 6.000      | 4,38            | 3.000           |
| E7  | Pagos atrasados                                      | 1.500     | 1.200  | 100    | 200          | 100        | 0,09            | −4.900          |
| E8  | Sin deudas                                           | 1.500     | 1.200  | 0      | 300          | 6.000      | 6,0             | 6.000           |
| E9  | Patrimonio sin liquidez                              | 1.500     | 1.200  | 0      | 300          | 200        | 0,2             | 250.200         |
| E10 | Ingresos irregulares                                 | 900–2.400 | 1.200  | 0      | −300 a 1.200 | 6.000      | 6,0             | 6.000           |
| E11 | Hogar con un ingreso y dependientes                  | 2.400     | 1.400  | 0      | 1.000        | 12.000     | 9,23            | 12.000          |
| E12 | Situación estable                                    | 2.500     | 1.200  | 0      | 1.300        | 12.000     | 12              | 12.000          |
| E13 | Persona vulnerable en hogar solvente (vista propia)  | 500       | 550    | 0      | −50          | 200        | No calculable   | 200             |
| E14 | Deuda con cotitular externo                          | 1.500     | 1.200  | 150    | 150          | 6.000      | 5,22            | 1.000           |
| E15 | Datos ausentes                                       | —         | —      | —      | —            | —          | —               | —               |
| E16 | Cifras contradictorias (ahorra 2.000 con margen 300) | 1.500     | 1.200  | 0      | 300          | 6.000      | 6,0             | 6.000           |
| E17 | Pagos próximos de 3.000                              | 1.500     | 1.200  | 0      | 300          | 500        | 0,5             | 500             |

### Conclusiones que ofrece hoy

Estrategias: N1 proteger lo imprescindible · N2 pagos atrasados · N4 pagos grandes cercanos · F1 confirmar el mapa del mes · F2 cerrar el descuadre · F3 ayudas · V1 vivienda sin mudarse · V2 comparar otra vivienda · C2 prescindir o cambiar vehículo · C3 abaratar vehículo necesario · D3 pagar más de la cuota · D5 reunificar o refinanciar · D6 hablar con la entidad · G3 resto del gasto no imprescindible · L2 construir colchón · L3 el colchón cubre el descuadre · I1 meses bajos · I2 dependencia de un ingreso · H2 acuerdos del hogar · P1 mantener lo que funciona · P2 antes de invertir.

| Id  | Problemas señalados (* = sin confirmar solo con cifras)   | Plan, en orden    | Puntuación experimental |
| --- | --------------------------------------------------------- | ----------------- | ----------------------- |
| E1  | Ninguno                                                   | P1 P2             | 100                     |
| E2  | Déficit; colchón*                                         | F2 V1 L3 D6 D5 G3 | 12                      |
| E3  | Déficit sobre lo imprescindible                           | N1 F3 L3 F2 V1 G3 | 0                       |
| E4  | Déficit; colchón*                                         | F2 V1 L3 V2 G3    | 5                       |
| E5  | Déficit                                                   | F2 C3 V1 L3 D6 D5 | 31                      |
| E6  | Déficit                                                   | F2 C2 V1 L3 D6 D5 | 31                      |
| E7  | Atrasos; colchón*; sin ahorro*                            | N2 D6 G3          | 14                      |
| E8  | Ninguno                                                   | P1 P2             | 100                     |
| E9  | Colchón*                                                  | L2                | 60                      |
| E10 | Posible déficit*; ingresos*                               | F1 I1 V1 G3       | 89                      |
| E11 | Dependencia de un ingreso*; una persona no cubre lo suyo* | H2 I2             | 100                     |
| E12 | Ninguno                                                   | P1 P2             | 100                     |
| E13 | Vulnerabilidad individual; sin ahorro*                    | F2 L3 H2 G3       | Sin cifra (hogar: 100)  |
| E14 | Ninguno                                                   | D3 P1 P2          | 80                      |
| E15 | Ninguno; «no se puede saber si el dinero alcanza»         | F1                | Sin cifra               |
| E16 | Ninguno; «faltan datos para valorar el resto»             | F1                | Sin cifra               |
| E17 | Pagos próximos*; sin ahorro*                              | N4 G3             | 57                      |

Otro caso, en `qa-05.test.ts`: un hogar ingresa 3.450 € en un mes normal, 2.950 € en un mes bajo y paga 3.380 €. Margen normal 70 €, en mes bajo −430 €. Se avisa de los meses bajos y la estrategia I1 sube a la fase de estabilidad.

### Preguntas concretas sobre estos resultados

1. **E10:** el titular dice que algún mes podría faltar dinero y la puntuación experimental es 89. ¿Es aceptable?
2. **E11:** se señala que una persona sin ingresos «no cubre lo suyo». ¿Aporta algo o induce a error?
3. **E14:** con cuotas pagadas a medias y responsabilidad por el total (10.000 €), el titular dice que no se ven señales de presión. ¿Debe señalarse la exposición?
4. **E16:** el titular habla de datos que faltan, cuando lo que hay es una contradicción. ¿Es claro?
5. **E5 y E6:** misma cifra y casi el mismo plan; solo cambia C3 por C2. ¿Basta esa diferencia?
6. **E9:** 250.000 € de vivienda y 200 € disponibles llevan a «construir colchón». ¿Se comparte?

## 4. Limitaciones de la puntuación

La puntuación (`p06-experimental-0.3`) **no está publicada** y no debe activarse sin esta revisión y la autorización del propietario. Fórmula, límites y sensibilidad: [P06](P06-FINANCIAL-SCORING-METHODOLOGY.md).

- Los pesos, las curvas y los cortes son juicio propio. Las bandas se toman de un cuestionario distinto (FinHealth Score), sin que su validación se traslade.
- No se ha contrastado con datos reales ni con resultados posteriores de nadie.
- Saturación: los casos muy graves quedan en 0–5 y muchos sanos en 100. 100 significa «nada medido va mal», no «sin riesgos».
- Un déficit cubierto con ahorros puede quedar en una banda intermedia.
- La del hogar no refleja la situación de cada persona.
- Compara ingresos netos con referencias en bruto.

Comprobación a mano de cinco casos (base = (40·margen + 30·liquidez) / 70):

| Caso | Cálculo                                                                             | Resultado |
| ---- | ----------------------------------------------------------------------------------- | --------- |
| E2   | margen −6 % → 20; liquidez 0,45 meses → 15,9; base 18,3; deuda 28 % → 58, resta 6,3 | 12        |
| E4   | margen −13 % → 0; liquidez 0,33 meses → 11,7; base 5,0                              | 5         |
| E7   | base 49,0; deuda resta 1,5; atrasos dejan el 30 % de 47,5                           | 14        |
| E9   | margen 20 % → 100; liquidez 0,2 meses → 7; base 60,1                                | 60        |
| E10  | margen medio 29 % → 100; liquidez 100; mes bajo 0,7 → 24, resta 11,4                | 89        |

## 5. Lista de revisión

Marcar cada punto como **Conforme**, **Cambiar** (indicando qué) o **No puedo valorarlo**.

### Datos y cálculos

- [ ] Fórmulas de margen, disponible, cobertura y patrimonio.
- [ ] Tratamiento de la tarjeta pagada entera y de las compras aplazadas.
- [ ] Ingresos irregulares: intervalo de tres meses; no se calcula ingreso sostenible.
- [ ] Hogar y reparto: lo desconocido no se reparte.
- [ ] Pagos próximos restados enteros del dinero disponible.

### Señales y prioridad

- [ ] Umbrales 30 %, 40 % y tres meses aplicados a ingresos netos.
- [ ] Seis meses con ingresos inestables o dependientes.
- [ ] Orden de prioridad y excepciones urgentes.
- [ ] Señales que faltan o sobran (falsos positivos y negativos).
- [ ] «Poco ahorro»: hoy solo se señala el ahorro 0.

### Plan

- [ ] Cada estrategia: condición que la activa, qué no propone, costes, riesgos y alternativas.
- [ ] Avalancha y bola de nieve sin preferencia.
- [ ] Meses bajos por delante de los ajustes pequeños (cambia el orden de P05.1).
- [ ] Ausencia de propuestas que puedan perjudicar a alguien vulnerable.
- [ ] Textos: comprensibles, sin prometer resultados y sin parecer asesoramiento.

### Escenarios y puntuación

- [ ] Los 17 escenarios: problemas y plan razonables.
- [ ] Las seis preguntas de la sección 3.
- [ ] Casos propios anonimizados que deban añadirse.
- [ ] Puntuación: publicable, publicable con cambios o no publicable.

### Fuera de esta revisión

La revisión legal va aparte, en [LEGAL-01](LEGAL-01-PREPARATION.md). La preparación financiera (P07) tiene su propio documento, [P07.1](P07.1-RISK-AND-FINANCIAL-READINESS.md), y sigue desactivada.

## Registro de la revisión

| Dato                             | Valor |
| -------------------------------- | ----- |
| Persona revisora y cualificación |       |
| Fecha                            |       |
| Versión revisada (commit)        |       |
| Dictamen                         |       |
| Condiciones                      |       |
