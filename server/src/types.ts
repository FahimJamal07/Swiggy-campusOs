export type McpMode = "LIVE_MCP" | "SIMULATED_FALLBACK";
export type InspectorLayer = "SWIGGY_MCP" | "CAMPUSOS_LAYER";

export interface McpLogEvent {
  id: string;
  timestamp: string;
  server: "mcp.swiggy.com/food" | "campusos-layer";
  layer: InspectorLayer;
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
  imageUrl?: string;
  availabilityStatus?: "OPEN" | "CLOSED" | "UNAVAILABLE" | string;
  nextOpenTime?: string;
}

export interface SwiggyMenuItemSummary {
  name: string;
  description?: string;
  price?: number;
  isVeg?: boolean;
  menu_item_id?: string;
  inStock?: number;
  restaurant_id?: string;
  restaurant_name?: string;
  imageUrl?: string;
  rating?: string | number;
  totalRatings?: string;
  hasVariants?: boolean;
  hasAddons?: boolean;
  isBestseller?: boolean;
  priceModel?: "additive" | "combination";
  variations?: Array<{
    name?: string;
    price?: number;
    isVeg?: boolean;
    id?: string;
    groupId?: string;
    default?: number;
    inStock?: number;
  }>;
  addons?: Array<{
    groupId: string;
    groupName: string;
    minAddons?: number;
    maxAddons?: number;
    maxFreeAddons?: number;
    choices: Array<{ id: string; name: string; price: number }>;
  }>;
}

export interface SwiggyFoodOrder {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAreaName?: string;
  orderTotal: string;
  orderStatus: string;
  orderDeliveryStatus?: string;
  orderType: string;
  orderedItems: string;
  orderedTime: string;
  isActiveOrder: boolean;
  actions: Array<{
    type: string;
    priority: number;
    title: string;
    isEnabled: boolean;
  }>;
}

export interface CartItemInput {
  menu_item_id: string;
  quantity: number;
  name?: string;
  price?: number;
  is_veg?: boolean;
  variants?: Array<{
    variation_id?: string | number;
    group_id?: string | number;
    name?: string;
    price?: number;
  }>;
  addons?: Array<{
    addon_id?: string | number;
    group_id?: string | number;
    name?: string;
    price?: number;
    quantity?: number;
  }>;
}
