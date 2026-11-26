// The one table that maps OpenStreetMap tags to interest ids in src/data/interests.json.

type Tags = Readonly<Record<string, string>>;

const cuisineInterests: [RegExp, string][] = [
  [
    /mexican|taco|latin_american|salvadoran|guatemalan|oaxacan|burrito/,
    'mexican',
  ],
  [/soul_food|southern|bbq|barbecue|cajun|creole/, 'soul-food-bbq'],
  [
    /caribbean|jamaican|haitian|cuban|belizean|ethiopian|eritrean|nigerian|african|senegalese|ghanaian/,
    'caribbean-african',
  ],
];

const shopInterests: Record<string, string> = {
  coffee: 'coffee',
  bakery: 'bakeries-sweets',
  pastry: 'bakeries-sweets',
  confectionery: 'bakeries-sweets',
  ice_cream: 'bakeries-sweets',
  second_hand: 'vintage',
  charity: 'vintage',
  vintage: 'vintage',
  music: 'records',
  records: 'records',
  musical_instrument: 'records',
  books: 'books',
  collector: 'rare-coins',
  coins: 'rare-coins',
  antiques: 'rare-coins',
  clothes: 'fashion',
  shoes: 'fashion',
  boutique: 'fashion',
  fashion: 'fashion',
  fashion_accessories: 'fashion',
  hat: 'fashion',
  beauty: 'beauty',
  cosmetics: 'beauty',
  hairdresser_supply: 'beauty',
  perfumery: 'beauty',
  hairdresser: 'barbershops-salons',
  barber: 'barbershops-salons',
  gift: 'gifts',
  craft: 'gifts',
  florist: 'gifts',
  frame: 'gifts',
  art: 'galleries',
};

const amenityInterests: Record<string, string> = {
  cafe: 'coffee',
  ice_cream: 'bakeries-sweets',
  bakery: 'bakeries-sweets',
  bar: 'bars-live-music',
  pub: 'bars-live-music',
};

/** Returns the primary interest first, then any others the tags support. Empty when nothing maps. */
export function interestsFor(tags: Tags): string[] {
  const found: string[] = [];
  const add = (id: string | undefined) => {
    if (id && !found.includes(id)) found.push(id);
  };
  const cuisine = tags.cuisine?.toLowerCase() ?? '';
  const amenity = tags.amenity ?? '';
  if (amenity === 'restaurant' || amenity === 'fast_food') {
    for (const [pattern, id] of cuisineInterests)
      if (pattern.test(cuisine)) add(id);
    add('local-eats');
  }
  add(amenityInterests[amenity]);
  if (tags.shop) add(shopInterests[tags.shop]);
  if (tags.tourism === 'gallery') add('galleries');
  if (tags.craft) add('gifts');
  if (tags.second_hand === 'only' || tags.second_hand === 'yes') add('vintage');
  if (
    /coin|numismat/.test(
      `${tags.collector ?? ''} ${tags.trade ?? ''}`.toLowerCase(),
    )
  )
    add('rare-coins');
  if (tags['live_music'] === 'yes') add('bars-live-music');
  return found;
}
