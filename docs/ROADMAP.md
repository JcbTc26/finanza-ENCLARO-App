# Hoja de ruta

Conciliada el 1 de enero de 2027 con el código, el historial de Git, las pruebas registradas y el staging desplegado. Detalle de cada entrega en [STATUS.md](STATUS.md) y de cada prueba en [TESTING.md](TESTING.md).

**Implementación:** COMPLETE, PARTIAL, NOT STARTED, BLOCKED. **Disponibilidad:** LOCAL, STAGING, PRODUCTION, DISABLED, NOT APPLICABLE. **Verificación:** PASS, FAIL, BLOCKED, NOT RUN. Son independientes. No hay nada en PRODUCTION.

«PASS» cubre las pruebas automatizadas y, donde se indica, el Pixel 8 Pro. No equivale a validación financiera, legal ni de accesibilidad: TalkBack, Safari real y las pruebas con personas están NOT RUN en todas las fases; Firefox y WebKit de escritorio se probaron el 1 de enero de 2027.

## Producto

| Fase           | Contenido                                                      | Implementación | Disponibilidad             | Verificación                        | Commit               | Pendiente                                                     |
| -------------- | -------------------------------------------------------------- | -------------- | -------------------------- | ----------------------------------- | -------------------- | ------------------------------------------------------------- |
| P00            | Base: Astro, React, TypeScript, dominios y pruebas             | COMPLETE       | STAGING                    | PASS                                | `408ae9f`            |                                                               |
| BRAND-01       | Nombre, logotipos, paleta, Manrope y tokens                    | COMPLETE       | STAGING                    | PASS                                | `408ae9f`            | Confirmar el logotipo frente al styleboard                    |
| MF-01          | Modos personal, hogar y combinado                              | COMPLETE       | STAGING                    | PASS, Pixel                         | `408ae9f`            |                                                               |
| P01            | Cuestionario adaptativo                                        | COMPLETE       | STAGING                    | PASS, Pixel                         | `273e723`, `db550b3` | Revisión de producto y metodología                            |
| P02            | Motor de cálculo                                               | COMPLETE       | STAGING                    | PASS, Pixel                         | `273e723`            | Criterios abiertos en METHODOLOGY.md                          |
| P02.1          | Correcciones de cálculo                                        | COMPLETE       | STAGING                    | PASS, Pixel                         | `6a3d8a1`, `e553ac8` |                                                               |
| P03            | Detección de problemas                                         | COMPLETE       | STAGING                    | PASS, Pixel                         | `61b63e9`            | Seis decisiones abiertas y revisión experta                   |
| UX-01 a UX-04  | Portada, móvil, menos esfuerzo y jerarquía                     | COMPLETE       | STAGING                    | PASS, Pixel                         | `408ae9f`, `61b63e9` |                                                               |
| UX-05A, B y C  | Lectura, agrupación y privacidad de hábitos                    | COMPLETE       | STAGING                    | PASS, Pixel                         | `61b63e9`, `db550b3` |                                                               |
| UX-06          | Lenguaje financiero                                            | COMPLETE       | STAGING                    | PASS, Pixel                         | `af72da9`            | Comprensión con personas                                      |
| P04.1          | Metodología de diagnóstico (D1–D11)                            | COMPLETE       | NOT APPLICABLE             | NOT RUN (revisión experta)          | `f93396e`            | Revisión experta                                              |
| P04.2          | Motor de diagnóstico                                           | COMPLETE       | STAGING                    | PASS                                | `f93396e`            | Revisión de textos                                            |
| P04.3          | Informe de diagnóstico                                         | COMPLETE       | STAGING                    | PASS, Pixel                         | `604b915`            | Informe largo; revisar con personas                           |
| P05.1          | Metodología del plan (M1–M9)                                   | COMPLETE       | NOT APPLICABLE             | NOT RUN (revisión experta)          | `af72da9`            | Revisión experta                                              |
| P05.2          | Motor del plan                                                 | COMPLETE       | STAGING                    | PASS                                | `af72da9`            |                                                               |
| P05.2A         | Gasto según el contexto                                        | COMPLETE       | STAGING                    | PASS, Pixel                         | `d9f47b2`            | Revisión experta                                              |
| P05.2B         | Optimización del gasto                                         | COMPLETE       | STAGING                    | PASS; Pixel sin registro específico | `24423bb`            | Probar las preguntas opcionales en móvil                      |
| P05.3          | Interfaz del plan                                              | COMPLETE       | STAGING                    | PASS, Pixel                         | `d9f47b2`            | Revisión de textos                                            |
| P06.1          | Metodología de puntuación (S1–S8)                              | COMPLETE       | NOT APPLICABLE             | BLOCKED (validación experta)        | `24423bb`, `108952f` | Validación profesional                                        |
| P06.2 y P06.2A | Motor experimental 0.3                                         | COMPLETE       | DISABLED                   | PASS                                | `f804875`, `108952f` | Validación profesional                                        |
| P06.3          | Puntuación visual                                              | COMPLETE       | DISABLED (solo desarrollo) | PASS, Pixel                         | `f804875`            | Validación y autorización                                     |
| P07.1          | Metodología de preparación (R1–R7)                             | COMPLETE       | NOT APPLICABLE             | BLOCKED (revisión experta y legal)  | `108952f`            | Revisión experta y legal                                      |
| P07.2          | Motor de preparación                                           | COMPLETE       | DISABLED                   | PASS                                | `a70d02f`            | Revisión experta y legal                                      |
| P07.3          | «Planificación y futuro financiero»                            | COMPLETE       | DISABLED                   | PASS, Pixel                         | `8e71ec9`            | Revisión financiera y legal                                   |
| P08            | PWA instalable                                                 | COMPLETE       | STAGING                    | PASS, Pixel                         | `b926f30`            | iOS, Safari, Firefox, horizontal en móvil                     |
| UX-07          | Acabado: año, versión, desarrollo, README y totales por partes | COMPLETE       | STAGING                    | PASS, Pixel                         | `b926f30`, `8b18534` |                                                               |
| UX-08          | Informe más claro y compacto, secciones y escritorio           | COMPLETE       | STAGING                    | PASS, Pixel                         | `b926f30`, `8b18534` | Contrastar con las diez capturas del encargo, que no llegaron |
| CODE-DOC-01    | Documentación técnica del código                               | COMPLETE       | STAGING                    | PASS                                | `0d50858`            |                                                               |
| I18N-01        | Español e inglés (en-GB)                                       | COMPLETE       | STAGING                    | PASS, Pixel                         | `0d50858`            | Revisar el inglés con una persona nativa                      |
| QA-05          | Correcciones de la evaluación independiente                    | COMPLETE       | STAGING                    | PASS, Pixel                         | `0d50858`            | Revisión experta del nuevo orden por meses bajos              |

## REPORT-01: informe en PDF

Implementado y guardado en local, sin publicar: informe A4 generado en el dispositivo con la impresión del navegador. Implementación COMPLETE; disponibilidad LOCAL; verificación PASS en Chromium y en una pestaña del Pixel 8 Pro. Es independiente de FIN-MANAGER.

- **Limitación:** en el Pixel 8 Pro, Android propone papel «Carta» aunque el documento pide A4. La aplicación indica que se elija A4.
- **Pendiente (NOT RUN):** informe desde la PWA instalada; PDF sin conexión en modo avión; Safari, iOS y Firefox.

## FM-04.1, SEO-01 y GEO-01

- **FM-04.1:** protección frente a duplicados al copiar de la evaluación. COMPLETE; disponibilidad DISABLED (va con el gestor).
- **SEO-01 y GEO-01:** metadatos, `robots.txt`, sitemap condicionado al dominio y página de método en español e inglés ([SEO-GEO-STRATEGY.md](SEO-GEO-STRATEGY.md)). COMPLETE en local; sin publicar. Pendiente: dominio de producción, decisión sobre rastreadores de entrenamiento y URL en inglés para la portada y «Acerca de».
- **GEO-02:** política de rastreadores. COMPLETE en local; sin publicar.
- **RELEASE-06:** consolida REPORT-01, UX-10, ABOUT-01, IP-01, SEO-01, GEO-01, GEO-02 y las mejoras del gestor (que sigue desactivado). PREPARADO; publicación pendiente de autorización ([STATUS.md](STATUS.md)).
- **DARK-01:** tema oscuro opcional. NOT STARTED, futuro. Hoy solo existe el claro.

## Apoyo voluntario

**ABOUT-01:** «Acerca de» profesional, norma permanente del producto. Implementado en local el 1 de enero de 2027; el aviso legal y la revisión profesional de los textos siguen pendientes.

**IP-01:** derechos de autor y licencias, norma permanente. Implementado en local el 1 de enero de 2027. Pendiente de decisión: protección del logotipo generado con IA, marca «ENCLARO» y revisión legal ([COPYRIGHT.md](../COPYRIGHT.md)).

**MON-01 y MON-01B:** enlace a [Ko-fi](https://ko-fi.com/josecarlosdev) (PayPal), sin recompensas, SDK ni seguimiento, en «Acerca de» y en el README. Commits `f804875` y `a70d02f`. Aprobado por la persona propietaria para la web (31 de diciembre de 2026).

| Situación                       | Estado                                             |
| ------------------------------- | -------------------------------------------------- |
| Implementado                    | Sí                                                 |
| Visible en desarrollo           | Sí                                                 |
| Activado en staging             | No (la página «Acerca de» sí se ve, sin enlace)    |
| Activado públicamente en la web | No. El enlace del README, en GitHub, sí es público |
| Aplicaciones nativas            | No; requiere revisar las políticas de cada tienda  |

Implementación COMPLETE; disponibilidad DISABLED; cumplimiento y destino BLOCKED.

## Calidad, privacidad y publicación

| Fase                   | Contenido                                                                            | Implementación     | Disponibilidad | Verificación                                               |
| ---------------------- | ------------------------------------------------------------------------------------ | ------------------ | -------------- | ---------------------------------------------------------- |
| QA-01                  | Fallo intermitente de `npm test`                                                     | COMPLETE           | NOT APPLICABLE | PASS                                                       |
| QA-02                  | Dispositivo real                                                                     | COMPLETE           | NOT APPLICABLE | PASS (un fallo corregido)                                  |
| QA-03A                 | Precisión del diagnóstico                                                            | COMPLETE           | STAGING        | PASS                                                       |
| QA-04                  | Coherencia de extremo a extremo                                                      | COMPLETE           | STAGING        | PASS                                                       |
| QA-FINAL               | Pixel, TalkBack, Safari, Firefox, escalado, PWA, personas y escenarios               | PARTIAL            | NOT APPLICABLE | Parte local PASS; TalkBack, Safari real y personas NOT RUN |
| Privacidad y seguridad | Sin registro, almacenamiento, peticiones externas ni secretos; cabeceras y `noindex` | COMPLETE (técnica) | STAGING        | PASS técnico; revisión legal BLOCKED                       |
| DEPLOY-01 y DEPLOY-02  | Repositorio conectado a Netlify y despliegue continuo                                | COMPLETE           | STAGING        | PASS                                                       |
| RELEASE-01             | Informe de diagnóstico (`604b915`)                                                   | COMPLETE           | STAGING        | PASS                                                       |
| RELEASE-02             | Plan de mejora (`d9f47b2`)                                                           | COMPLETE           | STAGING        | PASS                                                       |
| RELEASE-03             | Coherencia financiera; puntuación y apoyo desactivados (`f804875`)                   | COMPLETE           | STAGING        | PASS                                                       |
| Tras RELEASE-03        | S1–S8, P07.2 y «Acerca de» (`108952f`, `a70d02f`)                                    | COMPLETE           | STAGING        | PASS                                                       |
| RELEASE-04             | P07.3 (desactivada), P08, UX-07, UX-08 (`b926f30`, `8b18534`)                        | COMPLETE           | STAGING        | PASS                                                       |
| RELEASE-05             | Español e inglés, CODE-DOC-01 y QA-05 (`d0ac3a3`)                                    | COMPLETE           | STAGING        | PASS                                                       |
| SEC-01                 | Seguridad de dependencias                                                            | COMPLETE           | NOT APPLICABLE | PASS, con riesgo documentado                               |
| LEGAL-01               | Revisión legal: crédito al consumo, aviso legal y apoyo                              | PARTIAL            | NOT APPLICABLE | Preparada; revisión jurídica NOT RUN                       |
| FIN-01                 | Validación financiera experta                                                        | PARTIAL            | NOT APPLICABLE | Dosier preparado; revisión NOT RUN                         |
| FINAL-RELEASE          | Publicación final                                                                    | BLOCKED            | NOT APPLICABLE | NOT RUN                                                    |

### Verificación de RELEASE-05

1 de enero de 2027, <https://enclaro-staging.netlify.app>, commit `d0ac3a3`. Detalle en [STATUS.md](STATUS.md#release-05-staging-actualizado-1-de-enero-de-2027).

### Verificación de RELEASE-04

1 de enero de 2027, <https://enclaro-staging.netlify.app>, commit `8b18534`. Detalle en [TESTING.md](TESTING.md#release-04-1-de-enero-de-2027).

### Requisitos de FINAL-RELEASE

- Validación financiera experta y revisión legal, incluido el crédito al consumo: el Real Decreto-ley 44/2026 deroga la Ley 16/2011 con efectos del **25 de enero de 2027**. Ver [LEGAL-01](LEGAL-01-PREPARATION.md), incluida la duda sobre el asesoramiento reservado.
- Pruebas con personas, TalkBack, Safari, Firefox y texto ampliado.
- Configuración de producción: dominio, rama, `noindex` e indexación.
- Decisión expresa sobre cada función desactivada.
- Auditoría de dependencias: `npm audit --omit=dev` avisa de 6 vulnerabilidades (2 altas) en herramientas de compilación.
- Documentación al día, incluido el README.

### Identificadores y alias

Se conservan los existentes; no se renumera.

| Identificador | Alias o aclaración                                                   |
| ------------- | -------------------------------------------------------------------- |
| BRAND-01      | El encargo de marca también se llamó «P01»; no es la fase P01        |
| P08           | Desde ahora, la PWA                                                  |
| FINAL-RELEASE | Antes «preparación de despliegue», numerada P05, P06, P07, P08 y P09 |
| DEPLOY-02     | Lo que algunos encargos llaman «RELEASE-01» (conexión con Netlify)   |
| QA-03A        | No existe otra QA-03                                                 |

## Apoyo voluntario: requisitos pendientes

**Qué falta para publicarlo** (consultas del 31 de diciembre de 2026):

- **Aviso legal:** el [artículo 10 de la LSSI-CE](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758) pide nombre, domicilio o residencia, correo electrónico y NIF, entre otros datos, a quien presta servicios que sean actividad económica; la ley incluye servicios gratuitos para quien los usa si lo son para quien los presta. Pedir apoyo puede convertir la web en eso. Hoy solo figura «Jose Carlos Dev». Decidir con una asesoría si aplica y, si aplica, publicar los datos.
- **IRPF y alta:** sin resolver si son rendimientos de actividad y si exigen alta censal. No se encontró criterio oficial leído.
- **IVA:** resúmenes no oficiales citan la consulta DGT V5110-26 (propinas voluntarias sin contraprestación, no sujetas). Sin leer el original: confirmarlo.
- **Privacidad:** según sus [condiciones](https://more.ko-fi.com/terms) y su [política](https://more.ko-fi.com/privacy), Ko-fi y quien recibe el apoyo son responsables independientes. La página ya avisa de que es un servicio externo; falta decidir qué datos de aportaciones conserva quien las recibe e informar de ello.
- **Destino:** Ko-fi rechaza la consulta automática (403). La persona propietaria debe abrirlo y confirmar que es su página y que PayPal está configurado.

Resuelto todo, poner `SUPPORT_COMPLIANCE_VERIFIED = true` en `src/lib/support.ts`.

**Aplicaciones nativas (no existen):** es otra decisión y el enlace web no se traslada. [Google Play](https://support.google.com/googleplay/android-developer/answer/10281818) no exige su facturación para propinas que llegan íntegras y no desbloquean nada, pero también prohíbe llevar desde la app a otros métodos de pago fuera de sus excepciones. [Apple](https://developer.apple.com/app-store/review/guidelines/) (3.1.1, 3.2.1 y 3.2.2; lectura parcial) trata las propinas con compra integrada. Hasta aclararlo, sin enlace en apps: una compilación nativa debe definir `PUBLIC_APP_PLATFORM=android` o `ios`, que lo oculta siempre.

## Alcance futuro (fuera de la primera versión web/PWA)

NOT STARTED: aplicación Android y Google Play, aplicación iOS y App Store, localización financiera internacional y más idiomas y monedas.

## FIN-MANAGER: organizador de finanzas (después de la primera versión estable)

Diseño simplificado con FM-UX-01 y FM-02, FM-03, FM-04, FM-06 y UX-09 implementados en local el 1 de enero de 2027, **desactivado en las compilaciones públicas**. Aprobado desarrollarlo antes de FINAL-RELEASE; publicarlo, no. Documentos: [especificación](FM-01-FINANCIAL-MANAGER-SPEC.md), [datos](FM-01-DATA-MODEL.md) y [experiencia de uso](FM-01-UX.md).

Cuatro secciones (Inicio, Presupuesto, Evolución y Ajustes); un movimiento pide concepto, importe y frecuencia.

| Entrega  | Fase  | Contenido                                                                | Implementación |
| -------- | ----- | ------------------------------------------------------------------------ | -------------- |
| Diseño   | FM-01 | Especificación, modelo de datos y diseño de uso                          | COMPLETE       |
| Primera  | FM-02 | Consentimiento, datos, movimientos, reutilizar evaluación, copia cifrada | COMPLETE       |
| Primera  | FM-03 | Presupuesto mensual y anual automático                                   | COMPLETE       |
| Primera  | FM-06 | Previsto frente a real                                                   | COMPLETE       |
| Primera  | FM-04 | Presupuesto mensual y anual: resumen, categorías, importes reales        | COMPLETE       |
| Primera  | UX-09 | Experiencia móvil con cuatro secciones                                   | COMPLETE       |
| Primera  | UX-10 | «Salud financiera» y «Mis finanzas» integradas                           | COMPLETE       |
| Segunda  | FM-07 | Objetivos de ahorro                                                      | NOT STARTED    |
| Segunda  | FM-08 | Evolución: previsto y real hechos; falta el saldo a fin de mes           | PARTIAL        |
| Aplazada | FM-10 | Calendario y vencimientos                                                | NOT STARTED    |
| Aplazada | FM-05 | Previsión diaria y avisos                                                | NOT STARTED    |
| Incluida | FM-09 | Copia de seguridad, dentro de FM-02; CSV aplazado                        | COMPLETE       |

**Añadido tras QA-05 (solo registrado):** seguimiento de acciones, calendario de pagos, planificación de ingresos estacionales y seguimiento privado de la evolución financiera.

El 1 de enero de 2027 el identificador FM-04 pasó al presupuesto mensual y anual; el calendario aplazado es ahora FM-10. Pendiente en todo el gestor: pruebas con personas, TalkBack, Safari, iOS y revisión experta.

## INT: interoperabilidad con TEMVI

Extensión futura y opcional, aplazada por FM-UX-01. Diseño en [INT-01](INT-01-TEMVI-INTEGRATION.md). No se ha modificado TEMVI.

| Fase   | Contenido                                               | Cambia TEMVI | Implementación |
| ------ | ------------------------------------------------------- | ------------ | -------------- |
| INT-01 | Diseño y formato de intercambio versión 1               | No           | COMPLETE       |
| INT-02 | Exportar recordatorios a calendario (ICS)               | No           | NOT STARTED    |
| INT-03 | Enlace de Android al formulario actual de TEMVI         | No           | NOT STARTED    |
| INT-04 | TEMVI recibe el archivo versionado con confirmación     | Sí           | NOT STARTED    |
| INT-05 | Prevención de duplicados en TEMVI                       | Sí           | NOT STARTED    |
| INT-06 | Cambios y cancelaciones                                 | Sí           | NOT STARTED    |
| INT-07 | Enlaces verificados y comprobación de extremo a extremo | Sí           | NOT STARTED    |

**Principios:** móvil primero; mínima introducción manual; reutilizar datos de la evaluación solo con aprobación expresa; calcular solos los equivalentes periódicos y las reservas; distinguir previsto, reservado, pendiente y pagado; sin doble contabilidad; detectar faltas de liquidez antes del vencimiento; sin registro ni conexión bancaria obligatorios; presupuestos personales y del hogar; español e inglés.

**Arquitectura:** módulo opcional, separado y con datos en el dispositivo. La evaluación anónima no cambia. Guardar datos financieros exige antes un diseño aprobado de privacidad, seguridad, borrado y copia de seguridad, porque hoy la regla es no guardar nada.

**Límites de plataforma a documentar:** una web instalada no garantiza avisos puntuales con la aplicación cerrada sin un servidor de notificaciones; en iOS las notificaciones web exigen tener la aplicación en la pantalla de inicio; el almacenamiento del navegador puede borrarse. Comprobarlo con documentación oficial al planificar.
