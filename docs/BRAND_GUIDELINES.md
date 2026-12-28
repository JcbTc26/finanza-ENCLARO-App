# Guía de marca ENCLARO

Nombre: ENCLARO (en el logotipo, «EnClaro»). Lema: «Tus finanzas, sin filtros.».

## Logotipo

Los archivos vectoriales están en `public/brand/`. Los originales de `docs/logos` no se modifican.

| Archivo                               | Composición                               | Uso                              |
| ------------------------------------- | ----------------------------------------- | -------------------------------- |
| `enclaro-logo-horizontal.svg`         | Símbolo, nombre, lema y trazo en línea    | Pie, documentos, piezas anchas   |
| `enclaro-logo-horizontal-compact.svg` | Símbolo y nombre                          | Cabecera y tamaños pequeños      |
| `enclaro-logo-stacked.svg`            | Composición vertical completa             | Portada, pantallas de bienvenida |
| `enclaro-symbol.svg`                  | Arco, barras y hoja                       | Espacios reducidos               |
| `enclaro-app-icon.svg`                | Símbolo sobre blanco, sin esquinas curvas | Base de iconos de app            |
| `enclaro-favicon.svg`                 | Símbolo sobre blanco con esquinas curvas  | Pestaña del navegador            |

Iconos derivados: `favicon-32.png`, `apple-touch-icon.png` (180 px), `icon-192.png` e `icon-512.png`, declarados en `public/manifest.webmanifest`.

### Reglas

- No redibujar, rotar, recolorear por partes ni volver a teclear el nombre: las letras son trazados, no texto en Manrope.
- Dejar alrededor un margen mínimo igual al ancho de una barra del símbolo.
- Ancho mínimo recomendado: 136 px para la versión compacta y 240 px para la horizontal con lema.
- Sobre fondos oscuros, usar la versión monocroma blanca (`BrandLogo inverse`).
- El logotipo conserva sus degradados originales. Esos verdes pertenecen solo al logotipo y no son colores de interfaz.

### Procedencia y fidelidad

- Los contornos se han trazado desde `EnClaro Financial Logo with Green Swoosh-2.png` y los degradados se han muestreado de ese mismo archivo. Son reconstrucciones vectoriales, no el archivo maestro del diseñador.
- La composición horizontal ajusta cada bloque a las medidas de `EnClaro Logo with Green Swoosh and Tagline-3.png`. Los dos originales no comparten proporciones exactas, así que el símbolo horizontal es algo más estrecho que el apilado.
- `ENCLARO Financial Wellness Styleboard.png` muestra un logotipo distinto (hoja con barras y «ENCLARO» en mayúsculas) y otra paleta. No se ha utilizado.

### En aplicaciones móviles

- iOS: exportar `enclaro-app-icon.svg` a 1024 × 1024 px sin transparencia; el sistema aplica la máscara.
- Android: el símbolo del icono queda dentro de la zona segura central. Para un icono adaptativo, separar el fondo blanco (capa trasera) del símbolo (capa delantera).

## Color

Valores canónicos en `src/styles/tokens.css`.

| Token                | Valor     | Uso                                       | Contraste sobre blanco |
| -------------------- | --------- | ----------------------------------------- | ---------------------- |
| `--color-primary`    | `#0F5D4F` | Acciones, enlaces, títulos                | 7,78                   |
| `--color-secondary`  | `#2E8B73` | Texto grande, bordes de controles         | 4,15                   |
| `--color-support`    | `#CFE8DE` | Fondos suaves y bordes decorativos        | No usar para texto     |
| `--color-accent`     | `#F5C26B` | Detalles; texto o foco sobre verde oscuro | No usar sobre claro    |
| `--color-deep`       | `#123B32` | Texto principal y fondos oscuros          | 12,37                  |
| `--color-background` | `#F8FAF7` | Fondo de página                           | —                      |
| `--color-white`      | `#FFFFFF` | Superficies                               | —                      |
| `--color-success`    | `#39816B` | Estado correcto                           | 4,64                   |
| `--color-warning`    | `#B77927` | Aviso                                     | 3,63                   |
| `--color-danger`     | `#B64D48` | Error o riesgo                            | 5,07                   |

`--color-text-muted` y `--color-support-soft` son mezclas de estos colores con blanco; no añaden tonos nuevos.

- Proporción orientativa: 70 % superficies claras, 20 % verdes corporativos, 10 % acentos.
- `--color-secondary` y `--color-warning` no alcanzan 4,5:1: solo para texto grande (desde 24 px, o 18,66 px en negrita) o elementos gráficos. El texto de aviso debe ir en `--color-deep`.
- `--color-success` sobre `--color-background` da 4,42: para texto normal, usarlo sobre blanco.
- Un estado o riesgo financiero nunca se comunica solo con color: añadir texto e icono.

## Tipografía

Manrope autoalojada: 400, 500, 600 y 700. Escala en `src/styles/typography.css`; las cifras financieras usan la clase `.figure` (cifras tabulares).

## Tono visual

Calmado y cercano: fondos claros, mucho aire, tarjetas redondeadas, sombras suaves, iconos de línea (trazo de 1,7 a 2 px, extremos redondeados) y animaciones breves que respetan el movimiento reducido.
