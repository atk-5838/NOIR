export type SectionId =
  | 'home'
  | 'menu'
  | 'food-details'
  | 'checkout'
  | 'confirmation'
  | 'orders'
  | 'login';

export type DishCategory =
  | 'Biryanis'
  | 'Curries & Dal'
  | 'Tandoor & Kebabs'
  | 'South Indian'
  | 'Mithai & Chai';

export type DietaryFlag = 'Veg' | 'Non-Veg' | "Chef's Special" | 'Gluten-Free';

export type EditorialSpreadVariant =
  | 'plate-left-story-right'
  | 'fullbleed-left-pairing-right'
  | 'monograph-left-specs-right'
  | 'engraving-left-overlay-right'
  | 'patisserie-spread';

export interface DishOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface Dish {
  id: string;
  restaurantId: string;
  title: string;
  subtitle: string;
  category: DishCategory;
  price: number;
  rating: number;
  ratingCount: string;
  isVeg: boolean;
  spiceLevel: 'Mild' | 'Medium' | 'Spiced';
  prepMinutes: number;
  origin: string;
  description: string;
  chefNote: string;
  pairing: string;
  allergens: string[];
  dietary: DietaryFlag[];
  image?: string;
  engravingKind?: 'truffle' | 'caviar' | 'lobster' | 'wagyu' | 'cocoa' | 'botanical';
  spreadVariant: EditorialSpreadVariant;
  options: DishOption[];
  folioCode: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  neighborhood: string;
  chef: string;
  deliveryEta: string;
  rating: string;
  ratingCount: string;
  priceForTwo: number;
  minimumOrder: number;
  pureVeg?: boolean;
  offerText?: string;
  summary: string;
  philosophy: string;
  image?: string;
  crestKind: 'atelier' | 'kuro' | 'mare' | 'minuit';
  chapterRoman: string;
  lat: number;
  lng: number;
  address?: string;
  isOpen?: boolean;
}

export type NearbyRadiusKm = 1 | 3 | 5 | 10;
export type NearbySortOption = 'distance' | 'rating' | 'deliveryTime';

export interface SavedLocation {
  lat: number;
  lng: number;
  areaName: string;
  source: 'gps' | 'manual' | 'default';
  updatedAt: number;
}

export interface NearbyMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  isVeg: boolean;
  bestseller?: boolean;
  spiceLevel?: 'Mild' | 'Medium' | 'Spiced';
}

export interface NearbyRestaurant {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;
  ratingCount: string;
  deliveryMinutes: number;
  deliveryEta: string;
  distanceKm: number;
  priceForTwo: number;
  isOpen: boolean;
  pureVeg: boolean;
  address: string;
  lat: number;
  lng: number;
  image: string;
  source: 'google-places';
  googleMapsURI?: string;
  editorialSummary?: string;
  photoAttribution?: { displayName: string; uri?: string };
  reviews?: LiveHotelReview[];
  menu: NearbyMenuItem[];
}

export interface LiveHotelReview {
  rating?: number;
  text?: string;
  relativePublishTimeDescription?: string;
  authorName: string;
  authorUri?: string;
}

export interface LiveHotelPlace {
  id: string;
  name: string;
  address: string;
  primaryTypeLabel: string;
  location: { lat: number; lng: number };
  distanceMeters?: number;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  businessStatus?: string;
  editorialSummary?: string;
  googleMapsURI?: string;
  photoUri?: string;
  photoAttributions?: Array<{ displayName: string; uri?: string }>;
  reviews?: LiveHotelReview[];
}

export interface CartItem {
  cartKey: string;
  dishId: string;
  restaurantId: string;
  title: string;
  restaurantName: string;
  unitPrice: number;
  quantity: number;
  selectedOption?: DishOption;
  specialNotes?: string;
  image?: string;
}

export interface OrderCustomerDetails {
  fullName: string;
  phone: string;
  streetAddress: string;
  apartment: string;
  city: string;
  deliveryWindow: 'Express Delivery (20–30 min)' | 'Evening Service (19:30)' | 'Late Supper (21:15)';
  paymentMethod: 'UPI / Card on Delivery' | 'Cash on Delivery' | 'Online Card';
  courierNote: string;
}

export interface OrderRecord {
  orderNumber: string;
  placedAt: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  serviceTax: number;
  total: number;
  customer: OrderCustomerDetails;
  status: 'Confirmed — Kitchen Preparing' | 'Out for Delivery' | 'Delivered';
}

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  streetAddress: string;
  apartment: string;
  city: string;
}
