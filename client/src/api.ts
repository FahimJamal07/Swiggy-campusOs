import type {
  AuthStatus,
  CampusCartState,
  CampusMenuResponse,
  CampusReview,
  CommuterWaveState,
  DishSentiment,
  EnrichedRestaurant,
  FlashStashBox,
  FoodCartData,
  McpLogEvent,
  McpMode,
  ParsedMenuItem,
  PaymentRail,
  PhotoDropArtifact,
  PodsSnapshot,
  SwiggyAddress,
  SwiggyFoodOrder,
  SwiggyMenuItem,
  SwiggyRestaurant,
  TasteMemoryItem,
  WhatsGoodSummary,
} from "./types";

export interface McpToolApiResponse<T> {
  data: T;
  mode: McpMode;
  durationMs: number;
  fallbackReason?: string;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error || `Request failed (${res.status})`
    );
  }
  return res.json() as Promise<T>;
}

export const api = {
  getAuthStatus: () => fetchJson<AuthStatus>("/api/auth/status"),

  logout: () => fetchJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  setMode: (mode: McpMode, autoFallback?: boolean) =>
    fetchJson<{ mode: McpMode; autoFallback: boolean }>("/api/mcp/mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, autoFallback }),
    }),

  getLogs: () => fetchJson<{ logs: McpLogEvent[] }>("/api/mcp/logs"),

  clearLogs: () => fetchJson<{ ok: boolean }>("/api/mcp/logs", { method: "DELETE" }),

  getAddresses: () =>
    fetchJson<McpToolApiResponse<{ addresses: SwiggyAddress[] }>>(
      "/api/mcp/addresses"
    ),

  searchRestaurants: (query: string, addressId?: string) => {
    const params = new URLSearchParams({ query });
    if (addressId) params.set("addressId", addressId);
    return fetchJson<
      McpToolApiResponse<{
        restaurants: SwiggyRestaurant[];
        dishes?: SwiggyMenuItem[];
      }>
    >(`/api/mcp/restaurants?${params.toString()}`);
  },

  searchMenu: (query: string, addressId?: string) => {
    const params = new URLSearchParams({ query });
    if (addressId) params.set("addressId", addressId);
    return fetchJson<McpToolApiResponse<{ items: SwiggyMenuItem[] }>>(
      `/api/mcp/search-menu?${params.toString()}`
    );
  },

  getOrders: (addressId?: string) => {
    const params = new URLSearchParams();
    if (addressId) params.set("addressId", addressId);
    return fetchJson<McpToolApiResponse<{ orders: SwiggyFoodOrder[] }>>(
      `/api/mcp/orders?${params.toString()}`
    );
  },

  updateCart: (payload: {
    restaurantId: string;
    restaurantName?: string;
    addressId?: string;
    cartItems: Array<{
      menu_item_id: string;
      quantity: number;
      name?: string;
      price?: number;
      is_veg?: boolean;
    }>;
  }) =>
    fetchJson<McpToolApiResponse<FoodCartData>>("/api/mcp/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // --- Pillar 2 CampusOS Enrichment APIs ---
  getTasteMemory: (addressId?: string) => {
    const params = new URLSearchParams();
    if (addressId) params.set("addressId", addressId);
    return fetchJson<
      McpToolApiResponse<{
        items: TasteMemoryItem[];
        preferredBudget: { min: number; max: number; label: string };
      }>
    >(`/api/campus/taste-memory?${params.toString()}`);
  },

  rateDish: (payload: {
    dishId: string;
    restaurantId: string;
    dishName: string;
    sentiment: DishSentiment;
  }) =>
    fetchJson<{
      ok: boolean;
      updatedItem: TasteMemoryItem;
      newCampusReorderScore: number;
    }>("/api/campus/rate-dish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getCampusRestaurants: (opts: {
    addressId?: string;
    filter?: string;
    context?: string;
    query?: string;
  }) => {
    const params = new URLSearchParams();
    if (opts.addressId) params.set("addressId", opts.addressId);
    if (opts.filter) params.set("filter", opts.filter);
    if (opts.context) params.set("context", opts.context);
    if (opts.query) params.set("query", opts.query);
    return fetchJson<
      McpToolApiResponse<{
        restaurants: EnrichedRestaurant[];
        filter: string;
      }>
    >(`/api/campus/restaurants?${params.toString()}`);
  },

  getCampusMenu: (
    restaurantId: string,
    opts?: { addressId?: string; context?: string }
  ) => {
    const params = new URLSearchParams();
    if (opts?.addressId) params.set("addressId", opts.addressId);
    if (opts?.context) params.set("context", opts.context);
    return fetchJson<McpToolApiResponse<CampusMenuResponse>>(
      `/api/campus/menu/${encodeURIComponent(restaurantId)}?${params.toString()}`
    );
  },

  campusSearch: (
    query: string,
    opts?: { addressId?: string; context?: string }
  ) => {
    const params = new URLSearchParams({ query });
    if (opts?.addressId) params.set("addressId", opts.addressId);
    if (opts?.context) params.set("context", opts.context);
    return fetchJson<
      McpToolApiResponse<{
        dishes: ParsedMenuItem[];
        restaurants: EnrichedRestaurant[];
      }>
    >(`/api/campus/search?${params.toString()}`);
  },

  updateCampusCart: (payload: {
    restaurantId: string;
    restaurantName?: string;
    addressId?: string;
    items: Array<{
      menu_item_id: string;
      quantity: number;
      name?: string;
      price?: number;
      is_veg?: boolean;
    }>;
  }) =>
    fetchJson<McpToolApiResponse<CampusCartState>>("/api/campus/cart/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  postCampusReview: (payload: {
    restaurantId: string;
    dishId: string;
    dishName: string;
    studentName?: string;
    campusTag?: string;
    rating?: number;
    sentiment: DishSentiment;
    comment: string;
    tags?: string[];
  }) =>
    fetchJson<{
      ok: boolean;
      review: CampusReview;
      campusReviews: CampusReview[];
      whatsGoodSummary: WhatsGoodSummary;
      newCampusReorderScore: number;
    }>("/api/campus/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // --- Pillar 1 Focus-Pod APIs ---
  getCampusPods: () =>
    fetchJson<{ ok: boolean; data: PodsSnapshot }>("/api/campus/pods"),

  joinCampusPod: (
    podId: string,
    payload: {
      studentName: string;
      feeLimit: number;
      paymentMethod: PaymentRail;
      cartItem?: {
        menu_item_id?: string;
        restaurantId?: string;
        restaurantName?: string;
        name?: string;
        price?: number;
        quantity?: number;
      };
      isPeer?: boolean;
    }
  ) =>
    fetchJson<{ ok: boolean; data: PodsSnapshot }>(
      `/api/campus/pods/${encodeURIComponent(podId)}/join`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    ),

  triggerPodDeadline: (
    podId: string,
    payload: {
      feeLimit?: number;
      forceNoSwitchOption?: boolean;
      simulatePriceChange?: boolean;
    }
  ) =>
    fetchJson<{ ok: boolean; data: PodsSnapshot }>(
      `/api/campus/pods/${encodeURIComponent(podId)}/trigger-deadline`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    ),

  resolvePodDeadline: (
    podId: string,
    payload: {
      action:
        | "order_anyway"
        | "smart_switch"
        | "cancel"
        | "timeout_auto_cancel";
      targetPodId?: string;
      confirmPriceChange?: boolean;
    }
  ) =>
    fetchJson<{
      ok: boolean;
      requiresPriceConfirmation: boolean;
      oldItemPrice?: number;
      newItemPrice?: number;
      oldTotal?: number;
      newTotal?: number;
      snapshot: PodsSnapshot;
    }>(`/api/campus/pods/${encodeURIComponent(podId)}/resolve-deadline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  lockAndCapturePod: (podId: string) =>
    fetchJson<{ ok: boolean; data: PodsSnapshot }>(
      `/api/campus/pods/${encodeURIComponent(podId)}/lock-and-capture`,
      { method: "POST" }
    ),

  setOffPeakMode: (offPeakMode: boolean) =>
    fetchJson<{ ok: boolean; data: PodsSnapshot }>(
      "/api/campus/pods/off-peak",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offPeakMode }),
      }
    ),

  resetCampusPods: () =>
    fetchJson<{ ok: boolean; data: PodsSnapshot }>("/api/campus/pods/reset", {
      method: "POST",
    }),

  // --- Pillar 3, Pillar 4 & Commuter Wave APIs ---
  getFlashStash: () =>
    fetchJson<{
      ok: boolean;
      boxes?: FlashStashBox[];
      data?: { boxes?: FlashStashBox[] };
    }>("/api/campus/flash-stash"),

  reserveFlashStashBox: (boxId: string) =>
    fetchJson<{
      ok: boolean;
      box: FlashStashBox;
      boxes: FlashStashBox[];
      photoDrop: PhotoDropArtifact;
    }>(`/api/campus/flash-stash/${encodeURIComponent(boxId)}/reserve`, {
      method: "POST",
    }),

  dispatchPhotoDrop: (payload: {
    orderId?: string;
    orderTotal: number;
    dropPoint?: "Hostel Block B Reception" | "Campus Main Gate Table";
  }) =>
    fetchJson<{ ok: boolean; data: PhotoDropArtifact }>(
      "/api/campus/photo-drop/dispatch",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    ),

  completePhotoDrop: (payload: {
    orderId?: string;
    orderTotal?: number;
    dropPoint?: "Hostel Block B Reception" | "Campus Main Gate Table";
  }) =>
    fetchJson<{ ok: boolean; data: PhotoDropArtifact }>(
      "/api/campus/photo-drop/complete",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    ),

  getCommuterWave: () =>
    fetchJson<{ ok: boolean; data: CommuterWaveState }>(
      "/api/campus/commuter-wave"
    ),

  simulateCommuterWave: (
    action:
      | "join_wave"
      | "delay_8m_prefire"
      | "delay_25m_prefire"
      | "fire_kitchen"
      | "delay_10m_postfire"
      | "reset"
  ) =>
    fetchJson<{ ok: boolean; data: CommuterWaveState }>(
      "/api/campus/commuter-wave/simulate",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      }
    ),
};
