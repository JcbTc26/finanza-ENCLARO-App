# Arquitectura

## Decisiones de P00

- **Astro estático** para HTML inicial y despliegue sencillo, sin servidor de aplicación.
- **React** reservado para interacciones futuras: `StartAssessment` se conserva, pero ninguna página lo usa y la portada no carga React.
- **TypeScript estricto** con comprobación Astro y `tsc`.
- **Zod** valida el nombre opcional; esa entrada no forma parte de ningún modelo financiero.
- **CSS propio** y tokens centralizados; Manrope se incluye en el paquete y se sirve desde el mismo origen.
- **Vitest** comprueba la regla de nombre y **Playwright** comprueba los recorridos y tamaños clave.

## Flujo de datos

La portada es estática y no recoge datos. El único script cierra el menú móvil. Cuando vuelva el campo de nombre, se mantendrá en memoria, sin cookies, almacenamiento, URL ni peticiones.

## Organización

`pages` compone `layouts` y `components`; la lógica de validación reside en `lib`; el sistema visual en `styles`. Las futuras funciones de evaluación deberán añadirse de forma aislada y con pruebas específicas antes de conectarse a la interfaz.
