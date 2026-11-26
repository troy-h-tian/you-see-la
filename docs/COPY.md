# Copy guide and deck

You See LA talks like a neighbor who knows the corridor: plain, specific, warm and short. This file is the voice guide and the full copy deck. The locale files in `src/i18n/locales/` mirror the deck, and `npm run check:i18n` enforces the rules below.

## Voice

- **Plain.** Everyday words. Say "shops", "stops", "walk", not "experiences" or "journeys".
- **Specific.** Name the place and the reason: "Family-owned since 1987", "Open until 7 PM", "about 6 min extra". A fact beats an adjective.
- **Warm.** Talk to one visitor, as "you". Be helpful, not chirpy.
- **Short.** One idea per line. Buttons are verbs, two or three words: "Add stop", "See the shop".
- **Honest.** Walking times are estimates, so say "about". When the data doesn't say, say so: "Hours not listed". Never fill a gap with a guess.
- **Ours, not LA28's.** We never speak for LA28 or the Games, and we never use their branding.

Rules the check enforces:

- Banned in English copy: discover, unlock, seamless, elevate, curated, hidden gem, vibrant, journey, amazing, and "Explore" as a label.
- No exclamation marks, except in `alert.*` (the nearby alert, the app's one celebration). Spanish follows the same rule, including "¡".
- Every key exists in both files, with the same `{{variables}}`. Plural keys use i18next suffixes (`_one`, `_other`, and `_many` for Spanish).
- `[DRAFT]` marks placeholder text for a screen no prompt has built yet. `npm run check:i18n -- --strict` fails on any, and runs at the freeze.

### Good and bad

| Instead of                               | Write                                                             | Why                                                  |
| ---------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------- |
| Discover hidden gems along your journey! | Local shops on your way to the Games, from Crenshaw to Inglewood. | Names the places, no hype words, no exclamation mark |
| Unlock amazing local experiences         | Pick a few. We'll suggest shops that match.                       | Says what happens next                               |
| Vibrant, curated vintage finds           | Vintage and thrift                                                | A label people scan, not a pitch                     |
| Hours: N/A                               | Hours not listed                                                  | Plain words, and honest about the gap in the data    |
| 6.4 min detour                           | about 7 min extra                                                 | Rounded up and marked as an estimate                 |

## Languages

English is final. Spanish is written by the team and marked "needs native review": that status is information for reviewers and never blocks a check. The second language comes from `SECOND_LOCALE` in `src/domain/types.ts`. To change it, see the comment in `src/i18n/config.ts`.

Times are formatted with `Intl` in the active locale, always in Los Angeles time (`src/i18n/format.ts`). Spoken-language names come from `common.language.*`, because the phone's JavaScript engine has no built-in list.

## How to add or change copy

1. Add the key to this deck and to both locale files, in the namespace of the screen that shows it.
2. Use `t('namespace.key')` in the screen. Typecheck fails on a key that doesn't exist in `en.json`.
3. Run `npm run check:i18n`.

## Copy deck

### Shared (`common.*`)

| Key                   | English                                                                                  | Spanish                                                                                                       | Notes                                                                           | Status                             |
| --------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------- |
| `common.appName`      | You See LA                                                                               | You See LA                                                                                                    |                                                                                 | final; Spanish needs native review |
| `common.continue`     | Continue                                                                                 | Continuar                                                                                                     |                                                                                 | final; Spanish needs native review |
| `common.back`         | Back                                                                                     | Atrás                                                                                                         |                                                                                 | final; Spanish needs native review |
| `common.done`         | Done                                                                                     | Listo                                                                                                         |                                                                                 | final; Spanish needs native review |
| `common.cancel`       | Cancel                                                                                   | Cancelar                                                                                                      |                                                                                 | final; Spanish needs native review |
| `common.close`        | Close                                                                                    | Cerrar                                                                                                        |                                                                                 | final; Spanish needs native review |
| `common.change`       | Change                                                                                   | Cambiar                                                                                                       |                                                                                 | final; Spanish needs native review |
| `common.skip`         | Skip for now                                                                             | Omitir por ahora                                                                                              |                                                                                 | final; Spanish needs native review |
| `common.demo`         | Demo                                                                                     | Demo                                                                                                          |                                                                                 | final; Spanish needs native review |
| `common.aboutMinutes` | about {{count}} min / about {{count}} min                                                | unos {{count}} min / unos {{count}} min / unos {{count}} min                                                  | All times are estimates, so always "about".                                     | final; Spanish needs native review |
| `common.walkMinutes`  | about {{count}} min walk / about {{count}} min walk                                      | unos {{count}} min a pie / unos {{count}} min a pie / unos {{count}} min a pie                                |                                                                                 | final; Spanish needs native review |
| `common.loading`      | Loading                                                                                  | Cargando                                                                                                      |                                                                                 | final; Spanish needs native review |
| `common.error`        | Something went wrong. Try again.                                                         | Algo salió mal. Inténtalo de nuevo.                                                                           |                                                                                 | final; Spanish needs native review |
| `common.dataCredit`   | Shop details from © OpenStreetMap contributors and City of Los Angeles business listings | Datos de comercios de © colaboradores de OpenStreetMap y del registro de negocios de la Ciudad de Los Ángeles | Required wherever shop details show (OpenStreetMap ODbL).                       | final; Spanish needs native review |
| `common.language.*`   | English, Spanish, Korean and 13 more                                                     | inglés, español, coreano y 13 más                                                                             | Names for OSM language:* tags. Add a code to both files when the data needs it. | final; Spanish needs native review |

### 1. Welcome and language (`welcome.*`)

| Key                      | English                                                           | Spanish                                                         | Notes                                                    | Status                             |
| ------------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| `welcome.title`          | You See LA                                                        | You See LA                                                      |                                                          | final; Spanish needs native review |
| `welcome.body`           | Local shops on your way to the Games, from Crenshaw to Inglewood. | Comercios locales camino a los Juegos, de Crenshaw a Inglewood. |                                                          | final; Spanish needs native review |
| `welcome.chooseLanguage` | Choose your language                                              | Elige tu idioma                                                 |                                                          | final; Spanish needs native review |
| `welcome.languageEn`     | English                                                           | English                                                         | Language names stay in their own language in both files. | final; Spanish needs native review |
| `welcome.languageEs`     | Español                                                           | Español                                                         | Language names stay in their own language in both files. | final; Spanish needs native review |
| `welcome.start`          | Get started                                                       | Empezar                                                         |                                                          | final; Spanish needs native review |

### 2. LA28 is happening near you (`nearby.*`)

| Key            | English                                                                                                                   | Spanish                                                                                                                     | Notes | Status                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----- | ---------------------------------- |
| `nearby.title` | LA28 is happening near you                                                                                                | LA28 está pasando cerca de ti                                                                                               |       | final; Spanish needs native review |
| `nearby.body`  | SoFi Stadium and the Kia Forum sit near the south end of the K Line. Crenshaw, Leimert Park and Inglewood are on the way. | SoFi Stadium y el Kia Forum están cerca del extremo sur de la línea K. Crenshaw, Leimert Park e Inglewood quedan de camino. |       | final; Spanish needs native review |
| `nearby.plan`  | Tell us your events and what you like, and we'll suggest shops you can visit before you need to be in your seat.          | Dinos a qué eventos vas y qué te gusta, y te sugerimos comercios que puedes visitar antes de tomar tu asiento.              |       | final; Spanish needs native review |

### 3. Add your event tickets (`tickets.*`)

| Key                   | English                                                                   | Spanish                                                                                  | Notes                                         | Status                             |
| --------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------- |
| `tickets.title`       | Add your event tickets                                                    | Agrega tus boletos                                                                       |                                               | final; Spanish needs native review |
| `tickets.body`        | Pick the events you're going to. This is a demo list, not real ticketing. | Elige los eventos a los que vas. Es una lista de demostración, no venta de boletos real. | Says plainly that this is not real ticketing. | final; Spanish needs native review |
| `tickets.eventAt`     | {{venue}}, {{time}}                                                       | {{venue}}, {{time}}                                                                      |                                               | final; Spanish needs native review |
| `tickets.added`       | Added                                                                     | Agregado                                                                                 |                                               | final; Spanish needs native review |
| `tickets.add`         | Add                                                                       | Agregar                                                                                  |                                               | final; Spanish needs native review |
| `tickets.addEvent`    | Add {{event}}                                                             | Agregar {{event}}                                                                        |                                               | final; Spanish needs native review |
| `tickets.removeEvent` | Remove {{event}}                                                          | Quitar {{event}}                                                                         |                                               | final; Spanish needs native review |
| `tickets.empty`       | No demo events right now.                                                 | No hay eventos de demostración por ahora.                                                |                                               | final; Spanish needs native review |
| `tickets.selected`    | {{count}} event added / {{count}} events added                            | {{count}} evento agregado / {{count}} eventos agregados / {{count}} eventos agregados    |                                               | final; Spanish needs native review |

### 4. Pick interests (`interests.*`)

| Key                          | English                                     | Spanish                                                     | Notes | Status                             |
| ---------------------------- | ------------------------------------------- | ----------------------------------------------------------- | ----- | ---------------------------------- |
| `interests.title`            | What are you into?                          | ¿Qué te gusta?                                              |       | final; Spanish needs native review |
| `interests.body`             | Pick a few. We'll suggest shops that match. | Elige algunos. Te sugerimos comercios que coincidan.        |       | final; Spanish needs native review |
| `interests.groupFood`        | Food and drink                              | Comida y bebida                                             |       | final; Spanish needs native review |
| `interests.groupShopping`    | Shopping                                    | Compras                                                     |       | final; Spanish needs native review |
| `interests.groupExperiences` | Experiences                                 | Experiencias                                                |       | final; Spanish needs native review |
| `interests.selected`         | {{count}} picked / {{count}} picked         | {{count}} elegido / {{count}} elegidos / {{count}} elegidos |       | final; Spanish needs native review |
| `interests.needOne`          | Pick at least one to continue.              | Elige al menos uno para continuar.                          |       | final; Spanish needs native review |
| `interests.done`             | Show my day                                 | Ver mi día                                                  |       | final; Spanish needs native review |

### 5. My Day (`myDay.*`)

| Key                     | English                                                    | Spanish                                                                     | Notes                                                        | Status                             |
| ----------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------- |
| `myDay.title`           | My Day                                                     | Mi día                                                                      |                                                              | final; Spanish needs native review |
| `myDay.eventStarts`     | {{event}} starts at {{time}}                               | {{event}} empieza a las {{time}}                                            |                                                              | final; Spanish needs native review |
| `myDay.arriveBy`        | Be at {{venue}} by {{time}}                                | Llega a {{venue}} antes de las {{time}}                                     |                                                              | final; Spanish needs native review |
| `myDay.leaveBy`         | Leave by {{time}}                                          | Sal antes de las {{time}}                                                   |                                                              | final; Spanish needs native review |
| `myDay.noEvent`         | Add a ticket to plan your day.                             | Agrega un boleto para planear tu día.                                       |                                                              | final; Spanish needs native review |
| `myDay.addTicket`       | Add a ticket                                               | Agregar un boleto                                                           |                                                              | final; Spanish needs native review |
| `myDay.stopsTitle`      | Your stops                                                 | Tus paradas                                                                 |                                                              | final; Spanish needs native review |
| `myDay.noStops`         | No stops yet. Add one from the list below or from the map. | Todavía no hay paradas. Agrega una de la lista de abajo o del mapa.         |                                                              | final; Spanish needs native review |
| `myDay.suggestedTitle`  | On your way                                                | De camino                                                                   |                                                              | final; Spanish needs native review |
| `myDay.suggestedEmpty`  | No shops fit before this event. Try another interest.      | Ningún comercio cabe antes de este evento. Prueba otro interés.             |                                                              | final; Spanish needs native review |
| `myDay.onTheWay`        | On the way                                                 | De camino                                                                   |                                                              | final; Spanish needs native review |
| `myDay.detour`          | about {{count}} min extra / about {{count}} min extra      | unos {{count}} min más / unos {{count}} min más / unos {{count}} min más    | Shown on suggested stops. 0 min uses myDay.onTheWay instead. | final; Spanish needs native review |
| `myDay.dwell`           | about {{count}} min here / about {{count}} min here        | unos {{count}} min aquí / unos {{count}} min aquí / unos {{count}} min aquí |                                                              | final; Spanish needs native review |
| `myDay.addStop`         | Add stop                                                   | Agregar parada                                                              |                                                              | final; Spanish needs native review |
| `myDay.addStopNamed`    | Add {{shop}} to my day                                     | Agregar {{shop}} a mi día                                                   |                                                              | final; Spanish needs native review |
| `myDay.removeStop`      | Remove                                                     | Quitar                                                                      |                                                              | final; Spanish needs native review |
| `myDay.removeStopNamed` | Remove {{shop}} from my day                                | Quitar {{shop}} de mi día                                                   |                                                              | final; Spanish needs native review |
| `myDay.moveUp`          | Move {{shop}} earlier                                      | Mover {{shop}} antes                                                        |                                                              | final; Spanish needs native review |
| `myDay.moveDown`        | Move {{shop}} later                                        | Mover {{shop}} después                                                      |                                                              | final; Spanish needs native review |
| `myDay.estimate`        | Walking times are estimates.                               | Los tiempos a pie son aproximados.                                          | Footnote under walking times.                                | final; Spanish needs native review |

### 6. Map (`map.*`)

| Key                | English                                            | Spanish                                             | Notes | Status                             |
| ------------------ | -------------------------------------------------- | --------------------------------------------------- | ----- | ---------------------------------- |
| `map.title`        | Map                                                | Mapa                                                |       | final; Spanish needs native review |
| `map.routeA11y`    | Map of your walk to {{venue}} with {{count}} stops | Mapa de tu camino a {{venue}} con {{count}} paradas |       | final; Spanish needs native review |
| `map.you`          | You                                                | Tú                                                  |       | final; Spanish needs native review |
| `map.venue`        | Venue                                              | Sede                                                |       | final; Spanish needs native review |
| `map.stop`         | Stop {{number}}                                    | Parada {{number}}                                   |       | final; Spanish needs native review |
| `map.addToRoute`   | Add to route                                       | Agregar a la ruta                                   |       | final; Spanish needs native review |
| `map.inRoute`      | In your route                                      | En tu ruta                                          |       | final; Spanish needs native review |
| `map.routeUpdated` | Route updated. Leave by {{time}}.                  | Ruta actualizada. Sal antes de las {{time}}.        |       | final; Spanish needs native review |
| `map.noShops`      | No shops to show yet.                              | Todavía no hay comercios que mostrar.               |       | final; Spanish needs native review |
| `map.showList`     | Show list                                          | Ver lista                                           |       | final; Spanish needs native review |

### 7. Nearby alert (`alert.*`)

| Key             | English                                                  | Spanish                                              | Notes                                         | Status                             |
| --------------- | -------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------- | ---------------------------------- |
| `alert.title`   | {{shop}} is right here!                                  | ¡{{shop}} está aquí mismo!                           | The one place an exclamation mark is allowed. | final; Spanish needs native review |
| `alert.body`    | About {{meters}} m away, and it matches what you picked. | A unos {{meters}} m, y coincide con lo que elegiste. |                                               | final; Spanish needs native review |
| `alert.view`    | See the shop                                             | Ver el comercio                                      |                                               | final; Spanish needs native review |
| `alert.add`     | Add to my day                                            | Agregar a mi día                                     |                                               | final; Spanish needs native review |
| `alert.dismiss` | Not now                                                  | Ahora no                                             |                                               | final; Spanish needs native review |

### 8. Shop card (`shop.*`)

| Key                      | English                      | Spanish                        | Notes                                               | Status                             |
| ------------------------ | ---------------------------- | ------------------------------ | --------------------------------------------------- | ---------------------------------- |
| `shop.openNow`           | Open now                     | Abierto ahora                  |                                                     | final; Spanish needs native review |
| `shop.openUntil`         | Open until {{time}}          | Abierto hasta las {{time}}     |                                                     | final; Spanish needs native review |
| `shop.closedNow`         | Closed now                   | Cerrado ahora                  |                                                     | final; Spanish needs native review |
| `shop.opensAt`           | Opens {{day}} at {{time}}    | Abre el {{day}} a las {{time}} |                                                     | final; Spanish needs native review |
| `shop.hoursUnknown`      | Hours not listed             | Horario no publicado           | Open-data state: OSM had no hours. Never guess.     | final; Spanish needs native review |
| `shop.hoursTitle`        | Hours                        | Horario                        |                                                     | final; Spanish needs native review |
| `shop.ownersPick`        | Owner's pick                 | Recomendación del dueño        |                                                     | final; Spanish needs native review |
| `shop.price`             | Price                        | Precio                         |                                                     | final; Spanish needs native review |
| `shop.price_1`           | $                            | $                              |                                                     | final; Spanish needs native review |
| `shop.price_2`           | $$                           | $$                             |                                                     | final; Spanish needs native review |
| `shop.price_3`           | $$$                          | $$$                            |                                                     | final; Spanish needs native review |
| `shop.price_4`           | $$$$                         | $$$$                           |                                                     | final; Spanish needs native review |
| `shop.languages`         | Staff speak {{languages}}    | Se habla {{languages}}         | {{languages}} is a list built with formatLanguages. | final; Spanish needs native review |
| `shop.directions`        | Directions                   | Cómo llegar                    |                                                     | final; Spanish needs native review |
| `shop.website`           | Website                      | Sitio web                      |                                                     | final; Spanish needs native review |
| `shop.call`              | Call                         | Llamar                         |                                                     | final; Spanish needs native review |
| `shop.addToDay`          | Add to my day                | Agregar a mi día               |                                                     | final; Spanish needs native review |
| `shop.inDay`             | In my day                    | En mi día                      |                                                     | final; Spanish needs native review |
| `shop.reasonInterest`    | Matches what you picked      | Coincide con lo que elegiste   |                                                     | final; Spanish needs native review |
| `shop.reasonFamilyOwned` | Family-owned                 | Negocio familiar               | Only when a source supports the tag.                | final; Spanish needs native review |
| `shop.reasonNovel`       | One of a kind                | Único en su tipo               | Only when a source supports the tag.                | final; Spanish needs native review |
| `shop.reasonBestInTown`  | Best in town at what it does | El mejor de la zona en lo suyo | Only when a source supports the tag.                | final; Spanish needs native review |
| `shop.photoCredit`       | Photo: {{credit}}            | Foto: {{credit}}               |                                                     | final; Spanish needs native review |
| `shop.noPhoto`           | No photo yet                 | Todavía no hay foto            |                                                     | final; Spanish needs native review |
| `shop.notFound`          | We couldn't find this shop.  | No encontramos este comercio.  |                                                     | final; Spanish needs native review |

### You tab (`you.*`)

| Key                 | English                                                                                                      | Spanish                                                                                                                        | Notes                                        | Status                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ---------------------------------- |
| `you.title`         | You                                                                                                          | Tú                                                                                                                             |                                              | final; Spanish needs native review |
| `you.language`      | Language                                                                                                     | Idioma                                                                                                                         |                                              | final; Spanish needs native review |
| `you.interests`     | Interests                                                                                                    | Intereses                                                                                                                      |                                              | final; Spanish needs native review |
| `you.tickets`       | Tickets                                                                                                      | Boletos                                                                                                                        |                                              | final; Spanish needs native review |
| `you.noTickets`     | No tickets added                                                                                             | No has agregado boletos                                                                                                        |                                              | final; Spanish needs native review |
| `you.interestCount` | {{count}} interest / {{count}} interests                                                                     | {{count}} interés / {{count}} intereses / {{count}} intereses                                                                  |                                              | final; Spanish needs native review |
| `you.startOver`     | Start over                                                                                                   | Empezar de nuevo                                                                                                               |                                              | final; Spanish needs native review |
| `you.startOverBody` | This clears your events, interests and stops.                                                                | Esto borra tus eventos, intereses y paradas.                                                                                   |                                              | final; Spanish needs native review |
| `you.about`         | About this app                                                                                               | Sobre esta app                                                                                                                 |                                              | final; Spanish needs native review |
| `you.aboutBody`     | A UCLA student project for LA28 visitors. It isn't affiliated with LA28 or the Olympic and Paralympic Games. | Un proyecto estudiantil de UCLA para visitantes de LA28. No está afiliado con LA28 ni con los Juegos Olímpicos y Paralímpicos. | Keeps the app clear of LA28 branding claims. | final; Spanish needs native review |

### Placeholder route labels (`placeholderRoutes.*`)

| Key                           | English                    | Spanish                       | Notes                                                               | Status    |
| ----------------------------- | -------------------------- | ----------------------------- | ------------------------------------------------------------------- | --------- |
| `placeholderRoutes.welcome`   | Welcome                    | Bienvenida                    | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.nearby`    | LA28 is happening near you | LA28 está pasando cerca de ti | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.tickets`   | Add your event tickets     | Agrega tus boletos            | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.interests` | Pick interests             | Elige intereses               | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.myDay`     | My Day                     | Mi día                        | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.map`       | Map                        | Mapa                          | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.you`       | You                        | Tú                            | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.shop`      | Shop                       | Comercio                      | Temporary route labels. The screen prompts replace and delete them. | temporary |
| `placeholderRoutes.gallery`   | UI Gallery                 | Galería de componentes        | Temporary route labels. The screen prompts replace and delete them. | temporary |
