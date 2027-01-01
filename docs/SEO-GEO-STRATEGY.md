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

Staging sigue con `X-Robots-Tag: noindex, nofollow` (`netlify.toml`). `robots.txt` no bloquea a los buscadores: tienen que poder leer la página para ver el `noindex`. Antes de producción hay que quitar la cabecera y definir `PUBLIC_SITE_URL`.

## Datos privados

Las respuestas de la evaluación y el presupuesto viven en el navegador de cada persona y nunca llegan al servidor, así que ningún rastreador puede leerlos.

## Marcado

JSON-LD `WebApplication` en la portada y `WebPage` en la página de método, solo con datos visibles. Sin valoraciones ni reseñas. Sin `llms.txt`: Google indica que su buscador no lo usa.

## Rastreadores (GEO-02)

Política aprobada el 1 de enero de 2027: permitir el descubrimiento y la indexación en buscadores y asistentes, y rechazar el entrenamiento donde el proveedor ofrezca un token propio. Se define en `scripts/seo.mjs`. Documentación oficial consultada el mismo día.

| Proveedor    | Permitido (búsqueda o petición de una persona) | Bloqueado (entrenamiento o datos)      |
| ------------ | ---------------------------------------------- | -------------------------------------- |
| Google       | `Googlebot`                                    | `Google-Extended`                      |
| Microsoft    | `Bingbot`                                      | Sin token propio                       |
| OpenAI       | `OAI-SearchBot`                                | `GPTBot`                               |
| Anthropic    | `Claude-SearchBot`, `Claude-User`              | `ClaudeBot`                            |
| Perplexity   | `PerplexityBot`                                | No declara rastreador de entrenamiento |
| Apple        | `Applebot`                                     | `Applebot-Extended`                    |
| Meta         | `meta-webindexer`                              | `meta-externalagent`                   |
| Amazon       | `Amzn-SearchBot`                               | `Amazonbot`                            |
| Mistral      | `MistralAI-Index`                              | `MistralAI-Training`                   |
| DuckDuckGo   | `DuckAssistBot`                                |                                        |
| Common Crawl |                                                | `CCBot`                                |

Los demás quedan permitidos por `User-agent: *`.

**Consecuencias y límites**

- `robots.txt` es una petición, no un control de acceso. No protege nada: la protección es que las respuestas, presupuestos e informes nunca salen del dispositivo.
- `Google-Extended` también controla el uso del contenido para fundamentar respuestas en productos de Google ajenos al buscador. No afecta a la inclusión ni al orden en Google Search.
- `meta-externalagent` y `Amazonbot` sirven para entrenar y para otros usos; se bloquean enteros porque su búsqueda tiene un rastreador aparte.
- `CCBot` crea un archivo público que se usa, entre otras cosas, para entrenar; no es un buscador.
- **Bing:** no documenta un token para separar entrenamiento y búsqueda. Su control son las etiquetas `noarchive` o `nocache`, que también recortan lo que muestran sus respuestas con IA. No se usan. No se pudo leer su lista oficial de rastreadores.
- Las peticiones iniciadas por una persona (`ChatGPT-User`, `Perplexity-User` y similares) pueden ignorar `robots.txt`.
- `Bytespider` no tiene documentación oficial localizada y no se nombra.
- Bloquear no retira lo ya recogido. El repositorio público de GitHub no lo cubre este archivo.

Fuentes: [OpenAI](https://developers.openai.com/api/docs/bots), [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Perplexity](https://docs.perplexity.ai/guides/bots), [Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers), [requisitos de Google para sus funciones de IA](https://developers.google.com/search/docs/appearance/ai-features), [Apple](https://support.apple.com/en-us/119829), [Microsoft](https://blogs.bing.com/webmaster/september-2023/Announcing-new-options-for-webmasters-to-control-usage-of-their-content-in-Bing-Chat), [Meta](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/), [Amazon](https://developer.amazon.com/amazonbot), [Mistral](https://docs.mistral.ai/robots/), [DuckDuckGo](https://duckduckgo.com/duckduckgo-help-pages/results/duckassistbot), [Common Crawl](https://commoncrawl.org/ccbot).

## Límites

- La portada y «Acerca de» no tienen dirección propia en inglés, y un rastreador que ejecute JavaScript con el navegador en inglés las verá traducidas en la misma dirección.
- La aparición en funciones de IA de Google exige que la página esté indexada y, según Google, activada en Search Console; nada de esto se ha hecho.
- Nada se ha comprobado con herramientas de buscadores: no hay sitio público indexable.
