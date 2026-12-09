import React from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Clock,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { HERO_COVER_IMAGE } from '../data/culinaryData';
import {
  Dish,
  DishCategory,
  DishOption,
  NearbyRadiusKm,
  NearbyRestaurant,
  NearbySortOption,
  SavedLocation,
  SectionId,
} from '../types/noir';
import {
  enrichRestaurantReviews,
  fetchGoogleNearbyRestaurants,
  resolveManualLocation,
  reverseGeocodeArea,
  saveLastKnownLocation,
} from '../services/nearbyRestaurantsService';
import { ResilientDishImage } from './EditorialPlates';

interface HomeCoverViewProps {
  featuredDishes: Dish[];
  hasGoogleMapsKey: boolean;
  activeLocation: SavedLocation;
  onLocationChange: (loc: SavedLocation) => void;
  nearbyRestaurants: NearbyRestaurant[];
  onNearbyRestaurantsLoaded: (list: NearbyRestaurant[]) => void;
  onOpenRestaurantInBook: (restaurant: NearbyRestaurant) => void;
  onNavigate: (
    to: SectionId,
    options?: {
      restaurantId?: string;
      dishId?: string;
      category?: DishCategory | 'All';
      query?: string;
      bookModeOverride?: 'curated' | 'live-hotels';
      liveHotelId?: string | null;
    }
  ) => void;
  onInspectDish: (dish: Dish) => void;
  onAddToCart: (dish: Dish, quantity: number, option?: DishOption) => void;
}

const RADIUS_OPTIONS: NearbyRadiusKm[] = [1, 3, 5, 10];

export const HomeCoverView: React.FC<HomeCoverViewProps> = ({
  featuredDishes,
  hasGoogleMapsKey,
  activeLocation,
  onLocationChange,
  nearbyRestaurants,
  onNearbyRestaurantsLoaded,
  onOpenRestaurantInBook,
  onNavigate,
  onInspectDish,
  onAddToCart,
}) => {
  const placesLib = useMapsLibrary('places');
  const map = useMap('noir-home-map');

  const [tilt, setTilt] = React.useState({ rx: 0, ry: -5 });
  const [quickAddedId, setQuickAddedId] = React.useState<string | null>(null);

  // Live location states
  const [detectingLocation, setDetectingLocation] = React.useState(false);
  const [locationNotice, setLocationNotice] = React.useState<string | null>(null);
  const [manualHighlighted, setManualHighlighted] = React.useState(false);
  const [manualQuery, setManualQuery] = React.useState('');
  const [manualResolving, setManualResolving] = React.useState(false);
  const [manualError, setManualError] = React.useState<string | null>(null);
  const manualInputRef = React.useRef<HTMLInputElement>(null);

  // Nearby Google Places search & filter states
  const [radiusKm, setRadiusKm] = React.useState<NearbyRadiusKm>(5);
  const [sortBy, setSortBy] = React.useState<NearbySortOption>('rating');
  const [vegOnly, setVegOnly] = React.useState(false);
  const [rating4Plus, setRating4Plus] = React.useState(false);
  const [openNowOnly, setOpenNowOnly] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [submittedKeyword, setSubmittedKeyword] = React.useState('');

  const [loadingRestaurants, setLoadingRestaurants] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [showMap, setShowMap] = React.useState(false);
  const [selectedPinId, setSelectedPinId] = React.useState<string | null>(null);
  const [openingId, setOpeningId] = React.useState<string | null>(null);

  const suggestionsRef = React.useRef<HTMLElement>(null);
  const inFlightKeyRef = React.useRef<string | null>(null);

  const loadSuggestedRestaurants = React.useCallback(
    async (opts?: { force?: boolean; keyword?: string }) => {
      if (!hasGoogleMapsKey || !placesLib) return;
      const effectiveKeyword = opts?.keyword !== undefined ? opts.keyword : submittedKeyword;
      const reqKey = `${activeLocation.lat.toFixed(4)},${activeLocation.lng.toFixed(4)}:${radiusKm}:${effectiveKeyword}`;
      if (!opts?.force && inFlightKeyRef.current === reqKey) return;

      inFlightKeyRef.current = reqKey;
      setLoadingRestaurants(true);
      setFetchError(null);
      try {
        const results = await fetchGoogleNearbyRestaurants({
          lat: activeLocation.lat,
          lng: activeLocation.lng,
          areaName: activeLocation.areaName,
          radiusKm,
          placesLib,
          searchKeyword: effectiveKeyword || undefined,
        });
        onNearbyRestaurantsLoaded(results);
        if (results.length > 0) {
          setSelectedPinId(results[0].id);
        }
      } catch (err) {
        setFetchError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch nearby restaurants from Google Maps. Please try again.'
        );
      } finally {
        inFlightKeyRef.current = null;
        setLoadingRestaurants(false);
      }
    },
    [
      activeLocation.areaName,
      activeLocation.lat,
      activeLocation.lng,
      hasGoogleMapsKey,
      onNearbyRestaurantsLoaded,
      placesLib,
      radiusKm,
      submittedKeyword,
    ]
  );

  React.useEffect(() => {
    if (!hasGoogleMapsKey || !placesLib) return;
    void loadSuggestedRestaurants();
  }, [
    activeLocation.lat,
    activeLocation.lng,
    radiusKm,
    submittedKeyword,
    hasGoogleMapsKey,
    placesLib,
    loadSuggestedRestaurants,
  ]);

  React.useEffect(() => {
    if (showMap && map) {
      map.panTo({ lat: activeLocation.lat, lng: activeLocation.lng });
    }
  }, [activeLocation.lat, activeLocation.lng, map, showMap]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice(
        'Geolocation is unavailable in this browser. Enter your area, address, or pincode below.'
      );
      setManualHighlighted(true);
      window.setTimeout(() => manualInputRef.current?.focus(), 60);
      return;
    }

    setDetectingLocation(true);
    setLocationNotice(null);
    setManualError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const areaName = await reverseGeocodeArea(lat, lng);
          const nextLoc: SavedLocation = {
            lat,
            lng,
            areaName,
            source: 'gps',
            updatedAt: Date.now(),
          };
          onLocationChange(nextLoc);
          saveLastKnownLocation(nextLoc);
          setManualHighlighted(false);
        } finally {
          setDetectingLocation(false);
        }
      },
      (err) => {
        setDetectingLocation(false);
        setManualHighlighted(true);
        setLocationNotice(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was declined. Enter your area, street, or pincode to see nearby restaurants.'
            : 'Unable to detect GPS coordinates right now. Enter your neighborhood or pincode manually.'
        );
        window.setTimeout(() => manualInputRef.current?.focus(), 80);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleManualLocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) {
      setManualError('Enter an area, street address, or pincode.');
      return;
    }

    setManualResolving(true);
    setManualError(null);
    setLocationNotice(null);

    try {
      const resolved = await resolveManualLocation(manualQuery, placesLib);
      onLocationChange(resolved);
      saveLastKnownLocation(resolved);
      setManualHighlighted(false);
    } catch (err) {
      setManualError(
        err instanceof Error
          ? err.message
          : 'Could not find that location. Try a nearby landmark or pincode.'
      );
    } finally {
      setManualResolving(false);
    }
  };

  const handleRestaurantSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedKeyword(searchQuery.trim());
  };

  const handleSelectRestaurantCard = async (restaurant: NearbyRestaurant) => {
    if (!placesLib) {
      onOpenRestaurantInBook(restaurant);
      return;
    }
    setOpeningId(restaurant.id);
    try {
      const enriched = await enrichRestaurantReviews(placesLib, restaurant);
      onNearbyRestaurantsLoaded(
        nearbyRestaurants.map((r) => (r.id === restaurant.id ? enriched : r))
      );
      onOpenRestaurantInBook(enriched);
    } finally {
      setOpeningId(null);
    }
  };

  const filteredRestaurants = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = nearbyRestaurants.filter((r) => {
      if (r.distanceKm > radiusKm + 0.5) return false;
      if (vegOnly && !r.pureVeg) return false;
      if (rating4Plus && r.rating < 4.0) return false;
      if (openNowOnly && !r.isOpen) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        r.address.toLowerCase().includes(q) ||
        r.menu.some((m) => m.name.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    if (sortBy === 'distance') {
      sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    } else {
      sorted.sort((a, b) => a.deliveryMinutes - b.deliveryMinutes);
    }
    return sorted;
  }, [nearbyRestaurants, radiusKm, vegOnly, rating4Plus, openNowOnly, searchQuery, sortBy]);

  const selectedMapHotel =
    filteredRestaurants.find((r) => r.id === selectedPinId) ?? null;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 7, ry: x * 10 - 4 });
  };

  const handleQuickAdd = (dish: Dish) => {
    onAddToCart(dish, 1, dish.options[0]);
    setQuickAddedId(dish.id);
    window.setTimeout(() => setQuickAddedId(null), 1400);
  };

  // 6 signature dishes corresponding 1-to-1 with each bespoke food-splash artwork
  const curatedDishes = React.useMemo(() => {
    const preferredIds = [
      'hyderabadi-dum-biryani',
      'old-delhi-murgh-makhani',
      'lucknowi-galouti-kebab',
      'mysore-ghee-masala-dosa',
      'malabar-prawn-moilee',
      'gulab-jamun-saffron-rabri',
    ];
    const picked = preferredIds
      .map((id) => featuredDishes.find((d) => d.id === id))
      .filter((d): d is Dish => Boolean(d));
    return picked.length >= 6 ? picked : featuredDishes.slice(0, 6);
  }, [featuredDishes]);

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-20 lg:pt-14 space-y-20">
      {/* EDITORIAL ROYAL HERO + INTEGRATED LOCATION CONCIERGE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
        <div className="lg:col-span-7 space-y-7">
          <div className="space-y-4">
            <p className="text-xs tracking-[0.26em] uppercase text-[#D4AF7A]">
              Royal Indian Gastronomy
            </p>
            <h1
              className="font-serif text-4xl sm:text-5xl lg:text-[58px] font-medium tracking-tight text-[#F5F0E8] leading-[1.04]"
              style={{ textWrap: 'balance' }}
            >
              Fine Indian Kitchens Near You, Opened Like a Royal Folio.
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#A8A095] max-w-xl">
              Detect your neighborhood to explore top-rated restaurants around you, then click any
              house to turn directly into its interactive 3D menu book.
            </p>
          </div>

          {/* Integrated Single-Bar Location Concierge */}
          <div className="space-y-3">
            <form
              onSubmit={handleManualLocationSubmit}
              className={`rounded-2xl p-1.5 bg-[#141210]/95 border transition-colors flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-[0_18px_50px_rgba(0,0,0,0.45)] ${
                manualHighlighted
                  ? 'border-[#D4AF7A]'
                  : 'border-white/[0.09] focus-within:border-[#D4AF7A]/70'
              }`}
            >
              <div className="relative flex-1 flex items-center">
                <MapPin className="w-4 h-4 text-[#D4AF7A] ml-3.5 shrink-0 pointer-events-none" />
                <input
                  ref={manualInputRef}
                  type="text"
                  value={manualQuery}
                  onChange={(e) => {
                    setManualQuery(e.target.value);
                    if (manualError) setManualError(null);
                  }}
                  placeholder="Enter area, street, or pincode (e.g., Indiranagar, 400050)..."
                  aria-label="Enter area, address, or pincode"
                  className="w-full h-11 pl-3 pr-9 text-sm bg-transparent text-[#F5F0E8] placeholder:text-[#7A7268] focus:outline-none"
                />
                {manualQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setManualQuery('');
                      setManualError(null);
                    }}
                    aria-label="Clear location text"
                    className="absolute right-2.5 text-[#7A7268] hover:text-[#F5F0E8] p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {manualQuery.trim().length > 0 && (
                  <button
                    type="submit"
                    disabled={manualResolving}
                    className="h-10 px-4 rounded-xl text-xs font-medium bg-white/[0.08] text-[#F5F0E8] hover:bg-white/[0.14] disabled:opacity-55 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {manualResolving ? 'Locating...' : 'Update Area'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={detectingLocation}
                  className="h-10 px-4 rounded-xl text-xs font-semibold bg-[#D4AF7A] text-[#0A0908] hover:bg-[#F5F0E8] disabled:opacity-65 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap flex-1 sm:flex-initial"
                >
                  {detectingLocation ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {detectingLocation ? 'Detecting your location...' : 'Use my current location'}
                  </span>
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#A8A095]">
              <span>
                {detectingLocation
                  ? 'Detecting live coordinates...'
                  : `${activeLocation.source === 'gps' ? 'Live Area' : 'Delivery Area'}: ${activeLocation.areaName}`}
              </span>
              {manualError && <span className="text-[#E07A5F]">{manualError}</span>}
            </div>

            {locationNotice && (
              <div
                role="status"
                className="rounded-xl px-4 py-3 bg-[#141210] border border-[#D4AF7A]/35 text-xs text-[#F5F0E8] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-[#D4AF7A] shrink-0 mt-0.5" />
                <span>{locationNotice}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={() =>
                suggestionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                Explore{' '}
                {filteredRestaurants.length > 0 ? `${filteredRestaurants.length} ` : ''}
                Nearby Kitchens
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (filteredRestaurants.length > 0) {
                  void handleSelectRestaurantCard(filteredRestaurants[0]);
                } else {
                  onNavigate('menu', {
                    bookModeOverride: nearbyRestaurants.length > 0 ? 'live-hotels' : 'curated',
                    liveHotelId: nearbyRestaurants[0]?.id ?? null,
                  });
                }
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-medium border border-white/[0.14] text-[#F5F0E8] hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span>Open 3D Menu Book</span>
            </button>
          </div>
        </div>

        {/* Interactive 3D Hardcover Menu Book Cover with Food-Splash Biryani Art */}
        <div
          className="lg:col-span-5 flex justify-center lg:justify-end"
          style={{ perspective: '1600px' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: -5 })}
        >
          <button
            type="button"
            onClick={() => {
              if (filteredRestaurants.length > 0) {
                void handleSelectRestaurantCard(filteredRestaurants[0]);
              } else {
                onNavigate('menu', {
                  bookModeOverride: nearbyRestaurants.length > 0 ? 'live-hotels' : 'curated',
                  liveHotelId: nearbyRestaurants[0]?.id ?? null,
                });
              }
            }}
            aria-label="Open interactive NOIR royal menu book"
            className="group relative w-full max-w-[380px] aspect-[3/4] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF7A]"
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
              transformStyle: 'preserve-3d',
            }}
          >
            <div
              className="absolute inset-y-2.5 -right-3 w-3.5 rounded-r-md bg-gradient-to-r from-[#D6CEBE] to-[#EFE8DA] border-y border-r border-[#181512]/30"
              style={{ transform: 'translateZ(-10px)' }}
              aria-hidden="true"
            />
            <div className="relative h-full w-full overflow-hidden rounded-r-2xl rounded-l-sm bg-[#141210] border border-[#D4AF7A]/40 shadow-[0_34px_80px_rgba(0,0,0,0.88)]">
              <div
                className="absolute inset-y-0 left-0 w-5 z-20 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(0,0,0,0.72) 0%, rgba(212,175,122,0.2) 40%, rgba(0,0,0,0.35) 65%, transparent 100%)',
                }}
              />
              <ResilientDishImage
                src={HERO_COVER_IMAGE}
                alt="Royal Hyderabadi Dum Biryani Splash — NOIR Menu Book"
                engravingKind="truffle"
                splashAura={true}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0A0908]/92 via-black/20 to-black/40" />

              <div className="absolute inset-0 z-20 p-7 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] tracking-[0.24em] uppercase text-[#F5F0E8]/90 border-b border-white/[0.16] pb-3.5">
                  <span>Royal Edition</span>
                  <span className="font-mono text-[#D4AF7A]">NOIR</span>
                </div>

                <div>
                  <p className="text-[11px] tracking-[0.22em] uppercase text-[#D4AF7A] mb-2">
                    Interactive 3D Menu Book
                  </p>
                  <h2 className="font-serif text-3xl text-[#F5F0E8] leading-[1.08]">
                    Restaurants & Royal Culinary Folios
                  </h2>
                  <span className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#F5F0E8] group-hover:text-[#D4AF7A] transition-colors">
                    <span>Flip Open Menu Book</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* LIVE GOOGLE RESTAURANTS SUGGESTED NEAR USER */}
      <section ref={suggestionsRef} className="pt-14 border-t border-white/[0.08] space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs tracking-[0.24em] uppercase text-[#D4AF7A]">
              Within {radiusKm} km of {activeLocation.areaName}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5F0E8] tracking-tight">
              Suggested Restaurants Near You
            </h2>
            <p className="text-sm text-[#A8A095]">
              Select any kitchen to turn into its royal hardcover Menu Book spread.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasGoogleMapsKey && (
              <button
                type="button"
                onClick={() => setShowMap((s) => !s)}
                aria-pressed={showMap}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  showMap
                    ? 'bg-[#D4AF7A] text-[#0A0908] border-[#D4AF7A]'
                    : 'bg-[#141210] text-[#F5F0E8] border-white/[0.1] hover:border-[#D4AF7A]/60'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{showMap ? 'Hide Map' : 'Show Live Map'}</span>
              </button>
            )}

            {filteredRestaurants.length > 0 && (
              <button
                type="button"
                onClick={() => void handleSelectRestaurantCard(filteredRestaurants[0])}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Open Top-Rated Book</span>
              </button>
            )}
          </div>
        </div>

        {/* Single-Surface Filter & Search Bar */}
        <div className="rounded-2xl bg-[#141210] border border-white/[0.08] p-4 space-y-3.5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <form
              onSubmit={handleRestaurantSearchSubmit}
              className="lg:col-span-5 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#7A7268] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim() && submittedKeyword) {
                      setSubmittedKeyword('');
                    }
                  }}
                  placeholder="Search restaurants, biryani, dosa, kebabs..."
                  aria-label="Search nearby restaurants or dishes"
                  className="w-full h-10 pl-10 pr-8 text-sm rounded-xl bg-[#0A0908] border border-white/[0.08] text-[#F5F0E8] placeholder:text-[#7A7268] focus:outline-none focus:border-[#D4AF7A]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSubmittedKeyword('');
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7268] hover:text-[#F5F0E8] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="h-10 px-4 rounded-xl text-xs font-medium bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer whitespace-nowrap"
              >
                Search
              </button>
            </form>

            {/* Segmented Radius Track */}
            <div className="lg:col-span-4 flex items-center gap-2">
              <span className="text-xs text-[#7A7268] shrink-0">Radius</span>
              <div className="inline-flex rounded-xl bg-[#0A0908] border border-white/[0.08] p-1 gap-1">
                {RADIUS_OPTIONS.map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusKm(km)}
                    aria-pressed={radiusKm === km}
                    className={`px-3 py-1 rounded-lg text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      radiusKm === km
                        ? 'bg-[#D4AF7A] text-[#0A0908] font-semibold'
                        : 'text-[#A8A095] hover:text-[#F5F0E8]'
                    }`}
                  >
                    {km}km
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3 flex lg:justify-end">
              <select
                aria-label="Sort nearby restaurants"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as NearbySortOption)}
                className="w-full lg:w-auto h-10 rounded-xl bg-[#0A0908] border border-white/[0.08] px-3.5 text-xs text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              >
                <option value="rating">Sort: Highest Rated</option>
                <option value="distance">Sort: Nearest First</option>
                <option value="deliveryTime">Sort: Fastest Delivery</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                aria-pressed={vegOnly}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  vegOnly
                    ? 'border-[#2E7D32] text-[#A5D6A7] bg-[#2E7D32]/15'
                    : 'border-white/[0.08] text-[#A8A095] hover:text-[#F5F0E8] bg-[#0A0908]'
                }`}
              >
                Veg Only
              </button>
              <button
                type="button"
                onClick={() => setRating4Plus((r) => !r)}
                aria-pressed={rating4Plus}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  rating4Plus
                    ? 'border-[#D4AF7A] text-[#D4AF7A] bg-[#D4AF7A]/12'
                    : 'border-white/[0.08] text-[#A8A095] hover:text-[#F5F0E8] bg-[#0A0908]'
                }`}
              >
                Rating 4.0+
              </button>
              <button
                type="button"
                onClick={() => setOpenNowOnly((o) => !o)}
                aria-pressed={openNowOnly}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  openNowOnly
                    ? 'border-[#D4AF7A] text-[#D4AF7A] bg-[#D4AF7A]/12'
                    : 'border-white/[0.08] text-[#A8A095] hover:text-[#F5F0E8] bg-[#0A0908]'
                }`}
              >
                Open Now
              </button>
            </div>

            <span className="text-xs font-mono tabular-nums text-[#7A7268]">
              {loadingRestaurants || detectingLocation
                ? 'Searching Google Places...'
                : `${filteredRestaurants.length} kitchen${filteredRestaurants.length === 1 ? '' : 's'} near you`}
            </span>
          </div>
        </div>

        {/* Collapsible Interactive Google Map */}
        {showMap && hasGoogleMapsKey && (
          <div className="h-[380px] w-full rounded-2xl border border-white/[0.1] overflow-hidden bg-[#141210]">
            <GoogleMap
              id="noir-home-map"
              defaultCenter={{ lat: activeLocation.lat, lng: activeLocation.lng }}
              defaultZoom={14}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              <AdvancedMarker
                position={{ lat: activeLocation.lat, lng: activeLocation.lng }}
                title={activeLocation.areaName}
              >
                <Pin background="#2563EB" glyphColor="#FFFFFF" borderColor="#FFFFFF" />
              </AdvancedMarker>

              {filteredRestaurants.map((rest, idx) => (
                <AdvancedMarker
                  key={rest.id}
                  position={{ lat: rest.lat, lng: rest.lng }}
                  title={`${rest.name} (★ ${rest.rating.toFixed(1)})`}
                  onClick={() => setSelectedPinId(rest.id)}
                >
                  <Pin
                    background={selectedPinId === rest.id ? '#F5F0E8' : '#D4AF7A'}
                    glyphColor="#0A0908"
                    borderColor="#181512"
                    glyphText={String(idx + 1)}
                  />
                </AdvancedMarker>
              ))}

              {selectedMapHotel && (
                <InfoWindow
                  position={{ lat: selectedMapHotel.lat, lng: selectedMapHotel.lng }}
                  onCloseClick={() => setSelectedPinId(null)}
                >
                  <div className="p-1 max-w-[230px] text-[#181512]">
                    <p className="font-semibold text-sm">{selectedMapHotel.name}</p>
                    <p className="text-xs text-[#433C34] mt-0.5">
                      ★ {selectedMapHotel.rating.toFixed(1)} · {selectedMapHotel.distanceKm.toFixed(1)} km
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSelectRestaurantCard(selectedMapHotel)}
                      className="mt-2 px-3 py-1 rounded-md text-[11px] font-medium bg-[#181512] text-[#F7F3EB] cursor-pointer"
                    >
                      Open Menu Book
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </div>
        )}

        {/* Skeletons / Error / Empty / Google Suggested Restaurant Cards */}
        {!hasGoogleMapsKey ? (
          <div className="rounded-2xl p-10 text-center bg-[#141210] border border-white/[0.08] text-sm text-[#A8A095]">
            Google Maps API key is required to load live nearby restaurants.
          </div>
        ) : loadingRestaurants || detectingLocation || !placesLib ? (
          <div
            aria-busy="true"
            aria-label="Loading nearby Google restaurants"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#141210] border border-white/[0.07] overflow-hidden animate-pulse"
              >
                <div className="h-56 w-full bg-white/[0.04]" />
                <div className="p-5 space-y-3">
                  <div className="h-3.5 w-1/3 rounded bg-white/[0.05]" />
                  <div className="h-6 w-3/4 rounded bg-white/[0.06]" />
                  <div className="h-3.5 w-1/2 rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div
            role="alert"
            className="rounded-2xl p-10 text-center bg-[#141210] border border-[#B9382C]/35 space-y-4"
          >
            <AlertCircle className="w-7 h-7 text-[#E07A5F] mx-auto" />
            <div className="space-y-1.5">
              <h3 className="font-serif text-2xl text-[#F5F0E8]">Unable to Load Nearby Kitchens</h3>
              <p className="text-sm text-[#A8A095] max-w-md mx-auto">{fetchError}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadSuggestedRestaurants({ force: true })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="rounded-2xl p-12 text-center bg-[#141210] border border-white/[0.08] space-y-4">
            <p className="font-serif text-2xl text-[#F5F0E8]">
              No restaurants found, try a larger radius
            </p>
            <p className="text-sm text-[#A8A095] max-w-md mx-auto">
              No Google Places restaurants matched within {radiusKm} km of{' '}
              {activeLocation.areaName}.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {radiusKm < 10 && (
                <button
                  type="button"
                  onClick={() => setRadiusKm(10)}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#D4AF7A] text-[#0A0908] hover:bg-[#F5F0E8] cursor-pointer"
                >
                  Expand to 10 km
                </button>
              )}
              {(vegOnly || rating4Plus || openNowOnly || searchQuery || submittedKeyword) && (
                <button
                  type="button"
                  onClick={() => {
                    setVegOnly(false);
                    setRating4Plus(false);
                    setOpenNowOnly(false);
                    setSearchQuery('');
                    setSubmittedKeyword('');
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-medium border border-white/[0.15] text-[#F5F0E8] hover:border-[#D4AF7A] cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredRestaurants.map((restaurant) => {
              const isOpening = openingId === restaurant.id;
              return (
                <article
                  key={restaurant.id}
                  className="group rounded-2xl bg-[#141210] border border-white/[0.08] hover:border-[#D4AF7A]/55 transition-all duration-300 hover:-translate-y-0.5 flex flex-col overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => void handleSelectRestaurantCard(restaurant)}
                    className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF7A]"
                  >
                    <div className="relative h-56 w-full overflow-hidden bg-[#191613]">
                      <ResilientDishImage
                        src={restaurant.image}
                        alt={restaurant.name}
                        engravingKind="botanical"
                        className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                          restaurant.isOpen ? '' : 'grayscale-[45%] opacity-80'
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141210] via-black/15 to-transparent" />
                    </div>

                    <div className="p-5 sm:p-6 flex-1 w-full flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        {/* Unboxed Clean Editorial Metadata Line */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                          <span
                            className={
                              restaurant.isOpen ? 'text-[#A5D6A7]' : 'text-[#E07A5F]'
                            }
                          >
                            {restaurant.isOpen ? 'Open Now' : 'Closed'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#D4AF7A]">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{restaurant.rating.toFixed(1)}</span>
                            <span className="text-[#7A7268]">({restaurant.ratingCount})</span>
                            <span className="text-[#7A7268] mx-1">·</span>
                            <span className="text-[#A8A095]">
                              {restaurant.distanceKm.toFixed(1)} km
                            </span>
                          </span>
                        </div>

                        <h3 className="font-serif text-2xl font-medium text-[#F5F0E8] group-hover:text-[#D4AF7A] transition-colors leading-snug line-clamp-1">
                          {restaurant.name}
                        </h3>

                        <p className="text-xs text-[#D4AF7A]/90 truncate">
                          {restaurant.cuisines.join(' · ')}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono tabular-nums text-[#A8A095]">
                          <span className="inline-flex items-center gap-1 text-[#F5F0E8]">
                            <Clock className="w-3.5 h-3.5 text-[#D4AF7A]" />
                            {restaurant.deliveryEta}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>₹{restaurant.priceForTwo} for two</span>
                        </div>

                        <p className="text-xs text-[#7A7268] line-clamp-1">{restaurant.address}</p>
                      </div>

                      <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between text-xs">
                        <span className="text-[#7A7268] truncate">
                          {restaurant.photoAttribution
                            ? `Photo: ${restaurant.photoAttribution.displayName}`
                            : `${restaurant.menu.length} dishes inside`}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#D4AF7A] group-hover:translate-x-0.5 transition-transform shrink-0">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{isOpening ? 'Opening...' : 'Open Menu Book →'}</span>
                        </span>
                      </div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SIGNATURE FOOD-SPLASH DISHES SHOWCASE (6 UNIQUE SPLASH PLATES) */}
      <section className="pt-14 border-t border-white/[0.08] space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs tracking-[0.24em] uppercase text-[#D4AF7A]">
              Signature Food-Splash Plates
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5F0E8] tracking-tight">
              Royal Culinary Masterpieces
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate('menu', {
                restaurantId: curatedDishes[0]?.restaurantId,
                bookModeOverride: 'curated',
              })
            }
            className="text-xs font-medium text-[#D4AF7A] hover:text-[#F5F0E8] underline underline-offset-4 cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            Explore Royal Kitchens in Menu Book →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {curatedDishes.map((dish) => {
            const justAdded = quickAddedId === dish.id;
            return (
              <article
                key={dish.id}
                className="group rounded-2xl bg-[#141210] border border-white/[0.08] hover:border-[#D4AF7A]/50 flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => onInspectDish(dish)}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-[#0A0908] cursor-pointer block"
                >
                  <ResilientDishImage
                    src={dish.image}
                    alt={dish.title}
                    engravingKind={dish.engravingKind}
                    splashAura={true}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#141210] to-transparent z-20" />
                </button>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#A8A095]">
                      <span className="truncate">
                        {dish.category} · {dish.isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#D4AF7A] tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {dish.rating.toFixed(1)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectDish(dish)}
                      className="mt-2 font-serif text-2xl font-medium text-[#F5F0E8] hover:text-[#D4AF7A] transition-colors text-left cursor-pointer block leading-snug"
                    >
                      {dish.title}
                    </button>
                    <p className="mt-1.5 text-xs text-[#7A7268] line-clamp-2">{dish.subtitle}</p>
                  </div>

                  <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-medium text-[#F5F0E8] tabular-nums">
                      ₹{dish.price}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate('menu', {
                            restaurantId: dish.restaurantId,
                            dishId: dish.id,
                            bookModeOverride: 'curated',
                          })
                        }
                        className="text-xs text-[#A8A095] hover:text-[#F5F0E8] cursor-pointer whitespace-nowrap"
                      >
                        In Book
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(dish)}
                        className="px-4 py-2 rounded-lg text-xs font-medium bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {justAdded ? 'Added' : 'Add +'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
