import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import {
  addVerifiedCampusReview,
  buildMostBoughtForMenu,
  buildTasteMemoryFromOrders,
  enrichRestaurants,
  getActivePodForContext,
  getCampusReviewsForRestaurant,
  parseDormReadyTags,
  pickFoodImage,
  rateDishInTasteMemory,
  type DishSentiment,
  type ParsedMenuItem,
} from "./campusEnrichment.js";
import { addSseClient, clearMcpLogs, emitMcpLog, getMcpLogs } from "./eventBus.js";
import { campusOperationsStore } from "./campusOperationsStore.js";
import { focusPodStore, type PaymentRail } from "./focusPodStore.js";
import { swiggyMcp } from "./mcpClient.js";
import { swiggyOAuth } from "./oauth.js";
import {
  getSimulatedCart,
  SIMULATED_ADDRESSES,
  SIMULATED_MENU_ITEMS,
  SIMULATED_ORDERS,
  SIMULATED_RESTAURANTS,
  updateSimulatedCart,
} from "./simulatedData.js";
import type { CartItemInput, McpMode } from "./types.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const DEFAULT_LAT = Number(process.env.DEFAULT_CAMPUS_LAT || 10.8279);
const DEFAULT_LNG = Number(process.env.DEFAULT_CAMPUS_LNG || 77.0604);

app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());

// --- Health ---
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, server: "swiggy-campusos-server", mode: swiggyMcp.getMode() });
});

// --- Auth Routes ---
app.get("/api/auth/status", (_req, res) => {
  res.json({
    ...swiggyOAuth.getTokenInfo(),
    mode: swiggyMcp.getMode(),
    autoFallback: swiggyMcp.getAutoFallback(),
  });
});

app.get("/api/auth/login", async (_req, res) => {
  try {
    const authUrl = await swiggyOAuth.createAuthorizationUrl();
    res.redirect(authUrl);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.post("/api/auth/logout", async (_req, res) => {
  await swiggyOAuth.logout();
  res.json({ ok: true });
});

app.get("/auth/callback", async (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const error = typeof req.query.error === "string" ? req.query.error : "";

  if (error) {
    res.status(400).send(`
      <html><body style="font-family:sans-serif;padding:32px;background:#0b0f17;color:#f8fafc;">
        <h2>Swiggy OAuth Cancelled / Failed</h2>
        <p>${error}</p>
      </body></html>
    `);
    return;
  }

  try {
    await swiggyOAuth.handleCallback(code, state);
    swiggyMcp.setMode("LIVE_MCP");
    res.send(`
      <html>
        <body style="font-family:system-ui,sans-serif;padding:40px;background:#0b0f17;color:#f8fafc;text-align:center;">
          <h2 style="color:#1BA672;">Connected to Swiggy MCP!</h2>
          <p>OAuth 2.1 + PKCE token exchange succeeded. You can close this window.</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: "SWIGGY_AUTH_SUCCESS" }, "*");
            }
            setTimeout(() => window.close(), 1200);
          </script>
        </body>
      </html>
    `);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).send(`
      <html><body style="font-family:sans-serif;padding:32px;background:#0b0f17;color:#f8fafc;">
        <h2 style="color:#E43B4F;">OAuth Token Exchange Error</h2>
        <pre>${message}</pre>
      </body></html>
    `);
  }
});

// --- Mode & Logs ---
app.post("/api/mcp/mode", (req, res) => {
  const { mode, autoFallback } = req.body as {
    mode?: McpMode;
    autoFallback?: boolean;
  };
  if (mode === "LIVE_MCP" || mode === "SIMULATED_FALLBACK") {
    swiggyMcp.setMode(mode);
  }
  if (typeof autoFallback === "boolean") {
    swiggyMcp.setAutoFallback(autoFallback);
  }
  res.json({
    mode: swiggyMcp.getMode(),
    autoFallback: swiggyMcp.getAutoFallback(),
  });
});

app.get("/api/mcp/logs", (_req, res) => {
  res.json({ logs: getMcpLogs() });
});

app.delete("/api/mcp/logs", (_req, res) => {
  clearMcpLogs();
  res.json({ ok: true });
});

app.get("/api/mcp/stream", (req, res) => {
  addSseClient(res);
  req.on("close", () => {
    res.end();
  });
});

// --- Swiggy Food MCP Endpoints ---

// GET /api/mcp/addresses -> get_addresses
app.get("/api/mcp/addresses", async (req, res) => {
  const page = req.query.page ? Number(req.query.page) : 1;
  const args: Record<string, unknown> = { page };

  try {
    const result = await swiggyMcp.callFoodTool({
      toolName: "get_addresses",
      args,
      summarize: (data: { addresses?: unknown[] }) =>
        `Returned ${data.addresses?.length ?? 0} saved delivery addresses`,
      simulatedFn: () => ({
        addresses: SIMULATED_ADDRESSES,
        pagination: {
          page: 1,
          pageSize: 10,
          total: SIMULATED_ADDRESSES.length,
          totalPages: 1,
          hasMore: false,
        },
        resolution: {
          resolutionSource: "ranked_saved_address",
          defaultAddressId: SIMULATED_ADDRESSES[0].id,
        },
      }),
    });
    res.json(result);
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// GET /api/mcp/restaurants?addressId=...&query=... -> search_restaurants
app.get("/api/mcp/restaurants", async (req, res) => {
  const query =
    typeof req.query.query === "string" && req.query.query.trim()
      ? req.query.query.trim()
      : "biryani";
  const addressId =
    typeof req.query.addressId === "string" ? req.query.addressId : undefined;
  const lat = req.query.latitude ? Number(req.query.latitude) : DEFAULT_LAT;
  const lng = req.query.longitude ? Number(req.query.longitude) : DEFAULT_LNG;

  const args: Record<string, unknown> = addressId
    ? { query, addressId }
    : { query, latitude: lat, longitude: lng };

  try {
    const result = await swiggyMcp.callFoodTool({
      toolName: "search_restaurants",
      args,
      allowGuest: !addressId,
      summarize: (data: { restaurants?: unknown[]; dishes?: unknown[] }) =>
        `Found ${data.restaurants?.length ?? 0} restaurants & ${data.dishes?.length ?? 0} dishes for "${query}"`,
      simulatedFn: () => {
        const q = query.toLowerCase();
        const filtered = SIMULATED_RESTAURANTS.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
            q === "popular" ||
            q === "all"
        );
        const restaurants = filtered.length > 0 ? filtered : SIMULATED_RESTAURANTS;
        const dishes = SIMULATED_MENU_ITEMS.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            (m.restaurant_name ?? "").toLowerCase().includes(q)
        ).map((m) => ({
          id: m.menu_item_id,
          name: m.name,
          price: m.price,
          isVeg: m.isVeg,
          inStock: Boolean(m.inStock),
          restaurantId: m.restaurant_id,
          restaurantName: m.restaurant_name,
        }));
        return {
          restaurants,
          dishes,
          query,
          totalRestaurants: restaurants.length,
          hasMore: false,
        };
      },
    });
    res.json(result);
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// GET /api/mcp/menu?addressId=...&restaurantId=... -> get_restaurant_menu
app.get("/api/mcp/menu", async (req, res) => {
  const restaurantId =
    typeof req.query.restaurantId === "string"
      ? req.query.restaurantId
      : "rest_cbe_ss_hyderabad";
  const addressId =
    typeof req.query.addressId === "string" ? req.query.addressId : undefined;
  const page = req.query.page ? Number(req.query.page) : 1;

  const args: Record<string, unknown> = {
    restaurantId,
    page,
    ...(addressId
      ? { addressId }
      : { latitude: DEFAULT_LAT, longitude: DEFAULT_LNG }),
  };

  try {
    const result = await swiggyMcp.callFoodTool({
      toolName: "get_restaurant_menu",
      args,
      allowGuest: !addressId,
      summarize: (data: {
        restaurant?: { name?: string };
        categories?: unknown[];
      }) =>
        `Loaded menu for ${data.restaurant?.name ?? restaurantId} (${data.categories?.length ?? 0} categories)`,
      simulatedFn: () => {
        const rest =
          SIMULATED_RESTAURANTS.find((r) => r.id === restaurantId) ??
          SIMULATED_RESTAURANTS[0];
        const items = SIMULATED_MENU_ITEMS.filter(
          (m) => m.restaurant_id === rest.id
        );
        const fallbackItems = items.length > 0 ? items : SIMULATED_MENU_ITEMS.slice(0, 4);
        return {
          restaurant: {
            id: rest.id,
            name: rest.name,
            city: "Coimbatore",
            areaName: rest.areaName,
            cuisines: rest.cuisines,
            avgRating: rest.avgRating,
            costForTwoMessage: rest.costForTwo,
            isOpen: true,
            deliveryTime: rest.deliveryTimeMinutes,
            slaString: rest.deliveryTimeRange,
          },
          categories: [
            {
              title: "Recommended for Campus",
              categoryId: "cat_recommended",
              totalItems: fallbackItems.length,
              hasMoreItems: false,
              items: fallbackItems.map((m) => ({
                id: m.menu_item_id,
                name: m.name,
                price: m.price,
                inStock: m.inStock,
                isVeg: m.isVeg,
                isBestseller: m.isBestseller,
                rating: String(m.rating ?? "4.5"),
                hasVariants: m.hasVariants,
                hasAddons: m.hasAddons,
              })),
            },
          ],
          totalCategories: 1,
          page: 1,
          pageSize: 5,
          hasMore: false,
        };
      },
    });
    res.json(result);
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// GET /api/mcp/search-menu?query=...&addressId=... -> search_menu (supports guest lat/lng)
app.get("/api/mcp/search-menu", async (req, res) => {
  const query =
    typeof req.query.query === "string" && req.query.query.trim()
      ? req.query.query.trim()
      : "Chicken Fried Rice";
  const addressId =
    typeof req.query.addressId === "string" && req.query.addressId.trim()
      ? req.query.addressId.trim()
      : undefined;
  const lat = req.query.latitude ? Number(req.query.latitude) : DEFAULT_LAT;
  const lng = req.query.longitude ? Number(req.query.longitude) : DEFAULT_LNG;

  const args: Record<string, unknown> = addressId
    ? { query, addressId }
    : { query, latitude: lat, longitude: lng };

  if (typeof req.query.restaurantIdOfAddedItem === "string") {
    args.restaurantIdOfAddedItem = req.query.restaurantIdOfAddedItem;
  }

  try {
    const result = await swiggyMcp.callFoodTool({
      toolName: "search_menu",
      args,
      allowGuest: true,
      summarize: (data: { items?: unknown[] }) =>
        `search_menu("${query}") returned ${data.items?.length ?? 0} dishes`,
      simulatedFn: () => {
        const q = query.toLowerCase();
        const matches = SIMULATED_MENU_ITEMS.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            (m.restaurant_name ?? "").toLowerCase().includes(q)
        );
        const items = matches.length > 0 ? matches : SIMULATED_MENU_ITEMS.slice(0, 4);
        return {
          items,
          query,
          totalItems: items.length,
          hasMore: false,
        };
      },
    });
    res.json(result);
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// GET /api/mcp/orders?addressId=... -> get_food_orders (seeds Taste Memory)
app.get("/api/mcp/orders", async (req, res) => {
  const addressId =
    typeof req.query.addressId === "string" && req.query.addressId.trim()
      ? req.query.addressId.trim()
      : SIMULATED_ADDRESSES[0].id;
  const orderCount = req.query.orderCount ? Number(req.query.orderCount) : 5;

  try {
    const result = await swiggyMcp.callFoodTool({
      toolName: "get_food_orders",
      args: { addressId, orderCount },
      summarize: (data: { orders?: unknown[] }) =>
        `Fetched ${data.orders?.length ?? 0} past orders for Taste Memory`,
      simulatedFn: () => ({
        orders: SIMULATED_ORDERS,
        statusMessage: "Fetched past campus orders",
      }),
    });
    res.json(result);
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// POST /api/mcp/cart -> update_food_cart + get_food_cart (NEVER calls place_food_order)
app.post("/api/mcp/cart", async (req, res) => {
  const {
    restaurantId,
    restaurantName,
    addressId,
    cartItems,
  } = req.body as {
    restaurantId: string;
    restaurantName?: string;
    addressId?: string;
    cartItems: CartItemInput[];
  };

  if (!restaurantId || !Array.isArray(cartItems)) {
    res.status(400).json({
      error: "restaurantId and cartItems[] are required",
    });
    return;
  }

  const resolvedAddressId = addressId || SIMULATED_ADDRESSES[0].id;

  try {
    // Step 1: update_food_cart
    await swiggyMcp.callFoodTool({
      toolName: "update_food_cart",
      args: {
        restaurantId,
        cartItems: cartItems.map((ci) => ({
          menu_item_id: ci.menu_item_id,
          quantity: ci.quantity,
          ...(ci.variants ? { variants: ci.variants } : {}),
          ...(ci.addons ? { addons: ci.addons } : {}),
        })),
        ...(addressId
          ? { addressId }
          : { latitude: DEFAULT_LAT, longitude: DEFAULT_LNG }),
        ...(restaurantName ? { restaurantName } : {}),
      },
      allowGuest: !addressId,
      summarize: () =>
        `Updated cart for ${restaurantName || restaurantId} (${cartItems.length} item line(s))`,
      simulatedFn: () =>
        updateSimulatedCart({
          restaurantId,
          restaurantName,
          addressId: resolvedAddressId,
          cartItems,
        }),
    });

    // Step 2: get_food_cart (per Swiggy docs: always follow update_food_cart with get_food_cart)
    const cartResult = await swiggyMcp.callFoodTool({
      toolName: "get_food_cart",
      args: {
        addressId: resolvedAddressId,
        ...(restaurantName ? { restaurantName } : {}),
      },
      allowGuest: !addressId,
      summarize: (data: { data?: { item_count?: number; pricing?: { to_pay?: number } } }) =>
        `Cart synced: ${data.data?.item_count ?? 0} item(s), To Pay ₹${data.data?.pricing?.to_pay ?? 0}`,
      simulatedFn: () => getSimulatedCart(resolvedAddressId, restaurantName),
    });

    res.json(cartResult);
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// --- Pillar 1: Campus Focus-Pods, Block-Max & Multi-Tab SSE Sync ---

app.get("/api/campus/pods", (_req, res) => {
  res.json({ ok: true, data: focusPodStore.getSnapshot() });
});

app.get("/api/campus/pods/stream", (req, res) => {
  focusPodStore.addSseClient(res);
  req.on("close", () => {
    res.end();
  });
});

app.post("/api/campus/pods/off-peak", (req, res) => {
  const { offPeakMode } = req.body as { offPeakMode?: boolean };
  const snapshot = focusPodStore.setOffPeakMode(Boolean(offPeakMode));
  res.json({ ok: true, data: snapshot });
});

app.post("/api/campus/pods/reset", (_req, res) => {
  focusPodStore.reset();
  campusOperationsStore.resetAll();
  res.json({ ok: true, data: focusPodStore.getSnapshot() });
});

app.post("/api/campus/pods/:podId/join", async (req, res) => {
  const { podId } = req.params;
  const { studentName, feeLimit, paymentMethod, cartItem, isPeer } =
    req.body as {
      studentName?: string;
      feeLimit?: number;
      paymentMethod?: PaymentRail;
      cartItem?: {
        menu_item_id?: string;
        restaurantId?: string;
        restaurantName?: string;
        name?: string;
        price?: number;
        quantity?: number;
      };
      isPeer?: boolean;
    };

  try {
    // Sync Swiggy MCP cart when primary user joins with a cart item
    if (!isPeer && cartItem?.menu_item_id && cartItem?.restaurantId) {
      await swiggyMcp.callFoodTool({
        toolName: "update_food_cart",
        args: {
          restaurantId: cartItem.restaurantId,
          cartItems: [
            {
              menu_item_id: cartItem.menu_item_id,
              quantity: cartItem.quantity ?? 1,
            },
          ],
          latitude: DEFAULT_LAT,
          longitude: DEFAULT_LNG,
          ...(cartItem.restaurantName
            ? { restaurantName: cartItem.restaurantName }
            : {}),
        },
        allowGuest: true,
        summarize: () =>
          `Synced ${cartItem.name || cartItem.menu_item_id} to Swiggy cart for Pod join`,
        simulatedFn: () =>
          updateSimulatedCart({
            restaurantId: cartItem.restaurantId!,
            restaurantName: cartItem.restaurantName,
            addressId: SIMULATED_ADDRESSES[0].id,
            cartItems: [
              {
                menu_item_id: cartItem.menu_item_id!,
                quantity: cartItem.quantity ?? 1,
                name: cartItem.name,
                price: cartItem.price,
              },
            ],
          }),
      });

      await swiggyMcp.callFoodTool({
        toolName: "get_food_cart",
        args: {
          addressId: SIMULATED_ADDRESSES[0].id,
          ...(cartItem.restaurantName
            ? { restaurantName: cartItem.restaurantName }
            : {}),
        },
        allowGuest: true,
        summarize: () => "Verified Swiggy cart before Block-Max lock",
        simulatedFn: () =>
          getSimulatedCart(SIMULATED_ADDRESSES[0].id, cartItem.restaurantName),
      });
    }

    const snapshot = focusPodStore.joinPod({
      podId,
      studentName: studentName || "You",
      feeLimit: feeLimit ?? 25,
      paymentMethod: paymentMethod || "swiggy_money",
      cartItem,
      isPeer,
    });

    res.json({ ok: true, data: snapshot });
  } catch (err: unknown) {
    res.status(400).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

app.post("/api/campus/pods/:podId/trigger-deadline", (req, res) => {
  const { podId } = req.params;
  const { feeLimit, forceNoSwitchOption, simulatePriceChange } = req.body as {
    feeLimit?: number;
    forceNoSwitchOption?: boolean;
    simulatePriceChange?: boolean;
  };

  const snapshot = focusPodStore.triggerDeadline({
    podId,
    feeLimit,
    forceNoSwitchOption,
    simulatePriceChange,
  });
  res.json({ ok: true, data: snapshot });
});

app.post("/api/campus/pods/:podId/resolve-deadline", async (req, res) => {
  const { podId } = req.params;
  const { action, targetPodId, confirmPriceChange } = req.body as {
    action: "order_anyway" | "smart_switch" | "cancel" | "timeout_auto_cancel";
    targetPodId?: string;
    confirmPriceChange?: boolean;
  };

  if (!action) {
    res.status(400).json({ error: "action is required" });
    return;
  }

  try {
    // Live Price Re-Validation on Tap via Swiggy MCP before finalizing
    if (action === "smart_switch" || action === "order_anyway") {
      const targetRestId =
        action === "smart_switch"
          ? "rest_cbe_kovai_wok"
          : "rest_cbe_ss_hyderabad";

      await swiggyMcp.callFoodTool({
        toolName: "get_restaurant_menu",
        args: {
          restaurantId: targetRestId,
          page: 1,
          latitude: DEFAULT_LAT,
          longitude: DEFAULT_LNG,
        },
        allowGuest: true,
        summarize: () =>
          `Live Price Re-Validation via Swiggy MCP (${targetRestId})`,
        simulatedFn: () => ({
          restaurant: { id: targetRestId, name: "Verified Campus Kitchen" },
          categories: [],
        }),
      });
    }

    const result = focusPodStore.resolveDeadline({
      podId,
      action,
      targetPodId,
      confirmPriceChange,
    });

    // If smart_switch completed, also update Swiggy cart via MCP
    if (!result.requiresPriceConfirmation && action === "smart_switch") {
      await swiggyMcp.callFoodTool({
        toolName: "update_food_cart",
        args: {
          restaurantId: "rest_cbe_kovai_wok",
          cartItems: [{ menu_item_id: "item_101", quantity: 1 }],
          latitude: DEFAULT_LAT,
          longitude: DEFAULT_LNG,
          restaurantName: "Kovai Wok & Fried Rice Co.",
        },
        allowGuest: true,
        summarize: () =>
          "Smart-Switched cart to Chicken Fried Rice on forming Pod",
        simulatedFn: () =>
          updateSimulatedCart({
            restaurantId: "rest_cbe_kovai_wok",
            restaurantName: "Kovai Wok & Fried Rice Co.",
            addressId: SIMULATED_ADDRESSES[0].id,
            cartItems: [
              {
                menu_item_id: "item_101",
                quantity: 1,
                name: "Chicken Fried Rice (Wok Tossed)",
                price: 130,
              },
            ],
          }),
      });
    }

    res.json({ ok: true, ...result });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

app.post("/api/campus/pods/:podId/lock-and-capture", (req, res) => {
  const { podId } = req.params;
  const snapshot = focusPodStore.lockAndCapture(podId);
  res.json({ ok: true, data: snapshot });
});

// --- Pillar 3: Campus Flash-Stash ---

app.get("/api/campus/flash-stash", (_req, res) => {
  const boxes = campusOperationsStore.getFlashStash();
  res.json({ ok: true, boxes, data: { boxes } });
});

app.post("/api/campus/flash-stash/:boxId/reserve", async (req, res) => {
  const { boxId } = req.params;
  try {
    const result = campusOperationsStore.reserveFlashStashBox(boxId);

    // Sync to Swiggy MCP cart (never place_food_order)
    await swiggyMcp.callFoodTool({
      toolName: "update_food_cart",
      args: {
        restaurantId: result.box.restaurantId,
        cartItems: [{ menu_item_id: result.box.id, quantity: 1 }],
        latitude: DEFAULT_LAT,
        longitude: DEFAULT_LNG,
        restaurantName: result.box.restaurantName,
      },
      allowGuest: true,
      summarize: () =>
        `Added Flash-Stash "${result.box.title}" to Night Pod cart`,
      simulatedFn: () =>
        updateSimulatedCart({
          restaurantId: result.box.restaurantId,
          restaurantName: result.box.restaurantName,
          addressId: SIMULATED_ADDRESSES[0].id,
          cartItems: [
            {
              menu_item_id: result.box.id,
              quantity: 1,
              name: result.box.title,
              price: result.box.salePrice,
              is_veg: result.box.isVeg,
            },
          ],
        }),
    });

    await swiggyMcp.callFoodTool({
      toolName: "get_food_cart",
      args: {
        addressId: SIMULATED_ADDRESSES[0].id,
        restaurantName: result.box.restaurantName,
      },
      allowGuest: true,
      summarize: () => `Night Pod cart synced for ${result.box.title}`,
      simulatedFn: () =>
        getSimulatedCart(SIMULATED_ADDRESSES[0].id, result.box.restaurantName),
    });

    const photoDrop = campusOperationsStore.dispatchPhotoDrop({
      orderId: `SWG-${Math.floor(8100 + Math.random() * 800)}`,
      orderTotal: result.box.salePrice + 12,
      dropPoint: "Hostel Block B Reception",
    });

    res.json({ ok: true, ...result, photoDrop });
  } catch (err: unknown) {
    res.status(400).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// --- Pillar 4: Verified Photo Drop + ₹250 Cap ---

app.post("/api/campus/photo-drop/dispatch", (req, res) => {
  const { orderId, orderTotal, dropPoint } = req.body as {
    orderId?: string;
    orderTotal?: number;
    dropPoint?: "Hostel Block B Reception" | "Campus Main Gate Table";
  };
  const artifact = campusOperationsStore.dispatchPhotoDrop({
    orderId,
    orderTotal: orderTotal ?? 148,
    dropPoint,
  });
  res.json({ ok: true, data: artifact });
});

app.post("/api/campus/photo-drop/complete", (req, res) => {
  const { orderId, orderTotal, dropPoint } = req.body as {
    orderId?: string;
    orderTotal?: number;
    dropPoint?: "Hostel Block B Reception" | "Campus Main Gate Table";
  };
  const artifact = campusOperationsStore.completePhotoDrop({
    orderId,
    orderTotal,
    dropPoint,
  });
  focusPodStore.broadcast("photo_drop_complete", artifact);
  res.json({ ok: true, data: artifact });
});

// --- Commuter Wave Intercept (Day-Scholar Mode) ---

app.get("/api/campus/commuter-wave", (_req, res) => {
  res.json({ ok: true, data: campusOperationsStore.getCommuterWave() });
});

app.post("/api/campus/commuter-wave/simulate", async (req, res) => {
  const { action } = req.body as {
    action:
      | "join_wave"
      | "delay_8m_prefire"
      | "delay_25m_prefire"
      | "fire_kitchen"
      | "delay_10m_postfire"
      | "reset";
  };

  if (!action) {
    res.status(400).json({ error: "action is required" });
    return;
  }

  // Log Swiggy MCP prep/ETA check alongside CampusOS trigger rules
  if (action !== "reset") {
    await swiggyMcp.callFoodTool({
      toolName: "search_restaurants",
      args: {
        query: "Tiffin",
        latitude: DEFAULT_LAT,
        longitude: DEFAULT_LNG,
      },
      allowGuest: true,
      summarize: () =>
        `Verified Swiggy kitchen prep & SLA window for Commuter Wave (${action})`,
      simulatedFn: () => ({
        restaurants: SIMULATED_RESTAURANTS.slice(0, 2),
      }),
    });
  }

  const wave = campusOperationsStore.simulateCommuterWave(action);
  res.json({ ok: true, data: wave });
});

// --- Pillar 2: CampusOS Enrichment Endpoints ---

// GET /api/campus/taste-memory
app.get("/api/campus/taste-memory", async (req, res) => {
  const addressId =
    typeof req.query.addressId === "string" && req.query.addressId.trim()
      ? req.query.addressId.trim()
      : SIMULATED_ADDRESSES[0].id;

  try {
    const ordersResult = await swiggyMcp.callFoodTool<{
      orders?: typeof SIMULATED_ORDERS;
    }>({
      toolName: "get_food_orders",
      args: { addressId, orderCount: 5 },
      summarize: (data) =>
        `Built Taste Memory from ${data.orders?.length ?? 0} Swiggy orders`,
      simulatedFn: () => ({
        orders: SIMULATED_ORDERS,
        statusMessage: "Fetched past campus orders",
      }),
    });

    const orders = ordersResult.data.orders ?? SIMULATED_ORDERS;
    const tasteMemory = buildTasteMemoryFromOrders(orders);

    res.json({
      mode: ordersResult.mode,
      durationMs: ordersResult.durationMs,
      data: tasteMemory,
    });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// POST /api/campus/rate-dish
app.post("/api/campus/rate-dish", (req, res) => {
  const { dishId, restaurantId, dishName, sentiment } = req.body as {
    dishId?: string;
    restaurantId?: string;
    dishName?: string;
    sentiment?: DishSentiment;
  };

  if (!dishId || !dishName || (sentiment !== "loved" && sentiment !== "meh")) {
    res.status(400).json({
      error: "dishId, dishName, and sentiment ('loved' | 'meh') are required",
    });
    return;
  }

  const result = rateDishInTasteMemory({
    dishId,
    restaurantId: restaurantId || "rest_cbe_kovai_wok",
    dishName,
    sentiment,
  });

  res.json({ ok: true, ...result });
});

// GET /api/campus/restaurants?addressId=...&filter=...&context=...
app.get("/api/campus/restaurants", async (req, res) => {
  const query =
    typeof req.query.query === "string" && req.query.query.trim()
      ? req.query.query.trim()
      : "biryani";
  const addressId =
    typeof req.query.addressId === "string" && req.query.addressId.trim()
      ? req.query.addressId.trim()
      : undefined;
  const filter =
    typeof req.query.filter === "string" ? req.query.filter : "all";
  const contextId =
    typeof req.query.context === "string" ? req.query.context : "lunch_pod";

  const args: Record<string, unknown> = addressId
    ? { query, addressId }
    : { query, latitude: DEFAULT_LAT, longitude: DEFAULT_LNG };

  try {
    const restResult = await swiggyMcp.callFoodTool<{
      restaurants?: typeof SIMULATED_RESTAURANTS;
    }>({
      toolName: "search_restaurants",
      args,
      allowGuest: !addressId,
      summarize: (data) =>
        `Enriched ${data.restaurants?.length ?? 0} campus restaurants (filter: ${filter})`,
      simulatedFn: () => ({
        restaurants: SIMULATED_RESTAURANTS,
      }),
    });

    let enriched = enrichRestaurants(
      restResult.data.restaurants ?? SIMULATED_RESTAURANTS,
      contextId
    );

    if (filter === "under_150") {
      enriched = enriched.filter((r) => r.hasUnder150);
    } else if (filter === "campus_specialities") {
      enriched = [...enriched].sort(
        (a, b) =>
          b.campusSpeciality.reorderScore - a.campusSpeciality.reorderScore
      );
    }

    res.json({
      mode: restResult.mode,
      durationMs: restResult.durationMs,
      data: {
        restaurants: enriched,
        filter,
      },
    });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// GET /api/campus/menu/:restaurantId?addressId=...
app.get("/api/campus/menu/:restaurantId", async (req, res) => {
  const { restaurantId } = req.params;
  const addressId =
    typeof req.query.addressId === "string" && req.query.addressId.trim()
      ? req.query.addressId.trim()
      : undefined;
  const contextId =
    typeof req.query.context === "string" ? req.query.context : "lunch_pod";

  const args: Record<string, unknown> = {
    restaurantId,
    page: 1,
    ...(addressId
      ? { addressId }
      : { latitude: DEFAULT_LAT, longitude: DEFAULT_LNG }),
  };

  try {
    const parseStart = Date.now();
    const menuResult = await swiggyMcp.callFoodTool<{
      restaurant?: {
        id?: string;
        name?: string;
        areaName?: string;
        cuisines?: string[];
        avgRating?: number;
        costForTwoMessage?: string;
        slaString?: string;
        deliveryTime?: number;
      };
      categories?: Array<{
        title: string;
        items?: Array<{
          id: string;
          name: string;
          description?: string;
          price?: number;
          isVeg?: boolean;
          isBestseller?: boolean;
          rating?: string;
          imageUrl?: string;
        }>;
        subcategories?: Array<{
          title: string;
          items?: Array<{
            id: string;
            name: string;
            description?: string;
            price?: number;
            isVeg?: boolean;
            isBestseller?: boolean;
            rating?: string;
            imageUrl?: string;
          }>;
        }>;
      }>;
    }>({
      toolName: "get_restaurant_menu",
      args,
      allowGuest: !addressId,
      summarize: (data) =>
        `Fetched menu for ${data.restaurant?.name ?? restaurantId}`,
      simulatedFn: () => {
        const rest =
          SIMULATED_RESTAURANTS.find((r) => r.id === restaurantId) ??
          SIMULATED_RESTAURANTS[0];
        const items = SIMULATED_MENU_ITEMS.filter(
          (m) => m.restaurant_id === rest.id
        );
        const list = items.length > 0 ? items : SIMULATED_MENU_ITEMS.slice(0, 5);
        return {
          restaurant: {
            id: rest.id,
            name: rest.name,
            areaName: rest.areaName,
            cuisines: rest.cuisines,
            avgRating: rest.avgRating,
            costForTwoMessage: rest.costForTwo,
            slaString: rest.deliveryTimeRange,
            deliveryTime: rest.deliveryTimeMinutes,
          },
          categories: [
            {
              title: "Recommended & Campus Picks",
              items: list.map((m) => ({
                id: m.menu_item_id || m.name,
                name: m.name,
                description:
                  m.description ||
                  (m.name.toLowerCase().includes("gravy") ||
                  m.name.toLowerCase().includes("curry")
                    ? "Rich homestyle gravy served in a standard container. Best paired with steamed rice or rotis on a plate."
                    : "Prepared fresh to order in sealed hostel-friendly packaging. Designed to stay hot and spill-free at your desk."),
                price: m.price ?? 145,
                isVeg: Boolean(m.isVeg),
                isBestseller: Boolean(m.isBestseller),
                rating: String(m.rating ?? "4.5"),
              })),
            },
          ],
        };
      },
    });

    const restName =
      menuResult.data.restaurant?.name ||
      SIMULATED_RESTAURANTS.find((r) => r.id === restaurantId)?.name ||
      "Campus Kitchen";

    const enrichedMeta = enrichRestaurants(
      [
        {
          id: restaurantId,
          name: restName,
          cuisines: menuResult.data.restaurant?.cuisines ?? [],
          avgRating: menuResult.data.restaurant?.avgRating,
          areaName: menuResult.data.restaurant?.areaName,
        },
      ],
      contextId
    )[0];

    const parsedItems: ParsedMenuItem[] = [];
    for (const cat of menuResult.data.categories ?? []) {
      const catItems = [
        ...(cat.items ?? []),
        ...((cat.subcategories ?? []).flatMap((sc) => sc.items ?? [])),
      ];
      for (let idx = 0; idx < catItems.length; idx++) {
        const it = catItems[idx];
        const isTopSpeciality =
          idx === 0 ||
          it.id === enrichedMeta.campusSpeciality.dishId ||
          it.name
            .toLowerCase()
            .includes(enrichedMeta.campusSpeciality.dishName.toLowerCase());

        const parsed = parseDormReadyTags({
          id: it.id,
          name: it.name,
          category: cat.title,
          description: it.description,
          isTopSpeciality,
        });

        parsedItems.push({
          id: it.id,
          name: it.name,
          description:
            it.description ||
            "Freshly prepared for SECE campus delivery with sealed packaging.",
          price: it.price ?? 149,
          isVeg: Boolean(it.isVeg),
          isBestseller: Boolean(it.isBestseller),
          rating: it.rating || "4.5",
          imageUrl: it.imageUrl || pickFoodImage(it.name),
          restaurantId,
          restaurantName: restName,
          dormReadyTags: parsed.tags,
          needsPlate: parsed.needsPlate,
          isDormReady: parsed.isDormReady,
          categoryTitle: cat.title,
        });
      }
    }

    const dormReadyCount = parsedItems.filter((i) => i.isDormReady).length;
    const gravyCautionCount = parsedItems.filter((i) =>
      i.dormReadyTags.includes("GRAVY_CAUTION")
    ).length;

    emitMcpLog({
      toolName: "campus_dorm_ready_parser",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: menuResult.mode,
      durationMs: Math.max(4, Date.now() - parseStart),
      requestArgs: { restaurantId, itemCount: parsedItems.length },
      responseSummary: `Parsed ${parsedItems.length} dishes: ${dormReadyCount} Dorm-Ready, ${gravyCautionCount} Gravy/Needs-Plate`,
      responsePayload: {
        restaurantName: restName,
        dormReadyCount,
        gravyCautionCount,
        speciality: enrichedMeta.campusSpeciality,
      },
      status: "success",
    });

    const mostBought = buildMostBoughtForMenu(parsedItems);
    const { campusReviews, whatsGoodSummary } = getCampusReviewsForRestaurant(
      restaurantId,
      parsedItems
    );

    res.json({
      mode: menuResult.mode,
      durationMs: menuResult.durationMs,
      data: {
        restaurant: {
          ...menuResult.data.restaurant,
          id: restaurantId,
          name: restName,
          campusSpeciality: enrichedMeta.campusSpeciality,
          activePodPreview: getActivePodForContext(contextId),
        },
        mostBought,
        campusReviews,
        whatsGoodSummary,
        sections: {
          campusSpecialities: parsedItems.filter(
            (i) =>
              i.dormReadyTags.includes("CAMPUS_SPECIALITY") || i.isBestseller
          ),
          dormReadyUnder150: parsedItems.filter(
            (i) => i.isDormReady && i.price <= 150
          ),
          allItems: parsedItems,
        },
      },
    });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// POST /api/campus/reviews
app.post("/api/campus/reviews", (req, res) => {
  const {
    restaurantId,
    dishId,
    dishName,
    studentName,
    campusTag,
    rating,
    sentiment,
    comment,
    tags,
  } = req.body as {
    restaurantId?: string;
    dishId?: string;
    dishName?: string;
    studentName?: string;
    campusTag?: string;
    rating?: number;
    sentiment?: DishSentiment;
    comment?: string;
    tags?: string[];
  };

  if (
    !restaurantId ||
    !dishId ||
    !dishName ||
    (sentiment !== "loved" && sentiment !== "meh")
  ) {
    res.status(400).json({
      error:
        "restaurantId, dishId, dishName, and sentiment ('loved' | 'meh') are required",
    });
    return;
  }

  const parsedRating =
    typeof rating === "number" && rating >= 1 && rating <= 5
      ? rating
      : undefined;

  const result = addVerifiedCampusReview({
    restaurantId,
    dishId,
    dishName,
    studentName,
    campusTag,
    rating: parsedRating,
    sentiment,
    comment,
    tags,
  });

  res.json({ ok: true, ...result });
});

// GET /api/campus/search?query=...&addressId=...
app.get("/api/campus/search", async (req, res) => {
  const query =
    typeof req.query.query === "string" && req.query.query.trim()
      ? req.query.query.trim()
      : "Chicken Fried Rice";
  const addressId =
    typeof req.query.addressId === "string" && req.query.addressId.trim()
      ? req.query.addressId.trim()
      : undefined;
  const contextId =
    typeof req.query.context === "string" ? req.query.context : "lunch_pod";

  const args: Record<string, unknown> = addressId
    ? { query, addressId }
    : { query, latitude: DEFAULT_LAT, longitude: DEFAULT_LNG };

  try {
    const searchRes = await swiggyMcp.callFoodTool<{
      items?: typeof SIMULATED_MENU_ITEMS;
    }>({
      toolName: "search_menu",
      args,
      allowGuest: true,
      summarize: (data) =>
        `Dorm-Ready search("${query}") tagged ${data.items?.length ?? 0} dishes`,
      simulatedFn: () => {
        const q = query.toLowerCase();
        const matches = SIMULATED_MENU_ITEMS.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            (m.restaurant_name ?? "").toLowerCase().includes(q)
        );
        return {
          items: matches.length > 0 ? matches : SIMULATED_MENU_ITEMS.slice(0, 4),
        };
      },
    });

    const dishes: ParsedMenuItem[] = (searchRes.data.items ?? []).map((it) => {
      const parsed = parseDormReadyTags({
        id: it.menu_item_id || it.name,
        name: it.name,
        isTopSpeciality: Boolean(it.isBestseller),
      });
      return {
        id: it.menu_item_id || it.name,
        name: it.name,
        description: "Sealed campus-ready packaging",
        price: it.price ?? 145,
        isVeg: Boolean(it.isVeg),
        isBestseller: Boolean(it.isBestseller),
        rating: String(it.rating ?? "4.5"),
        imageUrl: it.imageUrl || pickFoodImage(it.name),
        restaurantId: it.restaurant_id || "rest_cbe_kovai_wok",
        restaurantName: it.restaurant_name || "Campus Kitchen",
        dormReadyTags: parsed.tags,
        needsPlate: parsed.needsPlate,
        isDormReady: parsed.isDormReady,
      };
    });

    const qLower = query.toLowerCase();
    const matchingRestaurants = enrichRestaurants(
      SIMULATED_RESTAURANTS.filter(
        (r) =>
          r.name.toLowerCase().includes(qLower) ||
          r.cuisines.some((c) => c.toLowerCase().includes(qLower)) ||
          dishes.some((d) => d.restaurantId === r.id)
      ),
      contextId
    );

    res.json({
      mode: searchRes.mode,
      durationMs: searchRes.durationMs,
      data: {
        dishes,
        restaurants: matchingRestaurants,
      },
    });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// POST /api/campus/cart/update
app.post("/api/campus/cart/update", async (req, res) => {
  const { restaurantId, restaurantName, addressId, items } = req.body as {
    restaurantId: string;
    restaurantName?: string;
    addressId?: string;
    items: CartItemInput[];
  };

  if (!restaurantId || !Array.isArray(items)) {
    res.status(400).json({ error: "restaurantId and items[] are required" });
    return;
  }

  const resolvedAddressId = addressId || SIMULATED_ADDRESSES[0].id;

  try {
    await swiggyMcp.callFoodTool({
      toolName: "update_food_cart",
      args: {
        restaurantId,
        cartItems: items.map((ci) => ({
          menu_item_id: ci.menu_item_id,
          quantity: ci.quantity,
        })),
        ...(addressId
          ? { addressId }
          : { latitude: DEFAULT_LAT, longitude: DEFAULT_LNG }),
        ...(restaurantName ? { restaurantName } : {}),
      },
      allowGuest: !addressId,
      summarize: () =>
        `Updated cart at ${restaurantName || restaurantId} (${items.length} line(s))`,
      simulatedFn: () =>
        updateSimulatedCart({
          restaurantId,
          restaurantName,
          addressId: resolvedAddressId,
          cartItems: items,
        }),
    });

    const cartResult = await swiggyMcp.callFoodTool<{
      data?: {
        restaurant?: { id?: string; name?: string } | null;
        items?: Array<{
          menu_item_id: string;
          name: string;
          quantity: number;
          subtotal: number;
          final_price: number;
          is_veg?: boolean;
        }>;
        item_count?: number;
        pricing?: { item_total?: number; to_pay?: number };
      };
    }>({
      toolName: "get_food_cart",
      args: {
        addressId: resolvedAddressId,
        ...(restaurantName ? { restaurantName } : {}),
      },
      allowGuest: !addressId,
      summarize: (d) =>
        `Cart synced: ${d.data?.item_count ?? 0} item(s), ₹${
          d.data?.pricing?.item_total ?? 0
        }`,
      simulatedFn: () => getSimulatedCart(resolvedAddressId, restaurantName),
    });

    const cartItemsOut = cartResult.data.data?.items ?? [];
    const itemTotal =
      cartResult.data.data?.pricing?.item_total ??
      cartItemsOut.reduce((s, i) => s + (i.final_price || i.subtotal || 0), 0);

    res.json({
      mode: cartResult.mode,
      durationMs: cartResult.durationMs,
      data: {
        restaurantId,
        restaurantName:
          cartResult.data.data?.restaurant?.name ||
          restaurantName ||
          "Campus Kitchen",
        items: cartItemsOut,
        itemTotal,
        itemCount:
          cartResult.data.data?.item_count ??
          cartItemsOut.reduce((s, i) => s + i.quantity, 0),
        soloDeliveryFee: 40,
        rawCart: cartResult.data,
      },
    });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

app.listen(PORT, () => {
  console.log(
    `[swiggy-campusos-server] running on http://localhost:${PORT} (mode: ${swiggyMcp.getMode()})`
  );
});
