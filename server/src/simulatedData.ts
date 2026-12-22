import type {
  CartItemInput,
  SwiggyAddress,
  SwiggyFoodOrder,
  SwiggyMenuItemSummary,
  SwiggyRestaurant,
} from "./types.js";

export const SIMULATED_ADDRESSES: SwiggyAddress[] = [
  {
    id: "addr_sece_hostel_b",
    addressLine:
      "Hostel Block B, Room 304, Sri Eshwar College of Engineering (SECE), Kinathukadavu, Coimbatore 641202",
    phoneNumber: "+91 98765 43210",
    addressCategory: "Hostel",
    addressTag: "Hostel Block B · SECE Campus",
  },
  {
    id: "addr_sece_main_gate",
    addressLine:
      "Academic Block Gate 1, SECE Campus, Kondampatti, Kinathukadavu, Coimbatore 641202",
    phoneNumber: "+91 98765 43210",
    addressCategory: "Campus",
    addressTag: "Main Gate · SECE Campus",
  },
  {
    id: "addr_vadasithur_bus",
    addressLine:
      "Vadasithur Bus Stop (College Bus Route 14), Pollachi Main Rd, Coimbatore 641202",
    phoneNumber: "+91 98765 43210",
    addressCategory: "Other",
    addressTag: "Day-Scholar Bus Stop",
  },
];

export const SIMULATED_RESTAURANTS: SwiggyRestaurant[] = [
  {
    id: "rest_cbe_ss_hyderabad",
    name: "SS Hyderabad Biryani",
    cuisines: ["Biryani", "Mughlai", "North Indian", "Tandoor"],
    avgRating: 4.5,
    totalRatings: "10K+ ratings",
    costForTwo: "₹450 for two",
    areaName: "Kinathukadavu",
    distanceKm: 2.1,
    deliveryTimeMinutes: 24,
    deliveryTimeRange: "20-25 mins",
    veg: false,
    offer: "60% OFF up to ₹120",
    availabilityStatus: "OPEN",
  },
  {
    id: "rest_cbe_annapoorna",
    name: "Sree Annapoorna Gowrishankar",
    cuisines: ["South Indian", "Tiffin", "Filter Coffee", "Sweets"],
    avgRating: 4.7,
    totalRatings: "25K+ ratings",
    costForTwo: "₹250 for two",
    areaName: "Pollachi Main Rd",
    distanceKm: 3.4,
    deliveryTimeMinutes: 22,
    deliveryTimeRange: "20-25 mins",
    veg: true,
    offer: "FREE DELIVERY on Campus Pod",
    availabilityStatus: "OPEN",
  },
  {
    id: "rest_cbe_kovai_wok",
    name: "Kovai Wok & Fried Rice Co.",
    cuisines: ["Chinese", "Asian", "Fast Food", "Noodles"],
    avgRating: 4.3,
    totalRatings: "4.2K+ ratings",
    costForTwo: "₹320 for two",
    areaName: "SECE Gate Road",
    distanceKm: 1.2,
    deliveryTimeMinutes: 18,
    deliveryTimeRange: "15-20 mins",
    veg: false,
    offer: "₹75 OFF above ₹249",
    availabilityStatus: "OPEN",
  },
  {
    id: "rest_cbe_night_owl",
    name: "Night Owl Shawarma & Rolls",
    cuisines: ["Rolls", "Shawarma", "Momos", "Beverages"],
    avgRating: 4.4,
    totalRatings: "3.1K+ ratings",
    costForTwo: "₹280 for two",
    areaName: "Kondampatti",
    distanceKm: 1.6,
    deliveryTimeMinutes: 21,
    deliveryTimeRange: "20-25 mins",
    veg: false,
    offer: "Late Night Pod · 20% OFF",
    availabilityStatus: "OPEN",
  },
  {
    id: "rest_cbe_a2b",
    name: "A2B - Adyar Ananda Bhavan",
    cuisines: ["South Indian", "North Indian", "Bakery", "Snacks"],
    avgRating: 4.5,
    totalRatings: "15K+ ratings",
    costForTwo: "₹350 for two",
    areaName: "Eachanari",
    distanceKm: 5.8,
    deliveryTimeMinutes: 34,
    deliveryTimeRange: "30-35 mins",
    veg: true,
    offer: "ITEMS AT ₹99",
    availabilityStatus: "OPEN",
  },
];

export const SIMULATED_MENU_ITEMS: SwiggyMenuItemSummary[] = [
  {
    menu_item_id: "item_101",
    name: "Chicken Fried Rice (Wok Tossed)",
    description:
      "Fragrant basmati rice wok-tossed over high flame with tender shredded chicken, crunchy spring onions, and roasted garlic soy glaze. Packed in a foil-lined spill-proof box with chopsticks and schezwan dip so you can eat straight at your desk.",
    price: 189,
    isVeg: false,
    inStock: 1,
    restaurant_id: "rest_cbe_kovai_wok",
    restaurant_name: "Kovai Wok & Fried Rice Co.",
    rating: "4.6",
    totalRatings: "1.4K",
    isBestseller: true,
    hasVariants: false,
    hasAddons: true,
    addons: [
      {
        groupId: "grp_wok_extras",
        groupName: "Add-ons",
        minAddons: 0,
        maxAddons: 2,
        choices: [
          { id: "add_chili_chicken_2pc", name: "Chilli Chicken (2 pcs)", price: 59 },
          { id: "add_schezwan_dip", name: "Extra Schezwan Sauce", price: 20 },
        ],
      },
    ],
  },
  {
    menu_item_id: "item_102",
    name: "Hyderabadi Chicken Dum Biryani",
    description:
      "Slow-cooked saffron basmati rice layered with marinated bone-in chicken, caramelized birista onions, and fresh mint. Sealed in a heat-retaining dum container with raita and salan on the side.",
    price: 259,
    isVeg: false,
    inStock: 1,
    restaurant_id: "rest_cbe_ss_hyderabad",
    restaurant_name: "SS Hyderabad Biryani",
    rating: "4.7",
    totalRatings: "3.8K",
    isBestseller: true,
    hasVariants: false,
    hasAddons: true,
    addons: [
      {
        groupId: "grp_biryani_sides",
        groupName: "Sides",
        minAddons: 0,
        maxAddons: 2,
        choices: [
          { id: "add_boiled_egg", name: "Extra Boiled Egg", price: 20 },
          { id: "add_bread_halwa", name: "Bread Halwa (100g)", price: 65 },
        ],
      },
    ],
  },
  {
    menu_item_id: "item_103",
    name: "Ghee Roast Masala Dosa + Filter Coffee",
    description:
      "Crisp golden crepe roasted in pure cow ghee and stuffed with spiced Coimbatore potato masala, paired with coconut chutney and sambar. Includes a spill-proof flask of freshly brewed Kumbakonam degree filter coffee.",
    price: 135,
    isVeg: true,
    inStock: 1,
    restaurant_id: "rest_cbe_annapoorna",
    restaurant_name: "Sree Annapoorna Gowrishankar",
    rating: "4.8",
    totalRatings: "5.2K",
    isBestseller: true,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_104",
    name: "Mini Tiffin Pod (Idli, Vada, Pongal, Kesari)",
    price: 149,
    isVeg: true,
    inStock: 1,
    restaurant_id: "rest_cbe_annapoorna",
    restaurant_name: "Sree Annapoorna Gowrishankar",
    rating: "4.7",
    totalRatings: "2.9K",
    isBestseller: true,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_105",
    name: "Peri-Peri Chicken Shawarma Roll",
    description:
      "Char-grilled rotisserie chicken strips tossed in smoky peri-peri spice and creamy garlic toum, wrapped tightly in warm kuboos bread. Individually foil-wrapped for one-handed eating during late-night study sessions.",
    price: 145,
    isVeg: false,
    inStock: 1,
    restaurant_id: "rest_cbe_night_owl",
    restaurant_name: "Night Owl Shawarma & Rolls",
    rating: "4.5",
    totalRatings: "980",
    isBestseller: true,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_106",
    name: "Paneer Schezwan Fried Rice",
    description:
      "Soft malai paneer cubes tossed with bell peppers, sweet corn, and fiery house-made schezwan chili paste over steamed rice. Comes in a sturdy microwave-free box that stays piping hot for 25 minutes.",
    price: 175,
    isVeg: true,
    inStock: 1,
    restaurant_id: "rest_cbe_kovai_wok",
    restaurant_name: "Kovai Wok & Fried Rice Co.",
    rating: "4.4",
    totalRatings: "620",
    isBestseller: false,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_107",
    name: "Cold Brew + Cheese Garlic Bun (Exam Fuel)",
    price: 160,
    isVeg: true,
    inStock: 1,
    restaurant_id: "rest_cbe_night_owl",
    restaurant_name: "Night Owl Shawarma & Rolls",
    rating: "4.6",
    totalRatings: "410",
    isBestseller: true,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_108",
    name: "Egg Kothu Parotta",
    price: 140,
    isVeg: false,
    inStock: 1,
    restaurant_id: "rest_cbe_ss_hyderabad",
    restaurant_name: "SS Hyderabad Biryani",
    rating: "4.5",
    totalRatings: "1.1K",
    isBestseller: false,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_109",
    name: "Paneer Butter Masala Gravy Bowl",
    description:
      "Rich tomato-cashew makhani gravy simmered with soft paneer cubes, fenugreek leaves, and fresh cream. Note: generous liquid gravy is best poured onto a plate with rotis or steamed rice.",
    price: 185,
    isVeg: true,
    inStock: 1,
    restaurant_id: "rest_cbe_kovai_wok",
    restaurant_name: "Kovai Wok & Fried Rice Co.",
    rating: "4.2",
    totalRatings: "340",
    isBestseller: false,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_110",
    name: "Chettinad Chicken Curry",
    price: 195,
    isVeg: false,
    inStock: 1,
    restaurant_id: "rest_cbe_ss_hyderabad",
    restaurant_name: "SS Hyderabad Biryani",
    rating: "4.3",
    totalRatings: "520",
    isBestseller: false,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_111",
    name: "Sambar Vada Bowl (Hot Gravy)",
    price: 95,
    isVeg: true,
    inStock: 1,
    restaurant_id: "rest_cbe_annapoorna",
    restaurant_name: "Sree Annapoorna Gowrishankar",
    rating: "4.6",
    totalRatings: "1.8K",
    isBestseller: false,
    hasVariants: false,
    hasAddons: false,
  },
  {
    menu_item_id: "item_112",
    name: "Crispy Chicken Momo Box (6 pcs)",
    description:
      "Six golden-fried Himalayan chicken momos seasoned with crushed black pepper and toasted sesame, served with spicy red garlic chutney. Zero-mess dry box packaging built for hostel desks.",
    price: 130,
    isVeg: false,
    inStock: 1,
    restaurant_id: "rest_cbe_night_owl",
    restaurant_name: "Night Owl Shawarma & Rolls",
    rating: "4.5",
    totalRatings: "740",
    isBestseller: true,
    hasVariants: false,
    hasAddons: false,
  },
];

export const SIMULATED_ORDERS: SwiggyFoodOrder[] = [
  {
    orderId: "ORD_19482011",
    restaurantId: "rest_cbe_kovai_wok",
    restaurantName: "Kovai Wok & Fried Rice Co.",
    restaurantAreaName: "SECE Gate Road",
    orderTotal: "₹214",
    orderStatus: "Delivered",
    orderDeliveryStatus: "DELIVERED",
    orderType: "FOOD",
    orderedItems: "1x Chicken Fried Rice (Wok Tossed)",
    orderedTime: "2 days ago · 1:18 PM",
    isActiveOrder: false,
    actions: [{ type: "REORDER", priority: 1, title: "Reorder", isEnabled: true }],
  },
  {
    orderId: "ORD_19450392",
    restaurantId: "rest_cbe_annapoorna",
    restaurantName: "Sree Annapoorna Gowrishankar",
    restaurantAreaName: "Pollachi Main Rd",
    orderTotal: "₹155",
    orderStatus: "Delivered",
    orderDeliveryStatus: "DELIVERED",
    orderType: "FOOD",
    orderedItems: "1x Ghee Roast Masala Dosa + Filter Coffee",
    orderedTime: "5 days ago · 8:42 AM",
    isActiveOrder: false,
    actions: [{ type: "REORDER", priority: 1, title: "Reorder", isEnabled: true }],
  },
  {
    orderId: "ORD_19412874",
    restaurantId: "rest_cbe_ss_hyderabad",
    restaurantName: "SS Hyderabad Biryani",
    restaurantAreaName: "Kinathukadavu",
    orderTotal: "₹289",
    orderStatus: "Delivered",
    orderDeliveryStatus: "DELIVERED",
    orderType: "FOOD",
    orderedItems: "1x Hyderabadi Chicken Dum Biryani",
    orderedTime: "Last week · 10:22 PM",
    isActiveOrder: false,
    actions: [{ type: "REORDER", priority: 1, title: "Reorder", isEnabled: true }],
  },
];

// Stateful simulated cart
interface SimulatedCartState {
  restaurantId: string | null;
  restaurantName: string | null;
  addressId: string;
  items: Array<{
    menu_item_id: string;
    name: string;
    quantity: number;
    is_veg: boolean;
    unitPrice: number;
    subtotal: number;
    total: number;
    final_price: number;
    in_stock: boolean;
  }>;
}

const simCart: SimulatedCartState = {
  restaurantId: null,
  restaurantName: null,
  addressId: "addr_sece_hostel_b",
  items: [],
};

export function updateSimulatedCart(params: {
  restaurantId: string;
  restaurantName?: string;
  addressId?: string;
  cartItems: CartItemInput[];
}) {
  if (params.addressId) simCart.addressId = params.addressId;
  const rest = SIMULATED_RESTAURANTS.find((r) => r.id === params.restaurantId);
  simCart.restaurantId = params.restaurantId;
  simCart.restaurantName =
    params.restaurantName || rest?.name || "Campus Partner Kitchen";

  simCart.items = params.cartItems
    .filter((ci) => ci.quantity > 0)
    .map((ci) => {
      const catalog = SIMULATED_MENU_ITEMS.find(
        (m) => m.menu_item_id === ci.menu_item_id
      );
      const unitPrice = ci.price ?? catalog?.price ?? 150;
      const subtotal = unitPrice * ci.quantity;
      return {
        menu_item_id: ci.menu_item_id,
        name: ci.name ?? catalog?.name ?? `Dish ${ci.menu_item_id}`,
        quantity: ci.quantity,
        is_veg: ci.is_veg ?? catalog?.isVeg ?? true,
        unitPrice,
        subtotal,
        total: subtotal,
        final_price: subtotal,
        in_stock: true,
      };
    });

  return getSimulatedCart(simCart.addressId, simCart.restaurantName || undefined);
}

export function getSimulatedCart(addressId: string, restaurantName?: string) {
  const itemTotal = simCart.items.reduce((sum, i) => sum + i.subtotal, 0);
  const deliveryCharge = simCart.items.length > 0 ? 0 : 0; // Campus Pod free delivery!
  const deliveryStrikeoff = simCart.items.length > 0 ? 35 : 0;
  const taxes = Math.round(itemTotal * 0.05);
  const toPay = itemTotal + deliveryCharge + taxes;

  return {
    data: {
      cart_id: "sim_cart_campusos_01",
      result: "success",
      restaurant: simCart.restaurantId
        ? {
            id: simCart.restaurantId,
            name: restaurantName || simCart.restaurantName || "Campus Kitchen",
            area: "SECE Campus Pod",
            deliverySubtitle: "20-25 mins · Hostel Pod Drop",
          }
        : null,
      items: simCart.items,
      item_count: simCart.items.reduce((s, i) => s + i.quantity, 0),
      pricing: {
        item_total: itemTotal,
        delivery_charge: deliveryCharge,
        delivery_charge_strikeoff: deliveryStrikeoff,
        taxes_and_charges: taxes,
        to_pay: toPay,
      },
      offers: {
        coupon_applied: itemTotal >= 199 ? "CAMPUSPOD" : null,
        coupon_discount: itemTotal >= 199 ? 40 : 0,
        free_delivery_applied: simCart.items.length > 0,
      },
    },
    addressId: addressId || simCart.addressId,
    availablePaymentMethods: ["UPI", "Swiggy Money"],
  };
}
