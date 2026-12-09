import { Dish, Restaurant } from '../types/noir';

export const SPLASH_IMAGES = {
  biryani: '/src/assets/images/splash_biryani_saffron_1796824001744.jpg',
  butterChicken: '/src/assets/images/splash_butter_chicken_1796824002899.jpg',
  tandoor: '/src/assets/images/splash_tandoor_kebab_1796824002649.jpg',
  dosa: '/src/assets/images/splash_masala_dosa_1796824006599.jpg',
  coastalPrawn: '/src/assets/images/splash_coastal_prawn_1796824003871.jpg',
  gulabJamun: '/src/assets/images/splash_gulab_jamun_1796824004563.jpg',
  dalBukhara: '/src/assets/images/splash_dal_bukhara_1796824893049.jpg',
  pavBhaji: '/src/assets/images/splash_pav_bhaji_1796824893034.jpg',
  filterCoffee: '/src/assets/images/splash_filter_coffee_1796824892972.jpg',
  paneerTikka: '/src/assets/images/splash_paneer_tikka_1796824893579.jpg',
  rasmalaiPayasam: '/src/assets/images/splash_rasmalai_payasam_1796824894440.jpg',
  roganJosh: '/src/assets/images/splash_rogan_josh_1796824894867.jpg',
  galoutiKebab: '/src/assets/images/indian_galouti_kebab_1796741549136.jpg',
  cacaoFeuillete: '/src/assets/images/dish_noir_millefeuille_1796738870489.jpg',
} as const;

export function getSplashImageForFood(titleOrCuisine: string, category?: string): string {
  const hay = `${titleOrCuisine} ${category ?? ''}`.toLowerCase();

  if (hay.includes('biryani') || hay.includes('pulao') || hay.includes('yakhni') || hay.includes('nizam') || hay.includes('hyderabad')) {
    return SPLASH_IMAGES.biryani;
  }
  if (hay.includes('coffee') || hay.includes('chai') || hay.includes('tea') || hay.includes('idli') || hay.includes('vada')) {
    return SPLASH_IMAGES.filterCoffee;
  }
  if (hay.includes('dosa') || hay.includes('uttapam') || hay.includes('south') || hay.includes('udupi') || hay.includes('sambar')) {
    return SPLASH_IMAGES.dosa;
  }
  if (hay.includes('rasmalai') || hay.includes('payasam') || hay.includes('kesari') || hay.includes('jalebi') || hay.includes('kheer') || hay.includes('meetha') || hay.includes('halwa')) {
    return SPLASH_IMAGES.rasmalaiPayasam;
  }
  if (hay.includes('cacao') || hay.includes('feuillet') || hay.includes('millefeuille') || hay.includes('chocolate')) {
    return SPLASH_IMAGES.cacaoFeuillete;
  }
  if (hay.includes('gulab') || hay.includes('jamun') || hay.includes('mithai') || hay.includes('rabri') || hay.includes('sweet') || hay.includes('dessert')) {
    return SPLASH_IMAGES.gulabJamun;
  }
  if (hay.includes('pav') || hay.includes('bhaji') || hay.includes('samosa') || hay.includes('chaat')) {
    return SPLASH_IMAGES.pavBhaji;
  }
  if (hay.includes('prawn') || hay.includes('moilee') || hay.includes('crab') || hay.includes('lobster') || hay.includes('fish') || hay.includes('seafood') || hay.includes('coastal')) {
    return SPLASH_IMAGES.coastalPrawn;
  }
  if (hay.includes('rogan') || hay.includes('salan') || hay.includes('nihari') || hay.includes('lamb') || hay.includes('gosht') || hay.includes('mutton')) {
    return SPLASH_IMAGES.roganJosh;
  }
  if (hay.includes('dal') || hay.includes('bukhara') || hay.includes('naan') || hay.includes('parotta') || hay.includes('roti') || hay.includes('bread') || hay.includes('stew')) {
    return SPLASH_IMAGES.dalBukhara;
  }
  if (hay.includes('paneer') || hay.includes('broccoli') || hay.includes('mushroom') || hay.includes('achari')) {
    return SPLASH_IMAGES.paneerTikka;
  }
  if (hay.includes('galouti') || hay.includes('kakori')) {
    return SPLASH_IMAGES.galoutiKebab;
  }
  if (hay.includes('kebab') || hay.includes('seekh') || hay.includes('tandoor') || hay.includes('tikka') || hay.includes('grill')) {
    return SPLASH_IMAGES.tandoor;
  }
  if (hay.includes('makhani') || hay.includes('butter chicken') || hay.includes('murgh') || hay.includes('curry') || hay.includes('masala') || hay.includes('korma') || hay.includes('mughlai') || hay.includes('north indian')) {
    return SPLASH_IMAGES.butterChicken;
  }
  return SPLASH_IMAGES.biryani;
}

export const HERO_COVER_IMAGE = SPLASH_IMAGES.biryani;
export const RESTAURANT_INTERIOR_IMAGE = '/src/assets/images/indian_restaurant_courtyard_1796739801734.jpg';

export const DELIVERY_ZONES = [
  'Indiranagar, Bengaluru',
  'Bandra West, Mumbai',
  'Khan Market, New Delhi',
  'Jubilee Hills, Hyderabad',
  'Park Street, Kolkata',
];

export const ZONE_COORDS: Record<string, { lat: number; lng: number }> = {
  'Indiranagar, Bengaluru': { lat: 12.9784, lng: 77.6408 },
  'Bandra West, Mumbai': { lat: 19.0596, lng: 72.8295 },
  'Khan Market, New Delhi': { lat: 28.6001, lng: 77.227 },
  'Jubilee Hills, Hyderabad': { lat: 17.4326, lng: 78.4071 },
  'Park Street, Kolkata': { lat: 22.5519, lng: 88.353 },
};

export const RESTAURANTS: Restaurant[] = [
  {
    id: 'nizams-table',
    name: "Nizam's Table",
    cuisine: 'Hyderabadi Royal Dum',
    neighborhood: 'Jubilee Hills',
    chef: 'Chef Farhan Qureshi',
    deliveryEta: '25–35 min',
    rating: '4.9',
    ratingCount: '1.8k',
    priceForTwo: 1200,
    minimumOrder: 349,
    offerText: 'Free delivery above ₹799',
    summary:
      'Slow-sealed Kachche Gosht dum biryanis, saffron zafrani gravies, and royal Deccan kebabs cooked in clay handis.',
    philosophy:
      'Every biryani pot is sealed with wheat dough and steamed over dying charcoal embers right before courier dispatch.',
    image: SPLASH_IMAGES.biryani,
    crestKind: 'atelier',
    chapterRoman: 'I',
    lat: 17.4326,
    lng: 78.4071,
    address: 'Road No. 36, Jubilee Hills, Hyderabad',
    isOpen: true,
  },
  {
    id: 'dilli-darbar',
    name: 'Dilli Darbar',
    cuisine: 'North Indian Mughlai',
    neighborhood: 'Khan Market',
    chef: 'Chef Vikram Kapoor',
    deliveryEta: '22–32 min',
    rating: '4.8',
    ratingCount: '2.4k',
    priceForTwo: 1100,
    minimumOrder: 299,
    offerText: 'Complimentary garlic naan above ₹699',
    summary:
      'Charcoal-tandoor Murgh Makhani, Kashmiri Rogan Josh, 24-hour Dal Bukhara, and flaky warqi parathas.',
    philosophy:
      'Sun-ripened heirloom tomatoes simmered with white butter and roasted kasuri methi for unhurried Old Delhi depth.',
    image: SPLASH_IMAGES.butterChicken,
    crestKind: 'kuro',
    chapterRoman: 'II',
    lat: 28.6001,
    lng: 77.227,
    address: 'Middle Lane, Khan Market, New Delhi',
    isOpen: true,
  },
  {
    id: 'angaar-seekh',
    name: 'Angaar & Seekh',
    cuisine: 'Tandoor & Kebabs',
    neighborhood: 'Bandra West',
    chef: 'Chef Kabir Gill',
    deliveryEta: '20–30 min',
    rating: '4.9',
    ratingCount: '1.4k',
    priceForTwo: 1050,
    minimumOrder: 320,
    offerText: '20% off first tandoor order',
    summary:
      'Live-fire Lucknowi Galouti kebabs, saffron paneer tikka, and charred smoky chutneys in thermal copper-lined boxes.',
    philosophy:
      'Hand-pounded spice masalas and crisp coal smoke preserve authentic tandoor blister during doorstep delivery.',
    image: SPLASH_IMAGES.tandoor,
    crestKind: 'mare',
    chapterRoman: 'III',
    lat: 19.0596,
    lng: 72.8295,
    address: '16th Road, Pali Hill, Bandra West, Mumbai',
    isOpen: true,
  },
  {
    id: 'dakshin-coast',
    name: 'Dakshin Coast',
    cuisine: 'South Indian Heritage',
    neighborhood: 'Indiranagar',
    chef: 'Chef Meenakshi Iyer',
    deliveryEta: '18–28 min',
    rating: '4.9',
    ratingCount: '3.1k',
    priceForTwo: 750,
    minimumOrder: 220,
    offerText: 'Express 20 min tiffin dispatch',
    summary:
      'Crisp fermented ghee roast masala dosas, golden Malabar Prawn Moilee, Chettinad spice bowls, and filter coffee.',
    philosophy:
      'Stone-ground heirloom rice batters and cold-pressed A2 cow ghee delivered warm in breathable banana-leaf liners.',
    image: SPLASH_IMAGES.dosa,
    crestKind: 'minuit',
    chapterRoman: 'IV',
    lat: 12.9784,
    lng: 77.6408,
    address: '100 Feet Road, Indiranagar, Bengaluru',
    isOpen: true,
  },
  {
    id: 'bombay-spice-co',
    name: 'Bombay Spice Co.',
    cuisine: 'Coastal & Street Classics',
    neighborhood: 'Colaba',
    chef: 'Chef Rhea Deshmukh',
    deliveryEta: '24–34 min',
    rating: '4.7',
    ratingCount: '1.1k',
    priceForTwo: 950,
    minimumOrder: 260,
    offerText: 'Zero packaging fee today',
    summary:
      'Tellicherry black pepper crab, Konkan coastal curries, crisp buttered pavs, and late-night Bombay plates.',
    philosophy:
      'Vibrant coastal spice tempering meets nostalgic Bombay comfort classics elevated for home dining.',
    image: SPLASH_IMAGES.coastalPrawn,
    crestKind: 'mare',
    chapterRoman: 'V',
    lat: 18.9217,
    lng: 72.8332,
    address: 'Arthur Bunder Road, Colaba, Mumbai',
    isOpen: true,
  },
  {
    id: 'saffron-mithai',
    name: 'Saffron & Mithai',
    cuisine: 'Indian Desserts & Chai',
    neighborhood: 'Park Street',
    chef: 'Chef Ananya Sen',
    deliveryEta: '16–24 min',
    rating: '5.0',
    ratingCount: '940',
    priceForTwo: 550,
    minimumOrder: 180,
    pureVeg: true,
    offerText: 'Warm mithai thermal box included',
    summary:
      'Warm saffron-pistachio Gulab Jamun in rabri, dark cacao cardamom feuilleté, and spiced Irani chai flasks.',
    philosophy:
      'Artisanal Indian sweets crafted with single-origin cacao, roasted pistachios, and slow-reduced milk solids.',
    image: SPLASH_IMAGES.gulabJamun,
    crestKind: 'minuit',
    chapterRoman: 'VI',
    lat: 22.5519,
    lng: 88.353,
    address: '42 Park Street, Taltala, Kolkata',
    isOpen: true,
  },
];

export const DISHES: Dish[] = [
  {
    id: 'hyderabadi-dum-biryani',
    restaurantId: 'nizams-table',
    title: 'Royal Kachche Gosht Biryani',
    subtitle: 'Aged basmati rice, Pampore saffron, rose petals & crispy birista',
    category: 'Biryanis',
    price: 620,
    rating: 4.9,
    ratingCount: '940',
    isVeg: false,
    spiceLevel: 'Medium',
    prepMinutes: 25,
    origin: 'Hyderabad · Clay Handi Dum',
    description:
      'Tender marinated lamb shoulder layered with long-grain basmati, Kashmiri saffron, fresh mint, and caramelized shallots, slow-steamed under a wheat-dough seal.',
    chefNote:
      'Delivered sealed in a matte black earthen handi with burani garlic raita and roasted peanut mirchi ka salan.',
    pairing: 'Smoked Mint Chaas or Salted Kokum Cooler',
    allergens: ['Dairy', 'Nuts (in Salan)'],
    dietary: ['Non-Veg', "Chef's Special", 'Gluten-Free'],
    image: SPLASH_IMAGES.biryani,
    engravingKind: 'truffle',
    spreadVariant: 'plate-left-story-right',
    options: [
      { id: 'single-handi', label: 'Single Handi (450g)', priceDelta: 0 },
      { id: 'royal-handi', label: 'Sharing Handi for Two (850g)', priceDelta: 420 },
      { id: 'extra-salan', label: 'Double Mirchi ka Salan & Raita', priceDelta: 90 },
    ],
    folioCode: 'IND. 01',
  },
  {
    id: 'old-delhi-murgh-makhani',
    restaurantId: 'dilli-darbar',
    title: 'Charcoal Murgh Makhani',
    subtitle: 'Tandoor-charred chicken tikka in velvety tomato-fenugreek gravy',
    category: 'Curries & Dal',
    price: 540,
    rating: 4.8,
    ratingCount: '1.3k',
    isVeg: false,
    spiceLevel: 'Mild',
    prepMinutes: 20,
    origin: 'Old Delhi · Tandoor & Copper Kadhai',
    description:
      'Smoky tandoori chicken folded into a silky heirloom tomato reduction enriched with cultured white butter, wild honey, and roasted kasuri methi.',
    chefNote:
      'Accompanied by two blistered charcoal-oven garlic butter naans wrapped in linen paper.',
    pairing: 'Sweet Mango Lassi with Cardamom',
    allergens: ['Dairy', 'Gluten', 'Cashew'],
    dietary: ['Non-Veg', "Chef's Special"],
    image: SPLASH_IMAGES.butterChicken,
    engravingKind: 'wagyu',
    spreadVariant: 'fullbleed-left-pairing-right',
    options: [
      { id: 'with-naan', label: 'With 2 Garlic Butter Naans', priceDelta: 0 },
      { id: 'boneless-laccha', label: 'Boneless Cut + 2 Laccha Parathas', priceDelta: 75 },
      { id: 'extra-butter', label: 'Extra White Butter Finish', priceDelta: 45 },
    ],
    folioCode: 'IND. 02',
  },
  {
    id: 'kashmiri-rogan-josh',
    restaurantId: 'dilli-darbar',
    title: 'Kashmiri Rogan Josh',
    subtitle: 'Slow-braised lamb shank in crimson saffron & ratan jot jus',
    category: 'Curries & Dal',
    price: 650,
    rating: 4.9,
    ratingCount: '620',
    isVeg: false,
    spiceLevel: 'Medium',
    prepMinutes: 24,
    origin: 'Srinagar & Old Delhi · Brass Laggan',
    description:
      'Bone-in lamb slow-braised in aromatic fennel, dry ginger, black cardamom, and saffron threads, served alongside golden basmati rice.',
    chefNote:
      'Packed in a double-insulated hammered brass-style thermal container to stay piping hot.',
    pairing: 'Kashmiri Kahwa with Toasted Almonds',
    allergens: ['Dairy'],
    dietary: ['Non-Veg', "Chef's Special", 'Gluten-Free'],
    image: SPLASH_IMAGES.roganJosh,
    engravingKind: 'wagyu',
    spreadVariant: 'plate-left-story-right',
    options: [
      { id: 'with-saffron-rice', label: 'With Saffron Basmati Rice', priceDelta: 0 },
      { id: 'with-khamiri-roti', label: 'With 2 Warm Khamiri Rotis', priceDelta: 60 },
    ],
    folioCode: 'IND. 03',
  },
  {
    id: 'lucknowi-galouti-kebab',
    restaurantId: 'angaar-seekh',
    title: 'Lucknowi Galouti & Ulte Tawe Paratha',
    subtitle: 'Melt-in-mouth smoked lamb patties over saffron flaky paratha',
    category: 'Tandoor & Kebabs',
    price: 560,
    rating: 4.9,
    ratingCount: '710',
    isVeg: false,
    spiceLevel: 'Medium',
    prepMinutes: 18,
    origin: 'Lucknow · Royal Awadhi Griddle',
    description:
      'Silky minced lamb infused with rosewater, clove smoke, and 32 toasted potli spices, seared in clarified butter atop crisp inverted-griddle paratha.',
    chefNote:
      'Finished with edible gold leaf, mint-coriander chutney, and vinegar-pickled shallots.',
    pairing: 'Jeera Masala Chaas',
    allergens: ['Dairy', 'Gluten'],
    dietary: ['Non-Veg', "Chef's Special"],
    image: SPLASH_IMAGES.galoutiKebab,
    engravingKind: 'wagyu',
    spreadVariant: 'fullbleed-left-pairing-right',
    options: [
      { id: 'four-galouti', label: '4 Kebabs + 2 Ulte Tawe Parathas', priceDelta: 0 },
      { id: 'six-galouti', label: '6 Kebabs + 3 Parathas (Sharing)', priceDelta: 240 },
    ],
    folioCode: 'IND. 04',
  },
  {
    id: 'angaar-kebab-tikka-platter',
    restaurantId: 'angaar-seekh',
    title: 'Seekh & Saffron Paneer Platter',
    subtitle: 'Binchotan-charred lamb seekh, malai paneer tikka & mint chutney',
    category: 'Tandoor & Kebabs',
    price: 590,
    rating: 4.8,
    ratingCount: '580',
    isVeg: false,
    spiceLevel: 'Spiced',
    prepMinutes: 18,
    origin: 'Bandra West · Live Charcoal Grill',
    description:
      'Spiced lamb seekh skewers paired alongside saffron-yogurt marinated paneer cubes blistered over glowing coals, served with emerald cilantro chutney.',
    chefNote:
      'Wrapped in foil-lined thermal slate trays with warm roomali roti folds.',
    pairing: 'Jeera Masala Soda with Black Salt',
    allergens: ['Dairy', 'Gluten'],
    dietary: ['Non-Veg', "Chef's Special"],
    image: SPLASH_IMAGES.tandoor,
    engravingKind: 'botanical',
    spreadVariant: 'monograph-left-specs-right',
    options: [
      { id: 'mixed-platter', label: 'Mixed Lamb Seekh & Paneer Platter', priceDelta: 0 },
      { id: 'all-veg-paneer', label: 'All-Veg Saffron Paneer & Malai Broccoli', priceDelta: -60 },
      { id: 'extra-roomali', label: 'Add 2 Hand-Tossed Roomali Rotis', priceDelta: 65 },
    ],
    folioCode: 'IND. 05',
  },
  {
    id: 'malabar-prawn-moilee',
    restaurantId: 'dakshin-coast',
    title: 'Malabar Prawn Moilee & Appam',
    subtitle: 'Velvety turmeric coconut milk curry, curry leaves & lacy appams',
    category: 'South Indian',
    price: 680,
    rating: 4.9,
    ratingCount: '510',
    isVeg: false,
    spiceLevel: 'Mild',
    prepMinutes: 20,
    origin: 'Kochi & Indiranagar · Earthen Chatti',
    description:
      'Wild coastal prawns gently poached in first-press coconut milk, ginger, green chillies, and crackling curry leaves, served with three lacy fermented rice appams.',
    chefNote:
      'Curry and appams arrive in separate breathable compartments so the edges remain crisp.',
    pairing: 'Fresh Tender Coconut Cooler',
    allergens: ['Shellfish'],
    dietary: ['Non-Veg', "Chef's Special", 'Gluten-Free'],
    image: SPLASH_IMAGES.coastalPrawn,
    engravingKind: 'lobster',
    spreadVariant: 'plate-left-story-right',
    options: [
      { id: 'with-3-appam', label: 'With 3 Lacy Coconut Appams', priceDelta: 0 },
      { id: 'with-parotta', label: 'With 2 Flaky Malabar Parottas', priceDelta: 45 },
    ],
    folioCode: 'IND. 06',
  },
  {
    id: 'mysore-ghee-masala-dosa',
    restaurantId: 'dakshin-coast',
    title: 'Ghee Roast Masala Dosa',
    subtitle: 'Crisp fermented lentil-rice crepe, spiced potato & two chutneys',
    category: 'South Indian',
    price: 320,
    rating: 4.9,
    ratingCount: '2.1k',
    isVeg: true,
    spiceLevel: 'Medium',
    prepMinutes: 14,
    origin: 'Mysuru & Bengaluru · Cast Iron Tawa',
    description:
      'Golden lace-crisp fermented rice dosa brushed with Bilona A2 ghee and red garlic-chilli podi, filled with turmeric-tempered potato masala and drumstick sambar.',
    chefNote:
      'Dispatched rolled in perforated parchment so the crust stays crisp until the final bite.',
    pairing: 'Madras Brass-Tumbler Filter Coffee',
    allergens: ['Dairy', 'Mustard Seed'],
    dietary: ['Veg', 'Gluten-Free', "Chef's Special"],
    image: SPLASH_IMAGES.dosa,
    engravingKind: 'botanical',
    spreadVariant: 'engraving-left-overlay-right',
    options: [
      { id: 'classic-ghee', label: 'Classic Mysore Ghee Roast', priceDelta: 0 },
      { id: 'double-podi', label: 'Extra Gunpowder Podi & Ghee', priceDelta: 45 },
      { id: 'filter-coffee-combo', label: 'With Hot Madras Filter Coffee', priceDelta: 95 },
    ],
    folioCode: 'IND. 07',
  },
  {
    id: 'gulab-jamun-saffron-rabri',
    restaurantId: 'saffron-mithai',
    title: 'Warm Gulab Jamun & Saffron Rabri',
    subtitle: 'Cardamom-syrup khoya dumplings in chilled pistachio malai rabri',
    category: 'Mithai & Chai',
    price: 310,
    rating: 5.0,
    ratingCount: '890',
    isVeg: true,
    spiceLevel: 'Mild',
    prepMinutes: 12,
    origin: 'Kolkata & Jaipur · Brass Kadhai',
    description:
      'Hand-rolled golden khoya jamuns infused with green cardamom, nestled in slow-thickened saffron rabri, toasted pistachios, and edible rose petals.',
    chefNote:
      'Warm syrup dumplings and chilled rabri pack separately to create hot-and-cold contrast at the table.',
    pairing: 'Spiced Irani Chai Flask',
    allergens: ['Dairy', 'Pistachio', 'Almond'],
    dietary: ['Veg', "Chef's Special"],
    image: SPLASH_IMAGES.gulabJamun,
    engravingKind: 'cocoa',
    spreadVariant: 'patisserie-spread',
    options: [
      { id: 'portion-three', label: 'Tasting Bowl (3 Pieces + Rabri)', priceDelta: 0 },
      { id: 'family-six', label: 'Celebration Box (6 Pieces + Rabri)', priceDelta: 260 },
      { id: 'chai-pairing', label: 'Add Hot Masala Chai Flask (250ml)', priceDelta: 110 },
    ],
    folioCode: 'IND. 08',
  },
  {
    id: 'dal-bukhara-24h',
    restaurantId: 'dilli-darbar',
    title: '24-Hour Charcoal Dal Bukhara',
    subtitle: 'Whole black urad lentils simmered overnight with cream & ginger',
    category: 'Curries & Dal',
    price: 440,
    rating: 4.8,
    ratingCount: '1.1k',
    isVeg: true,
    spiceLevel: 'Mild',
    prepMinutes: 15,
    origin: 'North-West Frontier · Slow Clay Cauldron',
    description:
      'Whole black gram lentils simmered continuously for twenty-four hours over dying embers with vine tomatoes, ginger juliennes, and velvety cream.',
    chefNote:
      'Rich, naturally smoky, and deeply comforting—ideal with crisp tandoori roti or jeera rice.',
    pairing: 'Steamed Aged Basmati Jeera Pulao',
    allergens: ['Dairy'],
    dietary: ['Veg', 'Gluten-Free'],
    image: SPLASH_IMAGES.dalBukhara,
    engravingKind: 'truffle',
    spreadVariant: 'plate-left-story-right',
    options: [
      { id: 'dal-solo', label: 'Solo Bowl (380g)', priceDelta: 0 },
      { id: 'dal-jeera-combo', label: 'With Jeera Basmati Rice & Naan', priceDelta: 140 },
    ],
    folioCode: 'IND. 09',
  },
  {
    id: 'subz-zafrani-biryani',
    restaurantId: 'nizams-table',
    title: 'Subz Zafrani Jackfruit Biryani',
    subtitle: 'Tender roasted kathal, paneer cubes, mint & kewra water steam',
    category: 'Biryanis',
    price: 490,
    rating: 4.7,
    ratingCount: '430',
    isVeg: true,
    spiceLevel: 'Medium',
    prepMinutes: 22,
    origin: 'Awadh & Hyderabad · Veg Handi Dum',
    description:
      'Young spiced jackfruit and charred cottage cheese slow-steamed with aged basmati, rosewater, saffron strands, and toasted cashews.',
    chefNote:
      'Served hot with cooling cucumber-pomegranate raita and smoky salan.',
    pairing: 'Rose & Cardamom Sharbat',
    allergens: ['Dairy', 'Cashew'],
    dietary: ['Veg', 'Gluten-Free'],
    image: SPLASH_IMAGES.biryani,
    engravingKind: 'botanical',
    spreadVariant: 'monograph-left-specs-right',
    options: [
      { id: 'veg-single', label: 'Single Clay Handi', priceDelta: 0 },
      { id: 'veg-double', label: 'Family Handi for Two', priceDelta: 340 },
    ],
    folioCode: 'IND. 10',
  },
  {
    id: 'awadhi-murgh-pulao',
    restaurantId: 'nizams-table',
    title: 'Awadhi Murgh Yakhni Pulao',
    subtitle: 'Delicate saffron chicken stock rice, caramelized onion & mace',
    category: 'Biryanis',
    price: 550,
    rating: 4.8,
    ratingCount: '390',
    isVeg: false,
    spiceLevel: 'Mild',
    prepMinutes: 22,
    origin: 'Lucknow · Royal Yakhni',
    description:
      'Long-grain basmati simmered in aromatic bone-broth yakhni infused with fennel, nutmeg, mace, and tender pulled chicken.',
    chefNote:
      'Lighter and more floral than spicy southern dum biryanis, paired with burani garlic yogurt.',
    pairing: 'Sweet Rose Lassi',
    allergens: ['Dairy'],
    dietary: ['Non-Veg', 'Gluten-Free'],
    image: SPLASH_IMAGES.biryani,
    engravingKind: 'truffle',
    spreadVariant: 'fullbleed-left-pairing-right',
    options: [
      { id: 'yakhni-single', label: 'Single Handi', priceDelta: 0 },
      { id: 'yakhni-two', label: 'Handi for Two', priceDelta: 380 },
    ],
    folioCode: 'IND. 11',
  },
  {
    id: 'tandoori-achari-mushroom-broccoli',
    restaurantId: 'angaar-seekh',
    title: 'Malai Broccoli & Achari Mushroom',
    subtitle: 'Cream-cheese roasted florets, pickled spiced button mushrooms',
    category: 'Tandoor & Kebabs',
    price: 430,
    rating: 4.7,
    ratingCount: '460',
    isVeg: true,
    spiceLevel: 'Medium',
    prepMinutes: 16,
    origin: 'Bandra West · Clay Tandoor',
    description:
      'Tender broccoli florets marinated in aged cheddar, cardamom, and cashew cream paired with tangy mustard-spiced tandoori mushrooms.',
    chefNote:
      'Blistered at 420°C and dusted with chaat masala and fresh lime.',
    pairing: 'Fresh Mint Nimbu Pani',
    allergens: ['Dairy', 'Cashew', 'Mustard'],
    dietary: ['Veg', 'Gluten-Free'],
    image: SPLASH_IMAGES.paneerTikka,
    engravingKind: 'botanical',
    spreadVariant: 'engraving-left-overlay-right',
    options: [
      { id: 'veg-tandoor-std', label: 'Full Tandoor Portion (8 pcs)', priceDelta: 0 },
      { id: 'with-mint-naan', label: 'With 2 Mint Tandoori Rotis', priceDelta: 90 },
    ],
    folioCode: 'IND. 12',
  },
  {
    id: 'chettinad-paneer-parotta',
    restaurantId: 'dakshin-coast',
    title: 'Chettinad Pepper Paneer & Parotta',
    subtitle: 'Roasted kalpasi stone-flower masala with flaky Malabar parotta',
    category: 'South Indian',
    price: 410,
    rating: 4.8,
    ratingCount: '520',
    isVeg: true,
    spiceLevel: 'Spiced',
    prepMinutes: 18,
    origin: 'Karaikudi & Bengaluru',
    description:
      'Soft malai paneer cubes tossed in freshly roasted Chettinad spice masala with black pepper, star anise, and curry leaves.',
    chefNote:
      'Served with two hand-flaked, layered Malabar parottas.',
    pairing: 'Buttermilk with Curry Leaf Tempering',
    allergens: ['Dairy', 'Gluten'],
    dietary: ['Veg'],
    image: SPLASH_IMAGES.paneerTikka,
    engravingKind: 'botanical',
    spreadVariant: 'monograph-left-specs-right',
    options: [
      { id: 'with-2-parotta', label: 'With 2 Flaky Parottas', priceDelta: 0 },
      { id: 'with-idiappam', label: 'With Steamed String Hoppers (GF)', priceDelta: 30 },
    ],
    folioCode: 'IND. 13',
  },
  {
    id: 'tellicherry-pepper-lobster',
    restaurantId: 'bombay-spice-co',
    title: 'Tellicherry Pepper & Saffron Crab',
    subtitle: 'Coastal masala glaze, curry leaf butter & lacy coconut appams',
    category: 'Curries & Dal',
    price: 780,
    rating: 4.9,
    ratingCount: '310',
    isVeg: false,
    spiceLevel: 'Spiced',
    prepMinutes: 24,
    origin: 'Malabar & Colaba Coast',
    description:
      'Sweet coastal shellfish tossed in freshly cracked Tellicherry black pepper, roasted shallots, curry leaves, and coconut milk reduction.',
    chefNote:
      'Paired with two warm fermented coconut-milk appams for soaking up the coastal spice oil.',
    pairing: 'Fresh Lime & Kokum Fizz',
    allergens: ['Shellfish', 'Dairy'],
    dietary: ['Non-Veg', "Chef's Special", 'Gluten-Free'],
    image: SPLASH_IMAGES.coastalPrawn,
    engravingKind: 'lobster',
    spreadVariant: 'fullbleed-left-pairing-right',
    options: [
      { id: 'with-appam', label: 'With 2 Lacy Appams', priceDelta: 0 },
      { id: 'malabar-parotta', label: 'With 2 Flaky Malabar Parottas', priceDelta: 50 },
    ],
    folioCode: 'IND. 14',
  },
  {
    id: 'bombay-truffle-pav-bhaji',
    restaurantId: 'bombay-spice-co',
    title: 'Heirloom Butter Pav Bhaji',
    subtitle: 'Slow-mashed spiced market vegetables, Amul butter & toasted ladi pav',
    category: 'Curries & Dal',
    price: 360,
    rating: 4.7,
    ratingCount: '740',
    isVeg: true,
    spiceLevel: 'Medium',
    prepMinutes: 15,
    origin: 'Colaba, Mumbai · Iron Tawa',
    description:
      'Silky iron-griddle bhaji simmered with Kashmiri red chilli, smoked roasted cumin, and cultured butter, paired with crisply griddled soft pavs.',
    chefNote:
      'Delivered with crisp diced red onion, fresh lime wedges, and extra butter pat.',
    pairing: 'Chilled Kesar Badam Milk',
    allergens: ['Dairy', 'Gluten'],
    dietary: ['Veg'],
    image: SPLASH_IMAGES.pavBhaji,
    engravingKind: 'botanical',
    spreadVariant: 'plate-left-story-right',
    options: [
      { id: 'classic-2-pav', label: 'With 2 Buttered Ladi Pavs', priceDelta: 0 },
      { id: 'cheese-pav', label: 'Aged Cheddar Gratin + 3 Pavs', priceDelta: 85 },
    ],
    folioCode: 'IND. 15',
  },
  {
    id: 'cardamom-cacao-mithai',
    restaurantId: 'saffron-mithai',
    title: 'Cacao Cardamom & Rabri Feuilleté',
    subtitle: 'Crisp caramelized layers, saffron malai cream & Irani chai glaze',
    category: 'Mithai & Chai',
    price: 340,
    rating: 4.9,
    ratingCount: '360',
    isVeg: true,
    spiceLevel: 'Mild',
    prepMinutes: 12,
    origin: 'Kolkata & Malabar Spices',
    description:
      'Crisp dark-cacao pastry sheets layered with slow-reduced Kashmiri saffron rabri, green cardamom mousse, and roasted pistachio praline.',
    chefNote:
      'Packed in a chilled rigid gift box; pair with a hot flask of masala chai for late evening delivery.',
    pairing: 'Hot Clove & Cardamom Irani Chai Flask',
    allergens: ['Dairy', 'Gluten', 'Pistachio'],
    dietary: ['Veg', "Chef's Special"],
    image: SPLASH_IMAGES.cacaoFeuillete,
    engravingKind: 'cocoa',
    spreadVariant: 'patisserie-spread',
    options: [
      { id: 'slice-single', label: 'Single Signature Slice', priceDelta: 0 },
      { id: 'chai-combo', label: 'With Hot Irani Masala Chai (250ml)', priceDelta: 110 },
      { id: 'box-two', label: 'Gift Box of Two', priceDelta: 290 },
    ],
    folioCode: 'IND. 16',
  },
];
