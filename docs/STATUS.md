# Estado

## GEO-02 y preparación de RELEASE-06 (1 de enero de 2027, en local)

**Preparado, sin publicar.** Staging sigue en `d0ac3a3` y `main` en `61b63e9`. Sin push ni despliegue.

- **Rastreadores:** buscadores permitidos y entrenamiento bloqueado donde hay token propio ([SEO-GEO-STRATEGY.md](SEO-GEO-STRATEGY.md#rastreadores-geo-02)). Staging mantiene `noindex`; sin `PUBLIC_SITE_URL` no hay canónicas ni sitemap.
- **Commits que publicaría:** `6a04580`, `356bc11`, `78e3c7c`, `560c787`, `df811bf`, `67f6464` y el de esta preparación.
- **Novedades visibles:** informe en PDF (REPORT-01), «Acerca de» completa y derechos de autor (ABOUT-01, IP-01), página de método en español e inglés y metadatos (SEO-01, GEO-01), `robots.txt` (GEO-02).
- **Incluido pero desactivado:** «Mis finanzas», con UX-10 y la protección frente a duplicados; puntuación, preparación financiera y Ko-fi.
- **Revisión de la compilación pública:** 34 archivos; sin gestor, puntuación, preparación, Ko-fi, mapas de código, rastreadores, claves ni correo privado. Cabeceras y dependencias sin cambios desde `d0ac3a3`.
- **Dependencias:** `npm audit` señala 6 avisos (2 altos) en `svgo`, usado al compilar; no llega al navegador. Su arreglo automático baja a Astro 5 y no se aplica.
- **Bloquea staging:** nada técnico; falta la autorización.
- **Bloquea producción:** revisión experta, legal y de privacidad; aviso legal; dominio; retirar `noindex`; logotipo generado con IA y nombre; TalkBack, Safari, iOS, Firefox y pruebas con personas.
- **Comprobar al publicar:** archivos idénticos, `robots.txt`, `noindex`, cabeceras, páginas nuevas, informe en PDF y actualización de una app ya instalada.

## FM-04.1, SEO-01 y GEO-01 (1 de enero de 2027, en local)

Commit local de recuperación, sin push ni despliegue. UX-10, ABOUT-01 e IP-01 quedaron guardados en el commit local `df811bf`.

- **Duplicados:** al copiar de la evaluación, un posible duplicado se pregunta: conservar (por defecto), sustituir o conservar los dos. Repetir la copia no cambia nada. Reglas y límites en [FM-01-DATA-MODEL.md](FM-01-DATA-MODEL.md#duplicados-fm-041).
- **SEO:** títulos y descripciones, Open Graph, JSON-LD y `robots.txt`. Canónicas, `hreflang` y sitemap solo con `PUBLIC_SITE_URL`: no hay dominio de producción. Staging sigue en `noindex`.
- **GEO:** página de método, fuentes y límites en `/como-funciona/` y `/en/how-it-works/` ([SEO-GEO-STRATEGY.md](SEO-GEO-STRATEGY.md)).
- **Pendiente:** Pixel 8 Pro comprobado en una pestaña (no en la app instalada), rastreadores de entrenamiento (decisión), URL en inglés de portada y «Acerca de», revisión experta de los textos nuevos.
- **Resultados:** en [TESTING.md](TESTING.md#fm-041-seo-01-y-geo-01-1-de-enero-de-2027).

## UX-10, ABOUT-01 y QA-07: producto integrado (1 de enero de 2027, en local)

Commit local, sin push ni despliegue. **Gestor y apoyo voluntario desactivados en las compilaciones públicas.**

- **Dos funciones:** con el gestor activo, la portada presenta «Salud financiera» y «Mis finanzas» (antes «Mi presupuesto»), y el menú enlaza «Mis finanzas». La compilación pública no cambia.
- **De la evaluación al presupuesto:** opcional y explicado antes de empezar. Lo que ya está aparece bloqueado y no se vuelve a copiar, aunque se haya renombrado o se haya cambiado de idioma. Una deuda solo se reconoce tras cambiar de idioma si conserva el importe.
- **Acerca de:** logotipo, descripción, versión, desarrollo, web y GitHub, correo, problema y mejora, privacidad, información legal, novedades y licencias de terceros. Enlazado desde Ajustes y el consentimiento del gestor.
- **IP-01:** aviso de derechos de autor en pie, «Acerca de», README e informe; `COPYRIGHT.md` y `THIRD_PARTY_NOTICES.md`. El logotipo lleva metadatos de generación con IA: su protección está pendiente de decisión.
- **Pendiente:** la política de privacidad y la información legal describen el código, pero no las ha revisado una persona profesional; no hay aviso legal con identificación del titular.
- **Resultados:** en [TESTING.md](TESTING.md#ux-10-about-01-y-qa-07-1-de-enero-de-2027).

## FM-04 y UX-09: presupuesto mensual y anual, experiencia móvil (1 de enero de 2027, en local)

Commit local, sin push ni despliegue. **Gestor desactivado en las compilaciones públicas.**

- **Inicio:** «Te queda libre este mes» (ingresos − gastos − deudas − ahorro), estado de lo real y botón Añadir.
- **Presupuesto:** resumen del mes, selector de mes, importes reales de todo el mes de una vez (un total por línea), importe habitual editable en la propia fila, gastos por categoría y previsión de los 12 meses.
- **Evolución financiera** (cuarta sección): previsto frente a real; solo suma como reales los meses cerrados. Sin saldo inicial ni objetivos.
- **Alta:** empieza en el concepto, con conceptos habituales de un toque que asignan la categoría; se guarda con la tecla del teclado.
- **App instalada:** la portada enlaza «Mi presupuesto», solo en compilaciones con el gestor.
- **Copia:** ya no dice «Copia creada»; pide comprobar el archivo en las descargas.
- **Interpretación:** «totales por categoría» se resuelve con un total real por línea; no hay un total de categoría que sustituya a sus líneas, porque habría que repartirlo.
- **Pixel 8 Pro:** probado en pestaña y en la app instalada, también en modo avión. Detalle en [TESTING.md](TESTING.md#fm-04-y-ux-09-1-de-enero-de-2027).
- **Pendiente (NOT RUN):** pruebas con personas, TalkBack, Safari, iOS, Firefox, horizontal en el móvil y revisión experta.

## FM-02 y FM-03: núcleo del gestor financiero (1 de enero de 2027, en local)

Commit local `78e3c7c`, sin push ni despliegue. **Desactivado en las compilaciones públicas.**

- **Qué hace:** consentimiento, movimientos (ingresos, gastos, ahorro y deudas), importes fijos, variables y recurrentes, presupuesto mensual y anual, cambios de un solo mes, previsto frente a real, mes de pago opcional, copia cifrada, restauración, borrado y copia opcional desde el diagnóstico.
- **Cómo verlo:** `npm run dev` y abrir `/gestor`.
- **Sin cambios** en los motores de evaluación, diagnóstico y plan. Sin dependencias nuevas.
- **Fuera de este bloque:** evolución financiera, saldo inicial y objetivos de ahorro (FM-07 y FM-08), calendario, avisos, CSV y TEMVI.
- **Límites:** la base local no está cifrada; nada detecta un pago de deuda apuntado además como gasto a mano; las transferencias entre cuentas propias no se apuntan; un pago recurrente sin mes cuenta el año entero aunque empiece o termine a mitad; los textos del gestor viajan en el diccionario público, sin código.
- **Pixel 8 Pro:** probado en una pestaña; corregidos la barra sobre el teclado y el gestor sin conexión.
- **Pendiente (NOT RUN):** PWA instalada, Firefox, Safari, iOS, lector de pantalla, personas y revisión experta. Detalle en [TESTING.md](TESTING.md#fm-02-y-fm-03-1-de-enero-de-2027).

## REPORT-01: informe en PDF (1 de enero de 2027, en local)

Guardado en un commit local, sin push ni despliegue.

- **Qué hace:** «Descargar informe PDF» en el diagnóstico abre la impresión del navegador; con «Guardar como PDF» sale un A4 de 2 o 3 páginas en los casos probados.
- **Sin dependencias:** `window.print()` y una hoja de estilos (`src/components/app/PrintReport.tsx`, `src/styles/print.css`). No se han tocado fórmulas ni reglas.
- **Privacidad:** el documento se construye con la vista en pantalla y su plan, así que hereda sus límites. El nombre del archivo lleva la fecha, no el nombre de la persona.
- **No incluye:** las simulaciones escritas a mano en el plan (lo dice el informe), ni puntuación, preparación financiera o apoyo.
- **De paso:** corregida una frase inglesa que empezaba en minúscula.
- **Pixel 8 Pro:** informe y PDF guardado correctos. Android propone papel «Carta» y hay que elegir A4; la aplicación lo indica.
- **Pendiente:** informe desde la PWA instalada, PDF sin conexión en modo avión, Safari, iOS y Firefox. Detalle en [TESTING.md](TESTING.md#report-01-1-de-enero-de-2027).

## RELEASE-05: staging actualizado (1 de enero de 2027)

**Publicado:** <https://enclaro-staging.netlify.app>, commit `d0ac3a3`, con un solo push y despliegue automático. `main` sigue en `61b63e9`.

| Comprobación en la URL real                                                   | Resultado |
| ----------------------------------------------------------------------------- | --------- |
| 31 archivos idénticos a la compilación local de `d0ac3a3`                     | PASS      |
| HTTPS, redirección desde HTTP, cabeceras de seguridad, `noindex` y 404        | PASS      |
| Sin motor ni interfaz de puntuación o preparación, ni enlace de Ko-fi         | PASS (1)  |
| Pixel 8 Pro: actualización en espera sin recargar y activa al reabrir         | PASS      |
| Pixel 8 Pro: instalación limpia desde el botón de la aplicación               | PASS      |
| Pixel 8 Pro: sin conexión en modo avión, en los dos idiomas                   | PASS      |
| Tres modos: cuestionario, diagnóstico, plan y simulación, en español e inglés | PASS      |
| Solo se guarda el idioma; caché de 30 archivos; sin errores ni terceros       | PASS      |
| TalkBack, Safari, iOS, Firefox para Android y personas                        | NOT RUN   |

1. El diccionario de traducciones incluye textos de funciones desactivadas (título de la preparación financiera y botón de apoyo), sin código ni dirección de Ko-fi. No activa nada.

No se repitió la batería local. El identificador del despliegue no se ha consultado en el panel de Netlify. Este apartado y la hoja de ruta quedan en local, sin commit ni push.

## Preparación consolidada de la versión (1 de enero de 2027)

Publicada después en staging con RELEASE-05.

- **Guardado:** `0d50858` (I18N-01, CODE-DOC-01 y QA-05) y el commit de esta preparación.
- **QA-FINAL (parte local):** Firefox, WebKit y Pixel 8 Pro, con modo avión. Sin defectos de la aplicación. Detalle en [TESTING.md](TESTING.md#preparación-consolidada-1-de-enero-de-2027).
- **LEGAL-01:** [preparado](LEGAL-01-PREPARATION.md), sin revisión jurídica. Duda principal: si el plan de mejora entra en el asesoramiento reservado del RDL 44/2026 (en vigor el 25 de enero de 2027).
- **FIN-01:** [dosier preparado](FIN-01-EXPERT-REVIEW.md), sin revisión experta.
- **Pendiente externo:** TalkBack a mano, Safari e iOS reales, pruebas con personas, inglés nativo, revisión financiera y legal.
- **Decisión:** GO para un staging consolidado, con aprobación expresa; NO-GO para la publicación final.

## I18N-01, CODE-DOC-01 y QA-05 (1 de enero de 2027)

Publicado en staging con RELEASE-05.

- **Idiomas:** español e inglés en toda la aplicación, con selector, detección y funcionamiento sin conexión.
- **QA-05:** corregidos los seis casos (importes con nombre, ahorro simulado, meses bajos, colchón y pago próximo, orden de estrategias y textos).
- **Verificación:** ver [TESTING.md](TESTING.md). Pixel 8 Pro probado en los dos idiomas.
- **Siguiente:** aprobación para staging y QA-FINAL.

## Estado consolidado (1 de enero de 2027, tras RELEASE-04)

Tabla completa en [ROADMAP.md](ROADMAP.md). Los apartados siguientes son un historial: cada uno refleja su fecha y algunos «pendiente» o «sin publicar» ya están resueltos.

- **Publicado en staging:** <https://enclaro-staging.netlify.app>, commit `8b18534`. `main` sigue en `61b63e9`. No hay producción.
- **Incluye:** PWA, informe en tres secciones, totales por partes, versión 0.1.0 y año automático.
- **Desactivado:** puntuación, «Planificación y futuro financiero» y enlace de apoyo.
- **Pendiente:** QA-FINAL, LEGAL-01, FIN-01 y FINAL-RELEASE. CODE-DOC-01 en local, sin verificar.
- **Decisión:** NO-GO para la publicación final.

### SEC-01: dependencias

`npm audit` avisa de 6 vulnerabilidades (2 altas, 4 moderadas). Todas son una cadena: `astro 7.5.3 → svgo 4.1.0 → css-select 6 → domutils 3.2.2` (y `css-what`); `@astrojs/react` aparece por depender de `astro`.

- **Exposición:** solo al compilar. `svgo` optimiza SVG durante la compilación, el proyecto no importa SVG en los componentes y `domutils` no está en `dist`. El sitio es estático, sin servidor ni contenido de terceros.
- **Sin parche compatible:** `svgo` está en su última versión y pide `css-select 6`; la corrección de `domutils` está en la 4.1. La propuesta de `npm audit fix --force` rebaja Astro a la 5 y no se aplica.
- **Riesgo aceptado hasta** que `svgo` o Astro actualicen la cadena. No bloquea staging. Revisar antes de FINAL-RELEASE.

## P08: PWA instalable (1 de enero de 2027)

En local, sin commit, push ni despliegue.

- Instalable: manifiesto, iconos, service worker propio y opción «Instalar ENCLARO» en el menú, el pie y «Acerca de».
- La evaluación funciona sin conexión tras la primera visita. La caché guarda solo archivos de la aplicación.
- Una versión nueva espera a que se cierre la aplicación; no se recarga durante una evaluación.
- El año del pie se genera solo.
- Probado en un Pixel 8 Pro físico (ver [TESTING.md](TESTING.md)), desde `localhost` y no desde staging.
- Pendiente: repetir la instalación sobre HTTPS en staging; Safari, iOS, Firefox, TalkBack y horizontal en un móvil real.

## P07.3 (1 de enero de 2027)

Commit local `8e71ec9`, sin push ni despliegue.

- Sección opcional «Planificación y futuro financiero» tras el plan: cuatro áreas independientes, diez preguntas opcionales y siete temas en orden fijo.
- Solo en desarrollo, con `PUBLIC_READINESS_PREVIEW=true`; la compilación de producción no la incluye.
- La fuente de costes de EE. UU. se sustituye por Finanzas para Todos y el Reglamento (UE) 2017/565.
- Probado en un Pixel 8 Pro físico (Chrome), incluido «Acerca de».
- Pendiente: revisión experta, financiera y legal; TalkBack, Safari, Firefox y personas.

## P07.2 y MON-01B (31 de diciembre de 2026)

Publicado en `staging`; el motor no tiene pantallas y el apoyo no se muestra.

- [P07.1](P07.1-RISK-AND-FINANCIAL-READINESS.md): R1–R7 aprobadas con condiciones.
- P07.2: motor `src/lib/readiness` (preparación, capacidad, tolerancia, conocimientos y diez preguntas opcionales). Ninguna pantalla lo usa.
- MON-01B: página `/acerca-de` en el menú. El apoyo voluntario sale de la portada; autorizado, pero sin publicar hasta cerrar el [cumplimiento](ROADMAP.md).
- Pendiente: revisión experta, financiera y legal; P07.3; prueba de «Acerca de» en móvil real.

## S1–S8 y P07.1 (31 de diciembre de 2026)

- S1–S8 aprobadas con condiciones; la puntuación sigue desactivada. Cambios: un intervalo que abarca dos situaciones ya no da cifra, una situación crítica sustituye a «Ajustada» o «Sólida», y dos titulares del diagnóstico nombran el déficit.
- [P07.1](P07.1-RISK-AND-FINANCIAL-READINESS.md): metodología propuesta, sin código. Pendiente: R1–R7 y revisión experta y legal.
- Subido a `staging` con este bloque; `main` sin cambios.

## RELEASE-03: staging actualizado (31 de diciembre de 2026)

**Publicado:** <https://enclaro-staging.netlify.app>, commit `f804875`. `main` no se ha tocado.

| Comprobación en la URL real                                                 | Resultado |
| --------------------------------------------------------------------------- | --------- |
| 15 archivos (HTML, JS, CSS y fuentes) idénticos a la compilación del commit | PASS      |
| `noindex, nofollow`, política de contenido, HSTS y resto de cabeceras; 404  | PASS      |
| Cuestionario, diagnóstico y plan en los tres modos: Chromium y Pixel 8 Pro  | PASS      |
| Sin puntuación, incluso forzando la vista previa, ni enlace de apoyo        | PASS      |
| Sin peticiones externas, errores, cookies ni almacenamiento                 | PASS      |

Pendiente: decisiones S1–S8, revisión experta, bloqueos de MON-01, TalkBack, Safari, Firefox y prueba con personas. El identificador del despliegue no se ha consultado en el panel de Netlify.

## P06.2A, P06.3, MON-01 y RELEASE-03 (31 de diciembre de 2026)

- Un déficit confirmado es aviso crítico: se nombra junto a la situación y antes de la cifra, aunque haya ahorros. Sin cambios en pesos ni umbrales.
- Pixel 8 Pro: vista previa validada en los tres modos.

- Puntuación `p06-experimental-0.3`: deuda y estabilidad solo restan y desaparecen los saltos por cifras. **Sin aprobar (S1–S8).**
- Componente de puntuación como vista previa de desarrollo; no entra en la compilación de producción.
- Enlace de apoyo voluntario en el pie, desactivado en producción hasta cerrar los bloqueos de [ROADMAP.md](ROADMAP.md).
- Verificación en [TESTING.md](TESTING.md).

## P06.2A: correcciones críticas y puntuación 0.2 (29 de diciembre de 2026)

- Tarjeta pagada entera: ya no se suma a los gastos. Pagos próximos sin cubrir: problema propio, en el titular y en la fase de protección.
- Puntuación experimental `p06-experimental-0.2`, sin interfaz. **NO GO para P06.3** hasta decidir S1–S8 con revisión experta.

## P06.1 y P06.2: puntuación experimental (29 de diciembre de 2026, sin publicar)

- [Metodología](P06-FINANCIAL-SCORING-METHODOLOGY.md) y prototipo en `src/lib/score`. **No aprobada y no visible en la aplicación.**
- No cambia cálculos, hallazgos ni pantallas. Pendiente: decisiones S1–S8 y revisión experta.

## P05.2B y QA-04 (29 de diciembre de 2026, sin publicar)

- Detalle opcional del gasto (hasta nueve preguntas), oportunidades con margen positivo, escenarios comparables y estrategia G4. Reglas en [METHODOLOGY.md](METHODOLOGY.md).
- Matriz de coherencia en [TESTING.md](TESTING.md): sin defectos de cálculo ni de privacidad conocidos. Pixel 8 Pro bloqueado; revisión experta pendiente.

## RELEASE-02: plan de mejora en staging (29 de diciembre de 2026)

**Publicado:** <https://enclaro-staging.netlify.app>, commit `d9f47b2` (QA-03A, P05.2, P05.2A, P05.3 y UX-06). `main` no se ha tocado.

| Comprobación en la URL real                                                | Resultado |
| -------------------------------------------------------------------------- | --------- |
| Archivos JS y CSS idénticos a la compilación de `d9f47b2`                  | PASS      |
| `noindex, nofollow`, política de contenido, HSTS y resto de cabeceras; 404 | PASS      |
| Diagnóstico y plan en modo personal, hogar y conjunto, a 375 px con axe    | PASS      |
| Vistas «Tu hogar» y «Para compartir» sin datos personales                  | PASS      |
| Sin peticiones externas, errores, cookies ni almacenamiento                | PASS      |

Limitaciones: contenido sin revisión experta; faltan TalkBack, Safari, Firefox, prueba con personas y la comprobación de la versión publicada en un móvil real. El identificador del despliegue no se ha consultado en el panel de Netlify.

## P05.3 y P05.2A: plan de mejora y análisis del gasto (29 de diciembre de 2026)

Publicado en staging con RELEASE-02 (commit `d9f47b2`).

- Pantalla «Tu plan de mejora financiera» desde el informe: situación, objetivo, hasta tres prioridades por etapa, más estrategias, simulaciones, aplazamientos, ayuda y límites. Al cambiar una respuesta se recalcula todo.
- Gasto clasificado según el contexto, sin umbrales y sin preguntas nuevas ([METHODOLOGY.md](METHODOLOGY.md)).
- La reducción propuesta ya no incluye necesidades no marcadas como esenciales (antes usaba todo lo no esencial).
- Si faltan datos, el plan propone completarlos en lugar de quedar vacío.
- Verificación: `check`, `lint`, `format:check` y `build` sin errores; 384 pruebas unitarias y 56 de navegador. Detalle en [TESTING.md](TESTING.md).

**Fase:** informe de diagnóstico (P04.3), publicado en staging. No hay puntuación, clasificación global de riesgo ni recomendaciones.

El encargo de marca también se llamó «P01»; no es la fase P01 de [ROADMAP.md](ROADMAP.md).

## UX-06: lenguaje financiero profesional (29 de diciembre de 2026)

Revisión de todos los textos visibles (cambios locales, sin publicar): selección de modo, preguntas, títulos, introducciones, validaciones, resúmenes, diagnóstico, estrategias y privacidad. No cambian identificadores, opciones internas, cálculos, reglas ni número de preguntas o pantallas. Criterios en [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md#lenguaje). Pendiente: lectura por personas usuarias para comprobar que se entiende mejor y no se tarda más.

**Verificación conjunta (QA-03A, P05.2 y UX-06):** `check`, `lint`, `format:check` y `build` sin errores; 370 pruebas unitarias y 52 de navegador superadas; caso de regresión completado en el Pixel 8 Pro. Detalle en [TESTING.md](TESTING.md).

## QA-03A: precisión y coherencia del diagnóstico (29 de diciembre de 2026)

Corregido a partir de una prueba real en staging (cambios locales, sin publicar):

- Ya no se afirma que un mes sin ingresos obliga a pedir prestado cuando el dinero disponible lo cubre.
- El ahorro de un mes normal ya no se marca como contradicción por los gastos anuales repartidos.
- La dependencia de un solo pagador se muestra, sin presentarla como empleo inestable.
- Las suscripciones revisadas no aparecen como sin revisar.
- Informe: margen en importe y porcentaje, dinero disponible separado del patrimonio neto y tarjetas no urgentes más cortas.
- Privacidad: sin registro; el nombre es opcional y no se guarda.

## P05.2: motor del plan de mejora (29 de diciembre de 2026)

`src/lib/plan`, sin interfaz y sin publicar. M1–M9 aprobadas con condiciones. Pendiente: revisión experta antes del lanzamiento público y P05.3.

## P05.1: metodología del plan de mejora (29 de diciembre de 2026)

**Propuesta escrita, sin código ni cambios en la aplicación:** [P05.1](P05.1-IMPROVEMENT-METHODOLOGY.md). Catálogo de estrategias, reglas de decisión, prioridad, fórmulas, doble contabilidad, escenarios e integración con P04.2. Aprobada con condiciones después; pendiente de revisión por una persona experta.

**Aviso normativo:** el Real Decreto-ley 44/2026 deroga la Ley 16/2011 de crédito al consumo con efectos del 25 de enero de 2027. Su contenido sobre amortización, costes y revolving no se ha verificado.

**Verificación:** revisión documental. No se ejecutaron pruebas de la aplicación (no hay cambios de código). **No leída:** guía de la CNMV.

## RELEASE-01: staging actualizado (29 de diciembre de 2026)

**Publicado:** <https://enclaro-staging.netlify.app>, commit `604b915` (UX-05C, P04.2 y P04.3). `main` no se ha tocado.

| Comprobación en la URL real                                                              | Resultado |
| ---------------------------------------------------------------------------------------- | --------- |
| Los 26 archivos comparados, idénticos a la compilación del commit                        | PASS      |
| `noindex, nofollow`, política de contenido, HSTS y resto de cabeceras; prototipo con 404 | PASS      |
| Portada (17 pruebas de navegador)                                                        | PASS      |
| Cuestionario y diagnóstico en los tres modos, con edición y nombre opcional              | PASS      |
| Vista para compartir sin nombre, hábitos, uso de crédito ni respuestas                   | PASS      |
| Sin peticiones externas, errores de consola, cookies ni almacenamiento                   | PASS      |
| Móvil real sobre la URL, TalkBack, Safari y Firefox                                      | NOT RUN   |

La identidad del commit se comprobó comparando archivos: GitHub no muestra el estado del despliegue de Netlify.

## P04.3: informe de diagnóstico (29 de diciembre de 2026)

**Implementado y publicado en staging.** La pantalla final del cuestionario es ahora el informe (`DiagnosisScreen.tsx`, `Report.tsx`): situación, cifras al mes y al año, reparto del dinero, problemas por prioridad con su evidencia, ayuda, puntos a favor, simulaciones, áreas, más cifras, límites y respuestas editables. Sustituye a la revisión anterior.

- La capa de diagnóstico añade el reparto, «por qué importa», la evidencia y el importe anual del descuadre. La interfaz solo da formato.
- En combinado hay tres vistas: «Tú», «Tu hogar» y «Para compartir». Las dos del hogar no leen respuestas personales y por eso nunca dan por buenas las deudas ni el gasto recurrente.
- El nombre opcional se pide tras elegir el modo, vive en memoria y solo aparece en las vistas propias.

**Límites:** el informe es largo (de 4 a 7 pantallas en el Pixel 8 Pro); «Para compartir» no protege de quien cambie de pestaña; los textos y el orden no los ha revisado una persona experta; no hay pruebas con personas.

**Verificación:** `check`, `lint`, `format:check`, `test` (316), `build` y `test:e2e` (52) PASS. Los tres modos en un Pixel 8 Pro por ADB: PASS ([TESTING.md](TESTING.md)). **NOT RUN:** TalkBack, Safari, Firefox, horizontal y zoom al 200 % del informe en el dispositivo y prueba con personas.

## P04.2: motor de diagnóstico (29 de diciembre de 2026)

**Implementado y publicado en staging:** `src/lib/diagnosis` (ver [P04.2](P04.2-IMPLEMENTATION-SPEC.md), apartado 17). Preguntas nuevas: impuestos o recibos vencidos (y su importe), proceso grave por deudas (opcional) y pagos próximos para todo el mundo. La pantalla que lo muestra es la de P04.3.

**Cambia en la aplicación:** esas preguntas, el texto de «otras deudas», el hallazgo de recibos vencidos y el de imprescindible no cubierto con gasto incompleto.

**Pendiente:** revisión metodológica y de textos por una persona (criterio 13), casos reales y P04.3.

**Verificación:** `check`, `lint`, `format:check`, `test` (312), `build` y `test:e2e` (51) PASS. **NOT RUN:** Pixel 8 Pro, TalkBack, Safari, Firefox y prueba con personas.

## UX-05C: privacidad y pantallas más cortas (29 de diciembre de 2026)

**Implementado y subido a staging:**

- **E2/D6 corregido:** los hábitos propios solo están en la perspectiva individual (`Finding.personal`); la del hogar no los lee, no los pregunta ni los muestra. Con varias personas adultas, se abren aparte y con aviso, y la revisión avisa en hábitos y apoyos. Cubierto por `src/lib/detection/privacy.test.ts` y una prueba de navegador.
- **Pantallas más cortas:** dos o tres preguntas relacionadas; las de elección, de dos en dos.
- **Ahorro:** «un mes corriente» se distingue de la media con gastos anuales, y el descuadre lo explica sin culpar.
- **Adelanto:** al empezar el ahorro se muestra lo que queda al mes, solo si la cifra está completa y sin contradicciones.
- Ingresos de dependientes y suscripciones que sobran admiten otras frecuencias.

Cambian dos textos de P03 (`budget.no_saving`); ninguna regla ni cálculo.

| Modo      | Antes de agrupar | UX-05B | UX-05C | Alto máximo a 390 px (05B → 05C) |
| --------- | ---------------- | ------ | ------ | -------------------------------- |
| Personal  | 78               | 40     | 53     | 1726 → 1265 px                   |
| Hogar     | 94               | 48     | 63     | 1726 → 1265 px                   |
| Combinado | 101              | 49     | 64     | 1726 → 1265 px                   |

Mismas preguntas, respuestas y hallazgos que en UX-05B.

**Verificación:** `check`, `lint`, `format:check`, `test` (271), `build` y `test:e2e` (51) PASS. Recorridos a 320 y 390 px sin desbordamiento (tampoco al 200 %), objetivos de 44 px y sin avisos de axe. **NOT RUN:** Pixel 8 Pro (no conectado), teclado virtual real, TalkBack, Safari, Firefox y prueba con personas.

## UX-05B: menos pantallas (29 de diciembre de 2026)

**Implementado y subido a staging:** las preguntas relacionadas comparten pantalla (`src/lib/questionnaire/layout.ts`); las preguntas que dependen de una respuesta aparecen en la misma pantalla; las opciones cortas son compactas y las preguntas opcionales se marcan. No cambian las preguntas, su orden, las condiciones, los cálculos ni la detección.

| Modo      | Pantallas antes | Pantallas después | Preguntas | Alto máximo a 390 px |
| --------- | --------------- | ----------------- | --------- | -------------------- |
| Personal  | 78              | 40 (−49 %)        | 91        | 1216 → 1726 px       |
| Hogar     | 94              | 48 (−49 %)        | 109       | 1216 → 1726 px       |
| Combinado | 101             | 49 (−51 %)        | 116       | 1216 → 1726 px       |

Con las mismas respuestas, las preguntas hechas, las respuestas de la revisión y los hallazgos son idénticos antes y después.

**Contrapartida:** hay más desplazamiento (personal a 390 px: de 14 pantallas y 2.499 px de más a 27 y 6.452 px). La más alta es la de caídas de ingresos.

**Verificación:** `check`, `lint`, `format:check`, `test` (266), `build` y `test:e2e` (50) PASS. Los tres recorridos a 320, 375, 390 y 430 px sin desbordamiento (tampoco al 200 %), objetivos de 44 px y sin avisos de axe. **NOT RUN:** Pixel 8 Pro (no conectado), teclado virtual real, TalkBack, Safari, Firefox y prueba con personas.

## UX-05A: cuestionario más claro (29 de diciembre de 2026)

**Implementado y subido a staging:** textos en lenguaje llano; letra mayor (pregunta 26 px, cuerpo y opciones 17 px); entrada de cada tema con su motivo; progreso por bloques; avisos repetidos eliminados; «Salir y borrar» deja de ser el botón principal. Sin cambios en cálculos, detección, ramas ni respuestas.

**Verificación:** `check`, `lint`, `format:check`, `test` (254), `build` y `test:e2e` (50) PASS. Las 236 pantallas de los tres modos a 320, 375, 390 y 430 px sin desbordamiento (tampoco al 200 %), objetivos de 44 px y sin avisos de axe. **NOT RUN:** Pixel 8 Pro (no conectado), teclado virtual real, TalkBack, Safari, Firefox y prueba con personas.

## P04: diagnóstico financiero (29 de diciembre de 2026)

**Metodología aprobada (D1–D11) y capa especificada, sin implementar:** [P04-DIAGNOSTIC-METHODOLOGY.md](P04-DIAGNOSTIC-METHODOLOGY.md) y [P04.2-IMPLEMENTATION-SPEC.md](P04.2-IMPLEMENTATION-SPEC.md). No cambia código, cuestionario, interfaz ni configuración.

Las decisiones E1–E8 se resolvieron al implementar P04.2.

## UX-04: legibilidad y acabado móvil (29 de diciembre de 2026)

**Implementado:** portada enlazada a `/evaluacion` (aprobado), sin la nota de ejemplo 72/100; explicación y motivo debajo de la pregunta; unidad € en los importes y frecuencia junto a la cifra; respuestas tipo «No lo sé» diferenciadas; cifras del resumen en un solo panel; listas sin tarjetas donde no hacían falta; columna enmarcada en tableta y escritorio. Corregido un texto que decía lo contrario («No significa que no todo vaya bien»). Sin cambios en cálculos, reglas ni ramas.

**Verificación:** `check`, `lint`, `format:check`, `test` (254), `build` y `test:e2e` (50) PASS. Anchos de 188 a 1280 px sin desbordamiento. **NOT RUN:** Pixel 8 Pro (no estaba conectado), horizontal en dispositivo, TalkBack, Safari y Firefox.

## DEPLOY-02: despliegue continuo (29 de diciembre de 2026)

**PASS en la URL real** (commit `61b63e9`): cabeceras (`noindex`, política de contenido, HSTS), portada y `/evaluacion/`, prototipo ausente (404) y recorrido personal a 375 px sin errores, peticiones externas, cookies ni almacenamiento. El repositorio de GitHub es público.

**NOT RUN:** modos hogar y combinado en la URL real, Pixel 8 Pro y vistas previas de pull requests.

## DEPLOY-01: tamaño y staging (29 de diciembre de 2026)

**Staging:** publicado en <https://enclaro-staging.netlify.app> desde la rama `staging` de GitHub (despliegue continuo). Pasos en [ARCHITECTURE.md](ARCHITECTURE.md).

| Medida                             | Antes       | Después   |
| ---------------------------------- | ----------- | --------- |
| `dist`                             | 850 kB      | 633 kB    |
| Archivos en `dist`                 | 36          | 27        |
| CSS (total / gzip)                 | 136 / 79 kB | 35 / 8 kB |
| JavaScript (total)                 | 415 kB      | 345 kB    |
| Carpeta de trabajo                 | 1,93 GB     | 1,93 GB   |
| Archivos versionados (sin cambios) | 7,86 MB     | 7,86 MB   |
| Historial de Git (sueltos)         | 6,33 MiB    | 6,33 MiB  |

- **Carpeta de trabajo:** casi todo son herramientas locales ignoradas por Git: `.playwright-browsers` (1016 MiB), `.npm-cache` (528 MiB) y `node_modules` (315 MiB). No se ha borrado nada de ellas.
- **Repositorio:** lo que más pesa son los originales de `docs/logos` (4,4 MB, se conservan) y las capturas de `docs/ux` (2,7 MB versionadas y 0,4 MB nuevas). No hay archivos duplicados exactos. Nada de `docs` entra en `dist`.
- **Producción:** Vite incrustaba en el CSS fuentes de alfabetos que no se usan, y se publicaba el JavaScript del prototipo. Ambas cosas se corrigieron.
- **Dependencias:** ninguna retirada. `zod` no llega al navegador; lo usa código conservado que ninguna página publicada importa. `npm audit --omit=dev` avisa de 6 vulnerabilidades (2 altas) en la cadena de `domutils`, dentro de las herramientas de compilación de Astro; la corrección que propone cambia Astro de versión mayor y no se ha aplicado.

## Verificación (29 de diciembre de 2026, P03)

| Comprobación                                              | Resultado |
| --------------------------------------------------------- | --------- |
| `npm run check`                                           | PASS      |
| `npm run lint`                                            | PASS      |
| `npm run format:check`                                    | PASS      |
| `npm test`                                                | PASS: 254 |
| `npm run build`                                           | PASS      |
| `npm run test:e2e`                                        | PASS: 50  |
| P03 en el Pixel 8 Pro por ADB, modo personal, vertical    | PASS      |
| P03 en el Pixel: hogar, combinado, horizontal, zoom 200 % | NOT RUN   |
| TalkBack, Safari, Firefox y pruebas con personas          | NOT RUN   |

### P03: detección de problemas

**Implementado:** reglas deterministas y explicables en `src/lib/detection`, preguntas de seguimiento solo cuando hay un indicio, y hallazgos en el resumen provisional y la revisión. Reglas, fuentes, umbrales y límites en [P03-FINANCIAL-DETECTION.md](P03-FINANCIAL-DETECTION.md).

**Pendiente de decisión:** los seis puntos pendientes de ese documento.

## Verificación anterior (UX-03)

El recorrido de UX-03 en el Pixel 8 Pro, tres modos, fue PASS con dos límites.

En horizontal y con zoom al 200 %, al abrir el teclado queda muy poca altura: el campo se ve y la tecla «siguiente» funciona, pero la etiqueta o «Continuar» pueden quedar fuera y hay que desplazarse. Detalle en [TESTING.md](TESTING.md).

### UX-03: cuestionario en dos etapas

**Implementado:** lo esencial, resumen provisional y detalle con motivo; importes agrupados; progreso por etapa y tema; eliminados tres duplicados (`earner_loss`, `living` con varias personas adultas y `overspend` cuando el margen es calculable) y la aclaración que dependía de `living`. Fórmulas de P02 sin cambios. Flujo y medidas en [QUESTIONNAIRE.md](QUESTIONNAIRE.md).

**Pendiente de decisión:** los tres puntos de «Qué se pregunta y cuándo» en [METHODOLOGY.md](METHODOLOGY.md), y confirmar que se muestran cifras antes de existir la evaluación.

### QA-01: fallo intermitente de `npm test`

Resuelto. La causa era la letra de unidad en minúscula (`c:`) heredada por la terminal, no `npm run check`; detalles en [TESTING.md](TESTING.md). Verificado en Git Bash heredando `c:` y `C:`: las seis comprobaciones y tres rondas de `check` + `test` con resultado PASS. En PowerShell, las seis comprobaciones PASS. En `cmd` desde `c:`, `npm test` PASS.

### UX-01: portada y mensajes

**Implementado:** portada estática con cabecera y menú móvil, ejemplo de diagnóstico, tres ventajas, aviso de evaluación en preparación, privacidad y pie. Los botones llevan a la explicación. Se retiró el formulario de nombre.

**Planificado:** cuestionario, evaluación, puntuación, riesgos y prioridades. El 72/100 es contenido fijo e ilustrativo.

Verificado sin desbordamiento ni infracciones de axe a 320, 375, 390, 768, 861 y 1440 px; recorrido con tabulador a 375 y 1440 px; movimiento reducido emulado. El enlace del logo mide 43 px de alto en móvil (supera el mínimo AA de 24 px).

### UX-02: experiencia móvil

**Implementado:** zonas seguras y objetivos de 44 px en la portada; componentes de app y prototipo de recorrido solo para desarrollo. **No implementado:** cuestionario, puntuación, service worker y aplicación nativa. Detalle en [MOBILE_UX.md](MOBILE_UX.md).

### MF-01: selección del modo

**Implementado:** pantalla `/evaluacion` con tres modos, resumen de temas de cada uno y modelo de dominio (`src/lib/assessment.ts`). **No implementado:** preguntas, cálculos, puntuación, riesgos, recomendaciones ni enlace desde la portada. El prototipo de desarrollo conserva su paso de ejemplo con dos opciones, que no representa estos modos. Capturas en [ux/MF-01](ux/MF-01/seleccion.png).

### P01: cuestionario adaptativo

**Implementado:** motor y catálogo (`src/lib/questionnaire`), una pregunta por pantalla en `/evaluacion`, aclaraciones y revisión editable. Recorridos probados a 320, 375, 390, 430, 768 y 1280 px con axe sin infracciones. Capturas en [ux/P01](ux/P01/money-390.png). Especificación en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md).

**No ejecutado:** dispositivos reales, teclado virtual, lector de pantalla, Safari y Firefox.

**Pendiente de decisión:** guardar o no el progreso, y los criterios metodológicos de la especificación.

### QA-02: validación en dispositivo real

**PASS** en un Google Pixel 8 Pro por ADB (28 de diciembre de 2026): Android 17, Chrome 159, 395 px CSS, vertical, navegación por tres botones y texto del sistema al 130 %. Los tres modos se recorrieron con toques y teclas reales. Detalle en [TESTING.md](TESTING.md).

Corregido:

- **En el Pixel:** al abrirse el teclado, el campo podía quedar hasta 48 px detrás de la barra inferior. Ahora se recoloca (`scroll-padding-bottom` y ajuste al cambiar la altura).
- En Chromium de escritorio, antes de conectar el móvil: con texto al 200 %, «Salir» quedaba fuera de la pantalla y una opción se salía de su tarjeta.
- Todas las pantallas del cuestionario avisan de que recargar o cerrar borra las respuestas.

Observado, sin corregir: con el zoom de Chrome al 200 % y el teclado abierto quedan 191 px de alto y la barra inferior ocupa cerca del 40 %; el campo y el botón siguen visibles.

Capturas del Pixel en [ux/QA-02](ux/QA-02/campo-visible.png).

Límites conocidos del modelo de datos en [P01-QUESTIONNAIRE-SPEC.md](P01-QUESTIONNAIRE-SPEC.md).

### P02: motor de cálculo

**Implementado:** cálculos por persona y por hogar, atribución de bienes y deudas, resultados completos, parciales o no disponibles, y preguntas nuevas de titularidad y pago. Reglas y ejemplo en [METHODOLOGY.md](METHODOLOGY.md).

**Validado (P02.1):** ejemplo comprobado de forma independiente y preguntas nuevas probadas en un Pixel 8 Pro; detalle en [TESTING.md](TESTING.md). Se corrigieron las cuotas que podían contarse dos veces y la liquidez imposible mostrada como 0.

**Pendiente de aprobación:** cómo tratar la tarjeta que se paga entera cada mes.

**Pendiente de decisión:** qué más mostrar de los resultados, criterio de ingreso sostenible, liquidez de cada tipo de bien y cuántas preguntas sobre las partes de otras personas merecen la pena.

Pendiente: auditoría manual de accesibilidad, revisión del alojamiento y confirmación del logotipo frente al styleboard (ver [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md)).
