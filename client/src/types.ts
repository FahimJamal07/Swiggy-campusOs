export type McpMode = "LIVE_MCP" | "SIMULATED_FALLBACK";
export type InspectorLayer = "SWIGGY_MCP" | "CAMPUSOS_LAYER";

export interface McpLogEvent {
  id: string;
  timestamp: string;
  server: "mcp.swiggy.com/food" | "campusos-layer";
  layer?: InspectorLayer;
  toolName: string;
  mode: McpMode;
  durationMs: number;
  requestArgs: Record<string, unknown>;
  responseSummary: string;
  responsePayload?: unknown;
  status: "success" | "error";
  errorMessage?: string;
}

export interface AuthStatus {
  authenticated: boolean;
  hasClientRegistration: boolean;
  expiresAt: number | null;
  scope: string | null;
  mode: McpMode;
  autoFallback: boolean;
}

export interface SwiggyAddress {
  id: string;
  addressLine: string;
  phoneNumber: string;
  addressCategory?: string;
  addressTag?: string;
}

export interface SwiggyRestaurant {
  id?: string;
  name: string;
  cuisines: string[];
  avgRating?: number;
  totalRatings?: string;
  costForTwo?: string;
  areaName?: string;
  distanceKm?: number;
  deliveryTimeMinutes?: number;
  deliveryTimeRange?: string;
  veg?: boolean;
  offer?: string;
  availabilityStatus?: string;
}

export interface SwiggyMenuItem {
  name: string;
  price?: number;
  isVeg?: boolean;
  menu_item_id?: string;
  inStock?: number;
  restaurant_id?: string;
  restaurant_name?: string;
  rating?: string | number;
  isBestseller?: boolean;
}

export interface SwiggyFoodOrder {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAreaName?: string;
  orderTotal: string;
  orderStatus: string;
  orderedItems: string;
  orderedTime: string;
}

export interface FoodCartData {
  data?: {
    cart_id?: string;
    restaurant?: {
      id?: string;
      name?: string;
      area?: string;
      deliverySubtitle?: string;
    } | null;
    items?: Array<{
      menu_item_id: string;
      name: string;
      quantity: number;
      is_veg?: boolean | string | number;
      subtotal: number;
      final_price: number;
    }>;
    item_count?: number;
    pricing?: {
      item_total: number;
      delivery_charge: number;
      delivery_charge_strikeoff?: number;
      taxes_and_charges: number;
      to_pay: number;
    };
    offers?: {
      coupon_applied?: string | null;
      coupon_discount?: number;
      free_delivery_applied?: boolean;
    };
  };
  addressId?: string;
}

export type CampusContextId = "lunch_pod" | "exam_crunch" | "day_scholar_bus";

export interface CampusContextPreset {
  id: CampusContextId;
  label: string;
  shortLabel: string;
  time: string;
  locationLabel: string;
  defaultQuery: string;
  podBannerTitle: string;
  podBannerSubtitle: string;
  badgeText: string;
}

export const CAMPUS_CONTEXTS: Record<CampusContextId, CampusContextPreset> = {
  lunch_pod: {
    id: "lunch_pod",
    label: "1:00 PM Lunch Pod",
    shortLabel: "1:00 PM Lunch Pod",
    time: "12:42 PM",
    locationLabel: "Hostel Block B · SECE Campus",
    defaultQuery: "Chicken Fried Rice",
    podBannerTitle: "1:00 PM Hostel Lunch Pod Open",
    podBannerSubtitle: "6 SECE hostelers joined · ₹0 delivery fee",
    badgeText: "POD LOCKS IN 18M",
  },
  exam_crunch: {
    id: "exam_crunch",
    label: "10:15 PM Exam Crunch",
    shortLabel: "10:15 PM Exam Crunch",
    time: "10:15 PM",
    locationLabel: "Hostel Block B · SECE Campus",
    defaultQuery: "Shawarma",
    podBannerTitle: "Late-Night Exam Fuel Pod",
    podBannerSubtitle: "Silent Hostel Gate Drop · Flash-Stash Ready",
    badgeText: "EXAM WEEK · 0 FEE",
  },
  day_scholar_bus: {
    id: "day_scholar_bus",
    label: "8:30 AM Day-Scholar Bus",
    shortLabel: "8:30 AM Day-Scholar Bus",
    time: "8:12 AM",
    locationLabel: "Vadasithur Bus Stop · Route 14",
    defaultQuery: "Masala Dosa",
    podBannerTitle: "Bus-Stop Tiffin Intercept",
    podBannerSubtitle: "Hand-off at Gate 1 before 8:45 AM bell",
    badgeText: "ROUTE 14 SYNCED",
  },
};

export type MobileTab = "swiggy" | "food" | "pods" | "flash" | "account";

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

export interface CampusMenuResponse {
  restaurant: {
    id: string;
    name: string;
    areaName?: string;
    cuisines?: string[];
    avgRating?: number;
    costForTwoMessage?: string;
    slaString?: string;
    deliveryTime?: number;
    campusSpeciality: CampusSpecialityMeta;
    activePodPreview: ActivePodPreview;
  };
  mostBought: MostBoughtItem[];
  campusReviews: CampusReview[];
  whatsGoodSummary: WhatsGoodSummary;
  sections: {
    campusSpecialities: ParsedMenuItem[];
    dormReadyUnder150: ParsedMenuItem[];
    allItems: ParsedMenuItem[];
  };
}

export interface CampusCartItem {
  menu_item_id: string;
  name: string;
  quantity: number;
  subtotal: number;
  final_price: number;
  is_veg?: boolean;
}

export interface CampusCartState {
  restaurantId: string;
  restaurantName: string;
  items: CampusCartItem[];
  itemTotal: number;
  itemCount: number;
  soloDeliveryFee: number;
}

// --- Pillar 1: Campus Focus-Pods & Block-Max Types ---

export type PaymentRail =
  | "swiggy_money"
  | "card_preauth"
  | "upi_pay_at_lock";

export interface PodMember {
  id: string;
  name: string;
  dishName: string;
  dishPrice: number;
  joinedAt: string;
}

export interface CampusPod {
  id: string;
  name: string;
  windowLabel: string;
  zoneLabel: string;
  bagCap: number;
  restaurantId: string;
  restaurantName: string;
  topDishId: string;
  topDishName: string;
  topDishPrice: number;
  imageUrl: string;
  members: PodMember[];
  targetCount: number;
  currentFee: number;
  nextTierFee: number;
  status: "FORMING" | "LOCKED";
  cutoffSecondsRemaining: number;
  captureReceipt?: {
    authorizedMax: number;
    capturedFee: number;
    releasedHold: number;
    lockedAt: string;
  };
}

export interface WalletState {
  balance: number;
  lockedHold: number;
  authorizedMax: number;
  capturedFee: number | null;
  releasedHold: number | null;
  paymentMethod: PaymentRail;
  pendingUpiConfirmation: boolean;
}

export interface SmartSwitchOption {
  targetPodId: string;
  dishId: string;
  dishName: string;
  restaurantId: string;
  restaurantName: string;
  itemPrice: number;
  projectedFee: number;
}

export interface DeadlineState {
  active: boolean;
  podId: string;
  currentFee: number;
  feeLimit: number;
  deadlineSeconds: number;
  expiresAt: number;
  simulatePriceChange: boolean;
  switchOption: SmartSwitchOption | null;
}

export interface PodsSnapshot {
  pods: CampusPod[];
  feeCurve: Array<{ orders: number; fee: number; label: string }>;
  offPeakMode: boolean;
  wallet: WalletState;
  activePodId: string | null;
  activeDeadline: DeadlineState | null;
}

// --- Pillar 3 & 4 & Commuter Wave Types ---

export interface FlashStashBox {
  id: string;
  title: string;
  restaurantId: string;
  restaurantName: string;
  isVeg: boolean;
  mrp: number;
  salePrice: number;
  discountPct: number;
  prepTimestamp: string;
  consumeBy: string;
  packagingType: string;
  traysRemaining: number;
  totalTrays: number;
  sellThroughPct: number;
  linkedPodLabel: string;
  podWindow?: string;
  podFee?: number;
  imageUrl: string;
}

export interface PhotoDropArtifact {
  orderId: string;
  orderTotal: number;
  handoffMode: "VERIFIED_PHOTO_DROP" | "OTP_REQUIRED";
  otp?: string;
  status: "DISPATCHED" | "OTP_PENDING" | "DELIVERED";
  dropPoint: "Hostel Block B Reception" | "Campus Main Gate Table";
  gpsCoords: string;
  utcTimestamp: string;
  sealId: string;
  photoUrl: string;
  riderCycleTimeSec: number;
}

export type CommuterStage =
  | "T_MINUS_35_CUTOFF_LOCKED"
  | "T_MINUS_18_GPS_CHECK"
  | "KITCHEN_FIRED"
  | "RIDER_DISPATCHED"
  | "GATE_PHOTO_DROP_COMPLETE"
  | "AUTO_CANCELLED_DELAY";

export interface CommuterWaveState {
  stage: CommuterStage;
  busRoute: string;
  anchorPoint: string;
  scheduledArrival: string;
  liveEta: string;
  delayMinutes: number;
  busProgressPct: number;
  scholarsJoined: number;
  scholarsCapacity: number;
  podFee: number;
  statusHeadline: string;
  statusDetail: string;
  riderIdleTimeSec: number;
  gatePhotoArtifact: PhotoDropArtifact | null;
}
