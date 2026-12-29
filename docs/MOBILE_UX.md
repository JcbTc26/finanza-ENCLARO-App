# Experiencia móvil (UX-02)

## Diagnóstico

| Aspecto                                 | Antes                       | Ahora                                         |
| --------------------------------------- | --------------------------- | --------------------------------------------- |
| Zonas seguras (muesca, barra de inicio) | Sin soporte                 | `viewport-fit=cover` y márgenes `env()`       |
| Objetivos táctiles                      | El logo medía 43 px de alto | Todos los enlaces y botones, 44 × 44 px o más |
| Altura de la portada a 390 px           | 3913 px                     | 3726 px                                       |
| Recorrido tipo app                      | No existía                  | Prototipo de tres pasos                       |

La portada sigue siendo una página informativa: no lleva navegación inferior porque solo hay una página y el menú ya cubre sus dos secciones.

Puntos débiles que quedan: la portada es larga en móvil y repite cuatro veces el mismo botón; la tarjeta de ejemplo ocupa más de una pantalla.

## Arquitectura de componentes

```text
src/lib/flow.ts                  reglas y validación de pasos (sin DOM ni React)
src/components/app/
  AssessmentPrototype.tsx        estado, historial y foco (página en src/prototype)
  AppHeader.tsx                  volver, logo y salir
  ProgressIndicator.tsx          «Paso n de N» y barra nativa
  PrimaryAction.tsx              botón principal
  SelectionCard.tsx              opción única (radio nativo)
  FormField.tsx                  etiqueta, ayuda y error asociados
  BottomActionArea.tsx           zona inferior fija con margen seguro
src/layouts/AppLayout.astro      sin cabecera ni pie comerciales
src/styles/app.css               estilos sobre los tokens existentes
```

## El prototipo

Con `npm run dev`, en <http://127.0.0.1:4321/prototipo/evaluacion>. **No se incluye en la compilación.**

Los pasos son de ejemplo: nombre opcional, una elección y un número inventado. No hay preguntas financieras, cálculo, puntuación ni almacenamiento. El historial del navegador guarda solo el número de paso, así que el gesto «atrás» funciona; al recargar se pierde lo escrito.

Capturas en [ux/UX-02](ux/UX-02/recorrido.png).

### Teclado móvil

- Nombre: `autocomplete="given-name"`, mayúscula inicial y tecla «siguiente».
- Cifra: `inputmode="decimal"`; admite coma o punto, sin separador de miles.
- Texto de los campos de 16 px o más, para que iOS no amplíe al enfocar.
- `interactive-widget=resizes-content` sube la zona inferior sobre el teclado en navegadores compatibles. En iOS Safari no está garantizado: falta probarlo en un dispositivo.

## PWA

| Requisito                                                 | Estado                                            |
| --------------------------------------------------------- | ------------------------------------------------- |
| Manifiesto, iconos 192 y 512, `standalone`, color de tema | Hecho                                             |
| Icono para pantalla de inicio de iOS                      | Hecho                                             |
| Icono `maskable`                                          | Declarado con el mismo archivo; probar en Android |
| Service worker y uso sin conexión                         | No hecho                                          |
| Instalación probada en dispositivo                        | No hecho                                          |

Recomendación: no añadir service worker hasta que exista la evaluación y se decida qué debe funcionar sin conexión y cómo se actualiza la caché.

## Reutilización en React Native / Expo

| Se puede reutilizar                                  | Hay que rehacer                                |
| ---------------------------------------------------- | ---------------------------------------------- |
| `lib/flow.ts`, `lib/name.ts` y sus pruebas (Zod)     | Componentes, que usan HTML                     |
| Textos, orden de pasos y reglas de accesibilidad     | CSS: `color-mix`, `clamp` y `env()` no existen |
| Valores de color, espaciado y tipografía             | Pasar los tokens de CSS a datos TypeScript     |
| SVG de marca (con `react-native-svg`, por verificar) | Navegación e historial                         |

No se ha añadido ninguna dependencia móvil.

## Sin verificar

Safari y Firefox, teléfonos reales, teclado virtual real, lectores de pantalla, zoom al 200 % y orientación horizontal del prototipo en un dispositivo.

## Cuestionario (UX-03)

- Importes relacionados en una pantalla. Cada campo tiene su periodicidad y, plegado, «No tengo la cifra exacta» (intervalo, no lo sé, no responder).
- La tecla del teclado pasa al campo siguiente; en el último, envía. Con errores, el foco va al primer campo que falla.
- Con menos de 20 rem de alto (horizontal o zoom grande con teclado) la barra inferior deja de ser fija.
- El aviso de pérdida de datos sigue en todas las pantallas del cuestionario, sin recuadro.

- Si el navegador muestra iconos de autorrelleno sobre el teclado pese a `autocomplete="off"`, la aplicación no los controla (visto en Chrome para Android).

Probado en un Pixel 8 Pro; resultados en [TESTING.md](TESTING.md). **Sin verificar:** TalkBack, Safari y Firefox.
