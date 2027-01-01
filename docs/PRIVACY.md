# Privacidad

Describe el código actual. No hace falta registrarse y no se pide correo ni teléfono.

## Portada

- No tiene formularios ni campos.
- No existe registro ni conexión con cuentas bancarias.
- El código no incluye analítica ni píxeles, y no escribe cookies ni `sessionStorage`. En `localStorage` solo guarda la preferencia de idioma (`enclaro-lang`, «es» o «en»), y solo si la persona la elige.
- La fuente Manrope y las imágenes se sirven desde el mismo origen. Una prueba comprueba que la portada no hace peticiones a terceros.

## Selección de modo (`/evaluacion`)

Tras elegir el modo se puede escribir un nombre de pila, que es opcional. Solo personaliza textos: vive en memoria, no se guarda ni se envía y no aparece en la vista para compartir.

El modo elegido se guarda solo en memoria: no va a la URL, cookies ni almacenamiento, y se borra al recargar. El historial del navegador guarda únicamente el número de paso.

## Cuestionario

- Todas las pantallas de `/evaluacion` avisan: «Si cierras o recargas la página, pierdes las respuestas.»
- Las respuestas financieras están **solo en memoria**. No hay guardado ni recuperación: recargar, cerrar o salir las borra. El navegador pide confirmación antes (en algunos móviles este aviso no aparece).
- Guardar el progreso exigiría almacenar datos sensibles en el dispositivo; no está aprobado y queda como decisión pendiente.
- El resumen provisional se calcula en el navegador con las respuestas en memoria; no se guarda ni se envía.
- La pregunta sobre embargos, desahucios o concursos es opcional y avisa de que puede verse en los resultados del hogar.
- El motor de diagnóstico es local, no guarda ni envía nada y construye la vista compartida solo con hallazgos del hogar. Los enlaces de ayuda son enlaces normales sin datos; el informe los muestra ante problemas urgentes.
- No se piden identificadores. El nombre propio es opcional, vive solo en memoria, no entra en ningún cálculo y solo aparece en las vistas propias del informe. Las demás personas del hogar aparecen como «Adulto B» o «Dependiente 1».
- En combinado, «Tu hogar» y «Para compartir» no leen respuestas personales. «Para compartir» además no muestra respuestas, pendientes, datos que no cuadran ni el nombre. No es un control de acceso: quien tenga el móvil puede cambiar de vista, y la pantalla lo avisa.
- Una prueba automatizada recorre el cuestionario y comprueba que no hay cookies, almacenamiento ni peticiones a terceros.
- El navegador puede conservar la página en memoria al navegar atrás o adelante; en un dispositivo compartido conviene cerrar la pestaña.

Antes de afirmar en la interfaz que los datos no salen del dispositivo, habrá que verificarlo en el alojamiento real.

## Staging en Netlify

- Las respuestas no se envían: la aplicación no hace peticiones con ellas y la política `connect-src 'none'` de cada página impide `fetch`, XHR y balizas. La cabecera permite `'self'` solo para que el service worker descargue los archivos de la aplicación. No impide una navegación normal, así que no es una garantía absoluta.
- Netlify, como alojamiento, recibe las peticiones de las páginas y puede registrar IP, navegador y ruta. Sus plazos y condiciones no se han revisado.
- No se activa analítica. `noindex` no es control de acceso: quien tenga la URL puede entrar.
- Quien pruebe puede usar cifras inventadas.

## Antes de desplegar

Revisar la configuración del alojamiento, sus registros (un servidor suele registrar direcciones IP) y las cabeceras de seguridad; quedan fuera del repositorio.

## Plan de mejora

Las cifras escritas en las simulaciones (incluidas condiciones de deudas) se quedan en la memoria de la pantalla: no modifican respuestas, no se guardan y no se envían.

## Preparación financiera y apoyo voluntario

- La preparación financiera (P07) solo existe como vista previa de desarrollo. Sus respuestas opcionales viven solo en memoria; horizonte, tolerancia y conocimientos son de quien responde y no entran en vistas del hogar ni compartidas.
- El apoyo voluntario es un enlace a Ko-fi en «Acerca de»: sin scripts, sin peticiones previas y sin enviar datos de ENCLARO. Aún no se publica.

## Informe en PDF

- Se genera en el dispositivo con la impresión del navegador: ENCLARO no lo sube, no lo envía ni lo guarda. Funciona sin conexión.
- Contiene lo que permite la vista elegida. «Para compartir» no lleva nombre ni respuestas personales.
- El archivo que se guarda **sí** contiene cifras financieras y queda fuera del control de ENCLARO: la carpeta, sus copias en la nube y a quién se envía dependen de la persona y de su sistema. La aplicación y el propio documento lo advierten.
- Si en el diálogo se elige una impresora o un servicio de impresión, el sistema le entrega el documento.

## Aplicación instalable

- El navegador guarda en caché solo archivos de la aplicación (páginas vacías, estilos, código, fuentes e iconos), para abrirla sin conexión. Nunca respuestas, nombres, resultados ni informes.
- Cerrar o recargar borra la evaluación, también en la aplicación instalada.
- Instalarla no añade permisos, analítica ni peticiones a terceros.
