# SEO y descubrimiento en buscadores con IA (SEO-01 y GEO-01)

Objetivo: que un buscador o un asistente pueda leer con exactitud qué es ENCLARO. No hay garantía de posición, cita ni recomendación.

## Qué se publica

| Página                            | Idioma                           | Indexable |
| --------------------------------- | -------------------------------- | --------- |
| `/`                               | Español (cambia en el navegador) | Sí        |
| `/acerca-de/`                     | Español (cambia en el navegador) | Sí        |
| `/como-funciona/`                 | Español, fijo                    | Sí        |
| `/en/how-it-works/`               | Inglés, fijo                     | Sí        |
| `/evaluacion/`, `404`, `/gestor/` |                                  | No        |

La página de método reúne propósito, funciones activas, metodología, fórmulas, fuentes oficiales, límites y quién desarrolla la aplicación. Las funciones desactivadas no se mencionan.

## Dominio y canónicas

No hay dominio de producción. `PUBLIC_SITE_URL` (un origen `https`) activa en la compilación las canónicas, `hreflang`, `og:url`, `og:image`, la `url` del JSON-LD y `sitemap.xml`. Sin ella no se genera ninguno. No la definas en staging.

## Indexación

Staging sigue con `X-Robots-Tag: noindex, nofollow` (`netlify.toml`). `robots.txt` no bloquea nada: un rastreador tiene que poder leer la página para ver el `noindex`. Antes de producción hay que quitar la cabecera y definir `PUBLIC_SITE_URL`.

## Datos privados

Las respuestas de la evaluación y el presupuesto viven en el navegador de cada persona y nunca llegan al servidor, así que ningún rastreador puede leerlos.

## Marcado

JSON-LD `WebApplication` en la portada y `WebPage` en la página de método, solo con datos visibles. Sin valoraciones ni reseñas. Sin `llms.txt`: Google indica que su buscador no lo usa.

## Rastreadores (documentación oficial, consultada el 1 de enero de 2027)

| Token                                                | Uso                       | `robots.txt`                              |
| ---------------------------------------------------- | ------------------------- | ----------------------------------------- |
| `Googlebot`, `Applebot`                              | Búsqueda                  | Lo respetan                               |
| `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot` | Búsqueda con IA           | Se controlan con él                       |
| `ChatGPT-User`, `Perplexity-User`                    | Petición de una persona   | Puede no aplicarse                        |
| `Claude-User`                                        | Petición de una persona   | Anthropic indica que sus bots lo respetan |
| `GPTBot`, `ClaudeBot`                                | Entrenamiento             | Lo respetan                               |
| `Google-Extended`, `Applebot-Extended`               | Control del entrenamiento | Solo es un token; no rastrea              |

Fuentes: [OpenAI](https://developers.openai.com/api/docs/bots), [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Perplexity](https://docs.perplexity.ai/guides/bots), [Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers), [Apple](https://support.apple.com/en-us/119829) y [requisitos de Google para sus funciones de IA](https://developers.google.com/search/docs/appearance/ai-features).

**Decisión actual:** no se bloquea ninguno (como hasta ahora, sin `robots.txt`). **Pendiente de la persona propietaria:** permitir o no los de entrenamiento, dado que el software es propietario.

## Límites

- La portada y «Acerca de» no tienen dirección propia en inglés, y un rastreador que ejecute JavaScript con el navegador en inglés las verá traducidas en la misma dirección.
- La aparición en funciones de IA de Google exige que la página esté indexada y, según Google, activada en Search Console; nada de esto se ha hecho.
- Nada se ha comprobado con herramientas de buscadores: no hay sitio público indexable.
