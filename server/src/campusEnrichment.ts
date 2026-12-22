import { emitMcpLog } from "./eventBus.js";
import {
  SIMULATED_MENU_ITEMS,
  SIMULATED_ORDERS,
  SIMULATED_RESTAURANTS,
} from "./simulatedData.js";
import type { SwiggyFoodOrder, SwiggyRestaurant } from "./types.js";

export type DormReadyTag =
  | "NO_PLATE"
  | "SPILL_SAFE"
  | "NO_MICROWAVE"
  | "CAMPUS_SPECIALITY"
  | "GRAVY_CAUTION";

export type DishSentiment = "loved" | "meh";

export interface TasteMemoryItem {
  dishId: string;
  dishName: string;
  restaurantId: string;
  restaurantName: string;
  price: number;
  isVeg: boolean;
  reorderCount: number;
  campusReorderScore: number;
  sentiment: DishSentiment | null;
  imageUrl: string;
  dormReadyTags: DormReadyTag[];
}

export interface CampusSpecialityMeta {
  dishId: string;
  dishName: string;
  reorderScore: number;
}

export interface ActivePodPreview {
  slotLabel: string;
  joinedCount: number;
  capacity: number;
  estFee: number;
  label: string;
}

export interface EnrichedRestaurant extends SwiggyRestaurant {
  imageUrl: string;
  campusSpeciality: CampusSpecialityMeta;
  activePodPreview: ActivePodPreview;
  dormReadyCount: number;
  hasUnder150: boolean;
}

export interface ParsedMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  isBestseller: boolean;
  rating: string;
  imageUrl: string;
  restaurantId: string;
  restaurantName: string;
  dormReadyTags: DormReadyTag[];
  needsPlate: boolean;
  isDormReady: boolean;
  categoryTitle?: string;
}

export interface MostBoughtItem extends ParsedMenuItem {
  mostBoughtRank: number;
  weeklyCampusOrders: number;
  mostBoughtLabel: string;
}

export interface CampusReview {
  id: string;
  restaurantId: string;
  studentName: string;
  campusTag: string;
  dishId: string;
  dishName: string;
  sentiment: DishSentiment;
  rating: number;
  comment: string;
  tags: string[];
  verifiedOrder: true;
  createdAt: string;
}

export interface WhatsGoodSummary {
  topPraisedDishes: string[];
  skipWarning: string | null;
  packagingVerdict: string;
  headline: string;
}

// Curated food thumbnails (Unsplash with reliable query params + UI SVG fallback)
const DISH_IMAGES: Record<string, string> = {
  fried_rice:
    "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80",
  biryani:
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80",
  dosa:
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=80",
  tiffin:
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=400&q=80",
  shawarma:
    "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=400&q=80",
  coffee:
    "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=400&q=80",
  parotta:
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80",
  default:
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80",
};

export function pickFoodImage(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("fried rice") || n.includes("wok") || n.includes("noodle"))
    return DISH_IMAGES.fried_rice;
  if (n.includes("biryani") || n.includes("dum")) return DISH_IMAGES.biryani;
  if (n.includes("dosa") || n.includes("roast")) return DISH_IMAGES.dosa;
  if (n.includes("tiffin") || n.includes("idli") || n.includes("pongal"))
    return DISH_IMAGES.tiffin;
  if (n.includes("shawarma") || n.includes("roll") || n.includes("wrap"))
    return DISH_IMAGES.shawarma;
  if (n.includes("coffee") || n.includes("brew") || n.includes("bun"))
    return DISH_IMAGES.coffee;
  if (n.includes("parotta") || n.includes("kothu")) return DISH_IMAGES.parotta;
  return DISH_IMAGES.default;
}

// In-memory Taste Memory & Campus Reorder Scores
const tasteMemoryStore = new Map<string, TasteMemoryItem>();
const campusScores = new Map<string, number>([
  ["item_101", 94],
  ["item_102", 91],
  ["item_103", 96],
  ["item_104", 89],
  ["item_105", 93],
  ["item_106", 86],
  ["item_107", 92],
  ["item_108", 88],
]);

// Restaurant speciality mapping
const RESTAURANT_SPECIALITIES: Record<string, CampusSpecialityMeta> = {
  rest_cbe_kovai_wok: {
    dishId: "item_101",
    dishName: "Chicken Fried Rice",
    reorderScore: 94,
  },
  rest_cbe_ss_hyderabad: {
    dishId: "item_102",
    dishName: "Chicken Dum Biryani",
    reorderScore: 91,
  },
  rest_cbe_annapoorna: {
    dishId: "item_103",
    dishName: "Ghee Roast + Filter Coffee",
    reorderScore: 96,
  },
  rest_cbe_night_owl: {
    dishId: "item_105",
    dishName: "Peri-Peri Shawarma Roll",
    reorderScore: 93,
  },
  rest_cbe_a2b: {
    dishId: "item_104",
    dishName: "Mini Tiffin Pod",
    reorderScore: 89,
  },
};

/**
 * Deterministic Dorm-Ready MCP Menu Parser.
 * Inspects name, category, and description to attach hostel practicality badges.
 */
export function parseDormReadyTags(params: {
  id: string;
  name: string;
  category?: string;
  description?: string;
  isTopSpeciality?: boolean;
}): {
  tags: DormReadyTag[];
  needsPlate: boolean;
  isDormReady: boolean;
} {
  const text = `${params.name} ${params.category ?? ""} ${
    params.description ?? ""
  }`.toLowerCase();

  const tags = new Set<DormReadyTag>();

  const isGravy =
    /\b(curry|gravy|dal|soup|rasam|sambar|kulambu|masala gravy|butter chicken|kadai)\b/.test(
      text
    );

  const isNoPlate =
    /\b(bowl|wrap|roll|shawarma|burger|sandwich|box|fried rice|biryani|parotta|dosa|tiffin|bun|momo|puff|noodle)\b/.test(
      text
    );

  const isSpillSafe =
    !isGravy &&
    /\b(wrap|roll|shawarma|fried rice|dry|parotta|bun|sandwich|burger|dosa|tiffin|biryani|crispy|momo|puff)\b/.test(
      text
    );

  const isNoMicrowave =
    /\b(wrap|roll|shawarma|shake|brew|coffee|bakery|bun|crispy|snack|sandwich|dosa|fried rice|biryani|tiffin)\b/.test(
      text
    );

  if (isNoPlate) tags.add("NO_PLATE");
  if (isSpillSafe) tags.add("SPILL_SAFE");
  if (isGravy) tags.add("GRAVY_CAUTION");
  if (isNoMicrowave) tags.add("NO_MICROWAVE");
  if (params.isTopSpeciality) tags.add("CAMPUS_SPECIALITY");

  const tagList = Array.from(tags);
  const needsPlate = !tags.has("NO_PLATE") || tags.has("GRAVY_CAUTION");
  const isDormReady =
    !tags.has("GRAVY_CAUTION") &&
    (tags.has("NO_PLATE") ||
      tags.has("SPILL_SAFE") ||
      tags.has("NO_MICROWAVE"));

  return { tags: tagList, needsPlate, isDormReady };
}

export function buildTasteMemoryFromOrders(
  orders: SwiggyFoodOrder[]
): {
  items: TasteMemoryItem[];
  preferredBudget: { min: number; max: number; label: string };
} {
  if (tasteMemoryStore.size === 0) {
    // Seed from orders + campus favorites
    const seedList: Array<{
      dishId: string;
      dishName: string;
      restaurantId: string;
      restaurantName: string;
      price: number;
      isVeg: boolean;
      reorderCount: number;
      sentiment: DishSentiment | null;
    }> = [
      {
        dishId: "item_101",
        dishName: "Chicken Fried Rice (Wok Tossed)",
        restaurantId: "rest_cbe_kovai_wok",
        restaurantName: "Kovai Wok & Fried Rice Co.",
        price: 130,
        isVeg: false,
        reorderCount: 4,
        sentiment: "loved",
      },
      {
        dishId: "item_105",
        dishName: "Peri-Peri Chicken Shawarma Roll",
        restaurantId: "rest_cbe_night_owl",
        restaurantName: "Night Owl Shawarma & Rolls",
        price: 145,
        isVeg: false,
        reorderCount: 3,
        sentiment: "loved",
      },
      {
        dishId: "item_103",
        dishName: "Ghee Roast Masala Dosa + Filter Coffee",
        restaurantId: "rest_cbe_annapoorna",
        restaurantName: "Sree Annapoorna Gowrishankar",
        price: 135,
        isVeg: true,
        reorderCount: 3,
        sentiment: "loved",
      },
      {
        dishId: "item_102",
        dishName: "Hyderabadi Chicken Dum Biryani",
        restaurantId: "rest_cbe_ss_hyderabad",
        restaurantName: "SS Hyderabad Biryani",
        price: 149,
        isVeg: false,
        reorderCount: 2,
        sentiment: null,
      },
    ];

    // Also incorporate any live orders returned by get_food_orders
    for (const ord of orders.slice(0, 4)) {
      const cleanName = ord.orderedItems.replace(/^\d+x\s+/i, "").trim();
      const existing = seedList.find(
        (s) =>
          s.dishName.toLowerCase() === cleanName.toLowerCase() ||
          s.restaurantId === ord.restaurantId
      );
      if (!existing && cleanName) {
        const numericTotal =
          Number(ord.orderTotal.replace(/[^\d]/g, "")) || 140;
        seedList.unshift({
          dishId: `ord_${ord.orderId}`,
          dishName: cleanName,
          restaurantId: ord.restaurantId,
          restaurantName: ord.restaurantName,
          price: Math.min(numericTotal, 189),
          isVeg: !cleanName.toLowerCase().includes("chicken") &&
            !cleanName.toLowerCase().includes("egg"),
          reorderCount: 2,
          sentiment: "loved",
        });
      }
    }

    for (const s of seedList.slice(0, 5)) {
      const parsed = parseDormReadyTags({
        id: s.dishId,
        name: s.dishName,
        isTopSpeciality: true,
      });
      tasteMemoryStore.set(s.dishId, {
        ...s,
        campusReorderScore: campusScores.get(s.dishId) ?? 90,
        imageUrl: pickFoodImage(s.dishName),
        dormReadyTags: parsed.tags,
      });
    }
  }

  return {
    items: Array.from(tasteMemoryStore.values()),
    preferredBudget: { min: 100, max: 150, label: "₹100–₹150" },
  };
}

export function rateDishInTasteMemory(params: {
  dishId: string;
  restaurantId: string;
  dishName: string;
  sentiment: DishSentiment;
}): {
  updatedItem: TasteMemoryItem;
  newCampusReorderScore: number;
} {
  const currentScore = campusScores.get(params.dishId) ?? 90;
  const delta = params.sentiment === "loved" ? 2 : -3;
  const newScore = Math.max(55, Math.min(99, currentScore + delta));
  campusScores.set(params.dishId, newScore);

  // Update restaurant speciality score if matching
  const spec = RESTAURANT_SPECIALITIES[params.restaurantId];
  if (spec && spec.dishId === params.dishId) {
    spec.reorderScore = newScore;
  }

  const existing = tasteMemoryStore.get(params.dishId);
  const parsed = parseDormReadyTags({
    id: params.dishId,
    name: params.dishName,
    isTopSpeciality: true,
  });

  const updatedItem: TasteMemoryItem = existing
    ? {
        ...existing,
        sentiment: params.sentiment,
        campusReorderScore: newScore,
        reorderCount:
          params.sentiment === "loved"
            ? existing.reorderCount + 1
            : existing.reorderCount,
      }
    : {
        dishId: params.dishId,
        dishName: params.dishName,
        restaurantId: params.restaurantId,
        restaurantName:
          SIMULATED_RESTAURANTS.find((r) => r.id === params.restaurantId)
            ?.name ?? "Campus Partner Kitchen",
        price: 135,
        isVeg: !params.dishName.toLowerCase().includes("chicken"),
        reorderCount: 1,
        campusReorderScore: newScore,
        sentiment: params.sentiment,
        imageUrl: pickFoodImage(params.dishName),
        dormReadyTags: parsed.tags,
      };

  tasteMemoryStore.set(params.dishId, updatedItem);

  emitMcpLog({
    toolName: "campus_taste_memory_update",
    server: "campusos-layer",
    layer: "CAMPUSOS_LAYER",
    mode: "LIVE_MCP",
    durationMs: 14,
    requestArgs: params,
    responseSummary: `Taste Memory updated: "${params.dishName}" marked ${params.sentiment.toUpperCase()} · Campus reorder score → ${newScore}%`,
    responsePayload: {
      dishId: params.dishId,
      sentiment: params.sentiment,
      campusReorderScore: newScore,
      preferredBudget: "₹100–₹150",
    },
    status: "success",
  });

  return { updatedItem, newCampusReorderScore: newScore };
}

export function getActivePodForContext(contextId?: string): ActivePodPreview {
  if (contextId === "exam_crunch") {
    return {
      slotLabel: "10:25 PM Pod",
      joinedCount: 4,
      capacity: 5,
      estFee: 12,
      label: "10:25 PM Pod · 4/5 joined · Est. ₹12 fee",
    };
  }
  if (contextId === "day_scholar_bus") {
    return {
      slotLabel: "8:30 AM Pod",
      joinedCount: 3,
      capacity: 4,
      estFee: 15,
      label: "8:30 AM Bus Pod · 3/4 joined · Est. ₹15 fee",
    };
  }
  return {
    slotLabel: "1:10 PM Pod",
    joinedCount: 3,
    capacity: 4,
    estFee: 15,
    label: "1:10 PM Pod · 3/4 joined · Est. ₹15 fee",
  };
}

export function enrichRestaurants(
  rawRestaurants: SwiggyRestaurant[],
  contextId?: string
): EnrichedRestaurant[] {
  const podBase = getActivePodForContext(contextId);

  return rawRestaurants.map((rest, idx) => {
    const id = rest.id || `rest_${idx}`;
    const spec = RESTAURANT_SPECIALITIES[id] ?? {
      dishId: `dish_${id}`,
      dishName: rest.cuisines?.[0] ? `${rest.cuisines[0]} Special Box` : "Campus Combo Box",
      reorderScore: 88 + (idx % 7),
    };
    const score = campusScores.get(spec.dishId) ?? spec.reorderScore;

    const matchingItems = SIMULATED_MENU_ITEMS.filter(
      (m) => m.restaurant_id === id
    );
    const dormReadyCount =
      matchingItems.length > 0
        ? matchingItems.filter(
            (m) =>
              parseDormReadyTags({
                id: m.menu_item_id || m.name,
                name: m.name,
              }).isDormReady
          ).length
        : 6 + (idx % 4);

    const hasUnder150 =
      matchingItems.some((m) => (m.price ?? 150) <= 150) || idx % 2 === 0;

    return {
      ...rest,
      id,
      imageUrl: rest.imageUrl || pickFoodImage(spec.dishName),
      campusSpeciality: {
        ...spec,
        reorderScore: score,
      },
      activePodPreview: {
        ...podBase,
        joinedCount: Math.min(podBase.capacity, podBase.joinedCount + (idx % 2)),
      },
      dormReadyCount,
      hasUnder150,
    };
  });
}

export function getDefaultSimulatedOrders(): SwiggyFoodOrder[] {
  return SIMULATED_ORDERS;
}

// --- Pillar 2 Enhancement: Most Bought & Verified Campus Reviews ---

const campusReviewsStore = new Map<string, CampusReview[]>();

const STUDENT_PROFILES = [
  { studentName: "Arjun", campusTag: "Hostel Block B" },
  { studentName: "Divya", campusTag: "Hostel Block A" },
  { studentName: "Karthik", campusTag: "CSE 3rd Yr · Day Scholar" },
  { studentName: "Sneha", campusTag: "ECE 2nd Yr · Hostel" },
  { studentName: "Pranav", campusTag: "Hostel Block C" },
];

function ensureSeededReviews(
  restaurantId: string,
  menuItems: ParsedMenuItem[]
): CampusReview[] {
  const existing = campusReviewsStore.get(restaurantId);
  if (existing && existing.length > 0) return existing;

  const primary = menuItems[0];
  const secondary = menuItems[1] ?? primary;
  const gravyItem = menuItems.find((m) =>
    m.dormReadyTags.includes("GRAVY_CAUTION")
  );

  const seeded: CampusReview[] = [
    {
      id: `rev_${restaurantId}_1`,
      restaurantId,
      studentName: STUDENT_PROFILES[0].studentName,
      campusTag: STUDENT_PROFILES[0].campusTag,
      dishId: primary?.id || "item_101",
      dishName: primary?.name || "Signature Campus Box",
      sentiment: "loved",
      rating: 5.0,
      comment:
        "Stays hot & crispy even after a 15-min hostel gate drop. Portion easily fills one broke night.",
      tags: ["Spill-Safe", "Filling", "No Plate"],
      verifiedOrder: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    },
    {
      id: `rev_${restaurantId}_2`,
      restaurantId,
      studentName: STUDENT_PROFILES[1].studentName,
      campusTag: STUDENT_PROFILES[1].campusTag,
      dishId: secondary?.id || primary?.id || "item_102",
      dishName: secondary?.name || primary?.name || "Campus Special",
      sentiment: "loved",
      rating: 4.8,
      comment:
        "Foil-sealed box didn't leak a single drop in the backpack. Zero mess at the study desk.",
      tags: ["No Plate", "Dorm-Ready"],
      verifiedOrder: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    },
    {
      id: `rev_${restaurantId}_3`,
      restaurantId,
      studentName: STUDENT_PROFILES[2].studentName,
      campusTag: STUDENT_PROFILES[2].campusTag,
      dishId: primary?.id || "item_101",
      dishName: primary?.name || "Signature Campus Box",
      sentiment: "loved",
      rating: 4.9,
      comment:
        "Best value under ₹150 near SECE. Ordered during the 1 PM lunch pod with ₹15 delivery.",
      tags: ["Under ₹150", "Pod Favorite"],
      verifiedOrder: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
    },
    {
      id: `rev_${restaurantId}_4`,
      restaurantId,
      studentName: STUDENT_PROFILES[3].studentName,
      campusTag: STUDENT_PROFILES[3].campusTag,
      dishId: gravyItem?.id || secondary?.id || "item_109",
      dishName: gravyItem?.name || secondary?.name || "Gravy Bowl",
      sentiment: gravyItem ? "meh" : "loved",
      rating: gravyItem ? 3.5 : 4.7,
      comment: gravyItem
        ? "Tasty gravy, but definitely needs a hostel plate and spoon. Skip if eating straight from box."
        : "Super quick prep during exam crunch week. Still warm when it reached Block B.",
      tags: gravyItem ? ["Needs Plate", "Gravy Caution"] : ["Fast Prep", "Hot"],
      verifiedOrder: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 44).toISOString(),
    },
  ];

  campusReviewsStore.set(restaurantId, seeded);
  return seeded;
}

export function computeWhatsGoodSummary(
  reviews: CampusReview[],
  menuItems: ParsedMenuItem[]
): WhatsGoodSummary {
  const lovedDishes = new Map<string, number>();
  for (const r of reviews) {
    if (r.sentiment === "loved") {
      lovedDishes.set(r.dishName, (lovedDishes.get(r.dishName) ?? 0) + 1);
    }
  }

  const topPraisedDishes = Array.from(lovedDishes.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name.split(" (")[0]);

  const gravyItem = menuItems.find((m) =>
    m.dormReadyTags.includes("GRAVY_CAUTION")
  );
  const skipWarning = gravyItem
    ? `Skip ${gravyItem.name.split(" (")[0]} if you have no plate`
    : null;

  const lovedPct =
    reviews.length > 0
      ? Math.round(
          (reviews.filter((r) => r.sentiment === "loved").length /
            reviews.length) *
            100
        )
      : 92;

  const leadDish = topPraisedDishes[0] || "Top Picks";
  const secondDish = topPraisedDishes[1];
  const packagingVerdict = "Foil-packed, no plate needed";

  const headline = secondDish
    ? `Students swear by ${leadDish} & ${secondDish} · ${packagingVerdict}`
    : `${lovedPct}% say ${leadDish} stays hot & fresh · ${packagingVerdict}`;

  return {
    topPraisedDishes,
    skipWarning,
    packagingVerdict,
    headline,
  };
}

export function buildMostBoughtForMenu(
  parsedItems: ParsedMenuItem[]
): MostBoughtItem[] {
  const sorted = [...parsedItems].sort((a, b) => {
    const aScore =
      (a.dormReadyTags.includes("CAMPUS_SPECIALITY") ? 100 : 0) +
      (a.isBestseller ? 40 : 0) +
      parseFloat(a.rating || "4.0") * 10;
    const bScore =
      (b.dormReadyTags.includes("CAMPUS_SPECIALITY") ? 100 : 0) +
      (b.isBestseller ? 40 : 0) +
      parseFloat(b.rating || "4.0") * 10;
    return bScore - aScore;
  });

  const baseCounts = [142, 96, 68, 48];
  return sorted.slice(0, 4).map((item, idx) => {
    const weeklyOrders = baseCounts[idx] ?? 42;
    const rank = idx + 1;
    return {
      ...item,
      mostBoughtRank: rank,
      weeklyCampusOrders: weeklyOrders,
      mostBoughtLabel: `#${rank} Most Bought · ${weeklyOrders} campus orders this week`,
    };
  });
}

export function getCampusReviewsForRestaurant(
  restaurantId: string,
  menuItems: ParsedMenuItem[]
): {
  campusReviews: CampusReview[];
  whatsGoodSummary: WhatsGoodSummary;
} {
  const reviews = ensureSeededReviews(restaurantId, menuItems);
  const whatsGoodSummary = computeWhatsGoodSummary(reviews, menuItems);
  return { campusReviews: reviews, whatsGoodSummary };
}

export function addVerifiedCampusReview(params: {
  restaurantId: string;
  dishId: string;
  dishName: string;
  studentName?: string;
  campusTag?: string;
  rating?: number;
  sentiment: DishSentiment;
  comment?: string;
  tags?: string[];
  menuItems?: ParsedMenuItem[];
}): {
  review: CampusReview;
  campusReviews: CampusReview[];
  whatsGoodSummary: WhatsGoodSummary;
  newCampusReorderScore: number;
} {
  const existing = ensureSeededReviews(
    params.restaurantId,
    params.menuItems ?? []
  );

  const exactRating =
    typeof params.rating === "number" &&
    Number.isFinite(params.rating) &&
    params.rating >= 1 &&
    params.rating <= 5
      ? Math.round(params.rating * 10) / 10
      : params.sentiment === "loved"
      ? 5.0
      : 3.0;

  const trimmedComment = params.comment?.trim() || "";
  const finalComment =
    trimmedComment ||
    (exactRating >= 4
      ? "Solid campus pick — great portion and packaging for hostel delivery."
      : "Okay taste, though could be better for dorm-room dining.");

  const newReview: CampusReview = {
    id: `rev_${Date.now()}`,
    restaurantId: params.restaurantId,
    studentName: params.studentName?.trim() || "You",
    campusTag: params.campusTag?.trim() || "Hostel Block B",
    dishId: params.dishId,
    dishName: params.dishName,
    sentiment: params.sentiment,
    rating: exactRating,
    comment: finalComment,
    tags:
      params.tags && params.tags.length > 0
        ? params.tags
        : exactRating >= 4
        ? ["Verified Taste", "Dorm-Ready"]
        : ["Honest Note"],
    verifiedOrder: true,
    createdAt: new Date().toISOString(),
  };

  const updated = [newReview, ...existing];
  campusReviewsStore.set(params.restaurantId, updated);

  // Recalculate Taste Memory & Campus Reorder Score immediately
  const tmResult = rateDishInTasteMemory({
    dishId: params.dishId,
    restaurantId: params.restaurantId,
    dishName: params.dishName,
    sentiment: params.sentiment,
  });

  const whatsGoodSummary = computeWhatsGoodSummary(
    updated,
    params.menuItems ?? []
  );

  emitMcpLog({
    toolName: "campus_os_layer: add_verified_review",
    server: "campusos-layer",
    layer: "CAMPUSOS_LAYER",
    mode: "LIVE_MCP",
    durationMs: 11,
    requestArgs: {
      restaurantId: params.restaurantId,
      dishId: params.dishId,
      dishName: params.dishName,
      sentiment: params.sentiment,
    },
    responseSummary: `Added verified review for "${params.dishName}" (${params.sentiment.toUpperCase()}) · Recalculated What's Good summary`,
    responsePayload: {
      reviewId: newReview.id,
      whatsGoodSummary,
      newCampusReorderScore: tmResult.newCampusReorderScore,
    },
    status: "success",
  });

  return {
    review: newReview,
    campusReviews: updated,
    whatsGoodSummary,
    newCampusReorderScore: tmResult.newCampusReorderScore,
  };
}
