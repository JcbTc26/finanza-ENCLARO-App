# Privacidad

Describe el código actual de la portada.

- No hay formularios ni campos: no se pide nombre, correo, teléfono ni datos financieros.
- No existe registro ni conexión con cuentas bancarias.
- El código no incluye analítica ni píxeles, y no escribe cookies, `localStorage` ni `sessionStorage`.
- La fuente Manrope y las imágenes se sirven desde el mismo origen. Una prueba comprueba que la portada no hace peticiones a terceros.

## En la evaluación futura

El nombre será opcional y solo personalizará textos. Se pedirán únicamente los datos necesarios. Antes de afirmar en la interfaz que los datos no salen del dispositivo, habrá que verificarlo técnicamente.

## Antes de desplegar

Revisar la configuración del alojamiento, sus registros (un servidor suele registrar direcciones IP) y las cabeceras de seguridad; quedan fuera del repositorio.
