# MovieAsUFeel

Recomendaciones de películas según cómo te sientes esta noche y lo que ya has visto en Letterboxd.

Conectas tu usuario de Letterboxd, eliges hasta tres estados de ánimo y, si quieres, escribes algo más concreto ("terror analógico", "algo como Hereditary", "una de Denis Villeneuve"). La app te devuelve una selección explicada: por qué encaja cada película, cuál es la que más, y cuáles ya tenías pendientes en tu lista.

## Qué hace

- **Lee tu diario de Letterboxd** (RSS público): qué géneros te gustan de verdad según tus notas, qué películas te encantaron y qué has visto ya, para no repetírtelo.
- **Ocho estados de ánimo** (feliz, melancólico, ansioso, relajado, frustrado, reflexivo, emocionado, cansado), combinables.
- **Texto libre** interpretado por un modelo de lenguaje: subgéneros, películas de referencia, directores o actores, idioma, duración o década. Si no hay modelo disponible, un analizador por reglas cubre los casos más comunes.
- **Explica cada recomendación**: "Porque te gustó X", "Coincide con «terror analógico»", "Está en tu lista", "Con duelo y soledad".
- **Mi lista**: guarda películas en el navegador y se combina con tu watchlist pública de Letterboxd. Lo que tienes pendiente aparece en las recomendaciones cuando encaja con lo que buscas.
- **Ya la vi**: marca las películas que viste antes de lo que cubre tu diario y no se te vuelven a proponer como nuevas. Se guarda en el navegador.
- **Resultados compartibles** por URL, filtros por género, orden, y "Ver otras" para una tanda nueva sin repetir.
- Ficha de cada película con tráiler, reparto y enlace a Letterboxd.

## Cómo recomienda

No hay un modelo entrenado: el motor combina varias fuentes y puntúa cada candidata.

1. **Perfil de gusto.** La afinidad por cada género se calcula frente a tu propia nota media (un 3★ de alguien que pone 4★ de media es una crítica), con más peso a lo reciente. Las películas que puntuaste alto o marcaste con corazón sirven de "semillas".
2. **Candidatas** de cinco fuentes:
   - recomendaciones de TMDB para tus semillas ("a quien le gustó X también le gustó…"),
   - películas etiquetadas con las palabras clave de tono del estado de ánimo (duelo, venganza, reconfortante…),
   - películas conocidas de los géneros del estado de ánimo (solo como relleno),
   - lo que pediste por escrito (temas, películas de ejemplo, personas),
   - tu lista.
3. **Puntuación**: gusto, encaje con el estado de ánimo (incluidos géneros que lo contradicen) y calidad con media bayesiana, para que un 9,2 con 150 votos no gane a un 8,4 con 20.000. La calidad es sobre todo un mínimo, para no recomendar siempre los mismos clásicos, y lo mucho más famoso de lo que sueles ver resta. Si los géneros no encajan con el ánimo, la película queda fuera. Si pides algo concreto, eso manda sobre el ánimo y lo que no encaja queda fuera.
4. **Segunda pasada** con palabras clave y duración de las mejores candidatas, y una selección final que evita doce versiones de la misma película.

El código está en [`src/lib/engine/recommendationEngine.ts`](src/lib/engine/recommendationEngine.ts).

## Stack

- [Next.js 15](https://nextjs.org) (App Router) y React 19
- Tailwind CSS 4 y Framer Motion
- [TMDB API](https://developer.themoviedb.org) para datos de películas
- RSS y páginas públicas de [Letterboxd](https://letterboxd.com)
- [Gemini API](https://ai.google.dev) (plan gratuito) y/o [OpenRouter](https://openrouter.ai) para el texto libre — opcionales

## Puesta en marcha

Requisitos: Node.js 20 o superior y una clave de la API de TMDB.

```bash
git clone https://github.com/JavierAnd0/MovieAsUFeel.git
cd MovieAsUFeel
npm install
cp .env.example .env
```

Rellena `.env` y arranca:

```bash
npm run dev
```

La app queda en http://localhost:3000.

### Variables de entorno

| Variable | Obligatoria | Para qué |
| --- | --- | --- |
| `TMDB_API_KEY` | Sí | Datos de películas. Se obtiene en [themoviedb.org](https://www.themoviedb.org/settings/api). |
| `GEMINI_API_KEY` | No | Interpretar el texto libre con Gemini. Clave gratuita en [Google AI Studio](https://aistudio.google.com/apikey). |
| `OPENROUTER_API_KEY` | No | Respaldo de Gemini con modelos de OpenRouter. |
| `GEMINI_MODELS` | No | Lista de modelos de Gemini a probar, separados por comas. |
| `OPENROUTER_MODELS` | No | Lo mismo para OpenRouter. |

Sin ninguna clave de modelo de lenguaje la app funciona igual; el texto libre lo interpreta el analizador por reglas, que entiende menos.

Las claves solo se usan en el servidor; nunca llegan al navegador.

### Scripts

```bash
npm run dev     # desarrollo
npm run build   # build de producción
npm run start   # servir el build
```

## Despliegue

El proyecto genera un build `standalone` y trae un [`Dockerfile`](Dockerfile) multi-etapa, pensado para [Dokploy](https://dokploy.com) o cualquier plataforma que construya imágenes Docker.

```bash
docker build -t movieasufeel .
docker run -p 3000:3000 --env-file .env movieasufeel
```

Las variables de entorno se leen en tiempo de ejecución, así que basta con definirlas en el servicio; no hace falta pasarlas al construir la imagen.

## API interna

| Ruta | Método | Descripción |
| --- | --- | --- |
| `/api/letterboxd?username=` | GET | Perfil de gusto a partir del diario público. |
| `/api/letterboxd/watchlist?username=` | GET | Watchlist pública, resuelta en TMDB. |
| `/api/recommendations` | POST | Recomendaciones para un perfil, estados de ánimo y texto libre. |
| `/api/search?q=` | GET | Búsqueda de películas. |
| `/api/movie/[id]` | GET | Ficha de una película (reparto, tráiler…). |
| `/api/popular` | GET | Pósters populares para la portada. |

## Estructura

```
src/
├── app/                 páginas (inicio, resultados, /lista) y rutas de la API
├── components/          interfaz: onboarding, resultados, ficha, buscador
├── lib/
│   ├── engine/          motor de recomendación
│   ├── letterboxd/      lectura del diario y la watchlist, perfil de gusto
│   ├── mood/            estados de ánimo y análisis del texto libre
│   ├── tmdb/            cliente de TMDB
│   └── client/          estado del navegador: sesión y Mi lista
└── types/
```

## Limitaciones

- El RSS de Letterboxd solo trae las últimas 50 entradas del diario: películas vistas hace tiempo pueden volver a recomendarse.
- La watchlist de Letterboxd se lee de su página pública, que no es una API: si Letterboxd cambia su web, dejará de cargarse (las recomendaciones siguen funcionando).
- Mi lista vive en el navegador: no se sincroniza entre dispositivos.
- Los planes gratuitos de Gemini y OpenRouter tienen límites diarios; al agotarse, el texto libre pasa al analizador por reglas.
- Los perfiles de Letterboxd tienen que ser públicos.

## Créditos

Los datos y las imágenes de películas proceden de [TMDB](https://www.themoviedb.org).
Este producto usa la API de TMDB pero no está respaldado ni certificado por TMDB.

MovieAsUFeel no está afiliado a Letterboxd.

## Licencia

[GPL-2.0](LICENSE)
