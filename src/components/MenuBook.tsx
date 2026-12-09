import React from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CartItem,
  Dish,
  DishCategory,
  DishOption,
  NearbyMenuItem,
  NearbyRestaurant,
  Restaurant,
} from '../types/noir';
import { ResilientDishImage, RestaurantCrest } from './EditorialPlates';
import { playPaperFlipSound } from '../utils/paperSound';
import { buildNearbyCartKey } from '../services/nearbyRestaurantsService';

interface MenuBookProps {
  restaurants: Restaurant[];
  dishes: Dish[];
  cart: CartItem[];
  selectedRestaurantId: string;
  onSelectRestaurant: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: DishCategory | 'All';
  onSelectCategory: (cat: DishCategory | 'All') => void;
  vegOnly: boolean;
  onToggleVegOnly: (v: boolean) => void;
  onAddToCart: (dish: Dish, quantity: number, option?: DishOption) => void;
  onAddNearbyMenuItem: (restaurant: NearbyRestaurant, item: NearbyMenuItem) => void;
  onUpdateCartQty: (cartKey: string, nextQty: number) => void;
  onInspectDish: (dish: Dish) => void;
  onProceedToCheckout: () => void;
  onOpenBagDrawer: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  initialDishId?: string | null;
  nearbyRestaurants: NearbyRestaurant[];
  bookMode: 'curated' | 'live-hotels';
  onChangeBookMode: (mode: 'curated' | 'live-hotels') => void;
  selectedLiveHotelId?: string | null;
  onSelectLiveHotel: (id: string) => void;
  locationLabel: string;
  onBackToHomeLocation: () => void;
}

type DesktopSpread =
  | { id: string; kind: 'no-hotels' }
  | { id: string; kind: 'hotel-cover-index'; hotel: NearbyRestaurant }
  | {
      id: string;
      kind: 'hotel-item-pair';
      hotel: NearbyRestaurant;
      leftItem: NearbyMenuItem;
      leftNumber: number;
      rightItem?: NearbyMenuItem;
      rightNumber?: number;
    }
  | { id: string; kind: 'curated-cover-index'; restaurant: Restaurant }
  | {
      id: string;
      kind: 'curated-item-pair';
      restaurant: Restaurant;
      leftDish: Dish;
      leftNumber: number;
      rightDish?: Dish;
      rightNumber?: number;
    };

type MobileBookPage =
  | { id: string; kind: 'no-hotels' }
  | { id: string; kind: 'hotel-cover'; hotel: NearbyRestaurant }
  | { id: string; kind: 'hotel-index'; hotel: NearbyRestaurant }
  | {
      id: string;
      kind: 'hotel-item';
      hotel: NearbyRestaurant;
      item: NearbyMenuItem;
      itemNumber: number;
    }
  | { id: string; kind: 'curated-cover'; restaurant: Restaurant }
  | { id: string; kind: 'curated-index'; restaurant: Restaurant }
  | {
      id: string;
      kind: 'curated-item';
      restaurant: Restaurant;
      dish: Dish;
      itemNumber: number;
    };

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = React.useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isDesktop;
}

const VegMark: React.FC<{ isVeg: boolean }> = ({ isVeg }) => (
  <span
    title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border shrink-0 ${
      isVeg ? 'border-[#2E7D32]' : 'border-[#B9382C]'
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-[#2E7D32]' : 'bg-[#B9382C]'}`}
    />
  </span>
);

export const MenuBook: React.FC<MenuBookProps> = ({
  restaurants,
  dishes,
  cart,
  selectedRestaurantId,
  onSelectRestaurant,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  vegOnly,
  onToggleVegOnly,
  onAddToCart,
  onAddNearbyMenuItem,
  onUpdateCartQty,
  onInspectDish,
  onProceedToCheckout,
  onOpenBagDrawer,
  soundEnabled,
  onToggleSound,
  initialDishId,
  nearbyRestaurants,
  bookMode,
  onChangeBookMode,
  selectedLiveHotelId,
  onSelectLiveHotel,
  locationLabel,
  onBackToHomeLocation,
}) => {
  const isDesktop = useIsDesktop();
  const prefersReducedMotion = useReducedMotion();

  const [hotelMenuCategory, setHotelMenuCategory] = React.useState<Record<string, string>>({});

  // Scope strictly to ONE active restaurant in both modes so flipping never crosses restaurants
  const activeHotel = React.useMemo<NearbyRestaurant | null>(() => {
    if (nearbyRestaurants.length === 0) return null;
    if (selectedLiveHotelId) {
      const match = nearbyRestaurants.find((r) => r.id === selectedLiveHotelId);
      if (match) return match;
    }
    return nearbyRestaurants[0];
  }, [nearbyRestaurants, selectedLiveHotelId]);

  const activeCuratedRestaurant = React.useMemo<Restaurant>(() => {
    const match = restaurants.find((r) => r.id === selectedRestaurantId);
    return match ?? restaurants[0];
  }, [restaurants, selectedRestaurantId]);

  // Preload active restaurant's dish images so every page flip renders instantaneously
  React.useEffect(() => {
    if (bookMode === 'live-hotels' && activeHotel) {
      if (activeHotel.image) {
        const img = new Image();
        img.src = activeHotel.image;
      }
      activeHotel.menu.forEach((m) => {
        if (m.image) {
          const img = new Image();
          img.src = m.image;
        }
      });
    } else {
      dishes
        .filter((d) => d.restaurantId === activeCuratedRestaurant.id)
        .forEach((d) => {
          if (d.image) {
            const img = new Image();
            img.src = d.image;
          }
        });
    }
  }, [activeCuratedRestaurant.id, activeHotel, bookMode, dishes]);

  // Active hotel menu filtered strictly inside this single hotel
  const activeHotelCategory = activeHotel ? hotelMenuCategory[activeHotel.id] || 'All' : 'All';
  const activeHotelCategories = React.useMemo(() => {
    if (!activeHotel) return ['All'];
    return ['All', ...Array.from(new Set(activeHotel.menu.map((m) => m.category)))];
  }, [activeHotel]);

  const visibleHotelMenu = React.useMemo(() => {
    if (!activeHotel) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeHotel.menu.filter((m) => {
      if (vegOnly && !m.isVeg) return false;
      if (activeHotelCategory !== 'All' && m.category !== activeHotelCategory) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [activeHotel, activeHotelCategory, searchQuery, vegOnly]);

  // Active curated restaurant dishes filtered strictly inside this single restaurant
  const curatedRestaurantAllDishes = React.useMemo(
    () => dishes.filter((d) => d.restaurantId === activeCuratedRestaurant.id),
    [activeCuratedRestaurant.id, dishes]
  );

  const curatedCategories = React.useMemo<Array<DishCategory | 'All'>>(
    () => ['All', ...Array.from(new Set(curatedRestaurantAllDishes.map((d) => d.category)))],
    [curatedRestaurantAllDishes]
  );

  const visibleCuratedDishes = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return curatedRestaurantAllDishes.filter((d) => {
      if (selectedCategory !== 'All' && d.category !== selectedCategory) return false;
      if (vegOnly && !d.isVeg) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.origin.toLowerCase().includes(q)
      );
    });
  }, [curatedRestaurantAllDishes, searchQuery, selectedCategory, vegOnly]);

  // Desktop spreads: Spread 0 = Restaurant Cover + Menu Index, Spread 1..K = 1 dish per left page, 1 dish per right page
  const spreads = React.useMemo<DesktopSpread[]>(() => {
    if (bookMode === 'live-hotels') {
      if (!activeHotel) {
        return [{ id: 'no-hotels', kind: 'no-hotels' }];
      }
      const list: DesktopSpread[] = [
        { id: `cover-${activeHotel.id}`, kind: 'hotel-cover-index', hotel: activeHotel },
      ];
      for (let i = 0; i < visibleHotelMenu.length; i += 2) {
        const leftItem = visibleHotelMenu[i];
        const rightItem = visibleHotelMenu[i + 1];
        list.push({
          id: `pair-${activeHotel.id}-${leftItem.id}`,
          kind: 'hotel-item-pair',
          hotel: activeHotel,
          leftItem,
          leftNumber: i + 1,
          rightItem,
          rightNumber: rightItem ? i + 2 : undefined,
        });
      }
      return list;
    }

    const list: DesktopSpread[] = [
      {
        id: `cover-${activeCuratedRestaurant.id}`,
        kind: 'curated-cover-index',
        restaurant: activeCuratedRestaurant,
      },
    ];
    for (let i = 0; i < visibleCuratedDishes.length; i += 2) {
      const leftDish = visibleCuratedDishes[i];
      const rightDish = visibleCuratedDishes[i + 1];
      list.push({
        id: `pair-${activeCuratedRestaurant.id}-${leftDish.id}`,
        kind: 'curated-item-pair',
        restaurant: activeCuratedRestaurant,
        leftDish,
        leftNumber: i + 1,
        rightDish,
        rightNumber: rightDish ? i + 2 : undefined,
      });
    }
    return list;
  }, [activeCuratedRestaurant, activeHotel, bookMode, visibleCuratedDishes, visibleHotelMenu]);

  // Mobile pages: Page 0 = Restaurant Cover, Page 1 = Menu Index, Page 2..N+1 = 1 item per single page
  const mobilePages = React.useMemo<MobileBookPage[]>(() => {
    if (bookMode === 'live-hotels') {
      if (!activeHotel) {
        return [{ id: 'm-no-hotels', kind: 'no-hotels' }];
      }
      const pages: MobileBookPage[] = [
        { id: `m-cover-${activeHotel.id}`, kind: 'hotel-cover', hotel: activeHotel },
        { id: `m-index-${activeHotel.id}`, kind: 'hotel-index', hotel: activeHotel },
      ];
      visibleHotelMenu.forEach((item, idx) => {
        pages.push({
          id: `m-item-${activeHotel.id}-${item.id}`,
          kind: 'hotel-item',
          hotel: activeHotel,
          item,
          itemNumber: idx + 1,
        });
      });
      return pages;
    }

    const pages: MobileBookPage[] = [
      {
        id: `m-cover-${activeCuratedRestaurant.id}`,
        kind: 'curated-cover',
        restaurant: activeCuratedRestaurant,
      },
      {
        id: `m-index-${activeCuratedRestaurant.id}`,
        kind: 'curated-index',
        restaurant: activeCuratedRestaurant,
      },
    ];
    visibleCuratedDishes.forEach((dish, idx) => {
      pages.push({
        id: `m-item-${activeCuratedRestaurant.id}-${dish.id}`,
        kind: 'curated-item',
        restaurant: activeCuratedRestaurant,
        dish,
        itemNumber: idx + 1,
      });
    });
    return pages;
  }, [activeCuratedRestaurant, activeHotel, bookMode, visibleCuratedDishes, visibleHotelMenu]);

  const [spreadIdx, setSpreadIdx] = React.useState(0);
  const [mobilePageIdx, setMobilePageIdx] = React.useState(0);

  const [quantities, setQuantities] = React.useState<Record<string, number>>({});
  const [selectedOptions, setSelectedOptions] = React.useState<Record<string, string>>({});
  const [addedFeedback, setAddedFeedback] = React.useState<Record<string, boolean>>({});

  // MotionValue-driven 3D page flip with physical arc lift & dynamic lighting
  const flipAngle = useMotionValue(0);
  const flipSkew = useTransform(flipAngle, [-180, -90, 0, 90, 180], [0, -1.8, 0, 1.8, 0]);
  const flipLiftZ = useTransform(flipAngle, [-180, -90, 0, 90, 180], [0, 34, 0, 34, 0]);
  const desktopRevealedShadow = useTransform(
    flipAngle,
    [-180, -110, -45, 0, 45, 110, 180],
    [0, 0.25, 0.62, 0.72, 0.62, 0.25, 0]
  );
  const desktopSpecularOpacity = useTransform(
    flipAngle,
    [-180, -90, 0, 90, 180],
    [0, 0.85, 0, 0.85, 0]
  );
  const mobileBackAngle = useTransform(flipAngle, (v) => -180 + v);

  const [flipSession, setFlipSession] = React.useState<{
    direction: 'next' | 'prev';
    fromIdx: number;
    toIdx: number;
  } | null>(null);

  const [cornerHover, setCornerHover] = React.useState<'left' | 'right' | null>(null);
  const bookRef = React.useRef<HTMLDivElement>(null);
  const activeAnimRef = React.useRef<ReturnType<typeof animate> | null>(null);
  const dragRef = React.useRef<{
    active: boolean;
    direction: 'next' | 'prev';
    startX: number;
    startTime: number;
    fromIdx: number;
    toIdx: number;
  } | null>(null);

  const maxIdx = isDesktop ? spreads.length - 1 : mobilePages.length - 1;
  const currentIdx = isDesktop ? spreadIdx : mobilePageIdx;

  // Reset to page 0 when switching active restaurant, OR jump straight to initialDishId inside this restaurant
  const activeBookKey =
    bookMode === 'live-hotels'
      ? `live:${activeHotel?.id ?? 'none'}`
      : `curated:${activeCuratedRestaurant.id}`;

  React.useEffect(() => {
    activeAnimRef.current?.stop();
    setFlipSession(null);
    flipAngle.set(0);

    if (bookMode === 'curated' && initialDishId) {
      const dishIndex = visibleCuratedDishes.findIndex((d) => d.id === initialDishId);
      if (dishIndex >= 0) {
        setSpreadIdx(1 + Math.floor(dishIndex / 2));
        setMobilePageIdx(2 + dishIndex);
        return;
      }
    }

    setSpreadIdx(0);
    setMobilePageIdx(0);
  }, [activeBookKey, bookMode, flipAngle, initialDishId, visibleCuratedDishes]);

  React.useEffect(() => {
    if (spreadIdx > spreads.length - 1) setSpreadIdx(0);
  }, [spreads.length, spreadIdx]);

  React.useEffect(() => {
    if (mobilePageIdx > mobilePages.length - 1) setMobilePageIdx(0);
  }, [mobilePages.length, mobilePageIdx]);

  const setActiveIdx = React.useCallback(
    (idx: number) => {
      if (isDesktop) setSpreadIdx(idx);
      else setMobilePageIdx(idx);
    },
    [isDesktop]
  );

  const finishFlipCleanly = React.useCallback(
    (targetIdx: number) => {
      setActiveIdx(targetIdx);
      setFlipSession(null);
      flipAngle.set(0);
    },
    [flipAngle, setActiveIdx]
  );

  const triggerFlip = React.useCallback(
    (direction: 'next' | 'prev', targetIdx?: number) => {
      if (flipSession) return;
      const toIdx =
        targetIdx !== undefined
          ? targetIdx
          : direction === 'next'
            ? currentIdx + 1
            : currentIdx - 1;

      if (toIdx < 0 || toIdx > maxIdx || toIdx === currentIdx) return;

      if (soundEnabled) {
        playPaperFlipSound('full');
      }

      if (prefersReducedMotion) {
        setActiveIdx(toIdx);
        return;
      }

      activeAnimRef.current?.stop();
      flipAngle.set(0);
      setFlipSession({ direction, fromIdx: currentIdx, toIdx });

      const targetAngle = direction === 'next' ? -180 : 180;
      activeAnimRef.current = animate(flipAngle, targetAngle, {
        duration: 0.72,
        ease: [0.22, 0.08, 0.14, 1],
        onComplete: () => {
          finishFlipCleanly(toIdx);
        },
      });
    },
    [
      currentIdx,
      finishFlipCleanly,
      flipAngle,
      flipSession,
      maxIdx,
      prefersReducedMotion,
      setActiveIdx,
      soundEnabled,
    ]
  );

  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') triggerFlip('next');
      if (e.key === 'ArrowLeft') triggerFlip('prev');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [triggerFlip]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, zone: 'left' | 'right') => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, label')) return;
    if (flipSession && !dragRef.current?.active) return;

    const direction: 'next' | 'prev' = zone === 'right' ? 'next' : 'prev';
    const toIdx = direction === 'next' ? currentIdx + 1 : currentIdx - 1;
    if (toIdx < 0 || toIdx > maxIdx) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    activeAnimRef.current?.stop();

    dragRef.current = {
      active: true,
      direction,
      startX: e.clientX,
      startTime: performance.now(),
      fromIdx: currentIdx,
      toIdx,
    };

    if (!prefersReducedMotion) {
      flipAngle.set(0);
      setFlipSession({ direction, fromIdx: currentIdx, toIdx });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !drag.active || prefersReducedMotion) return;

    const width = bookRef.current?.clientWidth || 720;
    const pageHalf = isDesktop ? width / 2 : width;
    const deltaX = e.clientX - drag.startX;

    let progress = 0;
    if (drag.direction === 'next') {
      progress = Math.max(0, Math.min(1, -deltaX / (pageHalf * 0.8)));
    } else {
      progress = Math.max(0, Math.min(1, deltaX / (pageHalf * 0.8)));
    }

    const angle = drag.direction === 'next' ? -progress * 180 : progress * 180;
    flipAngle.set(angle);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !drag.active) return;

    const elapsed = performance.now() - drag.startTime;
    const totalDx = Math.abs(e.clientX - drag.startX);
    const isTap = totalDx < 8 && elapsed < 260;
    const absAngle = Math.abs(flipAngle.get());

    dragRef.current = null;

    if (prefersReducedMotion) {
      if (isTap || totalDx > 40) {
        if (soundEnabled) playPaperFlipSound('full');
        setActiveIdx(drag.toIdx);
      }
      return;
    }

    const shouldComplete = isTap || absAngle >= 38 || (totalDx > 28 && elapsed < 280);

    if (shouldComplete) {
      if (soundEnabled) playPaperFlipSound('full');
      const endAngle = drag.direction === 'next' ? -180 : 180;
      activeAnimRef.current = animate(flipAngle, endAngle, {
        duration: isTap ? 0.7 : 0.46,
        ease: [0.22, 0.08, 0.14, 1],
        onComplete: () => finishFlipCleanly(drag.toIdx),
      });
    } else {
      activeAnimRef.current = animate(flipAngle, 0, {
        type: 'spring',
        stiffness: 260,
        damping: 28,
        onComplete: () => {
          setFlipSession(null);
          flipAngle.set(0);
        },
      });
    }
  };

  const getQty = (dishId: string) => quantities[dishId] ?? 1;
  const setQty = (dishId: string, next: number) => {
    setQuantities((prev) => ({ ...prev, [dishId]: Math.max(1, Math.min(12, next)) }));
  };

  const getSelectedOption = (dish: Dish): DishOption | undefined => {
    const optId = selectedOptions[dish.id];
    return dish.options.find((o) => o.id === optId) ?? dish.options[0];
  };

  const handleQuickAddDish = (dish: Dish, customQty?: number) => {
    const qty = customQty ?? getQty(dish.id);
    const opt = getSelectedOption(dish);
    onAddToCart(dish, qty, opt);
    setAddedFeedback((prev) => ({ ...prev, [dish.id]: true }));
    window.setTimeout(() => {
      setAddedFeedback((prev) => ({ ...prev, [dish.id]: false }));
    }, 1500);
  };

  const getInBagCount = (dishId: string) =>
    cart.filter((it) => it.dishId === dishId).reduce((s, it) => s + it.quantity, 0);

  const cartCount = cart.reduce((s, it) => s + it.quantity, 0);
  const cartSubtotal = cart.reduce((s, it) => s + it.unitPrice * it.quantity, 0);

  // Reusable complete single-page card for ONE NearbyMenuItem (Photo + Details + Price + Ordering)
  const renderSingleHotelItemPage = (
    hotel: NearbyRestaurant,
    item: NearbyMenuItem,
    itemNumber: number,
    totalItems: number,
    pageLabel: string,
    totalPagesLabel: string,
    surfaceClass: string
  ) => {
    const cartKey = buildNearbyCartKey(hotel.id, item.id);
    const inBagQty = cart.find((it) => it.cartKey === cartKey)?.quantity ?? 0;

    return (
      <div className={`h-full w-full ${surfaceClass} p-6 xl:p-7 flex flex-col justify-between`}>
        <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-2.5 shrink-0">
          <span className="inline-flex items-center gap-2 truncate pr-2">
            <VegMark isVeg={item.isVeg} />
            <span className="truncate">
              Plate {String(itemNumber).padStart(2, '0')} / {String(totalItems).padStart(2, '0')} ·{' '}
              {item.category}
            </span>
          </span>
          <span className="font-mono shrink-0">
            {pageLabel} / {totalPagesLabel}
          </span>
        </div>

        <div className="mt-3.5 relative h-[205px] sm:h-[225px] w-full overflow-hidden rounded-xl border border-[#181512]/15 bg-[#0A0908] shrink-0">
          <ResilientDishImage
            src={item.image}
            alt={item.name}
            engravingKind="botanical"
            splashAura={true}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 pt-3.5 min-h-0 flex flex-col justify-start">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#9A7138] tracking-[0.16em] uppercase">
            <span className="truncate">{hotel.name}</span>
            <span className="font-mono shrink-0">
              {item.bestseller ? 'Bestseller' : `★ ${hotel.rating.toFixed(1)}`}
            </span>
          </div>

          <h3 className="mt-1 font-serif text-xl xl:text-2xl font-semibold text-[#181512] leading-snug line-clamp-1">
            {item.name}
          </h3>

          <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#38322B] line-clamp-3">
            {item.description}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6D6458]">
            <span>{item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}</span>
            {item.spiceLevel && (
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#9A7138]" />
                {item.spiceLevel}
              </span>
            )}
            <span>{hotel.deliveryEta}</span>
          </div>
        </div>

        <div className="mt-auto pt-3 border-t border-[#181512]/12 flex items-center justify-between gap-3 shrink-0">
          <div>
            <span className="font-mono text-xl font-semibold text-[#181512] tabular-nums block">
              ₹{item.price}
            </span>
            {inBagQty > 0 && (
              <span className="text-[11px] font-mono text-[#9A7138]">
                {inBagQty} in your bag
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {inBagQty === 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddNearbyMenuItem(hotel, item);
                }}
                className="px-5 py-2.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] transition-colors cursor-pointer whitespace-nowrap"
              >
                Add to Bag · ₹{item.price}
              </button>
            ) : (
              <div className="inline-flex items-center rounded-lg overflow-hidden border border-[#181512] bg-[#FBF9F4]">
                <button
                  type="button"
                  aria-label={`Remove one ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateCartQty(cartKey, inBagQty - 1);
                  }}
                  className="w-9 h-9 flex items-center justify-center text-[#181512] hover:bg-[#181512]/10 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums text-[#181512]">
                  {inBagQty}
                </span>
                <button
                  type="button"
                  aria-label={`Add one ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddNearbyMenuItem(hotel, item);
                  }}
                  className="w-9 h-9 flex items-center justify-center text-[#181512] hover:bg-[#181512]/10 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Reusable complete single-page card for ONE curated Royal Signature Dish
  const renderSingleCuratedDishPage = (
    restaurant: Restaurant,
    dish: Dish,
    itemNumber: number,
    totalItems: number,
    pageLabel: string,
    totalPagesLabel: string,
    surfaceClass: string
  ) => {
    const chosenOpt = getSelectedOption(dish);
    const unitPrice = dish.price + (chosenOpt?.priceDelta ?? 0);
    const qty = getQty(dish.id);
    const isAdded = !!addedFeedback[dish.id];
    const inBag = getInBagCount(dish.id);

    return (
      <div className={`h-full w-full ${surfaceClass} p-6 xl:p-7 flex flex-col justify-between`}>
        <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-2.5 shrink-0">
          <span className="inline-flex items-center gap-2 truncate pr-2">
            <VegMark isVeg={dish.isVeg} />
            <span className="truncate">
              {dish.folioCode} · Plate {String(itemNumber).padStart(2, '0')}/
              {String(totalItems).padStart(2, '0')}
            </span>
          </span>
          <span className="font-mono shrink-0">
            {pageLabel} / {totalPagesLabel}
          </span>
        </div>

        <div className="mt-3 relative h-[185px] sm:h-[200px] w-full overflow-hidden rounded-xl border border-[#181512]/15 bg-[#0A0908] shrink-0">
          <ResilientDishImage
            src={dish.image}
            alt={dish.title}
            engravingKind={dish.engravingKind}
            splashAura={true}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 pt-3 min-h-0 flex flex-col justify-start">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#9A7138] tracking-[0.16em] uppercase">
            <span className="truncate">
              {restaurant.name} · {dish.category}
            </span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
              <Star className="w-3 h-3 fill-current" />
              {dish.rating.toFixed(1)}
            </span>
          </div>

          <h3 className="mt-1 font-serif text-xl xl:text-2xl font-semibold text-[#181512] leading-snug line-clamp-1">
            {dish.title}
          </h3>
          <p className="mt-0.5 italic text-xs text-[#5B5248] line-clamp-1">{dish.subtitle}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#38322B] line-clamp-2">
            {dish.description}
          </p>
        </div>

        <div className="mt-auto pt-2.5 border-t border-[#181512]/12 space-y-2.5 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {dish.options.map((opt) => {
              const active = chosenOpt?.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedOptions((prev) => ({ ...prev, [dish.id]: opt.id }));
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#181512] text-[#F7F3EB] border-[#181512]'
                      : 'bg-transparent text-[#433C34] border-[#181512]/20 hover:border-[#181512]/50'
                  }`}
                >
                  {opt.label}
                  {opt.priceDelta !== 0
                    ? ` (+₹${opt.priceDelta})`
                    : ''}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-lg font-semibold text-[#181512] tabular-nums">
                ₹{unitPrice * qty}
              </span>
              <div className="inline-flex items-center rounded-lg overflow-hidden border border-[#181512]/20 bg-[#FBF9F4]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQty(dish.id, qty - 1);
                  }}
                  className="w-7 h-7 flex items-center justify-center text-[#181512] hover:bg-[#181512]/10 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-6 text-center font-mono text-xs tabular-nums text-[#181512]">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQty(dish.id, qty + 1);
                  }}
                  className="w-7 h-7 flex items-center justify-center text-[#181512] hover:bg-[#181512]/10 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              {inBag > 0 && (
                <span className="text-[10px] font-mono text-[#9A7138] hidden xl:inline">
                  Bag: {inBag}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectDish(dish);
                }}
                className="px-2.5 py-2 rounded-lg text-[11px] font-medium text-[#181512] border border-[#181512]/25 hover:border-[#181512] cursor-pointer whitespace-nowrap"
              >
                Details
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleQuickAddDish(dish);
                }}
                className="px-3.5 py-2 rounded-lg text-[11px] font-medium bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] transition-colors cursor-pointer whitespace-nowrap"
              >
                {isAdded ? 'Added' : 'Add +'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Endpaper when a restaurant has an odd number of dishes on the final desktop spread
  const renderOrderSummaryEndPage = (
    restaurantName: string,
    cuisineLabel: string,
    pageLabel: string,
    totalPagesLabel: string
  ) => (
    <div className="h-full w-full p-7 xl:p-9 paper-surface-recto flex flex-col justify-between">
      <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-3">
        <span>End of Menu</span>
        <span className="font-mono">
          {pageLabel} / {totalPagesLabel}
        </span>
      </div>

      <div className="my-auto py-4 space-y-4">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#9A7138]">
          {cuisineLabel}
        </p>
        <h3 className="font-serif text-3xl font-semibold text-[#181512] leading-tight">
          {restaurantName}
        </h3>
        <div className="w-12 h-px bg-[#9A7138]/60" />
        <p className="text-sm leading-relaxed text-[#433C34]">
          {cartCount > 0
            ? `You have ${cartCount} ${cartCount === 1 ? 'dish' : 'dishes'} prepared in your order bag (₹${cartSubtotal}). Proceed straight to checkout or flip back to adjust plates.`
            : `Every signature dish from ${restaurantName} is presented in this folio. Flip back to any plate to add items to your order.`}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {cartCount > 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onProceedToCheckout();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Proceed to Checkout (₹{cartSubtotal})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerFlip('prev', 0);
              }}
              className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] transition-colors cursor-pointer"
            >
              Return to Menu Index
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBackToHomeLocation();
            }}
            className="px-4 py-2.5 rounded-lg text-xs font-medium border border-[#181512]/25 text-[#181512] hover:border-[#181512] transition-colors cursor-pointer"
          >
            Browse Other Kitchens
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-3">
        <span>NOIR Culinary Edition</span>
        <span>Recto</span>
      </div>
    </div>
  );

  const renderDesktopPage = (index: number, side: 'left' | 'right') => {
    const spread = spreads[index];
    if (!spread) return null;

    const pageNum = side === 'left' ? index * 2 + 1 : index * 2 + 2;
    const totalPages = spreads.length * 2;
    const formattedPage = String(pageNum).padStart(2, '0');
    const formattedTotal = String(totalPages).padStart(2, '0');

    if (spread.kind === 'no-hotels') {
      if (side === 'left') {
        return (
          <div className="h-full w-full flex flex-col justify-between p-8 xl:p-10 paper-surface-verso select-none">
            <div className="flex items-center justify-between text-[11px] tracking-[0.22em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-3">
              <span>NOIR · Nearby Kitchens</span>
              <span className="font-mono">{formattedPage} / {formattedTotal}</span>
            </div>
            <div className="my-auto space-y-4">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#9A7138]">
                Active Area · {locationLabel}
              </p>
              <h2 className="font-serif text-3xl xl:text-4xl font-semibold leading-[1.12] text-[#181512]">
                Choose a Restaurant on Home First
              </h2>
              <p className="text-sm leading-relaxed text-[#433C34] max-w-md">
                Detect your location on Home to discover verified Google restaurants near you, then
                click any single restaurant card to flip exclusively through its dishes.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBackToHomeLocation();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Find Restaurants on Home</span>
              </button>
            </div>
            <div className="text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-3">
              Verso
            </div>
          </div>
        );
      }

      return (
        <div className="h-full w-full flex flex-col justify-between p-8 xl:p-10 paper-surface-recto">
          <div className="flex items-center justify-between text-[11px] tracking-[0.22em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-3">
            <span>Royal Signature Houses</span>
            <span className="font-mono">{formattedPage} / {formattedTotal}</span>
          </div>
          <div className="my-auto space-y-4 text-center">
            <h3 className="font-serif text-2xl text-[#181512]">Or Explore Royal Signature</h3>
            <p className="text-xs text-[#6D6458] max-w-xs mx-auto">
              Switch to Royal Signature Kitchens above to browse bespoke single-restaurant menu books.
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangeBookMode('curated');
              }}
              className="px-5 py-2.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] hover:bg-[#9A7138] cursor-pointer"
            >
              Open Royal Signature Books
            </button>
          </div>
          <div className="text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-3">Recto</div>
        </div>
      );
    }

    // ACTIVE GOOGLE HOTEL COVER + INDEX SPREAD (SPREAD 0)
    if (spread.kind === 'hotel-cover-index') {
      const hotel = spread.hotel;
      const topReview = hotel.reviews?.[0];

      if (side === 'left') {
        return (
          <div className="relative h-full w-full paper-surface-verso p-7 xl:p-9 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-3">
              <span>{hotel.cuisines[0]} · Exclusive Menu Book</span>
              <span className="font-mono">{formattedPage} / {formattedTotal}</span>
            </div>

            <div className="my-auto py-2 space-y-3">
              <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[#181512]/15 bg-[#141210]">
                <ResilientDishImage
                  src={hotel.image}
                  alt={hotel.name}
                  engravingKind="botanical"
                  splashAura={true}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#6D6458]">
                <span className={hotel.isOpen ? 'text-[#2E7D32] font-medium' : 'text-[#B9382C] font-medium'}>
                  {hotel.isOpen ? 'Open Now' : 'Closed'} · {hotel.distanceKm.toFixed(1)} km
                </span>
                {hotel.photoAttribution && (
                  <span className="truncate max-w-[200px]">
                    Photo: {hotel.photoAttribution.displayName}
                  </span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl font-semibold text-[#181512] leading-tight">
                    {hotel.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#9A7138] tabular-nums">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{hotel.rating.toFixed(1)}</span>
                    <span className="text-xs font-normal text-[#6D6458]">
                      ({hotel.ratingCount})
                    </span>
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[#433C34] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#9A7138]" />
                    {hotel.deliveryEta}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>₹{hotel.priceForTwo} for two</span>
                  <span aria-hidden="true">·</span>
                  <span>{hotel.cuisines.join(' · ')}</span>
                </div>

                <p className="mt-1.5 text-xs text-[#433C34] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#9A7138] shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{hotel.address}</span>
                </p>
              </div>

              {topReview?.text ? (
                <blockquote className="pt-2 border-t border-[#181512]/12 text-xs text-[#38322B] space-y-1">
                  <p className="italic line-clamp-2">“{topReview.text}”</p>
                  <footer className="text-[11px] text-[#6D6458]">
                    — {topReview.authorName}
                    {topReview.rating ? ` · ★ ${topReview.rating}` : ''}
                  </footer>
                </blockquote>
              ) : hotel.editorialSummary ? (
                <p className="pt-2 border-t border-[#181512]/12 text-xs italic text-[#38322B] line-clamp-2">
                  {hotel.editorialSummary}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-3">
              {hotel.googleMapsURI ? (
                <a
                  href={hotel.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[#9A7138] hover:text-[#181512] underline underline-offset-2"
                >
                  <span>View on Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span>Verified Google Place</span>
              )}
              <span>Cover Page</span>
            </div>
          </div>
        );
      }

      return (
        <div className="h-full w-full p-7 xl:p-8 paper-surface-recto flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-2.5">
            <span>{hotel.name} · Menu Index ({visibleHotelMenu.length})</span>
            <span className="font-mono">{formattedPage} / {formattedTotal}</span>
          </div>

          <div className="pt-2.5 pb-2 flex items-center gap-1.5 overflow-x-auto border-b border-[#181512]/10 shrink-0">
            {activeHotelCategories.map((cat) => {
              const active = activeHotelCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHotelMenuCategory((prev) => ({ ...prev, [hotel.id]: cat }));
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#181512] text-[#F7F3EB] border-[#181512]'
                      : 'bg-[#FBF9F4] text-[#433C34] border-[#181512]/15 hover:border-[#9A7138]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex-1 py-2 overflow-y-auto pr-1 divide-y divide-[#181512]/10">
            {visibleHotelMenu.length === 0 ? (
              <div className="py-12 text-center space-y-2.5">
                <p className="font-serif text-xl text-[#181512]">No Matching Dishes</p>
                <p className="text-xs text-[#6D6458]">
                  Try clearing your Veg filter or search term for {hotel.name}.
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHotelMenuCategory((prev) => ({ ...prev, [hotel.id]: 'All' }));
                    onSearchChange('');
                    onToggleVegOnly(false);
                  }}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] cursor-pointer"
                >
                  Reset Menu Filters
                </button>
              </div>
            ) : (
              visibleHotelMenu.map((m, idx) => {
                const targetSpread = 1 + Math.floor(idx / 2);
                const pageInBook = idx + 3;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerFlip('next', targetSpread);
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-11 h-12 rounded-lg overflow-hidden border border-[#181512]/15 bg-[#0A0908] shrink-0">
                        <ResilientDishImage
                          src={m.image}
                          alt={m.name}
                          engravingKind="botanical"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <VegMark isVeg={m.isVeg} />
                          <span className="font-serif text-[15px] font-semibold text-[#181512] group-hover:text-[#9A7138] transition-colors truncate">
                            {m.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#6D6458] block truncate">
                          {m.category} · Page {String(pageInBook).padStart(2, '0')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-xs font-medium text-[#181512] tabular-nums">
                        ₹{m.price}
                      </span>
                      <span className="text-[11px] text-[#9A7138] group-hover:translate-x-0.5 transition-transform">
                        Flip →
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-2.5">
            <span>One dish per page inside this book</span>
            {visibleHotelMenu.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerFlip('next', 1);
                }}
                className="font-medium text-[#9A7138] hover:text-[#181512] cursor-pointer"
              >
                Turn to Dish 01 →
              </button>
            )}
          </div>
        </div>
      );
    }

    // HOTEL ITEM PAIR SPREAD (1 item on Left Page, 1 item on Right Page)
    if (spread.kind === 'hotel-item-pair') {
      if (side === 'left') {
        return renderSingleHotelItemPage(
          spread.hotel,
          spread.leftItem,
          spread.leftNumber,
          visibleHotelMenu.length,
          formattedPage,
          formattedTotal,
          'paper-surface-verso'
        );
      }

      if (spread.rightItem && spread.rightNumber) {
        return renderSingleHotelItemPage(
          spread.hotel,
          spread.rightItem,
          spread.rightNumber,
          visibleHotelMenu.length,
          formattedPage,
          formattedTotal,
          'paper-surface-recto'
        );
      }

      return renderOrderSummaryEndPage(
        spread.hotel.name,
        spread.hotel.cuisines.join(' · '),
        formattedPage,
        formattedTotal
      );
    }

    // CURATED ROYAL RESTAURANT COVER + INDEX SPREAD (SPREAD 0)
    if (spread.kind === 'curated-cover-index') {
      const rest = spread.restaurant;
      if (side === 'left') {
        return (
          <div className="h-full w-full flex flex-col justify-between p-7 xl:p-9 paper-surface-verso select-none">
            <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-3">
              <span>
                Chapter {rest.chapterRoman} · {rest.cuisine}
              </span>
              <span className="font-mono">{formattedPage} / {formattedTotal}</span>
            </div>

            <div className="my-auto py-2 space-y-3.5">
              <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[#181512]/15 bg-[#141210]">
                <ResilientDishImage
                  src={rest.image}
                  alt={rest.name}
                  engravingKind="truffle"
                  splashAura={true}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <RestaurantCrest kind={rest.crestKind} className="w-6 h-6 text-[#9A7138] shrink-0" />
                  <h2 className="font-serif text-2xl xl:text-3xl font-semibold text-[#181512] truncate">
                    {rest.name}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#9A7138] tabular-nums shrink-0">
                  <Star className="w-4 h-4 fill-current" />
                  {rest.rating}
                </span>
              </div>

              <p className="text-xs text-[#433C34] leading-relaxed">{rest.summary}</p>
              <p className="text-[11px] italic text-[#6D6458] border-t border-[#181512]/10 pt-2.5">
                “{rest.philosophy}”
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-3">
              <span>{rest.chef} · {rest.neighborhood}</span>
              <span>{rest.deliveryEta}</span>
            </div>
          </div>
        );
      }

      return (
        <div className="h-full w-full p-7 xl:p-8 paper-surface-recto flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-2.5">
            <span>{rest.name} · Menu ({visibleCuratedDishes.length})</span>
            <span className="font-mono">{formattedPage} / {formattedTotal}</span>
          </div>

          <div className="pt-2.5 pb-2 flex items-center gap-1.5 overflow-x-auto border-b border-[#181512]/10 shrink-0">
            {curatedCategories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCategory(cat);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#181512] text-[#F7F3EB] border-[#181512]'
                      : 'bg-[#FBF9F4] text-[#433C34] border-[#181512]/15 hover:border-[#9A7138]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex-1 py-2 overflow-y-auto pr-1 divide-y divide-[#181512]/10">
            {visibleCuratedDishes.length === 0 ? (
              <div className="py-12 text-center space-y-2.5">
                <p className="font-serif text-xl text-[#181512]">No Matching Dishes</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCategory('All');
                    onSearchChange('');
                    onToggleVegOnly(false);
                  }}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] cursor-pointer"
                >
                  Reset Menu Filters
                </button>
              </div>
            ) : (
              visibleCuratedDishes.map((d, idx) => {
                const targetSpread = 1 + Math.floor(idx / 2);
                const pageInBook = idx + 3;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerFlip('next', targetSpread);
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-11 h-12 rounded-lg overflow-hidden border border-[#181512]/15 bg-[#0A0908] shrink-0">
                        <ResilientDishImage
                          src={d.image}
                          alt={d.title}
                          engravingKind={d.engravingKind}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <VegMark isVeg={d.isVeg} />
                          <span className="font-serif text-[15px] font-semibold text-[#181512] group-hover:text-[#9A7138] transition-colors truncate">
                            {d.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#6D6458] block truncate">
                          ★ {d.rating.toFixed(1)} · Page {String(pageInBook).padStart(2, '0')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-xs font-medium text-[#181512] tabular-nums">
                        ₹{d.price}
                      </span>
                      <span className="text-[11px] text-[#9A7138] group-hover:translate-x-0.5 transition-transform">
                        Flip →
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-2.5">
            <span>Exclusive to {rest.name}</span>
            {visibleCuratedDishes.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerFlip('next', 1);
                }}
                className="font-medium text-[#9A7138] hover:text-[#181512] cursor-pointer"
              >
                Turn to Dish 01 →
              </button>
            )}
          </div>
        </div>
      );
    }

    // CURATED ITEM PAIR SPREAD (1 dish on Left Page, 1 dish on Right Page)
    if (spread.kind === 'curated-item-pair') {
      if (side === 'left') {
        return renderSingleCuratedDishPage(
          spread.restaurant,
          spread.leftDish,
          spread.leftNumber,
          visibleCuratedDishes.length,
          formattedPage,
          formattedTotal,
          'paper-surface-verso'
        );
      }

      if (spread.rightDish && spread.rightNumber) {
        return renderSingleCuratedDishPage(
          spread.restaurant,
          spread.rightDish,
          spread.rightNumber,
          visibleCuratedDishes.length,
          formattedPage,
          formattedTotal,
          'paper-surface-recto'
        );
      }

      return renderOrderSummaryEndPage(
        spread.restaurant.name,
        spread.restaurant.cuisine,
        formattedPage,
        formattedTotal
      );
    }

    return null;
  };

  const renderMobilePage = (index: number) => {
    const page = mobilePages[index];
    if (!page) return null;

    const total = mobilePages.length;
    const pNum = String(index + 1).padStart(2, '0');
    const tNum = String(total).padStart(2, '0');

    if (page.kind === 'no-hotels') {
      return (
        <div className="h-full w-full p-6 paper-surface-recto flex flex-col justify-between">
          <div className="flex justify-between text-[11px] tracking-[0.18em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-3">
            <span>Nearby Kitchens</span>
            <span className="font-mono">{pNum} / {tNum}</span>
          </div>
          <div className="my-auto space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#181512]">
              Select a Restaurant on Home
            </h2>
            <p className="text-sm text-[#433C34]">
              Detect your area on Home and tap any restaurant to open its exclusive menu book.
            </p>
            <button
              type="button"
              onClick={onBackToHomeLocation}
              className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#181512] text-[#F7F3EB] cursor-pointer"
            >
              Find Restaurants on Home
            </button>
          </div>
          <div className="text-[11px] text-[#6D6458] border-t border-[#181512]/12 pt-3">NOIR</div>
        </div>
      );
    }

    if (page.kind === 'hotel-cover') {
      const h = page.hotel;
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#141210] flex flex-col justify-between p-6 text-[#F7F3EB]">
          <ResilientDishImage
            src={h.image}
            alt={h.name}
            engravingKind="botanical"
            splashAura={true}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/92 via-black/35 to-black/35" />
          <div className="relative z-20 flex justify-between text-[11px] tracking-[0.18em] uppercase text-[#F7F3EB]/85">
            <span>{h.cuisines[0]} · {h.distanceKm.toFixed(1)} km</span>
            <span className="font-mono">{pNum} / {tNum}</span>
          </div>
          <div className="relative z-20 space-y-2">
            <p className="inline-flex items-center gap-1 font-mono text-xs text-[#C8A26A]">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{h.rating.toFixed(1)} ({h.ratingCount}) · {h.deliveryEta}</span>
            </p>
            <h2 className="font-serif text-3xl font-medium">{h.name}</h2>
            <p className="text-xs text-[#E5DDD0]/85 line-clamp-2">{h.address}</p>
            <p className="text-[11px] text-[#C8A26A] pt-1">
              Swipe left to open {h.menu.length}-plate menu →
            </p>
          </div>
        </div>
      );
    }

    if (page.kind === 'hotel-index') {
      const h = page.hotel;
      return (
        <div className="h-full w-full p-5 paper-surface-recto flex flex-col justify-between">
          <div className="flex justify-between text-[11px] tracking-[0.18em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-2.5">
            <span className="truncate pr-2">{h.name} · Menu Index</span>
            <span className="font-mono shrink-0">{pNum} / {tNum}</span>
          </div>
          <div className="my-auto overflow-y-auto max-h-[410px] divide-y divide-[#181512]/10">
            {visibleHotelMenu.map((m, i) => (
              <button
                key={m.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerFlip('next', 2 + i);
                }}
                className="w-full py-2.5 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-3">
                  <VegMark isVeg={m.isVeg} />
                  <div className="min-w-0">
                    <span className="font-serif text-sm font-semibold text-[#181512] block truncate">
                      {m.name}
                    </span>
                    <span className="text-[11px] text-[#6D6458] block truncate">{m.category}</span>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#181512] shrink-0">₹{m.price}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-[#181512]/12 pt-2.5 text-[11px] text-[#6D6458] flex justify-between">
            <span>Tap any dish or swipe left</span>
            <span>{visibleHotelMenu.length} Plates</span>
          </div>
        </div>
      );
    }

    if (page.kind === 'hotel-item') {
      return renderSingleHotelItemPage(
        page.hotel,
        page.item,
        page.itemNumber,
        visibleHotelMenu.length,
        pNum,
        tNum,
        'paper-surface-recto'
      );
    }

    if (page.kind === 'curated-cover') {
      const r = page.restaurant;
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#141210] flex flex-col justify-between p-6 text-[#F7F3EB]">
          <ResilientDishImage
            src={r.image}
            alt={r.name}
            engravingKind="truffle"
            splashAura={true}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/92 via-black/35 to-black/35" />
          <div className="relative z-20 flex justify-between text-[11px] tracking-[0.18em] uppercase text-[#F7F3EB]/85">
            <span>Chapter {r.chapterRoman} · {r.cuisine}</span>
            <span className="font-mono">{pNum} / {tNum}</span>
          </div>
          <div className="relative z-20 space-y-2">
            <p className="inline-flex items-center gap-1 font-mono text-xs text-[#C8A26A]">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{r.rating} · {r.deliveryEta}</span>
            </p>
            <h2 className="font-serif text-3xl font-medium">{r.name}</h2>
            <p className="text-xs text-[#E5DDD0]/85 line-clamp-2">{r.summary}</p>
            <p className="text-[11px] text-[#C8A26A] pt-1">Swipe left to view menu →</p>
          </div>
        </div>
      );
    }

    if (page.kind === 'curated-index') {
      const r = page.restaurant;
      return (
        <div className="h-full w-full p-5 paper-surface-recto flex flex-col justify-between">
          <div className="flex justify-between text-[11px] tracking-[0.18em] uppercase text-[#6D6458] border-b border-[#181512]/12 pb-2.5">
            <span className="truncate pr-2">{r.name} · Menu Index</span>
            <span className="font-mono shrink-0">{pNum} / {tNum}</span>
          </div>
          <div className="my-auto overflow-y-auto max-h-[410px] divide-y divide-[#181512]/10">
            {visibleCuratedDishes.map((d, i) => (
              <button
                key={d.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerFlip('next', 2 + i);
                }}
                className="w-full py-2.5 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-3">
                  <VegMark isVeg={d.isVeg} />
                  <div className="min-w-0">
                    <span className="font-serif text-sm font-semibold text-[#181512] block truncate">
                      {d.title}
                    </span>
                    <span className="text-[11px] text-[#6D6458] block truncate">
                      {d.category} · ★ {d.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#181512] shrink-0">₹{d.price}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-[#181512]/12 pt-2.5 text-[11px] text-[#6D6458] flex justify-between">
            <span>Tap any dish or swipe left</span>
            <span>{visibleCuratedDishes.length} Plates</span>
          </div>
        </div>
      );
    }

    if (page.kind === 'curated-item') {
      return renderSingleCuratedDishPage(
        page.restaurant,
        page.dish,
        page.itemNumber,
        visibleCuratedDishes.length,
        pNum,
        tNum,
        'paper-surface-recto'
      );
    }

    return null;
  };

  const leftThicknessPx = Math.min(16, Math.max(2, currentIdx * 1.5));
  const rightThicknessPx = Math.min(16, Math.max(2, (maxIdx - currentIdx) * 1.5));

  const currentRestaurantName =
    bookMode === 'live-hotels'
      ? activeHotel?.name ?? 'Nearby Kitchens'
      : activeCuratedRestaurant.name;

  const currentRestaurantMeta =
    bookMode === 'live-hotels' && activeHotel
      ? `${activeHotel.cuisines.join(' · ')} · ★ ${activeHotel.rating.toFixed(1)} · ${activeHotel.distanceKm.toFixed(1)} km · ${visibleHotelMenu.length} Plates`
      : `${activeCuratedRestaurant.cuisine} · ★ ${activeCuratedRestaurant.rating} · ${visibleCuratedDishes.length} Plates`;

  return (
    <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* SINGLE-RESTAURANT BOOK HEADER & CONTROLS */}
      <div className="mb-7 pb-6 border-b border-white/[0.08] flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.24em] uppercase text-[#D4AF7A]">
              {currentRestaurantMeta}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#F5F0E8] mt-1 tracking-tight">
              {currentRestaurantName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToHomeLocation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-white/[0.12] bg-[#141210] text-[#F5F0E8] hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF7A]" />
              <span>All Restaurants</span>
            </button>

            <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#141210] p-1 gap-1">
              <button
                type="button"
                onClick={() => onChangeBookMode('live-hotels')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  bookMode === 'live-hotels'
                    ? 'bg-[#D4AF7A] text-[#0A0908] font-semibold'
                    : 'text-[#A8A095] hover:text-[#F5F0E8]'
                }`}
              >
                Nearby Google ({nearbyRestaurants.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeBookMode('curated')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  bookMode === 'curated'
                    ? 'bg-[#F5F0E8] text-[#0A0908] font-semibold'
                    : 'text-[#A8A095] hover:text-[#F5F0E8]'
                }`}
              >
                Royal Kitchens ({restaurants.length})
              </button>
            </div>

            {bookMode === 'live-hotels' && nearbyRestaurants.length > 1 && activeHotel && (
              <select
                aria-label="Switch restaurant book"
                value={activeHotel.id}
                onChange={(e) => onSelectLiveHotel(e.target.value)}
                className="rounded-xl bg-[#141210] border border-white/[0.08] px-3.5 py-2 text-xs text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A] max-w-[220px]"
              >
                {nearbyRestaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} (★ {r.rating.toFixed(1)})
                  </option>
                ))}
              </select>
            )}

            {bookMode === 'curated' && (
              <select
                aria-label="Switch Royal Signature kitchen book"
                value={activeCuratedRestaurant.id}
                onChange={(e) => onSelectRestaurant(e.target.value)}
                className="rounded-xl bg-[#141210] border border-white/[0.08] px-3.5 py-2 text-xs text-[#F5F0E8] focus:outline-none focus:border-[#D4AF7A]"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} (★ {r.rating})
                  </option>
                ))}
              </select>
            )}

            <div className="relative flex-1 sm:w-52">
              <Search className="w-4 h-4 text-[#7A7268] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search in this menu..."
                aria-label="Search dishes in this restaurant"
                className="w-full pl-9 pr-8 py-2 rounded-xl text-sm bg-[#141210] border border-white/[0.08] text-[#F5F0E8] placeholder:text-[#7A7268] focus:outline-none focus:border-[#D4AF7A] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7268] hover:text-[#F5F0E8] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onToggleVegOnly(!vegOnly)}
              aria-pressed={vegOnly}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                vegOnly
                  ? 'border-[#2E7D32] text-[#A5D6A7] bg-[#2E7D32]/15'
                  : 'border-white/[0.08] text-[#A8A095] hover:text-[#F5F0E8] bg-[#141210]'
              }`}
            >
              <VegMark isVeg={true} />
              <span>Veg Only</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label="Toggle paper flip sound"
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                soundEnabled
                  ? 'border-[#D4AF7A] text-[#D4AF7A] bg-[#D4AF7A]/10'
                  : 'border-white/[0.08] text-[#A8A095] hover:text-[#F5F0E8] bg-[#141210]'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>Sound: {soundEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* HARDCOVER MENU BOOK STAGE (STRICTLY THIS RESTAURANT ONLY) */}
      <div className="relative book-perspective mx-auto max-w-[1140px] select-none">
        <div
          ref={bookRef}
          className="relative rounded-2xl bg-[#191410] p-2.5 sm:p-4 border border-[#D4AF7A]/35 shadow-[0_36px_96px_rgba(0,0,0,0.88)]"
        >
          <span className="pointer-events-none absolute top-0 left-0 w-5 h-5 rounded-tl-2xl border-t-2 border-l-2 border-[#D4AF7A]/70" />
          <span className="pointer-events-none absolute top-0 right-0 w-5 h-5 rounded-tr-2xl border-t-2 border-r-2 border-[#D4AF7A]/70" />
          <span className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 rounded-bl-2xl border-b-2 border-l-2 border-[#D4AF7A]/70" />
          <span className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 rounded-br-2xl border-b-2 border-r-2 border-[#D4AF7A]/70" />

          {isDesktop ? (
            <div className="relative flex h-[600px] w-full">
              <div
                className="page-stack-left shrink-0 rounded-l-lg border-y border-l border-[#181512]/25 transition-all duration-300"
                style={{ width: `${leftThicknessPx}px` }}
                aria-hidden="true"
              />

              <div className="relative flex-1 grid grid-cols-2 preserve-3d rounded-sm overflow-hidden bg-[#EBE4D6]">
                {/* LEFT STATIC BASE PAGE */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'left')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onMouseEnter={() => setCornerHover('left')}
                  onMouseLeave={() => setCornerHover(null)}
                  className="relative h-full w-full overflow-hidden border-r border-[#181512]/12 cursor-pointer"
                >
                  {flipSession && flipSession.direction === 'prev'
                    ? renderDesktopPage(flipSession.toIdx, 'left')
                    : renderDesktopPage(currentIdx, 'left')}

                  {flipSession && flipSession.direction === 'prev' && (
                    <motion.div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to left, rgba(16,13,10,0.38), transparent 58%)',
                        opacity: desktopRevealedShadow,
                      }}
                    />
                  )}

                  {currentIdx > 0 && !flipSession && (
                    <div
                      className={`pointer-events-none absolute bottom-0 left-0 transition-all duration-200 ${
                        cornerHover === 'left' ? 'w-14 h-14 opacity-95' : 'w-7 h-7 opacity-40'
                      }`}
                      style={{
                        background:
                          'linear-gradient(45deg, #1C1613 48%, #E4DCCE 50%, #FBF9F4 78%, rgba(0,0,0,0.2) 100%)',
                        boxShadow: '2px -2px 8px rgba(0,0,0,0.2)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* RIGHT STATIC BASE PAGE */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'right')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onMouseEnter={() => setCornerHover('right')}
                  onMouseLeave={() => setCornerHover(null)}
                  className="relative h-full w-full overflow-hidden cursor-pointer"
                >
                  {flipSession && flipSession.direction === 'next'
                    ? renderDesktopPage(flipSession.toIdx, 'right')
                    : renderDesktopPage(currentIdx, 'right')}

                  {flipSession && flipSession.direction === 'next' && (
                    <motion.div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to right, rgba(16,13,10,0.44), transparent 62%)',
                        opacity: desktopRevealedShadow,
                      }}
                    />
                  )}

                  {currentIdx < maxIdx && !flipSession && (
                    <div
                      className={`pointer-events-none absolute bottom-0 right-0 transition-all duration-200 ${
                        cornerHover === 'right' ? 'w-14 h-14 opacity-95' : 'w-7 h-7 opacity-40'
                      }`}
                      style={{
                        background:
                          'linear-gradient(315deg, #1C1613 48%, #E4DCCE 50%, #FBF9F4 78%, rgba(0,0,0,0.2) 100%)',
                        boxShadow: '-2px -2px 8px rgba(0,0,0,0.2)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* CENTRAL BOOK SPINE */}
                <div
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-12 z-20"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(20,16,12,0.16) 38%, rgba(16,13,10,0.38) 50%, rgba(20,16,12,0.16) 62%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />

                {/* VELVETY MOTIONVALUE TURNING LEAF WITH PHYSICAL Z-LIFT */}
                {flipSession && (
                  <motion.div
                    className="pointer-events-none absolute top-0 bottom-0 z-30 preserve-3d"
                    style={{
                      width: '50%',
                      left: flipSession.direction === 'next' ? '50%' : '0%',
                      transformOrigin:
                        flipSession.direction === 'next' ? 'left center' : 'right center',
                      rotateY: flipAngle,
                      skewY: flipSkew,
                      z: flipLiftZ,
                      willChange: 'transform',
                    }}
                  >
                    <div
                      className="absolute inset-0 backface-hidden overflow-hidden"
                      style={{
                        boxShadow:
                          flipSession.direction === 'next'
                            ? '-16px 0 42px rgba(0,0,0,0.32)'
                            : '16px 0 42px rgba(0,0,0,0.32)',
                      }}
                    >
                      {renderDesktopPage(
                        flipSession.fromIdx,
                        flipSession.direction === 'next' ? 'right' : 'left'
                      )}
                      <motion.div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            flipSession.direction === 'next'
                              ? 'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,250,240,0.18) 32%, rgba(0,0,0,0.18) 100%)'
                              : 'linear-gradient(270deg, rgba(0,0,0,0.22) 0%, rgba(255,250,240,0.18) 32%, rgba(0,0,0,0.18) 100%)',
                          opacity: desktopSpecularOpacity,
                        }}
                      />
                    </div>

                    <div
                      className="absolute inset-0 backface-hidden overflow-hidden"
                      style={{
                        transform: 'rotateY(180deg)',
                        boxShadow:
                          flipSession.direction === 'next'
                            ? '16px 0 42px rgba(0,0,0,0.32)'
                            : '-16px 0 42px rgba(0,0,0,0.32)',
                      }}
                    >
                      {renderDesktopPage(
                        flipSession.toIdx,
                        flipSession.direction === 'next' ? 'left' : 'right'
                      )}
                      <motion.div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(0,0,0,0.16) 0%, rgba(255,250,240,0.15) 50%, rgba(0,0,0,0.22) 100%)',
                          opacity: desktopSpecularOpacity,
                        }}
                      />
                    </div>
                  </motion.div>
                )}
              </div>

              <div
                className="page-stack-right shrink-0 border-y border-r border-[#181512]/25 transition-all duration-300"
                style={{ width: `${rightThicknessPx}px` }}
                aria-hidden="true"
              />
            </div>
          ) : (
            <div className="relative flex h-[560px] w-full">
              <div className="w-2.5 shrink-0 bg-gradient-to-r from-[#0F0D0B] to-[#2C251E] border-r border-[#C8A26A]/25" />

              <div
                className="relative flex-1 preserve-3d overflow-hidden bg-[#F7F3EB]"
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const isLeft = e.clientX - rect.left < rect.width * 0.35;
                  handlePointerDown(e, isLeft ? 'left' : 'right');
                }}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
              >
                <div className="absolute inset-0">
                  {flipSession
                    ? renderMobilePage(
                        flipSession.direction === 'next' ? flipSession.toIdx : flipSession.fromIdx
                      )
                    : renderMobilePage(currentIdx)}
                </div>

                {flipSession && (
                  <motion.div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: 'linear-gradient(to right, rgba(16,13,10,0.42), transparent 65%)',
                      opacity: desktopRevealedShadow,
                    }}
                  />
                )}

                {flipSession && (
                  <motion.div
                    className="pointer-events-none absolute inset-0 z-20 preserve-3d"
                    style={{
                      transformOrigin: 'left center',
                      rotateY:
                        flipSession.direction === 'next'
                          ? flipAngle
                          : mobileBackAngle,
                      willChange: 'transform',
                    }}
                  >
                    <div className="absolute inset-0 backface-hidden overflow-hidden shadow-2xl">
                      {renderMobilePage(
                        flipSession.direction === 'next' ? flipSession.fromIdx : flipSession.toIdx
                      )}
                    </div>
                    <div
                      className="absolute inset-0 backface-hidden paper-surface-verso flex items-center justify-center p-8"
                      style={{ transform: 'rotateY(180deg)' }}
                    >
                      <span className="font-serif text-xl tracking-[0.22em] text-[#181512]/50">
                        NOIR
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>

              <div
                className="page-stack-right shrink-0 border-y border-r border-[#181512]/25"
                style={{ width: `${Math.max(3, rightThicknessPx)}px` }}
              />
            </div>
          )}
        </div>

        {/* DIRECT PAGE JUMP RAIL (ONLY ITEMS INSIDE THIS RESTAURANT) + PREV/NEXT + CHECKOUT BAR */}
        <div className="mt-6 space-y-4">
          {isDesktop && spreads.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {spreads.map((sp, i) => {
                const active = i === currentIdx;
                let label = 'Cover & Index';
                if (sp.kind === 'hotel-item-pair') {
                  const leftName = sp.leftItem.name.split(' ').slice(0, 2).join(' ');
                  const rightName = sp.rightItem
                    ? ` · ${sp.rightItem.name.split(' ').slice(0, 2).join(' ')}`
                    : '';
                  label = `${String(sp.leftNumber).padStart(2, '0')}. ${leftName}${rightName}`;
                } else if (sp.kind === 'curated-item-pair') {
                  const leftName = sp.leftDish.title.split(' ').slice(0, 2).join(' ');
                  const rightName = sp.rightDish
                    ? ` · ${sp.rightDish.title.split(' ').slice(0, 2).join(' ')}`
                    : '';
                  label = `${String(sp.leftNumber).padStart(2, '0')}. ${leftName}${rightName}`;
                }

                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={!!flipSession}
                    onClick={() => triggerFlip(i > currentIdx ? 'next' : 'prev', i)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-[#D4AF7A] text-[#0A0908] border-[#D4AF7A] font-medium'
                        : 'bg-[#141210] text-[#A8A095] border-white/[0.08] hover:border-[#D4AF7A]/50 hover:text-[#F5F0E8]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#141210] border border-white/[0.08] p-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0 || !!flipSession}
                onClick={() => triggerFlip('prev')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-white/[0.12] text-[#F5F0E8] hover:border-[#D4AF7A] hover:text-[#D4AF7A] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                disabled={currentIdx >= maxIdx || !!flipSession}
                onClick={() => triggerFlip('next')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Next Page</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <span className="ml-2 hidden sm:inline-flex items-center gap-2 text-xs text-[#A8A095] font-mono tabular-nums">
                <BookOpen className="w-3.5 h-3.5 text-[#D4AF7A]" />
                {isDesktop
                  ? `Pages ${String(currentIdx * 2 + 1).padStart(2, '0')}–${String(
                      currentIdx * 2 + 2
                    ).padStart(2, '0')} of ${String(spreads.length * 2).padStart(2, '0')}`
                  : `Page ${String(currentIdx + 1).padStart(2, '0')} of ${String(
                      mobilePages.length
                    ).padStart(2, '0')}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {cartCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={onOpenBagDrawer}
                    className="text-xs text-[#D6CEC2] hover:text-[#D4AF7A] font-mono tabular-nums cursor-pointer"
                  >
                    {cartCount} {cartCount === 1 ? 'item' : 'items'} · ₹{cartSubtotal}
                  </button>
                  <button
                    type="button"
                    onClick={onProceedToCheckout}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#D4AF7A] text-[#0A0908] hover:bg-[#F5F0E8] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Proceed to Checkout</span>
                  </button>
                </>
              ) : (
                <span className="text-xs text-[#7A7268]">
                  One dish per page · Add directly from any page
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
