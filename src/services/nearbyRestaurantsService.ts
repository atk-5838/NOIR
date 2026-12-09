import { getSplashImageForFood, SPLASH_IMAGES, ZONE_COORDS } from '../data/culinaryData';
import {
  LiveHotelReview,
  NearbyMenuItem,
  NearbyRadiusKm,
  NearbyRestaurant,
  SavedLocation,
} from '../types/noir';
import { dispatchGmpQuotaIfNeeded, extractLatLng } from '../utils/mapsPlaces';

const SAVED_LOCATION_KEY = 'noir_last_known_location_v1';

export function buildNearbyCartKey(restaurantId: string, menuItemId: string): string {
  return `nearby__${restaurantId}__${menuItemId}`;
}

const INDIAN_AREA_LOOKUP: Record<string, { lat: number; lng: number; areaName: string }> = {
  '560038': { lat: 12.9784, lng: 77.6408, areaName: 'Indiranagar, Bengaluru 560038' },
  indiranagar: { lat: 12.9784, lng: 77.6408, areaName: 'Indiranagar, Bengaluru' },
  koramangala: { lat: 12.9352, lng: 77.6245, areaName: 'Koramangala, Bengaluru' },
  '560034': { lat: 12.9352, lng: 77.6245, areaName: 'Koramangala, Bengaluru 560034' },
  bengaluru: { lat: 12.9716, lng: 77.5946, areaName: 'MG Road, Bengaluru' },
  bangalore: { lat: 12.9716, lng: 77.5946, areaName: 'MG Road, Bengaluru' },
  '400050': { lat: 19.0596, lng: 72.8295, areaName: 'Bandra West, Mumbai 400050' },
  bandra: { lat: 19.0596, lng: 72.8295, areaName: 'Bandra West, Mumbai' },
  colaba: { lat: 18.9217, lng: 72.8332, areaName: 'Colaba, Mumbai' },
  mumbai: { lat: 19.0596, lng: 72.8295, areaName: 'Bandra West, Mumbai' },
  '110003': { lat: 28.6001, lng: 77.227, areaName: 'Khan Market, New Delhi 110003' },
  '110001': { lat: 28.6315, lng: 77.2167, areaName: 'Connaught Place, New Delhi 110001' },
  'khan market': { lat: 28.6001, lng: 77.227, areaName: 'Khan Market, New Delhi' },
  delhi: { lat: 28.6315, lng: 77.2167, areaName: 'Connaught Place, New Delhi' },
  '500033': { lat: 17.4326, lng: 78.4071, areaName: 'Jubilee Hills, Hyderabad 500033' },
  'jubilee hills': { lat: 17.4326, lng: 78.4071, areaName: 'Jubilee Hills, Hyderabad' },
  hyderabad: { lat: 17.4326, lng: 78.4071, areaName: 'Jubilee Hills, Hyderabad' },
  '700016': { lat: 22.5519, lng: 88.353, areaName: 'Park Street, Kolkata 700016' },
  'park street': { lat: 22.5519, lng: 88.353, areaName: 'Park Street, Kolkata' },
  kolkata: { lat: 22.5519, lng: 88.353, areaName: 'Park Street, Kolkata' },
  chennai: { lat: 13.0418, lng: 80.2341, areaName: 'T. Nagar, Chennai' },
  pune: { lat: 18.5362, lng: 73.8939, areaName: 'Koregaon Park, Pune' },
  jaipur: { lat: 26.9124, lng: 75.7873, areaName: 'C-Scheme, Jaipur' },
};

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function loadSavedLocation(): SavedLocation | null {
  try {
    const raw = localStorage.getItem(SAVED_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLocation>;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      typeof parsed.areaName === 'string' &&
      parsed.areaName.trim().length > 0
    ) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        areaName: parsed.areaName,
        source: parsed.source ?? 'default',
        updatedAt: parsed.updatedAt ?? Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastKnownLocation(loc: SavedLocation): void {
  try {
    localStorage.setItem(SAVED_LOCATION_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getDefaultLocation(deliveryZone: string): SavedLocation {
  const coords = ZONE_COORDS[deliveryZone] ?? { lat: 12.9784, lng: 77.6408 };
  return {
    lat: coords.lat,
    lng: coords.lng,
    areaName: deliveryZone,
    source: 'default',
    updatedAt: Date.now(),
  };
}

export async function reverseGeocodeArea(lat: number, lng: number): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=15`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: Record<string, string>;
      };
      const addr = data.address ?? {};
      const area =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.city_district ||
        addr.town ||
        addr.village ||
        addr.county;
      const city = addr.city || addr.state_district || addr.state;
      if (area && city && area !== city) {
        return `${area}, ${city}`;
      }
      if (area || city) {
        return area || city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      }
      if (data.display_name) {
        return data.display_name.split(',').slice(0, 2).join(',').trim();
      }
    }
  } catch {
    // Fallback below
  } finally {
    window.clearTimeout(timer);
  }

  let closestZone: string | null = null;
  let closestDist = Infinity;
  for (const [zone, coords] of Object.entries(ZONE_COORDS)) {
    const dist = haversineDistanceKm(lat, lng, coords.lat, coords.lng);
    if (dist < closestDist) {
      closestDist = dist;
      closestZone = zone;
    }
  }
  if (closestZone && closestDist <= 15) {
    return closestZone;
  }

  return `Near ${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

export async function resolveManualLocation(
  rawQuery: string,
  placesLib?: google.maps.PlacesLibrary | null
): Promise<SavedLocation> {
  const q = rawQuery.trim();
  if (!q) {
    throw new Error('Please enter an area, street address, or pincode.');
  }

  if (placesLib) {
    try {
      const request = {
        textQuery: q,
        fields: ['location', 'displayName', 'formattedAddress'],
        maxResultCount: 1,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      } as google.maps.places.SearchByTextRequest & {
        internalUsageAttributionIds?: string[];
      };

      const { places } = await placesLib.Place.searchByText(request);
      const first = places?.[0];
      const coords = extractLatLng(first?.location);
      if (first && coords) {
        const label =
          first.displayName || first.formattedAddress?.split(',').slice(0, 2).join(',') || q;
        return {
          lat: coords.lat,
          lng: coords.lng,
          areaName: label,
          source: 'manual',
          updatedAt: Date.now(),
        };
      }
    } catch (err) {
      dispatchGmpQuotaIfNeeded(err);
    }
  }

  const normalized = q.toLowerCase();
  for (const [key, hit] of Object.entries(INDIAN_AREA_LOOKUP)) {
    if (normalized === key || normalized.includes(key)) {
      return {
        lat: hit.lat,
        lng: hit.lng,
        areaName: hit.areaName,
        source: 'manual',
        updatedAt: Date.now(),
      };
    }
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=1`,
      { signal: controller.signal, headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        lat: string;
        lon: string;
        display_name?: string;
      }>;
      if (rows.length > 0) {
        const lat = parseFloat(rows[0].lat);
        const lng = parseFloat(rows[0].lon);
        const label =
          rows[0].display_name?.split(',').slice(0, 2).join(',').trim() || q;
        return {
          lat,
          lng,
          areaName: label,
          source: 'manual',
          updatedAt: Date.now(),
        };
      }
    }
  } catch {
    // Handled below
  } finally {
    window.clearTimeout(timer);
  }

  throw new Error(
    `Could not find "${q}". Try a nearby neighborhood, city name, or 6-digit Indian pincode (e.g., 560038, 400050, 110003).`
  );
}

function priceLevelToTwo(priceLevel?: string | null): number {
  switch (String(priceLevel || '')) {
    case 'PRICE_LEVEL_INEXPENSIVE':
    case '1':
      return 500;
    case 'PRICE_LEVEL_MODERATE':
    case '2':
      return 950;
    case 'PRICE_LEVEL_EXPENSIVE':
    case '3':
      return 1650;
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
    case '4':
      return 2600;
    default:
      return 900;
  }
}

function inferCuisinesFromGooglePlace(
  displayName: string,
  primaryType?: string | null,
  types?: string[]
): { cuisines: string[]; pureVeg: boolean; tier: 'south' | 'biryani' | 'tandoor' | 'coastal' | 'mithai' | 'mughlai' } {
  const lower = `${displayName} ${primaryType ?? ''} ${(types ?? []).join(' ')}`.toLowerCase();
  const pureVeg =
    lower.includes('pure veg') ||
    lower.includes('sattvik') ||
    lower.includes('vegetarian') ||
    lower.includes('udupi') ||
    lower.includes('mithai') ||
    lower.includes('sweets');

  if (lower.includes('biryani') || lower.includes('hyderabad') || lower.includes('nizam') || lower.includes('awadh') || lower.includes('dum')) {
    return { cuisines: ['Hyderabadi Biryani', 'Awadhi Dum', 'Kebabs'], pureVeg, tier: 'biryani' };
  }
  if (lower.includes('dosa') || lower.includes('south') || lower.includes('udupi') || lower.includes('idli') || lower.includes('dakshin') || lower.includes('mtr') || lower.includes('chettinad') || lower.includes('cafe')) {
    return { cuisines: ['South Indian', 'Ghee Roast', 'Filter Coffee'], pureVeg: true, tier: 'south' };
  }
  if (lower.includes('seafood') || lower.includes('coastal') || lower.includes('malabar') || lower.includes('konkan') || lower.includes('kerala') || lower.includes('goan')) {
    return { cuisines: ['Coastal Indian', 'Malabar Seafood', 'Appams'], pureVeg: false, tier: 'coastal' };
  }
  if (lower.includes('sweet') || lower.includes('mithai') || lower.includes('halwai') || lower.includes('bakery') || lower.includes('dessert') || lower.includes('chai')) {
    return { cuisines: ['Artisanal Mithai', 'Royal Rabri', 'Masala Chai'], pureVeg: true, tier: 'mithai' };
  }
  if (lower.includes('kebab') || lower.includes('tandoor') || lower.includes('grill') || lower.includes('bbq') || lower.includes('seekh') || lower.includes('tikka')) {
    return { cuisines: ['Charcoal Tandoor', 'Awadhi Kebabs', 'North Indian'], pureVeg, tier: 'tandoor' };
  }

  const label = primaryType || 'Fine Dining Indian';
  return {
    cuisines: [label, 'North Indian', 'Royal Curries'],
    pureVeg,
    tier: 'mughlai',
  };
}

/**
 * Generates an authentic, price-tiered course menu matched to the Google Place's culinary profile,
 * assigning food-specific splash photography to every single dish.
 */
function buildMatchedMenuForGooglePlace(
  placeName: string,
  tier: 'south' | 'biryani' | 'tandoor' | 'coastal' | 'mithai' | 'mughlai',
  priceForTwo: number,
  pureVeg: boolean
): NearbyMenuItem[] {
  const scale = priceForTwo >= 1800 ? 1.35 : priceForTwo >= 1200 ? 1.15 : priceForTwo <= 600 ? 0.85 : 1.0;
  const p = (base: number) => Math.round((base * scale) / 10) * 10;

  const sets: Record<typeof tier, Omit<NearbyMenuItem, 'id' | 'image'>[]> = {
    biryani: [
      {
        name: 'Kachche Gosht Hyderabadi Biryani',
        description: 'Aged basmati slow-sealed in a clay handi with saffron, mint & birista shallots.',
        price: p(580),
        category: 'Dum Biryanis',
        isVeg: false,
        bestseller: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Subz Zafrani Jackfruit Dum Biryani',
        description: 'Tender roasted kathal, paneer cubes & rosewater steamed with saffron basmati.',
        price: p(460),
        category: 'Dum Biryanis',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Awadhi Kakori & Galouti Kebab',
        description: 'Silky spiced lamb patties seared over saffron flaky ulte tawe paratha.',
        price: p(540),
        category: 'Royal Kebabs',
        isVeg: false,
        spiceLevel: 'Medium',
      },
      {
        name: 'Murgh Mirchi ka Salan & Raita',
        description: 'Stone-ground peanut sesame chilli gravy tempered with curry leaves.',
        price: p(340),
        category: 'Curries & Dal',
        isVeg: true,
        spiceLevel: 'Spiced',
      },
      {
        name: 'Double Ka Meetha & Saffron Rabri',
        description: 'Crisp ghee-toasted brioche soaked in cardamom saffron syrup & roasted pistachios.',
        price: p(310),
        category: 'Mithai & Chai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Irani Clove & Cardamom Chai Flask',
        description: 'Slow-brewed Assam CTC & green cardamom spiced milk tea (300ml flask).',
        price: p(180),
        category: 'Mithai & Chai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
    ],
    south: [
      {
        name: 'Mysore Ghee Roast Masala Dosa',
        description: 'Fermented rice-lentil lace dosa brushed with Bilona ghee, red podi & potato masala.',
        price: p(290),
        category: 'Tiffin Classics',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Ghee Podi Button Idli & Sambar',
        description: 'Steamed pearl idlis tossed in house gunpowder spice and hot drumstick sambar.',
        price: p(240),
        category: 'Tiffin Classics',
        isVeg: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Chettinad Pepper Paneer & Parotta',
        description: 'Black peppercorn & stone-flower roasted paneer paired with two flaky parottas.',
        price: p(390),
        category: 'Southern Mains',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Spiced',
      },
      {
        name: 'Madras Brass-Tumbler Filter Coffee',
        description: 'Chikmagalur dark-roast decoction whisked with frothed farm milk.',
        price: p(160),
        category: 'Beverages & Sweets',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Pineapple Kesari Bath & Pistachio',
        description: 'Velvety roasted semolina sweet infused with Kashmiri saffron and green cardamom.',
        price: p(210),
        category: 'Beverages & Sweets',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Kesar Elaneer Payasam Bowl',
        description: 'Chilled tender coconut milk pudding garnished with roasted cashews & saffron.',
        price: p(240),
        category: 'Beverages & Sweets',
        isVeg: true,
        spiceLevel: 'Mild',
      },
    ],
    tandoor: [
      {
        name: 'Sikandari Murgh Seekh & Galouti',
        description: 'Charcoal-skewered minced kebabs served on slate with emerald mint chutney.',
        price: p(560),
        category: 'Charcoal Tandoor',
        isVeg: false,
        bestseller: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Saffron Malai Paneer Tikka',
        description: 'House-churned paneer marinated in Kashmiri saffron, yogurt & crushed coriander.',
        price: p(430),
        category: 'Charcoal Tandoor',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Mild',
      },
      {
        name: '24-Hour Charcoal Dal Bukhara',
        description: 'Whole black urad lentils simmered overnight over embers with tomato & cream.',
        price: p(440),
        category: 'Curries & Dal',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Bukhara Garlic Butter Naan Basket',
        description: 'Crisp tandoor-blistered garlic naans brushed with cultured white butter.',
        price: p(210),
        category: 'Tandoor Breads',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Warm Gulab Jamun in Rabri',
        description: 'Golden khoya dumplings nestled in chilled pistachio saffron rabri.',
        price: p(290),
        category: 'Mithai & Chai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Shahi Kesar Rasmalai Duo',
        description: 'Soft poached cottage-cheese medallions soaked in chilled saffron-almond milk.',
        price: p(280),
        category: 'Mithai & Chai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
    ],
    coastal: [
      {
        name: 'Malabar Prawn Moilee & Appam',
        description: 'Wild prawns poached in first-press turmeric coconut milk with three lacy appams.',
        price: p(660),
        category: 'Coastal Curries',
        isVeg: false,
        bestseller: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Tellicherry Black Pepper Crab Roast',
        description: 'Coastal lump crab glazed with cracked peppercorns, curry leaves & caramelized shallots.',
        price: p(760),
        category: 'Coastal Curries',
        isVeg: false,
        bestseller: true,
        spiceLevel: 'Spiced',
      },
      {
        name: 'Konkan Coconut Vegetable Stew',
        description: 'Winter vegetables gently simmered with ginger, green chilli, and coconut milk.',
        price: p(420),
        category: 'Vegetarian Coastal',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Flaky Malabar Parotta Trio',
        description: 'Hand-spun, golden layered parottas crisped on a cast-iron griddle.',
        price: p(190),
        category: 'Accompaniments',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Elaneer Payasam & Pistachio',
        description: 'Chilled tender coconut milk pudding garnished with saffron strands.',
        price: p(280),
        category: 'Mithai & Chai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Mysore Ghee Roast Masala Dosa',
        description: 'Fermented lace-crisp dosa served with coconut chutney & sambar.',
        price: p(280),
        category: 'Vegetarian Coastal',
        isVeg: true,
        spiceLevel: 'Medium',
      },
    ],
    mithai: [
      {
        name: 'Warm Gulab Jamun & Saffron Rabri',
        description: 'Cardamom-syrup khoya dumplings plated in chilled saffron-pistachio rabri.',
        price: p(290),
        category: 'Royal Mithai',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Shahi Kesar Rasmalai Duo',
        description: 'Soft poached cottage-cheese medallions soaked in chilled saffron-almond milk.',
        price: p(280),
        category: 'Royal Mithai',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Kesar Jalebi & Malai Rabri',
        description: 'Crisp fermented saffron spirals dipped in warm syrup with cool rabri.',
        price: p(250),
        category: 'Royal Mithai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Irani Clove & Cardamom Chai Flask',
        description: 'Slow-brewed Assam CTC & green cardamom spiced milk tea (300ml flask).',
        price: p(190),
        category: 'Chai & Savoury',
        isVeg: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Punjabi Paneer Tikka Samosa',
        description: 'Crisp pastry filled with smoky spiced paneer, mint chutney & pomegranate.',
        price: p(230),
        category: 'Chai & Savoury',
        isVeg: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Cacao Cardamom Rabri Feuilleté',
        description: 'Crisp dark-cacao pastry sheets layered with saffron rabri & pistachios.',
        price: p(320),
        category: 'Royal Mithai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
    ],
    mughlai: [
      {
        name: 'Old Delhi Charcoal Murgh Makhani',
        description: 'Tandoor chicken folded into velvety heirloom tomato, butter & kasuri methi gravy.',
        price: p(540),
        category: 'Royal Curries',
        isVeg: false,
        bestseller: true,
        spiceLevel: 'Mild',
      },
      {
        name: '24-Hour Dal Bukhara',
        description: 'Whole black lentils slow-simmered over charcoal embers with cultured butter.',
        price: p(440),
        category: 'Royal Curries',
        isVeg: true,
        bestseller: true,
        spiceLevel: 'Mild',
      },
      {
        name: 'Royal Hyderabadi Dum Biryani',
        description: 'Saffron basmati sealed over spiced meat or jackfruit with crispy shallots.',
        price: p(560),
        category: 'Dum Biryanis',
        isVeg: pureVeg,
        spiceLevel: 'Medium',
      },
      {
        name: pureVeg ? 'Saffron Malai Paneer Tikka' : 'Lucknowi Seekh & Paneer Kebab Platter',
        description: 'Binchotan-charred skewers accompanied by emerald cilantro-mint chutney.',
        price: p(520),
        category: 'Tandoor Starters',
        isVeg: pureVeg,
        spiceLevel: 'Medium',
      },
      {
        name: 'Heirloom Butter Pav Bhaji',
        description: 'Slow-mashed spiced market vegetables topped with butter & toasted ladi pavs.',
        price: p(360),
        category: 'Royal Curries',
        isVeg: true,
        spiceLevel: 'Medium',
      },
      {
        name: 'Warm Gulab Jamun in Saffron Rabri',
        description: 'Golden khoya dumplings in chilled pistachio rabri topped with rose petals.',
        price: p(300),
        category: 'Mithai & Chai',
        isVeg: true,
        spiceLevel: 'Mild',
      },
    ],
  };

  const baseList = sets[tier];
  const filtered = pureVeg ? baseList.filter((item) => item.isVeg) : baseList;
  const finalItems = filtered.length >= 4 ? filtered : sets.mithai;

  return finalItems.map((item, idx) => ({
    ...item,
    id: `${placeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-dish-${idx + 1}`,
    image: getSplashImageForFood(item.name, item.category),
  }));
}

export interface FetchGoogleNearbyParams {
  lat: number;
  lng: number;
  areaName: string;
  radiusKm: NearbyRadiusKm;
  placesLib: google.maps.PlacesLibrary;
  searchKeyword?: string;
}

/**
 * Queries live nearby restaurants exclusively from Google Places API (New).
 * Supports both radius-bounded `Place.searchNearby` and keyword-filtered `Place.searchByText`.
 */
export async function fetchGoogleNearbyRestaurants({
  lat,
  lng,
  areaName,
  radiusKm,
  placesLib,
  searchKeyword,
}: FetchGoogleNearbyParams): Promise<NearbyRestaurant[]> {
  try {
    const trimmedKeyword = searchKeyword?.trim();
    const fields = [
      'id',
      'displayName',
      'formattedAddress',
      'location',
      'rating',
      'userRatingCount',
      'priceLevel',
      'businessStatus',
      'regularOpeningHours',
      'primaryTypeDisplayName',
      'types',
      'googleMapsURI',
      'photos',
    ];

    let places: google.maps.places.Place[] = [];

    if (trimmedKeyword && trimmedKeyword.length >= 2) {
      const textRequest = {
        textQuery: `${trimmedKeyword} restaurant near ${areaName}`,
        fields,
        locationBias: {
          center: { lat, lng },
          radius: Math.min(radiusKm * 1000, 50000),
        },
        maxResultCount: 16,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      } as google.maps.places.SearchByTextRequest & {
        internalUsageAttributionIds?: string[];
      };
      const res = await placesLib.Place.searchByText(textRequest);
      places = res.places ?? [];
    } else {
      const nearbyRequest = {
        fields,
        locationRestriction: {
          center: { lat, lng },
          radius: Math.min(radiusKm * 1000, 50000),
        },
        includedPrimaryTypes: ['restaurant', 'indian_restaurant'],
        maxResultCount: 18,
        rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      } as google.maps.places.SearchNearbyRequest & {
        internalUsageAttributionIds?: string[];
      };
      const res = await placesLib.Place.searchNearby(nearbyRequest);
      places = res.places ?? [];
    }

    const mapped = await Promise.all(
      places.map(async (place): Promise<NearbyRestaurant | null> => {
        const coords = extractLatLng(place.location);
        if (!coords) return null;
        if (String(place.businessStatus) === 'CLOSED_PERMANENTLY') return null;

        const distanceKm = Number(
          haversineDistanceKm(lat, lng, coords.lat, coords.lng).toFixed(2)
        );
        if (distanceKm > radiusKm + 0.5) return null;

        let isOpen = String(place.businessStatus || 'OPERATIONAL') === 'OPERATIONAL';
        try {
          const openResult = await place.isOpen();
          if (typeof openResult === 'boolean') {
            isOpen = openResult;
          }
        } catch {
          // Keep businessStatus fallback
        }

        const profile = inferCuisinesFromGooglePlace(
          place.displayName || 'Restaurant',
          place.primaryTypeDisplayName,
          place.types
        );

        let image: string = getSplashImageForFood(
          place.displayName || '',
          profile.cuisines.join(' ')
        );
        let photoAttribution: { displayName: string; uri?: string } | undefined;
        if (place.photos && place.photos.length > 0) {
          try {
            image = place.photos[0].getURI({ maxWidth: 900, maxHeight: 700 });
            const firstAttr = place.photos[0].authorAttributions?.[0];
            if (firstAttr) {
              photoAttribution = {
                displayName: firstAttr.displayName || 'Google Maps Contributor',
                uri: firstAttr.uri || undefined,
              };
            }
          } catch {
            // Keep food-matched splash image if Place photo fails
          }
        }

        const priceForTwo = priceLevelToTwo(place.priceLevel ? String(place.priceLevel) : null);
        const deliveryMinutes = Math.max(15, Math.round(14 + distanceKm * 3.4));
        const rating = typeof place.rating === 'number' ? place.rating : 4.2;
        const count = place.userRatingCount ?? 0;
        const ratingCount =
          count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count);

        return {
          id: place.id,
          name: place.displayName || 'Google Verified Restaurant',
          cuisines: profile.cuisines,
          rating,
          ratingCount,
          deliveryMinutes,
          deliveryEta: `${Math.max(12, deliveryMinutes - 4)}–${deliveryMinutes + 6} min`,
          distanceKm,
          priceForTwo,
          isOpen,
          pureVeg: profile.pureVeg,
          address: place.formattedAddress || `Near ${areaName}`,
          lat: coords.lat,
          lng: coords.lng,
          image: image || SPLASH_IMAGES.biryani,
          source: 'google-places',
          googleMapsURI: place.googleMapsURI ?? undefined,
          photoAttribution,
          menu: buildMatchedMenuForGooglePlace(
            place.displayName || 'Restaurant',
            profile.tier,
            priceForTwo,
            profile.pureVeg
          ),
        };
      })
    );

    return mapped.filter((r): r is NearbyRestaurant => Boolean(r));
  } catch (err) {
    dispatchGmpQuotaIfNeeded(err);
    throw new Error(
      'Unable to fetch nearby restaurants from Google Maps right now. Please try again.'
    );
  }
}

/**
 * Fetches rich Google Place Details (editorialSummary + diner reviews) when opening a restaurant in the Menu Book.
 */
export async function enrichRestaurantReviews(
  placesLib: google.maps.PlacesLibrary,
  restaurant: NearbyRestaurant
): Promise<NearbyRestaurant> {
  if (restaurant.reviews && restaurant.reviews.length > 0) {
    return restaurant;
  }

  try {
    const place = new placesLib.Place({ id: restaurant.id });
    await place.fetchFields({
      fields: ['reviews', 'editorialSummary'],
    });

    const reviews: LiveHotelReview[] = (place.reviews ?? []).slice(0, 3).map((r) => ({
      rating: r.rating ?? undefined,
      text: r.text ?? undefined,
      relativePublishTimeDescription: r.relativePublishTimeDescription ?? undefined,
      authorName: r.authorAttribution?.displayName ?? 'Google Diner',
      authorUri: r.authorAttribution?.uri ?? undefined,
    }));

    return {
      ...restaurant,
      editorialSummary: place.editorialSummary ?? restaurant.editorialSummary,
      reviews,
    };
  } catch (err) {
    dispatchGmpQuotaIfNeeded(err);
    return restaurant;
  }
}
