import { LiveHotelPlace, LiveHotelReview } from '../types/noir';

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export function formatDistance(meters?: number): string {
  if (meters === undefined) return '';
  if (meters < 1000) return `${meters} m away`;
  return `${(meters / 1000).toFixed(1)} km away`;
}

export function dispatchGmpQuotaIfNeeded(err: unknown): boolean {
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'string'
        ? err
        : JSON.stringify(err ?? '');
  if (
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}

export function extractLatLng(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): { lat: number; lng: number } | null {
  if (!loc) return null;
  if (typeof (loc as google.maps.LatLng).lat === 'function') {
    return {
      lat: (loc as google.maps.LatLng).lat(),
      lng: (loc as google.maps.LatLng).lng(),
    };
  }
  const lit = loc as google.maps.LatLngLiteral;
  if (typeof lit.lat === 'number' && typeof lit.lng === 'number') {
    return { lat: lit.lat, lng: lit.lng };
  }
  return null;
}

export function mapPlaceToLiveHotel(
  place: google.maps.places.Place,
  referenceCenter?: { lat: number; lng: number } | null
): LiveHotelPlace | null {
  const coords = extractLatLng(place.location);
  if (!coords) return null;

  let photoUri: string | undefined;
  let photoAttributions: Array<{ displayName: string; uri?: string }> | undefined;
  if (place.photos && place.photos.length > 0) {
    try {
      photoUri = place.photos[0].getURI({ maxWidth: 800, maxHeight: 600 });
      photoAttributions = place.photos[0].authorAttributions?.map((a) => ({
        displayName: a.displayName || 'Google Maps Contributor',
        uri: a.uri || undefined,
      }));
    } catch {
      photoUri = undefined;
    }
  }

  const reviews: LiveHotelReview[] | undefined = place.reviews
    ?.slice(0, 3)
    .map((r) => ({
      rating: r.rating ?? undefined,
      text: r.text ?? undefined,
      relativePublishTimeDescription: r.relativePublishTimeDescription ?? undefined,
      authorName: r.authorAttribution?.displayName || 'Google Reviewer',
      authorUri: r.authorAttribution?.uri || undefined,
    }));

  const distanceMeters = referenceCenter
    ? haversineMeters(referenceCenter, coords)
    : undefined;

  return {
    id: place.id,
    name: place.displayName || 'Nearby Culinary House',
    address: place.formattedAddress || 'Address available on Google Maps',
    primaryTypeLabel: place.primaryTypeDisplayName || 'Hotel & Dining',
    location: coords,
    distanceMeters,
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount:
      typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    priceLevel: place.priceLevel ? String(place.priceLevel) : undefined,
    businessStatus: place.businessStatus ? String(place.businessStatus) : undefined,
    editorialSummary: place.editorialSummary ?? undefined,
    googleMapsURI: place.googleMapsURI ?? undefined,
    photoUri,
    photoAttributions,
    reviews,
  };
}

export const PLACE_SEARCH_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'priceLevel',
  'businessStatus',
  'primaryTypeDisplayName',
  'editorialSummary',
  'googleMapsURI',
  'photos',
];

export async function searchNearbyHotels(
  placesLib: google.maps.PlacesLibrary,
  opts: {
    center: { lat: number; lng: number };
    radiusMeters: number;
    placeFilter: 'all' | 'restaurant' | 'lodging';
    sortBy: 'rating' | 'distance';
  }
): Promise<LiveHotelPlace[]> {
  try {
    const includedPrimaryTypes =
      opts.placeFilter === 'restaurant'
        ? ['restaurant', 'indian_restaurant']
        : opts.placeFilter === 'lodging'
          ? ['hotel', 'resort_hotel']
          : ['restaurant', 'hotel'];

    const clampedRadius = Math.max(500, Math.min(opts.radiusMeters, 50000));

    const request = {
      fields: PLACE_SEARCH_FIELDS,
      locationRestriction: {
        center: opts.center,
        radius: clampedRadius,
      },
      includedPrimaryTypes,
      maxResultCount: 12,
      rankPreference:
        opts.sortBy === 'distance'
          ? placesLib.SearchNearbyRankPreference.DISTANCE
          : placesLib.SearchNearbyRankPreference.POPULARITY,
      internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
    } as google.maps.places.SearchNearbyRequest & {
      internalUsageAttributionIds?: string[];
    };

    const { places } = await placesLib.Place.searchNearby(request);
    const mapped = places
      .map((p) => mapPlaceToLiveHotel(p, opts.center))
      .filter((p): p is LiveHotelPlace => Boolean(p));

    if (opts.sortBy === 'rating') {
      mapped.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else {
      mapped.sort(
        (a, b) => (a.distanceMeters ?? Number.MAX_SAFE_INTEGER) - (b.distanceMeters ?? Number.MAX_SAFE_INTEGER)
      );
    }
    return mapped;
  } catch (err) {
    dispatchGmpQuotaIfNeeded(err);
    throw err;
  }
}

export async function searchHotelsByText(
  placesLib: google.maps.PlacesLibrary,
  opts: {
    query: string;
    biasCenter: { lat: number; lng: number };
    minRating?: number;
    sortBy: 'rating' | 'distance';
  }
): Promise<LiveHotelPlace[]> {
  try {
    const request = {
      textQuery: opts.query,
      fields: PLACE_SEARCH_FIELDS,
      locationBias: opts.biasCenter,
      maxResultCount: 12,
      minRating: opts.minRating && opts.minRating > 0 ? opts.minRating : undefined,
      internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
    } as google.maps.places.SearchByTextRequest & {
      internalUsageAttributionIds?: string[];
    };

    const { places } = await placesLib.Place.searchByText(request);
    const mapped = places
      .map((p) => mapPlaceToLiveHotel(p, opts.biasCenter))
      .filter((p): p is LiveHotelPlace => Boolean(p));

    if (opts.sortBy === 'rating') {
      mapped.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else {
      mapped.sort(
        (a, b) => (a.distanceMeters ?? Number.MAX_SAFE_INTEGER) - (b.distanceMeters ?? Number.MAX_SAFE_INTEGER)
      );
    }
    return mapped;
  } catch (err) {
    dispatchGmpQuotaIfNeeded(err);
    throw err;
  }
}

export async function enrichPlaceReviews(
  placesLib: google.maps.PlacesLibrary,
  placeId: string,
  referenceCenter?: { lat: number; lng: number } | null
): Promise<LiveHotelPlace | null> {
  try {
    const place = new placesLib.Place({ id: placeId });
    await place.fetchFields({
      fields: [...PLACE_SEARCH_FIELDS, 'reviews'],
    });
    return mapPlaceToLiveHotel(place, referenceCenter);
  } catch (err) {
    dispatchGmpQuotaIfNeeded(err);
    return null;
  }
}
