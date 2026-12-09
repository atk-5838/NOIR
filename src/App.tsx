import React from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { motion, useReducedMotion } from 'motion/react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ShoppingBag, Volume2, VolumeX } from 'lucide-react';
import { DELIVERY_ZONES, DISHES, RESTAURANTS } from './data/culinaryData';
import {
  CartItem,
  Dish,
  DishCategory,
  DishOption,
  NearbyMenuItem,
  NearbyRestaurant,
  OrderCustomerDetails,
  OrderRecord,
  SavedLocation,
  SectionId,
  UserProfileData,
} from './types/noir';
import {
  auth,
  loadOrCreateUserProfile,
  loadUserOrders,
  persistOrderToFirestore,
  saveUserProfile,
  signInWithGoogle,
  signOutAccount,
} from './firebase';
import { ActivePageFlip, PageFlipOverlay } from './components/PageFlipTransition';
import { HomeCoverView } from './components/HomeCoverView';
import { MenuBook } from './components/MenuBook';
import { FoodDetailsView } from './components/FoodDetailsView';
import {
  CheckoutView,
  OrderConfirmationView,
  OrdersArchiveView,
} from './components/CheckoutAndConfirmation';
import { LoginView } from './components/LoginView';
import { CartDrawer } from './components/CartDrawer';
import {
  buildNearbyCartKey,
  getDefaultLocation,
  loadSavedLocation,
} from './services/nearbyRestaurantsService';
import { playPaperFlipSound } from './utils/paperSound';

const STORAGE_CART_KEY = 'noir_cart_v2';
const STORAGE_ORDERS_KEY = 'noir_orders_v2';
const STORAGE_SOUND_KEY = 'noir_sound_enabled_v1';
const STORAGE_ZONE_KEY = 'noir_delivery_zone_v1';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const [section, setSection] = React.useState<SectionId>('home');
  const [selectedRestaurantId, setSelectedRestaurantId] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [selectedCategory, setSelectedCategory] = React.useState<DishCategory | 'All'>('All');
  const [vegOnly, setVegOnly] = React.useState<boolean>(false);
  const [activeDishId, setActiveDishId] = React.useState<string>(DISHES[0].id);
  const [menuTargetDishId, setMenuTargetDishId] = React.useState<string | null>(null);

  const [deliveryZone, setDeliveryZone] = React.useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_ZONE_KEY) || DELIVERY_ZONES[0];
    } catch {
      return DELIVERY_ZONES[0];
    }
  });

  // Live Location & Suggested Google Restaurants unified into Home -> Menu Book
  const [activeLocation, setActiveLocation] = React.useState<SavedLocation>(() => {
    const saved = loadSavedLocation();
    if (saved) return saved;
    let initialZone = DELIVERY_ZONES[0];
    try {
      initialZone = localStorage.getItem(STORAGE_ZONE_KEY) || DELIVERY_ZONES[0];
    } catch {
      // ignore storage errors
    }
    return getDefaultLocation(initialZone);
  });

  const [nearbyRestaurants, setNearbyRestaurants] = React.useState<NearbyRestaurant[]>([]);
  const [bookMode, setBookMode] = React.useState<'curated' | 'live-hotels'>('curated');
  const [menuTargetLiveHotelId, setMenuTargetLiveHotelId] = React.useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = React.useState(false);

  const [cartOpen, setCartOpen] = React.useState(false);

  // Firebase Auth & Firestore User State
  const [authLoading, setAuthLoading] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);
  const [userProfile, setUserProfile] = React.useState<UserProfileData | null>(null);

  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_SOUND_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [cart, setCart] = React.useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = React.useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });

  const [latestOrder, setLatestOrder] = React.useState<OrderRecord | null>(
    () => orders[0] ?? null
  );

  // 3D Book-Flip transition overlay strictly when entering the Menu Book
  const [activeMenuFlip, setActiveMenuFlip] = React.useState<ActivePageFlip | null>(null);
  const flipIdRef = React.useRef(1);

  React.useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const [prof, cloudOrders] = await Promise.all([
            loadOrCreateUserProfile(currentUser),
            loadUserOrders(currentUser.uid),
          ]);
          setUserProfile(prof);
          if (prof.city) {
            setDeliveryZone(prof.city);
          }
          if (cloudOrders.length > 0) {
            setOrders(cloudOrders);
            setLatestOrder((prev) => prev ?? cloudOrders[0]);
          }
        } catch (err) {
          console.error('Failed to sync user profile/orders:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SOUND_KEY, String(soundEnabled));
    } catch {
      // ignore storage errors
    }
  }, [soundEnabled]);

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ZONE_KEY, deliveryZone);
    } catch {
      // ignore storage errors
    }
  }, [deliveryZone]);

  const navigateTo = React.useCallback(
    (
      next: SectionId,
      options?: {
        restaurantId?: string;
        dishId?: string;
        category?: DishCategory | 'All';
        query?: string;
        resetFilters?: boolean;
        bookModeOverride?: 'curated' | 'live-hotels';
        liveHotelId?: string | null;
      }
    ) => {
      if (options?.restaurantId !== undefined) {
        setSelectedRestaurantId(options.restaurantId);
        setBookMode('curated');
      }
      if (options?.category !== undefined) {
        setSelectedCategory(options.category);
        setBookMode('curated');
      }
      if (options?.query !== undefined) {
        setSearchQuery(options.query);
      }
      if (options?.bookModeOverride) {
        setBookMode(options.bookModeOverride);
        if (
          options.bookModeOverride === 'curated' &&
          options.restaurantId === undefined &&
          !options.dishId &&
          selectedRestaurantId === 'all'
        ) {
          setSelectedRestaurantId(RESTAURANTS[0].id);
        }
      } else if (next === 'menu' && nearbyRestaurants.length > 0 && !options?.dishId && !options?.category && !options?.restaurantId) {
        setBookMode('live-hotels');
      }

      if (options?.liveHotelId !== undefined) {
        setMenuTargetLiveHotelId(options.liveHotelId);
      } else if (next === 'menu' && options?.bookModeOverride === 'curated') {
        setMenuTargetLiveHotelId(null);
      } else if (next === 'menu' && !menuTargetLiveHotelId && nearbyRestaurants.length > 0) {
        setMenuTargetLiveHotelId(nearbyRestaurants[0].id);
      }

      if (options?.dishId) {
        setActiveDishId(options.dishId);
        if (next === 'menu') {
          setMenuTargetDishId(options.dishId);
          setBookMode('curated');
          if (options.restaurantId === undefined) {
            const matchedDish = DISHES.find((d) => d.id === options.dishId);
            if (matchedDish) {
              setSelectedRestaurantId(matchedDish.restaurantId);
            }
          }
        }
      } else if (next === 'menu') {
        setMenuTargetDishId(null);
      }

      if (options?.resetFilters) {
        setSearchQuery('');
        setSelectedCategory('All');
        setSelectedRestaurantId(RESTAURANTS[0].id);
        setVegOnly(false);
      }

      if (next === section) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // 3D Book-Flip transition when opening the Menu Book
      if (next === 'menu') {
        if (soundEnabled) {
          playPaperFlipSound('full');
        }
        const id = flipIdRef.current++;
        setActiveMenuFlip({ id, from: section, to: 'menu', direction: 'forward' });
      } else {
        setActiveMenuFlip(null);
      }

      setSection(next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [menuTargetLiveHotelId, nearbyRestaurants, section, selectedRestaurantId, soundEnabled]
  );

  const handleToggleSound = React.useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playPaperFlipSound('soft');
      }
      return next;
    });
  }, []);

  const handleAddToCart = React.useCallback(
    (dish: Dish, quantity: number, option?: DishOption, specialNotes?: string) => {
      const rest = RESTAURANTS.find((r) => r.id === dish.restaurantId);
      const chosen = option ?? dish.options[0];
      const unitPrice = dish.price + (chosen?.priceDelta ?? 0);
      const cartKey = `${dish.id}__${chosen?.id ?? 'default'}__${specialNotes ?? ''}`;

      setCart((prev) => {
        const existing = prev.find((it) => it.cartKey === cartKey);
        if (existing) {
          return prev.map((it) =>
            it.cartKey === cartKey ? { ...it, quantity: it.quantity + quantity } : it
          );
        }
        return [
          ...prev,
          {
            cartKey,
            dishId: dish.id,
            restaurantId: dish.restaurantId,
            title: dish.title,
            restaurantName: rest?.name ?? 'NOIR Kitchen',
            unitPrice,
            quantity,
            selectedOption: chosen,
            specialNotes,
            image: dish.image,
          },
        ];
      });
    },
    []
  );

  const handleAddNearbyMenuItem = React.useCallback(
    (restaurant: NearbyRestaurant, item: NearbyMenuItem) => {
      const cartKey = buildNearbyCartKey(restaurant.id, item.id);
      setCart((prev) => {
        const existing = prev.find((it) => it.cartKey === cartKey);
        if (existing) {
          return prev.map((it) =>
            it.cartKey === cartKey ? { ...it, quantity: it.quantity + 1 } : it
          );
        }
        return [
          ...prev,
          {
            cartKey,
            dishId: item.id,
            restaurantId: restaurant.id,
            title: item.name,
            restaurantName: restaurant.name,
            unitPrice: item.price,
            quantity: 1,
            image: item.image,
          },
        ];
      });
    },
    []
  );

  const handleUpdateQty = React.useCallback((cartKey: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((it) => it.cartKey !== cartKey));
      return;
    }
    setCart((prev) =>
      prev.map((it) => (it.cartKey === cartKey ? { ...it, quantity: nextQty } : it))
    );
  }, []);

  const handleRemoveItem = React.useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((it) => it.cartKey !== cartKey));
  }, []);

  const handleInspectDish = React.useCallback(
    (dish: Dish) => {
      setActiveDishId(dish.id);
      navigateTo('food-details', { dishId: dish.id });
    },
    [navigateTo]
  );

  const handlePlaceOrder = React.useCallback(
    async (customer: OrderCustomerDetails) => {
      const subtotal = cart.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
      const deliveryFee = subtotal >= 799 ? 0 : 49;
      const serviceTax = Math.round(subtotal * 0.05);
      const total = Math.round(subtotal + deliveryFee + serviceTax);
      const orderNum = `#NR-${Math.floor(1000 + Math.random() * 8999)}`;
      const placedAt = new Date().toLocaleString('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const newOrder: OrderRecord = {
        orderNumber: orderNum,
        placedAt,
        items: [...cart],
        subtotal,
        deliveryFee,
        serviceTax,
        total,
        customer,
        status: 'Confirmed — Kitchen Preparing',
      };

      if (user) {
        try {
          await persistOrderToFirestore(user.uid, newOrder);
        } catch (err) {
          console.error('Order saved locally; cloud sync error:', err);
        }
      }

      setOrders((prev) => [newOrder, ...prev]);
      setLatestOrder(newOrder);
      setCart([]);
      navigateTo('confirmation');
    },
    [cart, navigateTo, user]
  );

  const handleGoogleSignIn = React.useCallback(async () => {
    const signedInUser = await signInWithGoogle();
    const prof = await loadOrCreateUserProfile(signedInUser);
    setUserProfile(prof);
  }, []);

  const handleSignOut = React.useCallback(async () => {
    await signOutAccount();
    setUserProfile(null);
  }, []);

  const handleSaveProfile = React.useCallback(
    async (
      patch: Pick<UserProfileData, 'displayName' | 'phone' | 'streetAddress' | 'apartment' | 'city'>
    ) => {
      if (!user) return;
      await saveUserProfile(user.uid, patch);
      setUserProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      if (patch.city) {
        setDeliveryZone(patch.city);
      }
    },
    [user]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const inspectedDish = DISHES.find((d) => d.id === activeDishId) ?? DISHES[0];
  const inspectedRestaurant = RESTAURANTS.find(
    (r) => r.id === inspectedDish.restaurantId
  );

  const accountLabel = user
    ? (user.displayName || userProfile?.displayName || 'Account').split(' ')[0]
    : 'Login';

  const appShell = (
    <div className="min-h-screen flex flex-col bg-[#0A0908] text-[#F5F0E8]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0A0908]/88 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-serif text-2xl font-medium tracking-[0.22em] text-[#F5F0E8] hover:text-[#D4AF7A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            NOIR
          </button>

          <nav
            aria-label="Primary Navigation"
            className="flex items-center gap-6 sm:gap-8 text-xs sm:text-sm font-medium overflow-x-auto"
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'menu', label: 'Menu Book' },
                { id: 'orders', label: 'Orders' },
                { id: 'login', label: accountLabel },
              ] as const
            ).map((nav) => {
              const isActive =
                section === nav.id ||
                (nav.id === 'menu' && section === 'food-details') ||
                (nav.id === 'orders' && section === 'confirmation');
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => navigateTo(nav.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                    isActive
                      ? 'text-[#D4AF7A] border-[#D4AF7A]'
                      : 'text-[#A8A095] border-transparent hover:text-[#F5F0E8]'
                  }`}
                >
                  {nav.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-[#F5F0E8] text-[#0A0908] hover:bg-[#D4AF7A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">Bag ({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 relative overflow-x-hidden">
        <motion.div
          key={section}
          initial={
            prefersReducedMotion
              ? false
              : section === 'menu'
                ? { opacity: 0.9, scale: 0.992 }
                : { opacity: 0, y: 6 }
          }
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={
            section === 'menu'
              ? { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
              : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
          }
        >
          {section === 'home' && (
            <HomeCoverView
              featuredDishes={DISHES}
              hasGoogleMapsKey={Boolean(MAPS_API_KEY)}
              activeLocation={activeLocation}
              onLocationChange={setActiveLocation}
              nearbyRestaurants={nearbyRestaurants}
              onNearbyRestaurantsLoaded={setNearbyRestaurants}
              onOpenRestaurantInBook={(restaurant) =>
                navigateTo('menu', {
                  bookModeOverride: 'live-hotels',
                  liveHotelId: restaurant.id,
                })
              }
              onNavigate={navigateTo}
              onInspectDish={handleInspectDish}
              onAddToCart={handleAddToCart}
            />
          )}

          {section === 'menu' && (
            <MenuBook
              restaurants={RESTAURANTS}
              dishes={DISHES}
              cart={cart}
              selectedRestaurantId={selectedRestaurantId}
              onSelectRestaurant={(id) => {
                setSelectedRestaurantId(id);
                setMenuTargetDishId(null);
              }}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              vegOnly={vegOnly}
              onToggleVegOnly={setVegOnly}
              onAddToCart={handleAddToCart}
              onAddNearbyMenuItem={handleAddNearbyMenuItem}
              onUpdateCartQty={handleUpdateQty}
              onInspectDish={handleInspectDish}
              onProceedToCheckout={() => navigateTo('checkout')}
              onOpenBagDrawer={() => setCartOpen(true)}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              initialDishId={menuTargetDishId}
              nearbyRestaurants={nearbyRestaurants}
              bookMode={bookMode}
              onChangeBookMode={(mode) => {
                setBookMode(mode);
                setMenuTargetDishId(null);
                if (mode === 'curated' && selectedRestaurantId === 'all') {
                  setSelectedRestaurantId(RESTAURANTS[0].id);
                }
                if (mode === 'live-hotels' && !menuTargetLiveHotelId && nearbyRestaurants.length > 0) {
                  setMenuTargetLiveHotelId(nearbyRestaurants[0].id);
                }
              }}
              selectedLiveHotelId={menuTargetLiveHotelId}
              onSelectLiveHotel={(id) => {
                setMenuTargetLiveHotelId(id);
                setMenuTargetDishId(null);
              }}
              locationLabel={activeLocation.areaName}
              onBackToHomeLocation={() => navigateTo('home')}
            />
          )}

          {section === 'food-details' && (
            <FoodDetailsView
              dish={inspectedDish}
              restaurant={inspectedRestaurant}
              onBackToMenu={() => navigateTo('menu', { dishId: inspectedDish.id })}
              onAddToCart={handleAddToCart}
              onProceedToCheckout={() => navigateTo('checkout')}
              cartCount={cartCount}
            />
          )}

          {section === 'checkout' && (
            <CheckoutView
              items={cart}
              deliveryZone={activeLocation.areaName || deliveryZone}
              userProfile={userProfile}
              isSignedIn={!!user}
              onOpenLogin={() => navigateTo('login')}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onBackToMenu={() => navigateTo('menu')}
              onPlaceOrder={handlePlaceOrder}
            />
          )}

          {section === 'confirmation' && (
            <OrderConfirmationView
              order={latestOrder}
              onBrowseMenu={() => navigateTo('menu')}
              onViewAllOrders={() => navigateTo('orders')}
            />
          )}

          {section === 'orders' && (
            <OrdersArchiveView
              orders={orders}
              isSignedIn={!!user}
              onOpenLogin={() => navigateTo('login')}
              onBrowseMenu={() => navigateTo('menu')}
            />
          )}

          {section === 'login' && (
            <LoginView
              user={user}
              profile={userProfile}
              authLoading={authLoading}
              onGoogleSignIn={handleGoogleSignIn}
              onSignOut={handleSignOut}
              onSaveProfile={handleSaveProfile}
              onContinueToMenu={() => navigateTo('menu')}
              onContinueToCheckout={() => navigateTo('checkout')}
              cartCount={cartCount}
            />
          )}
        </motion.div>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#080706] mt-16">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-6 lg:px-8 py-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#7A7268]">
          <div className="flex items-center gap-4">
            <span className="font-serif text-base tracking-[0.22em] text-[#F5F0E8]">NOIR</span>
            <span>Royal Indian Gastronomy & Live Kitchen Discovery</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
              className="inline-flex items-center gap-1.5 hover:text-[#F5F0E8] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>Book Sound: {soundEnabled ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="hover:text-[#F5F0E8] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateTo('menu')}
              className="hover:text-[#F5F0E8] cursor-pointer"
            >
              Menu Book
            </button>
            <button
              type="button"
              onClick={() => navigateTo('login')}
              className="hover:text-[#F5F0E8] cursor-pointer"
            >
              {user ? 'Account' : 'Login'}
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setCartOpen(false);
          navigateTo('checkout');
        }}
      />

      {/* 3D Book-Flip Transition Overlay when entering the Menu Book */}
      <PageFlipOverlay
        flip={activeMenuFlip}
        onComplete={() => setActiveMenuFlip(null)}
      />
    </div>
  );

  if (!MAPS_API_KEY) {
    return appShell;
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
      {appShell}
    </APIProvider>
  );
}
