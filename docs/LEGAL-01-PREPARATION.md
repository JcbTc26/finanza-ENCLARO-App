# LEGAL-01 — Preparación de la revisión legal

**Estado: preparado el 1 de enero de 2027. No es un dictamen ni lo ha revisado una persona jurista.** Recoge lo comprobado en el código y en fuentes públicas, y lo que debe decidir una asesoría.

## 1. Prioridad: asesoramiento y crédito al consumo

El [Real Decreto-ley 44/2026](https://www.boe.es/buscar/act.php?id=BOE-A-2026-24702) (BOE 25 de noviembre; [convalidado](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-27041), resolución de 22 de diciembre) entra en vigor el **25 de enero de 2027** y deroga la Ley 16/2011. Leído por tramos en el texto consolidado, con una herramienta automática.

| Artículo | Qué dice                                                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.a      | Asesoramiento en materia de deudas: asistencia «personalizada e independiente» a quien tenga o pueda tener dificultades, por operadores profesionales                     |
| 2.ah     | Asesoramiento de contratos de crédito: «todo asesoramiento personalizado a un consumidor» sobre operaciones de crédito                                                    |
| 64.1–3   | Solo pueden prestarlo prestamistas e intermediarios, con excepciones (profesiones reguladas, administradores concursales, asesores de deudas no comerciales, autorizados) |
| 64.4     | Solo quien presta ese servicio puede usar «asesor», «asesoría», «asesoramiento» o similares en su publicidad                                                              |
| 65       | Asesoramiento independiente en deudas; su aplicación depende de un real decreto posterior                                                                                 |

**Pregunta para la asesoría.** El plan de ENCLARO adapta opciones a las cifras de cada persona e incluye algunas sobre deudas (amortizar, reunificar, hablar con la entidad). No presta, no intermedia, no cobra ni propone contratos concretos, y avisa de que no es asesoramiento. ¿Queda fuera de los artículos 2.a, 2.ah y 64, o es una actividad reservada? No se ha encontrado una exclusión expresa de la información educativa. La respuesta condiciona el plan de mejora.

**Pendiente de leer:** artículos 21–25 y la disposición adicional primera.

### Otros cambios

- Reembolso anticipado (art. 46): total o parcial; compensación máxima del 1 % o 0,5 %, con excepciones.
- Tope de TAE (art. 70) desde el 25 de febrero de 2027; revolving no activable por defecto (art. 59.3).
- Los contratos anteriores conservan, en general, su régimen (disposición transitoria primera).

La aplicación no muestra porcentajes, comisiones ni derechos concretos de crédito al consumo: «puede haber una comisión por pagar antes: mira el contrato» sigue siendo válido. El enlace del Banco de España sobre revolving (2020) es anterior al cambio.

## 2. Tratamiento de datos

| Lo que se afirma                                      | Comprobación                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Sin registro, correo, teléfono ni banco               | No hay esos campos en el código                                                                     |
| Las respuestas no se guardan                          | Sin cookies, IndexedDB ni almacenamiento de sesión; `localStorage` solo `enclaro-lang`. Pixel 8 Pro |
| Las respuestas no se envían                           | `connect-src 'none'` en cada página; ninguna petición externa en las pruebas                        |
| Recargar borra la evaluación                          | Probado, también sin conexión                                                                       |
| La caché solo guarda archivos de la aplicación        | 30 archivos revisados en el Pixel                                                                   |
| El nombre no entra en cálculos ni en «Para compartir» | Pruebas automáticas                                                                                 |

### Lo que falta de transparencia

- No hay un **aviso de privacidad ni aviso legal** visible con responsable y contacto. Hoy solo figura «Jose Carlos Dev».
- La web no dice que **Netlify**, como alojamiento, recibe las peticiones y puede registrar IP, navegador y ruta. Sus condiciones, plazos, ubicación de los datos y contrato de encargo no se han revisado.
- Las respuestas incluyen datos sensibles para la persona (deudas, embargos). Confirmar que, al no salir del dispositivo, ENCLARO no los trata como responsable.
- La opción de recordar el idioma: confirmar que no requiere aviso de cookies (es una elección expresa y técnica).

No se ha redactado ningún aviso: requiere datos de identidad y una decisión de la persona propietaria.

## 3. Finalidad educativa y limitaciones

Visible hoy: «Es educativo: no es asesoramiento financiero» (Acerca de); «No es asesoramiento legal, fiscal ni de inversión» (informe); el plan añade que no garantiza resultados; la portada dice que no pone nota ni recomienda productos o inversiones. Los textos existen en español e inglés; el inglés no lo ha revisado una persona nativa.

Confirmar: si basta con esos avisos, dónde deben ir y si hacen falta condiciones de uso, edad mínima o una limitación de responsabilidad.

## 4. Referencias oficiales (1 de enero de 2027)

Los 18 enlaces de la aplicación responden. Contenido contrastado en las diez páginas que sostienen cifras o requisitos visibles:

| Fuente                                                    | Resultado  | Observación                                                                     |
| --------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| Banco de España, IEF primavera y otoño 2025 (40 % y 30 %) | Respaldado | Sobre renta bruta                                                               |
| Finanzas para Todos, sesión 4 (tres a seis meses)         | Respaldado | «Depende de las circunstancias»                                                 |
| Banco de España: revolving, reclamaciones, hipotecas      | Respaldado | El código de 2022 ya venció según la página; la aplicación solo cita el de 2012 |
| Derechos Sociales: servicios sociales                     | Respaldado |                                                                                 |
| Justicia: asistencia jurídica gratuita                    | Respaldado | La página aún muestra el IPREM de 2023; no usamos cifras                        |
| Inclusión: Ingreso Mínimo Vital                           | Respaldado | Muestra cuantías de 2026; no usamos cifras                                      |
| MITECO: bono social                                       | Respaldado | Los descuentos cambian en 2027; no usamos cifras                                |

No revisado: el contenido de Seguridad Social, Agencia Tributaria y Ley Concursal (la aplicación ya dice que no se han leído y no los muestra como verificados), las fuentes de la preparación financiera (desactivada) ni ayudas autonómicas o municipales. Los recursos verificados caducan en la aplicación el 29 de junio de 2027.

## 5. Apoyo voluntario (Ko-fi)

Desactivado (`SUPPORT_COMPLIANCE_VERIFIED = false`). El enlace del README en GitHub sí es público. Pendiente, sin cambios respecto a [ROADMAP.md](ROADMAP.md#apoyo-voluntario-requisitos-pendientes):

- [ ] LSSI-CE art. 10: si pedir apoyo obliga a publicar nombre, domicilio, correo y NIF.
- [ ] IRPF y alta censal.
- [ ] IVA: fuentes secundarias indican que la consulta DGT V5110-26 (3 de julio de 2026) excluye las propinas voluntarias de la base imponible. Falta leer el original.
- [ ] Privacidad: qué datos de quien aporta conserva quien los recibe.
- [ ] La persona propietaria debe abrir la página de Ko-fi y confirmar que es suya y que PayPal funciona.

## 6. Otros puntos

- Accesibilidad: el objetivo es WCAG 2.2 AA; no está auditada. Confirmar si se aplica alguna obligación legal.
- Marca «ENCLARO»: no se ha comprobado su disponibilidad registral.
- Antes de producción: quitar `noindex` solo después de cerrar esta revisión.
