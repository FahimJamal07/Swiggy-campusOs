import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  Battery,
  ChevronDown,
  Clock,
  Heart,
  Home,
  MapPin,
  Mic,
  Search,
  Star,
  ThumbsDown,
  User,
  Users,
  UtensilsCrossed,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import {
  CAMPUS_CONTEXTS,
  type CampusCartItem,
  type CampusCartState,
  type CampusContextId,
  type CampusMenuResponse,
  type CampusPod,
  type CommuterWaveState,
  type DishSentiment,
  type EnrichedRestaurant,
  type FlashStashBox,
  type McpMode,
  type MobileTab,
  type ParsedMenuItem,
  type PaymentRail,
  type PhotoDropArtifact,
  type PodsSnapshot,
  type SwiggyAddress,
  type SwiggyFoodOrder,
  type TasteMemoryItem,
} from "../types";
import { AccountTab } from "./AccountTab";
import { CampusPodsTab } from "./CampusPodsTab";
import { CommuterWaveView } from "./CommuterWaveView";
import { FlashStashTab } from "./FlashStashTab";
import { LockedDeadlineModal } from "./LockedDeadlineModal";
import { PhotoDropTrackerModal } from "./PhotoDropTrackerModal";
import { RateDishBottomSheet } from "./RateDishBottomSheet";
import { RestaurantMenuScreen } from "./RestaurantMenuScreen";
import { SwiggyCartCheckoutSheet } from "./SwiggyCartCheckoutSheet";

export type FeedFilterId =
  | "all"
  | "dorm_ready"
  | "no_plate"
  | "spill_safe"
  | "no_microwave"
  | "under_150"
  | "campus_specialities"
  | "active_pod";

const FILTER_CHIPS: Array<{ id: FeedFilterId; label: string }> = [
  { id: "dorm_ready", label: "Dorm-Ready" },
  { id: "no_plate", label: "No-Plate" },
  { id: "spill_safe", label: "Spill-Safe" },
  { id: "no_microwave", label: "No-Microwave" },
  { id: "under_150", label: "Under ₹150" },
  { id: "campus_specialities", label: "Campus Specialities" },
  { id: "active_pod", label: "Active Pod" },
];

const FEE_LIMIT_CYCLE = [15, 20, 25, 30];

interface MobileDeviceFrameProps {
  contextId: CampusContextId;
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  addresses: SwiggyAddress[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  searchResults: ParsedMenuItem[];
  searchOverlayOpen: boolean;
  onCloseSearchOverlay: () => void;
  onOpenSearchOverlay: () => void;
  tasteMemory: TasteMemoryItem[];
  onRateDish: (
    dish: { dishId: string; restaurantId: string; dishName: string },
    sentiment: DishSentiment
  ) => void;
  activeFilter: FeedFilterId;
  onSelectFilter: (f: FeedFilterId) => void;
  restaurants: EnrichedRestaurant[];
  selectedMenu: CampusMenuResponse | null;
  onOpenRestaurant: (restaurantId: string) => void;
  onCloseRestaurant: () => void;
  orders: SwiggyFoodOrder[];
  cart: CampusCartState | null;
  onAddTasteMemoryItem: (item: TasteMemoryItem) => void;
  onAddParsedItem: (item: ParsedMenuItem, delta: number) => void;
  onUpdateCartItemQty: (item: CampusCartItem, delta: number) => void;
  onClearCart: () => void;
  podsSnapshot: PodsSnapshot | null;
  feeLimit: number;
  onChangeFeeLimit: (limit: number) => void;
  onJoinPod: (pod: CampusPod, paymentMethod: PaymentRail) => Promise<void>;
  onJoinPodFromCart: (paymentMethod: PaymentRail) => Promise<void>;
  onResolveDeadline: (
    action: "order_anyway" | "smart_switch" | "cancel" | "timeout_auto_cancel",
    options?: { targetPodId?: string; confirmPriceChange?: boolean }
  ) => Promise<{
    requiresPriceConfirmation: boolean;
    oldItemPrice?: number;
    newItemPrice?: number;
    oldTotal?: number;
    newTotal?: number;
  }>;
  deadlineToast: string | null;
  onDismissDeadlineToast: () => void;
  isPeerMode?: boolean;
  flashStashBoxes: FlashStashBox[];
  onReserveFlashBox: (box: FlashStashBox) => Promise<void>;
  pendingFlashOrder: {
    box: FlashStashBox;
    photoDrop: PhotoDropArtifact;
  } | null;
  onDispatchFlashOrder: () => void;
  activePhotoDrop: PhotoDropArtifact | null;
  onClosePhotoDrop: () => void;
  onCompletePhotoDrop: () => Promise<void>;
  zeroSignalOffline: boolean;
  signalRestoredNotice: string | null;
  onDismissRestoredNotice: () => void;
  commuterWave: CommuterWaveState | null;
  podsSubTab: "pods" | "commuter";
  onChangePodsSubTab: (sub: "pods" | "commuter") => void;
  onOpenPhotoArtifact: (artifact: PhotoDropArtifact) => void;
  onPostReview: (payload: {
    restaurantId: string;
    dishId: string;
    dishName: string;
    rating: number;
    sentiment: DishSentiment;
    comment: string;
  }) => Promise<void>;
  onSubmitQuickCheckIn: (payload: {
    restaurantId: string;
    dishId: string;
    dishName: string;
    rating: number;
    sentiment: DishSentiment;
    comment: string;
  }) => Promise<void>;
  loading: boolean;
  lastMode: McpMode;
  ratingPromptDish: {
    dishId: string;
    restaurantId: string;
    dishName: string;
  } | null;
  onDismissRatingPrompt: () => void;
}

function VegSquare({ isVeg }: { isVeg?: boolean }) {
  const veg = isVeg !== false;
  return (
    <span
      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border-[1.5px] shrink-0 ${
        veg ? "border-[#1BA672]" : "border-[#E43B4F]"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          veg ? "bg-[#1BA672]" : "bg-[#E43B4F]"
        }`}
      />
    </span>
  );
}

export const MobileDeviceFrame: React.FC<MobileDeviceFrameProps> = ({
  contextId,
  activeTab,
  onTabChange,
  addresses,
  selectedAddressId,
  onSelectAddress,
  searchQuery,
  onSearchQueryChange,
  searchResults,
  searchOverlayOpen,
  onCloseSearchOverlay,
  onOpenSearchOverlay,
  tasteMemory,
  onRateDish,
  activeFilter,
  onSelectFilter,
  restaurants,
  selectedMenu,
  onOpenRestaurant,
  onCloseRestaurant,
  orders,
  cart,
  onAddTasteMemoryItem,
  onAddParsedItem,
  onUpdateCartItemQty,
  onClearCart: _onClearCart,
  podsSnapshot,
  feeLimit,
  onChangeFeeLimit,
  onJoinPod,
  onJoinPodFromCart,
  onResolveDeadline,
  deadlineToast,
  onDismissDeadlineToast,
  isPeerMode = false,
  flashStashBoxes,
  onReserveFlashBox,
  pendingFlashOrder,
  onDispatchFlashOrder,
  activePhotoDrop,
  onClosePhotoDrop,
  onCompletePhotoDrop,
  zeroSignalOffline,
  signalRestoredNotice,
  onDismissRestoredNotice,
  commuterWave,
  podsSubTab,
  onChangePodsSubTab,
  onOpenPhotoArtifact,
  onPostReview,
  onSubmitQuickCheckIn,
  loading,
  lastMode,
  ratingPromptDish,
  onDismissRatingPrompt,
}) => {
  const [showAddressSheet, setShowAddressSheet] = useState(false);
  const [showCartSheet, setShowCartSheet] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [rateModalDishId, setRateModalDishId] = useState<string | undefined>(
    undefined
  );
  const [quickRating, setQuickRating] = useState<number>(5);
  const [quickHover, setQuickHover] = useState<number | null>(null);
  const [quickSentiment, setQuickSentiment] = useState<DishSentiment>("loved");
  const [quickComment, setQuickComment] = useState<string>("");
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  const ctx = CAMPUS_CONTEXTS[contextId];
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const locationTitle =
    selectedAddress?.addressTag?.split("·")[0]?.trim() ||
    selectedAddress?.addressCategory ||
    "Hostel Block B";

  const cartItemCount = cart?.itemCount ?? 0;
  const cartItemTotal = cart?.itemTotal ?? 0;

  // Close search overlay on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseSearchOverlay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCloseSearchOverlay]);

  return (
    <div className="relative flex items-center justify-center py-2">
      {/* Realistic 390x844 Mobile Device Frame */}
      <div className="relative w-[390px] h-[844px] rounded-[46px] bg-[#14171F] p-[11px] shadow-[0_30px_80px_-15px_rgba(0,0,0,0.75)] ring-1 ring-white/15 flex flex-col">
        {/* Dynamic Island */}
        <div className="absolute top-[19px] left-1/2 -translate-x-1/2 w-[108px] h-[26px] bg-black rounded-full z-30 flex items-center justify-end pr-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1a2030] ring-1 ring-white/10" />
        </div>

        {/* Screen */}
        <div className="relative w-full h-full rounded-[36px] bg-[#F4F5F7] text-[#1B1E24] overflow-hidden flex flex-col">
          {/* iOS Status Bar */}
          <div className="bg-white px-6 pt-3 pb-1.5 flex items-center justify-between text-[11px] font-bold text-[#1B1E24] shrink-0 select-none">
            <span>{ctx.time.replace(/ AM| PM/, "")}</span>
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" />
              <Battery className="w-4 h-4" />
            </div>
          </div>

          {selectedMenu ? (
            <RestaurantMenuScreen
              menu={selectedMenu}
              cart={cart}
              onBack={onCloseRestaurant}
              onUpdateItemQty={onAddParsedItem}
              onOpenRateModal={(dishId) => {
                setRateModalDishId(dishId);
                setShowRateModal(true);
              }}
            />
          ) : (
            <>
              {/* Exact Swiggy Top Header */}
              <header className="bg-white px-4 pt-1 pb-3 border-b border-slate-100 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddressSheet(true)}
                    className="flex items-start gap-1.5 text-left min-w-0 group"
                  >
                    <MapPin className="w-4 h-4 text-[#FF5200] mt-0.5 shrink-0 fill-[#FF5200]/15" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-0.5">
                        <span className="text-[14px] font-extrabold text-[#1B1E24] truncate max-w-[140px] group-hover:text-[#FF5200] transition-colors">
                          {locationTitle}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#1B1E24] shrink-0" />
                      </div>
                      <p className="text-[10.5px] text-[#686B78] truncate max-w-[165px]">
                        SECE Campus, Coimbatore
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Tappable Fee Limit Pill */}
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx =
                          (FEE_LIMIT_CYCLE.indexOf(feeLimit) + 1) %
                          FEE_LIMIT_CYCLE.length;
                        onChangeFeeLimit(FEE_LIMIT_CYCLE[nextIdx]);
                      }}
                      title="Tap to cycle Pod Fee Limit"
                      className="px-2.5 py-1 rounded-full bg-[#FF5200]/10 border border-[#FF5200]/25 text-[#FF5200] text-[10.5px] font-extrabold hover:bg-[#FF5200]/15 transition-colors"
                    >
                      Fee Limit ≤ ₹{feeLimit}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTabChange("account")}
                      className="w-8 h-8 rounded-full bg-[#1B1E24] text-white flex items-center justify-center"
                      aria-label="Profile"
                    >
                      <User className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Rounded-xl White Search Bar */}
                <div className="mt-2.5 relative">
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)] focus-within:border-[#FC8019] transition-colors">
                    <Search className="w-4 h-4 text-[#686B78] shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={onOpenSearchOverlay}
                      onChange={(e) => {
                        onSearchQueryChange(e.target.value);
                        onOpenSearchOverlay();
                      }}
                      placeholder="Search for 'Chicken Fried Rice', 'Roll'..."
                      className="w-full bg-transparent text-[12.5px] text-[#1B1E24] placeholder-[#686B78] focus:outline-none font-medium"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          onSearchQueryChange("");
                          onCloseSearchOverlay();
                        }}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span className="w-px h-4 bg-slate-200" />
                    <button
                      type="button"
                      onClick={onOpenSearchOverlay}
                      className="text-[#FF5200] hover:text-[#FC8019] shrink-0"
                      title="Voice / Live MCP Search"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </header>

              {/* Main Scrollable App Body */}
              <main className="relative flex-1 overflow-y-auto no-scrollbar px-3.5 py-3 space-y-3.5 pb-28">
                {/* Instant Live Search Results Overlay */}
                {searchOverlayOpen && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#686B78]">
                        Live MCP Search ({searchResults.length})
                      </span>
                      <button
                        type="button"
                        onClick={onCloseSearchOverlay}
                        className="text-[11px] font-bold text-[#FF5200]"
                      >
                        Close
                      </button>
                    </div>
                    {loading ? (
                      <p className="text-[11.5px] text-[#686B78] py-2">
                        Querying Swiggy MCP search_menu...
                      </p>
                    ) : searchResults.length === 0 ? (
                      <p className="text-[11.5px] text-[#686B78] py-2">
                        No dishes matched "{searchQuery}".
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {searchResults.slice(0, 5).map((dish) => (
                          <div
                            key={`${dish.id}-${dish.name}`}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#F4F5F7]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onCloseSearchOverlay();
                                onOpenRestaurant(dish.restaurantId);
                              }}
                              className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                            >
                              <img
                                src={dish.imageUrl}
                                alt={dish.name}
                                className="w-11 h-11 rounded-xl object-cover shrink-0 bg-slate-200"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <VegSquare isVeg={dish.isVeg} />
                                  <span className="text-[12px] font-bold text-[#1B1E24] truncate">
                                    {dish.name}
                                  </span>
                                </div>
                                <p className="text-[10px] text-[#686B78] truncate">
                                  {dish.restaurantName} · ₹{dish.price}
                                </p>
                                <div className="flex gap-1 mt-0.5">
                                  {dish.isDormReady && (
                                    <span className="text-[9px] font-bold text-[#1BA672] bg-emerald-50 px-1.5 rounded">
                                      Dorm-Ready
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAddParsedItem(dish, 1)}
                              className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-[#1BA672] text-[11px] font-extrabold shadow-sm shrink-0"
                            >
                              + ADD
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "pods" ? (
                  <div className="space-y-3">
                    {/* Sub-tab toggle: Live Pods vs Commuter Wave */}
                    <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => onChangePodsSubTab("pods")}
                        className={`py-1.5 rounded-lg text-[11px] font-extrabold transition-colors ${
                          podsSubTab === "pods"
                            ? "bg-[#1B1E24] text-white"
                            : "text-[#686B78] hover:text-[#1B1E24]"
                        }`}
                      >
                        Hostel Pods
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangePodsSubTab("commuter")}
                        className={`py-1.5 rounded-lg text-[11px] font-extrabold transition-colors ${
                          podsSubTab === "commuter"
                            ? "bg-[#FC8019] text-white"
                            : "text-[#686B78] hover:text-[#1B1E24]"
                        }`}
                      >
                        Commuter Wave (8:30 AM)
                      </button>
                    </div>

                    {podsSubTab === "commuter" ? (
                      <CommuterWaveView
                        wave={commuterWave}
                        onOpenPhotoArtifact={onOpenPhotoArtifact}
                      />
                    ) : (
                      <CampusPodsTab
                        snapshot={podsSnapshot}
                        feeLimit={feeLimit}
                        onChangeFeeLimit={onChangeFeeLimit}
                        onJoinPod={onJoinPod}
                        isPeerMode={isPeerMode}
                      />
                    )}
                  </div>
                ) : activeTab === "flash" ? (
                  <FlashStashTab
                    boxes={flashStashBoxes}
                    contextId={contextId}
                    onReserveBox={onReserveFlashBox}
                  />
                ) : activeTab === "account" ? (
                  <AccountTab
                    feeLimit={feeLimit}
                    wallet={podsSnapshot?.wallet ?? null}
                    tasteMemory={tasteMemory}
                    orders={orders}
                  />
                ) : (
                  /* Swiggy / Food Home Feed */
                  <>
                    {/* Mode micro-pill */}
                    <div className="flex items-center justify-between px-1 text-[10.5px]">
                      <span className="font-bold text-[#686B78] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#FC8019]" />
                        {ctx.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-extrabold text-[9.5px] ${
                          lastMode === "LIVE_MCP"
                            ? "bg-[#1BA672]/15 text-[#1BA672]"
                            : "bg-amber-500/15 text-amber-700"
                        }`}
                      >
                        {lastMode === "LIVE_MCP"
                          ? "LIVE SWIGGY MCP"
                          : "SIMULATED MCP"}
                      </span>
                    </div>

                    {/* "What You Loved Last Time" (Taste Memory Rail) */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-[13.5px] font-extrabold text-[#1B1E24] tracking-tight">
                          What You Loved Last Time
                        </h3>
                        <span className="text-[10px] font-bold text-[#FF5200]">
                          Budget ₹100–₹150
                        </span>
                      </div>

                      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                        {tasteMemory.map((item) => (
                          <div
                            key={item.dishId}
                            className="w-[178px] shrink-0 bg-white rounded-2xl p-2.5 border border-slate-200/70 shadow-[0_2px_6px_rgba(0,0,0,0.03)] flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-start gap-2">
                                <img
                                  src={item.imageUrl}
                                  alt={item.dishName}
                                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <VegSquare isVeg={item.isVeg} />
                                    <span className="px-1.5 py-0.5 rounded-full bg-orange-50 text-[#FF5200] text-[9px] font-extrabold">
                                      Ordered {item.reorderCount}x
                                    </span>
                                  </div>
                                  <p className="text-[11.5px] font-extrabold text-[#1B1E24] mt-1 line-clamp-2 leading-tight">
                                    {item.dishName}
                                  </p>
                                </div>
                              </div>
                              <p className="text-[10px] text-[#686B78] truncate mt-1">
                                {item.restaurantName}
                              </p>
                            </div>

                            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1">
                                <span className="text-[12px] font-extrabold text-[#1B1E24]">
                                  ₹{item.price}
                                </span>
                                {/* Quick 1-tap Taste Memory Toggle */}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRateDish(
                                      {
                                        dishId: item.dishId,
                                        restaurantId: item.restaurantId,
                                        dishName: item.dishName,
                                      },
                                      "loved"
                                    )
                                  }
                                  className={`p-1 rounded-md transition-colors ${
                                    item.sentiment === "loved"
                                      ? "bg-rose-50 text-rose-500"
                                      : "text-slate-300 hover:text-rose-400"
                                  }`}
                                  title="Loved it"
                                >
                                  <Heart
                                    className={`w-3 h-3 ${
                                      item.sentiment === "loved"
                                        ? "fill-rose-500"
                                        : ""
                                    }`}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRateDish(
                                      {
                                        dishId: item.dishId,
                                        restaurantId: item.restaurantId,
                                        dishName: item.dishName,
                                      },
                                      "meh"
                                    )
                                  }
                                  className={`p-1 rounded-md transition-colors ${
                                    item.sentiment === "meh"
                                      ? "bg-slate-200 text-slate-700"
                                      : "text-slate-300 hover:text-slate-500"
                                  }`}
                                  title="Meh"
                                >
                                  <ThumbsDown className="w-3 h-3" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onAddTasteMemoryItem(item)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#1BA672] font-extrabold text-[10.5px] shadow-sm hover:bg-emerald-50 transition-colors"
                              >
                                + ADD
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Swiggy Outlined Filter Chips Row */}
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                      {FILTER_CHIPS.map((chip) => {
                        const isActive = activeFilter === chip.id;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() =>
                              onSelectFilter(isActive ? "all" : chip.id)
                            }
                            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors ${
                              isActive
                                ? "bg-[#1B1E24] text-white border-[#1B1E24]"
                                : "bg-white text-[#1B1E24] border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Restaurant Feed (Top Campus Picks Near You) */}
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <h3 className="text-[14px] font-extrabold text-[#1B1E24] tracking-tight">
                          Top Campus Picks Near You
                        </h3>
                        <span className="text-[10.5px] font-semibold text-[#686B78]">
                          {restaurants.length} kitchens
                        </span>
                      </div>

                      <div className="space-y-3">
                        {restaurants.map((rest) => {
                          const restId = rest.id || rest.name;
                          const liked = Boolean(wishlist[restId]);
                          const estFee = rest.activePodPreview?.estFee ?? 15;
                          const saves = Math.max(5, 40 - estFee);

                          return (
                            <div
                              key={restId}
                              onClick={() => onOpenRestaurant(restId)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") onOpenRestaurant(restId);
                              }}
                              className="bg-white rounded-2xl p-2.5 border border-slate-200/70 shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex gap-3 cursor-pointer hover:border-[#FC8019]/50 transition-colors"
                            >
                              {/* Left: 116x136 rounded-2xl image with dark scrim */}
                              <div className="relative w-[116px] h-[136px] rounded-2xl overflow-hidden shrink-0 bg-slate-200">
                                <img
                                  src={rest.imageUrl}
                                  alt={rest.name}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setWishlist((prev) => ({
                                      ...prev,
                                      [restId]: !prev[restId],
                                    }));
                                  }}
                                  className="absolute top-2 right-2 p-1 rounded-full bg-black/35 text-white"
                                  aria-label="Wishlist"
                                >
                                  <Heart
                                    className={`w-3.5 h-3.5 ${
                                      liked ? "fill-[#E43B4F] text-[#E43B4F]" : ""
                                    }`}
                                  />
                                </button>
                                <div className="absolute bottom-2 left-2 right-2 text-white leading-tight">
                                  <p className="text-[11px] font-black tracking-tight uppercase">
                                    POD FEE ₹{estFee}
                                  </p>
                                  <p className="text-[9.5px] font-bold text-emerald-300 uppercase">
                                    SAVES ₹{saves}
                                  </p>
                                </div>
                              </div>

                              {/* Right: Swiggy Restaurant Metadata */}
                              <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
                                <div>
                                  <h4 className="text-[14.5px] font-extrabold text-[#1B1E24] truncate">
                                    {rest.name}
                                  </h4>
                                  <div className="flex items-center gap-1 mt-0.5 text-[11.5px] font-bold text-[#1B1E24]">
                                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#1BA672] text-white">
                                      <Star className="w-2.5 h-2.5 fill-white" />
                                    </span>
                                    <span>
                                      {rest.avgRating ?? 4.4} (
                                      {rest.totalRatings || "1.2K+"})
                                    </span>
                                    <span className="text-[#686B78]">•</span>
                                    <span>
                                      {rest.deliveryTimeRange || "22-27 mins"}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#686B78] truncate mt-0.5">
                                    {rest.cuisines?.slice(0, 3).join(", ")} ·{" "}
                                    {rest.distanceKm ?? 1.4} km
                                  </p>
                                </div>

                                <div className="space-y-1.5 mt-2">
                                  {/* Campus Speciality Single-line Orange Pill */}
                                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FF5200]/10 text-[#FF5200] text-[10px] font-extrabold max-w-full">
                                    <Award className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      {rest.campusSpeciality.dishName} ·{" "}
                                      {rest.campusSpeciality.reorderScore}%
                                      reorder
                                    </span>
                                  </div>

                                  {/* Active Pod Preview + Dorm-Ready Count */}
                                  <div className="flex items-center justify-between text-[10px] text-[#686B78] font-semibold">
                                    <span className="truncate text-[#1BA672] font-bold">
                                      {rest.activePodPreview.slotLabel} ·{" "}
                                      {rest.activePodPreview.joinedCount}/
                                      {rest.activePodPreview.capacity}
                                    </span>
                                    <span className="shrink-0">
                                      {rest.dormReadyCount} Dorm-Ready
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </main>
            </>
          )}

          {/* Swiggy Green Floating Bottom Cart Bar */}
          {pendingFlashOrder ? (
            <div className="absolute bottom-[64px] left-3 right-3 z-20">
              <button
                type="button"
                onClick={onDispatchFlashOrder}
                className="w-full rounded-2xl bg-[#1BA672] text-white px-4 py-2.5 flex items-center justify-between shadow-xl hover:bg-[#169162] transition-colors"
              >
                <div className="text-left min-w-0">
                  <p className="text-[12px] font-extrabold truncate">
                    1 Flash-Stash Box | ₹{pendingFlashOrder.box.salePrice} ·{" "}
                    {pendingFlashOrder.box.podWindow || "10:15 PM Pod"}
                  </p>
                  <p className="text-[10px] text-white/90 truncate">
                    {pendingFlashOrder.box.title}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 ml-2">
                  Checkout & Dispatch to Photo Drop
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          ) : (
            cartItemCount > 0 && (
              <div className="absolute bottom-[64px] left-3 right-3 z-20">
                <button
                  type="button"
                  onClick={() => setShowCartSheet(true)}
                  className="w-full rounded-2xl bg-[#1BA672] text-white px-4 py-2.5 flex items-center justify-between shadow-xl hover:bg-[#169162] transition-colors"
                >
                  <div className="text-left">
                    <p className="text-[12.5px] font-extrabold">
                      {cartItemCount} {cartItemCount === 1 ? "Item" : "Items"} | ₹
                      {cartItemTotal}
                    </p>
                    <p className="text-[10px] text-white/90 truncate max-w-[200px]">
                      {cart?.restaurantName || "Campus Pod Cart"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-extrabold">
                    View Cart
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
              </div>
            )
          )}

          {/* Sticky Swiggy Bottom Nav */}
          <nav className="bg-white border-t border-slate-200/80 px-2 py-2 flex items-center justify-around shrink-0 z-20">
            {[
              { id: "swiggy" as MobileTab, label: "Swiggy", icon: Home },
              { id: "food" as MobileTab, label: "Food", icon: UtensilsCrossed },
              { id: "pods" as MobileTab, label: "Campus Pods", icon: Users },
              { id: "flash" as MobileTab, label: "Flash-Stash", icon: Zap },
              { id: "account" as MobileTab, label: "Account", icon: User },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onCloseRestaurant();
                    onTabChange(tab.id);
                  }}
                  className={`flex flex-col items-center gap-0.5 px-1.5 py-0.5 rounded-lg transition-colors ${
                    isActive
                      ? "text-[#FF5200]"
                      : "text-[#686B78] hover:text-[#1B1E24]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[9.5px] font-bold tracking-tight">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Rate a Dish Bottom-Sheet Modal (z-50 over bottom nav) */}
          {showRateModal && selectedMenu && (
            <RateDishBottomSheet
              restaurantId={selectedMenu.restaurant.id}
              restaurantName={selectedMenu.restaurant.name}
              menuItems={selectedMenu.sections.allItems}
              initialDishId={rateModalDishId}
              onClose={() => {
                setShowRateModal(false);
                setRateModalDishId(undefined);
              }}
              onSubmit={onPostReview}
            />
          )}

          {/* Taste Memory Quick Check-In Bottom-Sheet (z-50 over bottom nav) */}
          {ratingPromptDish && (
            <div
              className="absolute inset-0 bg-black/55 z-50 flex items-end"
              onClick={onDismissRatingPrompt}
            >
              <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={async (e) => {
                  e.preventDefault();
                  setQuickSubmitting(true);
                  try {
                    await onSubmitQuickCheckIn({
                      restaurantId: ratingPromptDish.restaurantId,
                      dishId: ratingPromptDish.dishId,
                      dishName: ratingPromptDish.dishName,
                      rating: quickRating,
                      sentiment: quickSentiment,
                      comment: quickComment.trim(),
                    });
                    setQuickComment("");
                    setQuickRating(5);
                    setQuickSentiment("loved");
                    onDismissRatingPrompt();
                  } finally {
                    setQuickSubmitting(false);
                  }
                }}
                className="w-full bg-white rounded-t-3xl px-4 pt-3 pb-5 space-y-3.5 shadow-2xl"
              >
                <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-1" />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019]">
                      Taste Memory · Quick Check-In
                    </span>
                    <h3 className="text-[14.5px] font-extrabold text-[#1B1E24] mt-0.5 leading-snug">
                      How was your {ratingPromptDish.dishName}?
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissRatingPrompt}
                    className="p-1 rounded-full hover:bg-slate-100 text-[#686B78]"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Interactive 1–5 Star Rating Row */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-[#686B78]">
                      Rate your order
                    </span>
                    <span className="text-[11.5px] font-extrabold text-[#FC8019]">
                      {
                        (
                          {
                            1: "1★ Skip it",
                            2: "2★ Below avg",
                            3: "3★ Decent",
                            4: "4★ Really good",
                            5: "5★ Must order",
                          } as Record<number, string>
                        )[quickHover ?? quickRating]
                      }
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= (quickHover ?? quickRating);
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setQuickHover(star)}
                          onMouseLeave={() => setQuickHover(null)}
                          onClick={() => {
                            setQuickRating(star);
                            setQuickSentiment(star >= 4 ? "loved" : "meh");
                          }}
                          className="p-0.5 transition-transform active:scale-90"
                          aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                        >
                          <Star
                            className={`w-8 h-8 transition-colors ${
                              filled
                                ? "text-[#FC8019] fill-[#FC8019]"
                                : "text-slate-300 fill-slate-100"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Compact Loved it / Meh Pill Toggle */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickSentiment("loved")}
                    className={`flex-1 py-2 rounded-xl border text-[12px] font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                      quickSentiment === "loved"
                        ? "bg-rose-50 border-rose-300 text-rose-600"
                        : "bg-white border-slate-200 text-[#686B78]"
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        quickSentiment === "loved"
                          ? "fill-rose-500 text-rose-500"
                          : ""
                      }`}
                    />
                    Loved it
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickSentiment("meh")}
                    className={`flex-1 py-2 rounded-xl border text-[12px] font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                      quickSentiment === "meh"
                        ? "bg-slate-200 border-slate-400 text-[#1B1E24]"
                        : "bg-white border-slate-200 text-[#686B78]"
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    Meh
                  </button>
                </div>

                {/* Optional 1-line Review Input */}
                <input
                  type="text"
                  value={quickComment}
                  onChange={(e) => setQuickComment(e.target.value)}
                  placeholder="Add a quick note for campus peers (optional)..."
                  className="w-full rounded-xl border border-[#E2E4EA] px-3 py-2 text-[12px] text-[#1B1E24] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FC8019]"
                />

                <button
                  type="submit"
                  disabled={quickSubmitting}
                  className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#e87212] text-white text-[13px] font-extrabold shadow-md disabled:opacity-50 transition-colors"
                >
                  {quickSubmitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            </div>
          )}

          {/* Address Picker Bottom Sheet */}
          {showAddressSheet && (
            <div className="absolute inset-0 bg-black/50 z-40 flex items-end">
              <div className="w-full bg-white rounded-t-3xl p-4 space-y-3 max-h-[65%] overflow-y-auto">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-extrabold text-[#1B1E24]">
                    Select Delivery Location
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddressSheet(false)}
                    className="p-1 rounded-full hover:bg-slate-100"
                  >
                    <X className="w-4 h-4 text-[#686B78]" />
                  </button>
                </div>
                <div className="space-y-2">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        onSelectAddress(addr.id);
                        setShowAddressSheet(false);
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        addr.id === selectedAddressId
                          ? "border-[#FF5200] bg-orange-50/50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="text-[12px] font-extrabold text-[#1B1E24]">
                        {addr.addressTag ||
                          addr.addressCategory ||
                          "Saved Address"}
                      </div>
                      <div className="text-[11px] text-[#686B78] mt-0.5">
                        {addr.addressLine}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Swiggy Cart & Block-Max Checkout Sheet */}
          {showCartSheet && cart && (
            <SwiggyCartCheckoutSheet
              cart={cart}
              targetPod={
                podsSnapshot?.pods.find(
                  (p) => p.restaurantId === cart.restaurantId
                ) ??
                podsSnapshot?.pods[0] ??
                null
              }
              feeLimit={feeLimit}
              onChangeFeeLimit={onChangeFeeLimit}
              onUpdateCartItemQty={onUpdateCartItemQty}
              onJoinPodCheckout={async (method) => {
                await onJoinPodFromCart(method);
                onTabChange("pods");
              }}
              onClose={() => setShowCartSheet(false)}
            />
          )}

          {/* Verified Photo Drop Live Order Tracker (z-50) */}
          {activePhotoDrop && (
            <PhotoDropTrackerModal
              artifact={activePhotoDrop}
              zeroSignalOffline={zeroSignalOffline}
              signalRestoredNotice={signalRestoredNotice}
              onDismissRestoredNotice={onDismissRestoredNotice}
              onCompleteDelivery={onCompletePhotoDrop}
              onClose={onClosePhotoDrop}
            />
          )}

          {/* Locked Deadline Screen (z-50) */}
          {podsSnapshot?.activeDeadline?.active && (
            <LockedDeadlineModal
              deadline={podsSnapshot.activeDeadline}
              onResolve={onResolveDeadline}
            />
          )}

          {/* Auto-Cancel / Hold Released Toast */}
          {deadlineToast && (
            <div className="absolute top-14 left-4 right-4 z-50 rounded-2xl bg-[#1B1E24] text-white px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-2 text-[11.5px] font-bold">
              <span>{deadlineToast}</span>
              <button
                type="button"
                onClick={onDismissDeadlineToast}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
