# Working with shop owners

How the team signs up owners in person, gives each a private link, and checks what they send. Owners need no app and no account: the link opens a page in their phone's browser, in English or Spanish. Nothing here costs money. SMS updates are out of scope because texts cost money.

## What an owner can do with their link

- **Live at once:** set their usual weekly hours, close for today, or set different hours for today.
- **After the team checks it:** their owner's pick (one line, up to 280 characters) and a photo.
- **See this week:** how many visitors checked in at their shop, and how many added it to their day (from the anonymous counts in docs/PRIVACY.md). A corridor total appears only when 5 or more shops had check-ins that week, so no other single shop's number can be worked out.

The page lists what the open-data import left empty (hours, pick, photo) first.

## Onboarding in person

Bring: a phone with the dashboard open, printed cards made the day before for owners who already agreed, and blank consent notes. Speak the owner's language; the cards and page come in English and Spanish.

1. **Introduce:** "We're UCLA students building You See LA, a free app that points LA28 visitors to local shops on their way to SoFi Stadium and the Kia Forum. Your shop is already in it, from OpenStreetMap and City of LA records."
2. **Show:** open the shop card in the app on your phone: name, hours if listed, the "© OpenStreetMap contributors" credit.
3. **Offer:** "We can give you a private link to keep your hours current and add your own pick and a photo. No app, no account, no cost. You can stop any time."
4. **Ask for consent** with the wording below. If the answer is no, thank them and leave. Their listing stays as the open data has it.
5. **Record it** in the dashboard (below), then make and hand over their card. If you made cards in advance, hand over theirs only after consent.
6. **Try it together:** they scan the card, see their shop, and tap "Closed today" then "Open, usual hours" so they see it works. Show them where the owner's pick and photo go.
7. **Say what happens next:** "Hours change in the app right away. Your pick and photo show once one of us checks them. If you lose the card, tell us and we'll cancel it and print a new one."

### Consent wording

Read it out, in their language, and note the date and time.

> **English:** "May we keep your shop in You See LA, and give you a private link to update it? We store your shop's details, how to reach you about it, and what you change through the link. We never sell it. We show your pick and photo only after we check them. You can ask us to stop or remove your contact details at any time."
>
> **Español:** "¿Podemos mantener tu comercio en You See LA y darte un enlace privado para actualizarlo? Guardamos los datos de tu comercio, cómo contactarte sobre él y lo que cambies con el enlace. Nunca lo vendemos. Mostramos tu recomendación y tu foto solo después de revisarlas. Puedes pedirnos en cualquier momento que paremos o que borremos tus datos de contacto."

### Recording consent (Supabase dashboard)

Table Editor, `merchants`, Insert row:

- `shop_id`: the shop's id from `shops`.
- `contact`: how the owner wants to be reached about the listing (phone or email), nothing more.
- `language`: `en` or `es`.
- `consent_at`: now. A link works only when this is set.
- Leave `link_token_hash` and `revoked_at` empty. The link script fills the hash.

## Making the cards

From a computer with the repo, with the project URL and the **service key** in your shell (never in a file in the repo, never in the owner page):

```
OWNER_WEB_URL=https://<github user>.github.io/you-see-la/ \
SUPABASE_URL=https://<project>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service key> \
npm run owner-links
```

It makes a link for every consented owner who has none, stores only the link's hash, and writes `owner-links/cards-<date>.html`. Open it, print it (one card per owner, in their language), cut the cards, then **delete the file**: it holds live links. The folder is ignored by git.

The link puts the private part after `#`, which browsers never send to the web server, so it stays out of GitHub's logs.

### The printed card

Each card has the QR code and these words:

> **Update {shop} on You See LA**
> Scan this with your phone's camera. You can change your hours, close for the day, and send your pick and a photo.
> Keep this card private: anyone with it can change your listing. If you lose it, tell the team and we'll cancel it.

> **Actualiza {shop} en You See LA**
> Escanea esto con la cámara de tu teléfono. Puedes cambiar tu horario, cerrar por un día y enviar tu recomendación y una foto.
> Guarda esta tarjeta en privado: cualquiera que la tenga puede cambiar tu ficha. Si la pierdes, avísale al equipo y la cancelamos.

## A lost or leaked link

1. **Cancel it now:** Table Editor, `merchants`, the owner's row, set `revoked_at` to now. The old card stops working at once.
2. **Issue a new one:** `npm run owner-links -- --reissue <merchant id>` (same environment as above). It replaces the hash and clears `revoked_at`.
3. Hand over the new card in person, and check `shop_updates` for changes made with the old link (`actor` is `merchant:<id>`, `source` is `web-link`). Undo anything the owner didn't make.

To stop for good (the owner asks, or leaves the pilot): set `revoked_at` and clear `contact`.

## Checking picks and photos

Do this every day of the pilot, and the morning of each event.

1. Table Editor, `pending_changes`, filter `status` = `pending`.
2. **Owner's pick:** the text is under the owner's language in `value`, for example `{"es": "..."}`. Check it's about the shop, true as far as you can tell, and polite, with no phone numbers, links or prices. Add the other language so both are present, for example `{"es": "...", "en": "..."}`. English is required. Keep the owner's meaning; don't polish their voice.
3. **Photo:** open `https://<project>.supabase.co/storage/v1/object/public/owner-photos/<path>` with the `path` from `value`. Check it's the shop (inside, outside or what it sells), it shows no one's face up close without their say, and it's not someone else's photo.
4. Set `status` to `approved` or `rejected`, and `decided_by` to your name. Approving publishes it to the app straight away and logs it in `shop_updates` as a team change. A decided row can't be changed again; for a correction, edit the shop directly and note it.
5. If you reject something, tell the owner why when you next see them.

The app reads only approved picks and photos. Owners can send 20 changes an hour at most; past that the page asks them to wait.

## Turning on the owner page (once)

The page is a static site in `owner-web/`, built by `.github/workflows/owner-web.yml` and hosted on GitHub Pages.

1. **Pages needs a public repository, or a private one on a plan that includes Pages.** GitHub Pro is free for students with the GitHub Student Developer Pack. Decide which applies before the pilot.
2. Repository settings, Pages, Source: **GitHub Actions**.
3. Repository settings, Secrets and variables, Actions, **Variables**: `SUPABASE_URL` (the project URL), `SUPABASE_ANON_KEY` (the public anon key) and `OWNER_WEB_DEPLOY` = `true`. Variables, not secrets: both values are public by design. Never add the service key here.
4. Run the "Owner page" workflow from the Actions tab. Its summary gives the address. Use that address, with a trailing `/`, as `OWNER_WEB_URL`.
5. Open a card's link on a phone and check the shop appears.

To try it locally: `SUPABASE_URL=... SUPABASE_ANON_KEY=... npm run owner-web:dev`, then open the address it prints with `#t=<token>` after it.
