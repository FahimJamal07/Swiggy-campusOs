import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { McpInspectorPanel } from "./components/McpInspectorPanel";
import {
  MobileDeviceFrame,
  type FeedFilterId,
} from "./components/MobileDeviceFrame";
import {
  type AuthStatus,
  type CampusCartItem,
  type CampusCartState,
  type CampusContextId,
  type CampusMenuResponse,
  type CampusPod,
  type CommuterWaveState,
  type DishSentiment,
  type EnrichedRestaurant,
  type FlashStashBox,
  type McpLogEvent,
  type McpMode,
  type MobileTab,
  type ParsedMenuItem,
  type PaymentRail,
  type PhotoDropArtifact,
  type PodsSnapshot,
  type SwiggyAddress,
  type SwiggyFoodOrder,
  type TasteMemoryItem,
} from "./types";

export function App() {
  const isPeerMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("tab") === "peer";

  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authenticated: false,
    hasClientRegistration: false,
    expiresAt: null,
    scope: null,
    mode: "LIVE_MCP",
    autoFallback: true,
  });
  const [logs, setLogs] = useState<McpLogEvent[]>([]);
  const [activeContext, setActiveContext] =
    useState<CampusContextId>("lunch_pod");
  const [activeTab, setActiveTab] = useState<MobileTab>(
    isPeerMode ? "pods" : "food"
  );

  const [podsSnapshot, setPodsSnapshot] = useState<PodsSnapshot | null>(null);
  const [feeLimit, setFeeLimit] = useState<number>(25);
  const [deadlineToast, setDeadlineToast] = useState<string | null>(null);

  const [flashStashBoxes, setFlashStashBoxes] = useState<FlashStashBox[]>([]);
  const [pendingFlashOrder, setPendingFlashOrder] = useState<{
    box: FlashStashBox;
    photoDrop: PhotoDropArtifact;
  } | null>(null);
  const [activePhotoDrop, setActivePhotoDrop] =
    useState<PhotoDropArtifact | null>(null);
  const [zeroSignalOffline, setZeroSignalOffline] = useState(false);
  const [signalRestoredNotice, setSignalRestoredNotice] = useState<
    string | null
  >(null);
  const [commuterWave, setCommuterWave] = useState<CommuterWaveState | null>(
    null
  );
  const [podsSubTab, setPodsSubTab] = useState<"pods" | "commuter">("pods");

  const [addresses, setAddresses] = useState<SwiggyAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<ParsedMenuItem[]>([]);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);

  const [tasteMemory, setTasteMemory] = useState<TasteMemoryItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<FeedFilterId>("all");
  const [restaurants, setRestaurants] = useState<EnrichedRestaurant[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<CampusMenuResponse | null>(
    null
  );

  const [orders, setOrders] = useState<SwiggyFoodOrder[]>([]);
  const [cart, setCart] = useState<CampusCartState | null>(null);

  const [ratingPromptDish, setRatingPromptDish] = useState<{
    dishId: string;
    restaurantId: string;
    dishName: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [lastMode, setLastMode] = useState<McpMode>("SIMULATED_FALLBACK");

  const initializedRef = useRef(false);

  const refreshAuth = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setAuthStatus(status);
      return status;
    } catch {
      return null;
    }
  }, []);

  const loadRestaurants = useCallback(
    async (opts?: {
      addressId?: string;
      filter?: FeedFilterId;
      context?: CampusContextId;
    }) => {
      try {
        const res = await api.getCampusRestaurants({
          addressId: opts?.addressId ?? (selectedAddressId || undefined),
          filter: opts?.filter ?? activeFilter,
          context: opts?.context ?? activeContext,
        });
        setRestaurants(res.data.restaurants ?? []);
        setLastMode(res.mode);
      } catch (err) {
        console.error("Failed to load campus restaurants:", err);
      }
    },
    [selectedAddressId, activeFilter, activeContext]
  );

  const bootstrapCampusData = useCallback(async () => {
    setLoading(true);
    try {
      const addrRes = await api.getAddresses();
      const addrList = addrRes.data.addresses ?? [];
      setAddresses(addrList);
      const firstId = addrList[0]?.id || "";
      setSelectedAddressId(firstId);
      setLastMode(addrRes.mode);

      const [tmRes, restRes, ordersRes, fsRes, cwRes] = await Promise.all([
        api.getTasteMemory(firstId || undefined),
        api.getCampusRestaurants({
          addressId: firstId || undefined,
          filter: "all",
          context: "lunch_pod",
        }),
        api.getOrders(firstId || undefined),
        api.getFlashStash(),
        api.getCommuterWave(),
      ]);

      setTasteMemory(tmRes.data.items ?? []);
      setRestaurants(restRes.data.restaurants ?? []);
      setOrders(ordersRes.data.orders ?? []);
      setFlashStashBoxes(fsRes.data?.boxes ?? fsRes.boxes ?? []);
      setCommuterWave(cwRes.data);
      setLastMode(restRes.mode);
    } catch (err) {
      console.error("Bootstrap error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced live search wired to /api/campus/search
  useEffect(() => {
    if (!searchOverlayOpen) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.campusSearch(q, {
          addressId: selectedAddressId || undefined,
          context: activeContext,
        });
        setSearchResults(res.data.dishes ?? []);
        setLastMode(res.mode);
      } catch (err) {
        console.error("Campus search error:", err);
      } finally {
        setLoading(false);
      }
    }, 280);

  return () => clearTimeout(timer);
  }, [searchQuery, searchOverlayOpen, selectedAddressId, activeContext]);

  // SSE stream for live MCP JSON-RPC logs
  useEffect(() => {
    const es = new EventSource("/api/mcp/stream");

    es.addEventListener("snapshot", (ev) => {
      try {
        const parsed = JSON.parse((ev as MessageEvent).data) as {
          logs: McpLogEvent[];
        };
        setLogs(parsed.logs ?? []);
      } catch {
        // ignore
      }
    });

    es.onmessage = (ev) => {
      try {
        const event = JSON.parse(ev.data) as McpLogEvent;
        setLogs((prev) => [event, ...prev].slice(0, 120));
        setLastMode(event.mode);
      } catch {
        // ignore
      }
    };

  return () => {
      es.close();
    };
  }, []);

  // SSE stream for real-time multi-tab Focus-Pod sync
  useEffect(() => {
    const podEs = new EventSource("/api/campus/pods/stream");

    const applySnapshot = (ev: Event) => {
      try {
        const snap = JSON.parse((ev as MessageEvent).data) as PodsSnapshot;
        setPodsSnapshot(snap);
      } catch {
        // ignore
      }
    };

    podEs.addEventListener("snapshot", applySnapshot);
    podEs.addEventListener("pod_update", applySnapshot);
    podEs.addEventListener("deadline_triggered", applySnapshot);
    podEs.addEventListener("pod_locked", applySnapshot);
    podEs.addEventListener("demo_reset", applySnapshot);
    podEs.addEventListener("photo_drop_complete", (ev) => {
      try {
        const artifact = JSON.parse(
          (ev as MessageEvent).data
        ) as PhotoDropArtifact;
        setActivePhotoDrop(artifact);
      } catch {
        // ignore
      }
    });

    return () => {
      podEs.close();
    };
  }, []);

  // Initial load
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    refreshAuth();
    bootstrapCampusData();
  }, [refreshAuth, bootstrapCampusData]);

  // Listen for Swiggy OAuth popup completion
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.data?.type === "SWIGGY_AUTH_SUCCESS") {
        refreshAuth().then(() => {
          bootstrapCampusData();
        });
      }
    };
    window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
  }, [refreshAuth, bootstrapCampusData]);

  const handleConnectOAuth = () => {
    window.open(
      "http://localhost:4000/api/auth/login",
      "swiggy-oauth",
      "width=520,height=720,menubar=no,toolbar=no"
    );
  };

  const handleLogout = async () => {
    await api.logout();
    await refreshAuth();
  };

  const handleToggleMode = async (mode: McpMode) => {
    const updated = await api.setMode(mode);
    setAuthStatus((prev) => ({ ...prev, mode: updated.mode }));
  };

  const handlePingMcp = async () => {
    setPinging(true);
    try {
      await api.getAddresses();
      await api.campusSearch(searchQuery || "Biryani", {
        addressId: selectedAddressId || undefined,
        context: activeContext,
      });
    } catch (err) {
      console.error("Ping failed:", err);
    } finally {
      setPinging(false);
    }
  };

  const handleSelectContext = async (ctxId: CampusContextId) => {
    setActiveContext(ctxId);
    let targetAddrId = selectedAddressId;
    if (ctxId === "day_scholar_bus") {
      const busAddr = addresses.find(
        (a) =>
          a.addressTag?.toLowerCase().includes("bus") ||
          a.addressLine.toLowerCase().includes("bus")
      );
      if (busAddr) {
        targetAddrId = busAddr.id;
        setSelectedAddressId(busAddr.id);
      }
    } else if (addresses[0]) {
      targetAddrId = addresses[0].id;
      setSelectedAddressId(addresses[0].id);
    }

    await loadRestaurants({
      addressId: targetAddrId,
      filter: activeFilter,
      context: ctxId,
    });
  };

  const handleSelectFilter = async (filter: FeedFilterId) => {
    setActiveFilter(filter);
    await loadRestaurants({
      addressId: selectedAddressId || undefined,
      filter,
      context: activeContext,
    });
  };

  const handleOpenRestaurant = async (restaurantId: string) => {
    setLoading(true);
    try {
      const res = await api.getCampusMenu(restaurantId, {
        addressId: selectedAddressId || undefined,
        context: activeContext,
      });
      setSelectedMenu(res.data);
      setLastMode(res.mode);
    } catch (err) {
      console.error("Failed to open restaurant menu:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRateDish = async (
    dish: { dishId: string; restaurantId: string; dishName: string },
    sentiment: DishSentiment
  ) => {
    try {
      const res = await api.rateDish({
        dishId: dish.dishId,
        restaurantId: dish.restaurantId,
        dishName: dish.dishName,
        sentiment,
      });
      setTasteMemory((prev) =>
        prev.map((it) => (it.dishId === dish.dishId ? res.updatedItem : it))
      );
      // Update restaurant speciality score if visible
      setRestaurants((prev) =>
        prev.map((r) =>
          r.campusSpeciality.dishId === dish.dishId
            ? {
                ...r,
                campusSpeciality: {
                  ...r.campusSpeciality,
                  reorderScore: res.newCampusReorderScore,
                },
              }
            : r
        )
      );
    } catch (err) {
      console.error("Rate dish failed:", err);
    }
  };

  const syncCartWithItems = async (
    restaurantId: string,
    restaurantName: string,
    items: Array<{
      menu_item_id: string;
      quantity: number;
      name?: string;
      price?: number;
      is_veg?: boolean;
    }>
  ) => {
    try {
      const res = await api.updateCampusCart({
        restaurantId,
        restaurantName,
        addressId: selectedAddressId || undefined,
        items,
      });
      setCart(res.data);
      setLastMode(res.mode);
    } catch (err) {
      console.error("Cart update failed:", err);
    }
  };

  const handleAddTasteMemoryItem = async (item: TasteMemoryItem) => {
    const existing =
      cart && cart.restaurantId === item.restaurantId ? cart.items : [];
    const nextMap = new Map<
      string,
      {
        menu_item_id: string;
        quantity: number;
        name?: string;
        price?: number;
        is_veg?: boolean;
      }
    >();

    for (const ei of existing) {
      nextMap.set(ei.menu_item_id, {
        menu_item_id: ei.menu_item_id,
        quantity: ei.quantity,
        name: ei.name,
        is_veg: ei.is_veg,
      });
    }

    const curr = nextMap.get(item.dishId);
    nextMap.set(item.dishId, {
      menu_item_id: item.dishId,
      quantity: (curr?.quantity ?? 0) + 1,
      name: item.dishName,
      price: item.price,
      is_veg: item.isVeg,
    });

    await syncCartWithItems(
      item.restaurantId,
      item.restaurantName,
      Array.from(nextMap.values())
    );
  };

  const handleAddParsedItem = async (item: ParsedMenuItem, delta: number) => {
    const existing =
      cart && cart.restaurantId === item.restaurantId ? cart.items : [];
    const nextMap = new Map<
      string,
      {
        menu_item_id: string;
        quantity: number;
        name?: string;
        price?: number;
        is_veg?: boolean;
      }
    >();

    for (const ei of existing) {
      nextMap.set(ei.menu_item_id, {
        menu_item_id: ei.menu_item_id,
        quantity: ei.quantity,
        name: ei.name,
        is_veg: ei.is_veg,
      });
    }

    const currQty = nextMap.get(item.id)?.quantity ?? 0;
    const nextQty = Math.max(0, currQty + delta);
    if (nextQty === 0) {
      nextMap.delete(item.id);
    } else {
      nextMap.set(item.id, {
        menu_item_id: item.id,
        quantity: nextQty,
        name: item.name,
        price: item.price,
        is_veg: item.isVeg,
      });
    }

    await syncCartWithItems(
      item.restaurantId,
      item.restaurantName,
      Array.from(nextMap.values())
    );
  };

  const handleClearCart = async () => {
    if (!cart) return;
    await syncCartWithItems(cart.restaurantId, cart.restaurantName, []);
  };

  const handleUpdateCartItemQty = async (
    item: CampusCartItem,
    delta: number
  ) => {
    if (!cart) return;
    const nextItems = cart.items
      .map((ci) =>
        ci.menu_item_id === item.menu_item_id
          ? {
              menu_item_id: ci.menu_item_id,
              quantity: Math.max(0, ci.quantity + delta),
              name: ci.name,
              is_veg: ci.is_veg,
            }
          : {
              menu_item_id: ci.menu_item_id,
              quantity: ci.quantity,
              name: ci.name,
              is_veg: ci.is_veg,
            }
      )
      .filter((ci) => ci.quantity > 0);

    await syncCartWithItems(cart.restaurantId, cart.restaurantName, nextItems);
  };

  // --- Pillar 1 Focus-Pod Handlers ---
  const handleJoinPod = async (
    pod: CampusPod,
    paymentMethod: PaymentRail
  ) => {
    const res = await api.joinCampusPod(pod.id, {
      studentName: isPeerMode ? "Peer Student" : "You",
      feeLimit,
      paymentMethod,
      isPeer: isPeerMode,
      cartItem: {
        menu_item_id: pod.topDishId,
        restaurantId: pod.restaurantId,
        restaurantName: pod.restaurantName,
        name: pod.topDishName,
        price: pod.topDishPrice,
        quantity: 1,
      },
    });
    setPodsSnapshot(res.data);
  };

  const handleJoinPodFromCart = async (paymentMethod: PaymentRail) => {
    if (!cart || !podsSnapshot) return;
    const targetPod =
      podsSnapshot.pods.find((p) => p.restaurantId === cart.restaurantId) ??
      podsSnapshot.pods[0];
    if (!targetPod) return;

    const firstItem = cart.items[0];
    const res = await api.joinCampusPod(targetPod.id, {
      studentName: isPeerMode ? "Peer Student" : "You",
      feeLimit,
      paymentMethod,
      isPeer: isPeerMode,
      cartItem: firstItem
        ? {
            menu_item_id: firstItem.menu_item_id,
            restaurantId: cart.restaurantId,
            restaurantName: cart.restaurantName,
            name: firstItem.name,
            price: firstItem.final_price || firstItem.subtotal,
            quantity: firstItem.quantity,
          }
        : undefined,
    });
    setPodsSnapshot(res.data);
  };

  const handleTriggerDeadline = async (opts: {
    forceNoSwitchOption: boolean;
    simulatePriceChange: boolean;
  }) => {
    const targetPod =
      podsSnapshot?.pods.find((p) => p.id === "pod-short-biryani") ??
      podsSnapshot?.pods[1] ??
      podsSnapshot?.pods[0];
    if (!targetPod) return;

    const res = await api.triggerPodDeadline(targetPod.id, {
      feeLimit,
      forceNoSwitchOption: opts.forceNoSwitchOption,
      simulatePriceChange: opts.simulatePriceChange,
    });
    setPodsSnapshot(res.data);
  };

  const handleResolveDeadline = async (
    action: "order_anyway" | "smart_switch" | "cancel" | "timeout_auto_cancel",
    options?: { targetPodId?: string; confirmPriceChange?: boolean }
  ) => {
    const podId =
      podsSnapshot?.activeDeadline?.podId || "pod-short-biryani";
    const res = await api.resolvePodDeadline(podId, {
      action,
      targetPodId: options?.targetPodId,
      confirmPriceChange: options?.confirmPriceChange,
    });
    setPodsSnapshot(res.snapshot);

    if (!res.requiresPriceConfirmation) {
      if (action === "timeout_auto_cancel" || action === "cancel") {
        setDeadlineToast("Auto-cancelled · ₹40 hold released · You paid ₹0");
        setTimeout(() => setDeadlineToast(null), 5000);
      } else if (action === "smart_switch") {
        setActiveTab("pods");
      }
    }
    return res;
  };

  const handleSimulatePeerJoin = async () => {
    const targetPod =
      podsSnapshot?.pods.find((p) => p.id === podsSnapshot.activePodId) ??
      podsSnapshot?.pods.find((p) => p.id === "pod-forming-chicken-rice") ??
      podsSnapshot?.pods[0];
    if (!targetPod) return;

    const peerNames = ["Neha", "Vikram", "Ananya", "Siddharth"];
    const nextName =
      peerNames.find(
        (n) => !targetPod.members.some((m) => m.name === n)
      ) || `Student ${targetPod.members.length + 1}`;

    const res = await api.joinCampusPod(targetPod.id, {
      studentName: nextName,
      feeLimit: 25,
      paymentMethod: "swiggy_money",
      isPeer: true,
    });
    setPodsSnapshot(res.data);
  };

  const handleLockAndCapture = async () => {
    const targetPodId =
      podsSnapshot?.activePodId ||
      podsSnapshot?.pods[0]?.id ||
      "pod-forming-chicken-rice";
    const res = await api.lockAndCapturePod(targetPodId);
    setPodsSnapshot(res.data);
    setActiveTab("pods");
  };

  const handleToggleOffPeak = async () => {
    const next = !podsSnapshot?.offPeakMode;
    const res = await api.setOffPeakMode(next);
    setPodsSnapshot(res.data);
    setActiveTab("pods");
  };

  const handleResetDemo = async () => {
    const res = await api.resetCampusPods();
    setPodsSnapshot(res.data);
    setDeadlineToast(null);
    setCart(null);
    setActivePhotoDrop(null);
    setZeroSignalOffline(false);
    setSignalRestoredNotice(null);
    const [fsRes, cwRes] = await Promise.all([
      api.getFlashStash(),
      api.getCommuterWave(),
    ]);
    setFlashStashBoxes(fsRes.data?.boxes ?? fsRes.boxes ?? []);
    setPendingFlashOrder(null);
    setCommuterWave(cwRes.data);
  };

  // --- Pillar 3, Pillar 4 & Commuter Wave Handlers ---
  const handleReserveFlashBox = async (box: FlashStashBox) => {
    const res = await api.reserveFlashStashBox(box.id);
    setFlashStashBoxes(res.boxes);
    setPendingFlashOrder({ box: res.box, photoDrop: res.photoDrop });
  };

  const handleDispatchFlashOrder = () => {
    if (!pendingFlashOrder) return;
    setActivePhotoDrop(pendingFlashOrder.photoDrop);
    setPendingFlashOrder(null);
  };

  const handleOpenUnitEconomicsRecap = () => {
    setSelectedMenu(null);
    setActivePhotoDrop(null);
    setActiveTab("account");
  };

  const handleTriggerPhotoDropUnderCap = async () => {
    const res = await api.completePhotoDrop({
      orderId: "SWG-8421",
      orderTotal: 148,
      dropPoint: "Hostel Block B Reception",
    });
    setActivePhotoDrop(res.data);
  };

  const handleTestOtpOverCap = async () => {
    const res = await api.dispatchPhotoDrop({
      orderId: "SWG-9920",
      orderTotal: 320,
      dropPoint: "Hostel Block B Reception",
    });
    setActivePhotoDrop(res.data);
  };

  const handleToggleZeroSignal = () => {
    setZeroSignalOffline((prev) => {
      const next = !prev;
      if (!next && activePhotoDrop) {
        setSignalRestoredNotice(
          `Signal restored — Photo Drop synced at ${activePhotoDrop.dropPoint}`
        );
      }
      return next;
    });
  };

  const handleCompletePhotoDrop = async () => {
    if (!activePhotoDrop) return;
    const res = await api.completePhotoDrop({
      orderId: activePhotoDrop.orderId,
      orderTotal: activePhotoDrop.orderTotal,
      dropPoint: activePhotoDrop.dropPoint,
    });
    setActivePhotoDrop(res.data);
  };

  const handleSwitchBusMode = async () => {
    await handleSelectContext("day_scholar_bus");
    setSelectedMenu(null);
    setActiveTab("pods");
    setPodsSubTab("commuter");
  };

  const handleCommuterAction = async (
    action: "delay_8m_prefire" | "delay_25m_prefire" | "delay_10m_postfire"
  ) => {
    setSelectedMenu(null);
    setActiveTab("pods");
    setPodsSubTab("commuter");
    const res = await api.simulateCommuterWave(action);
    setCommuterWave(res.data);
  };

  const handleSimulatePostOrderRating = () => {
    const target = tasteMemory[0] ?? {
      dishId: "item_101",
      restaurantId: "rest_cbe_kovai_wok",
      dishName: "Chicken Fried Rice",
    };
    setRatingPromptDish({
      dishId: target.dishId,
      restaurantId: target.restaurantId,
      dishName: target.dishName,
    });
  };

  const handlePostReview = async (payload: {
    restaurantId: string;
    dishId: string;
    dishName: string;
    rating: number;
    sentiment: DishSentiment;
    comment: string;
  }) => {
    const res = await api.postCampusReview(payload);
    setSelectedMenu((prev) =>
      prev && prev.restaurant.id === payload.restaurantId
        ? {
            ...prev,
            campusReviews: res.campusReviews,
            whatsGoodSummary: res.whatsGoodSummary,
          }
        : prev
    );
    // Sync Taste Memory & restaurant reorder score
    const tmRes = await api.getTasteMemory(selectedAddressId || undefined);
    setTasteMemory(tmRes.data.items ?? []);
    setRestaurants((prev) =>
      prev.map((r) =>
        r.campusSpeciality.dishId === payload.dishId
          ? {
              ...r,
              campusSpeciality: {
                ...r.campusSpeciality,
                reorderScore: res.newCampusReorderScore,
              },
            }
          : r
      )
    );
  };

  const handleSubmitQuickCheckIn = async (payload: {
    restaurantId: string;
    dishId: string;
    dishName: string;
    rating: number;
    sentiment: DishSentiment;
    comment: string;
  }) => {
    await Promise.all([
      handlePostReview(payload),
      handleRateDish(
        {
          dishId: payload.dishId,
          restaurantId: payload.restaurantId,
          dishName: payload.dishName,
        },
        payload.sentiment
      ),
    ]);
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0F17] text-slate-100 flex flex-col lg:flex-row">
      {/* Left Column (~45% width): Centered Realistic Mobile Device Frame */}
      <section className="w-full lg:w-[45%] flex flex-col items-center justify-center p-4 lg:p-6 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-[#0B0F17] to-[#0B0F17]">
        <MobileDeviceFrame
          contextId={activeContext}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          addresses={addresses}
          selectedAddressId={selectedAddressId}
          onSelectAddress={(id) => {
            setSelectedAddressId(id);
            loadRestaurants({ addressId: id });
          }}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          searchResults={searchResults}
          searchOverlayOpen={searchOverlayOpen}
          onCloseSearchOverlay={() => setSearchOverlayOpen(false)}
          onOpenSearchOverlay={() => setSearchOverlayOpen(true)}
          tasteMemory={tasteMemory}
          onRateDish={handleRateDish}
          activeFilter={activeFilter}
          onSelectFilter={handleSelectFilter}
          restaurants={restaurants}
          selectedMenu={selectedMenu}
          onOpenRestaurant={handleOpenRestaurant}
          onCloseRestaurant={() => setSelectedMenu(null)}
          orders={orders}
          cart={cart}
          onAddTasteMemoryItem={handleAddTasteMemoryItem}
          onAddParsedItem={handleAddParsedItem}
          onUpdateCartItemQty={handleUpdateCartItemQty}
          onClearCart={handleClearCart}
          podsSnapshot={podsSnapshot}
          feeLimit={feeLimit}
          onChangeFeeLimit={setFeeLimit}
          onJoinPod={handleJoinPod}
          onJoinPodFromCart={handleJoinPodFromCart}
          onResolveDeadline={handleResolveDeadline}
          deadlineToast={deadlineToast}
          onDismissDeadlineToast={() => setDeadlineToast(null)}
          isPeerMode={isPeerMode}
          flashStashBoxes={flashStashBoxes}
          onReserveFlashBox={handleReserveFlashBox}
          pendingFlashOrder={pendingFlashOrder}
          onDispatchFlashOrder={handleDispatchFlashOrder}
          activePhotoDrop={activePhotoDrop}
          onClosePhotoDrop={() => setActivePhotoDrop(null)}
          onCompletePhotoDrop={handleCompletePhotoDrop}
          zeroSignalOffline={zeroSignalOffline}
          signalRestoredNotice={signalRestoredNotice}
          onDismissRestoredNotice={() => setSignalRestoredNotice(null)}
          commuterWave={commuterWave}
          podsSubTab={podsSubTab}
          onChangePodsSubTab={setPodsSubTab}
          onOpenPhotoArtifact={(art) => setActivePhotoDrop(art)}
          onPostReview={handlePostReview}
          onSubmitQuickCheckIn={handleSubmitQuickCheckIn}
          loading={loading}
          lastMode={lastMode}
          ratingPromptDish={ratingPromptDish}
          onDismissRatingPrompt={() => setRatingPromptDish(null)}
        />
      </section>

      {/* Right Column (~55% width): Dark-Slate Swiggy MCP Tool-Call Inspector & Demo Director */}
      <section className="w-full lg:w-[55%] h-[780px] lg:h-screen p-4 lg:p-6 flex flex-col">
        <McpInspectorPanel
          authStatus={authStatus}
          logs={logs}
          activeContext={activeContext}
          onSelectContext={handleSelectContext}
          onConnectOAuth={handleConnectOAuth}
          onLogout={handleLogout}
          onToggleMode={handleToggleMode}
          onPingMcp={handlePingMcp}
          onSimulatePostOrderRating={handleSimulatePostOrderRating}
          onTriggerDeadline={handleTriggerDeadline}
          onSimulatePeerJoin={handleSimulatePeerJoin}
          onLockAndCapture={handleLockAndCapture}
          onToggleOffPeak={handleToggleOffPeak}
          offPeakMode={Boolean(podsSnapshot?.offPeakMode)}
          onResetDemo={handleResetDemo}
          onTriggerPhotoDropUnderCap={handleTriggerPhotoDropUnderCap}
          onTestOtpOverCap={handleTestOtpOverCap}
          zeroSignalOffline={zeroSignalOffline}
          onToggleZeroSignal={handleToggleZeroSignal}
          onSwitchBusMode={handleSwitchBusMode}
          onCommuterAction={handleCommuterAction}
          onOpenUnitEconomicsRecap={handleOpenUnitEconomicsRecap}
          onClearLogs={async () => {
            await api.clearLogs();
            setLogs([]);
          }}
          pinging={pinging}
        />
      </section>
    </div>
  );
}

export default App;
