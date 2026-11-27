// P0 defines the shared domain contracts.

/** Non-English locale supported in the POC. */
export const SECOND_LOCALE = 'es' as const;

/** Supported locale identifiers. */
export type LocaleCode = 'en' | typeof SECOND_LOCALE;

/** WGS84 coordinates in decimal degrees. */
export interface LatLng {
  /** Latitude, positive north. */
  lat: number;
  /** Longitude, positive east. */
  lng: number;
}

/** English is required. Other supported translations are optional. */
export type LocalizedText = { en: string } & Partial<Record<LocaleCode, string>>;

/** Identifier from the interests data. */
export type InterestId = string;

/** A visitor interest, as listed in src/data/interests.json. */
export interface Interest {
  /** Stable identifier, used in shop data and the store. */
  id: InterestId;
  /** Onboarding group the interest appears under. */
  group: 'food' | 'shopping' | 'experiences';
  /** Display name by locale. */
  name: LocalizedText;
  /** Feather icon name used for chips and the photo placeholder. */
  icon: string;
}

/** Editorial criteria that can appear in visitor-facing recommendations. */
export type QualityTag = 'best-in-town' | 'novel' | 'family-owned';

interface OpeningPeriod {
  /** Opening minutes after midnight in America/Los_Angeles. */
  open: number;
  /** Closing minutes after midnight. Values over 1440 close the next day. */
  close: number;
}

/** Local opening periods by weekday, with Sunday at 0. */
export type WeeklyHours = Record<0 | 1 | 2 | 3 | 4 | 5 | 6, OpeningPeriod[]>;

export interface Photo {
  /** Local photo asset reference. */
  asset: string;
  /** Attribution to display for the photo. */
  credit: string;
  /** How the team obtained permission to use the photo. */
  permission: 'owner-provided' | 'team-taken-with-consent';
}

export interface ShopSource {
  /** OpenStreetMap element identifier, when used. */
  osmId?: string;
  /** LA City business account identifier, when used. */
  lacityAccount?: string;
  /** Source retrieval date (ISO date). */
  retrievedOn: string;
}

export interface Shop {
  /** Stable shop identifier. */
  id: string;
  /** Published business name. */
  name: string;
  /** Neighborhood containing the shop. */
  neighborhood: string;
  /** Published street address. */
  address: string;
  /** Shop coordinates. */
  location: LatLng;
  /** Primary interest category. */
  category: InterestId;
  /** Interests the shop matches. */
  interests: InterestId[];
  /** Visitor-facing editorial labels. */
  tags: QualityTag[];
  /** Relative price level, or null if unknown. */
  priceLevel: 1 | 2 | 3 | 4 | null;
  /** Published hours, or null if unlisted. */
  hours: WeeklyHours | null;
  /** Owner's recommendation, or null if unavailable. */
  ownersPick: LocalizedText | null;
  /** Languages reported as spoken at the shop. */
  languagesSpoken: string[];
  /** The shop's own website from its source record, or null. */
  website: string | null;
  /** Photo with permission, or null if unavailable. */
  photo: Photo | null;
  /** Ranking base from the quality tags and the internal boost, combined and rounded. Never shown. */
  baseScore: number;
  /** Origin and recency of the open-data record. */
  source: ShopSource;
  /** Team review details, or null until reviewed. */
  reviewed: {
    /** Reviewer name. */
    by: string;
    /** Review date (ISO date). */
    on: string;
  } | null;
}

export interface Venue {
  /** Stable venue identifier. */
  id: string;
  /** Venue display name. */
  name: string;
  /** Venue coordinates. */
  location: LatLng;
}

export interface LA28Event {
  /** Stable event identifier. */
  id: string;
  /** Event display name by locale. */
  name: LocalizedText;
  /** Identifier of the event venue. */
  venueId: string;
  /** Event start timestamp (ISO timestamp with offset). */
  startsAt: string;
  /** Whether the event is provided for the demo. */
  isDemo: boolean;
}

export interface PlannedStop {
  /** Identifier of the added shop. */
  shopId: string;
  /** Identifier of the event associated with the stop. */
  eventId: string;
  /** Timestamp when the stop was added. */
  addedAt: string;
}

export interface DayPlan {
  /** Identifier of the event at the end of the route. */
  eventId: string;
  /** Starting coordinates of the route. */
  origin: LatLng;
  /** Stops in visit order between the origin and venue. */
  stops: PlannedStop[];
}

/** Reasons that can be displayed in the interface. */
export type ReasonCode = 'matches-interest' | QualityTag;

export interface RecommendedStop {
  /** Shop proposed for the route. */
  shop: Shop;
  /** Estimated extra travel time in minutes. */
  detourMinutes: number;
  /** Internal score used to sort recommendations. */
  score: number;
  /** Allowed visitor-facing explanations. */
  reasons: ReasonCode[];
}
