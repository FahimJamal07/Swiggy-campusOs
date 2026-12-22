import { emitMcpLog } from "./eventBus.js";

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
  podWindow: string;
  podFee: number;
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

const SEALED_BAG_PHOTO =
  "https://images.unsplash.com/photo-1626804475297-41608ea09aeb?auto=format&fit=crop&w=600&q=80";

class CampusOperationsStore {
  private flashBoxes: FlashStashBox[] = [];
  private currentPhotoDrop: PhotoDropArtifact | null = null;
  private commuterWave!: CommuterWaveState;

  constructor() {
    this.resetAll();
  }

  resetAll(): void {
    this.flashBoxes = [
      {
        id: "fs_oven_story",
        title: "Oven Story Mini Garlic Bread + Dip Box",
        restaurantId: "rest_cbe_kovai_wok",
        restaurantName: "Oven Story Pizza · Kinathukadavu",
        isVeg: true,
        mrp: 145,
        salePrice: 79,
        discountPct: 46,
        prepTimestamp: "20:45 IST",
        consumeBy: "22:45 IST",
        packagingType: "Hot-held QSR · Tamper-sealed",
        traysRemaining: 3,
        totalTrays: 25,
        sellThroughPct: 88,
        linkedPodLabel: "10:15 PM Hostel Pod · ₹12 fee",
        podWindow: "10:15 PM Hostel Pod",
        podFee: 12,
        imageUrl:
          "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=400&q=80",
      },
      {
        id: "fs_hot_oven",
        title: "Hot Oven Bakery Veg Puff & Bun Maskaa Pack",
        restaurantId: "rest_cbe_annapoorna",
        restaurantName: "Hot Oven Bakery · SECE Gate",
        isVeg: true,
        mrp: 120,
        salePrice: 65,
        discountPct: 46,
        prepTimestamp: "20:30 IST",
        consumeBy: "22:30 IST",
        packagingType: "Same-day baked · Sealed",
        traysRemaining: 5,
        totalTrays: 20,
        sellThroughPct: 75,
        linkedPodLabel: "10:15 PM Hostel Pod · ₹12 fee",
        podWindow: "10:15 PM Hostel Pod",
        podFee: 12,
        imageUrl:
          "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80",
      },
      {
        id: "fs_ss_kothu",
        title: "SS Egg Kothu Mini Bowl",
        restaurantId: "rest_cbe_ss_hyderabad",
        restaurantName: "SS Hyderabad Biryani",
        isVeg: false,
        mrp: 165,
        salePrice: 89,
        discountPct: 46,
        prepTimestamp: "21:00 IST",
        consumeBy: "23:00 IST",
        packagingType: "Hot-held QSR · Tamper-sealed",
        traysRemaining: 2,
        totalTrays: 18,
        sellThroughPct: 89,
        linkedPodLabel: "10:15 PM Hostel Pod · ₹12 fee",
        podWindow: "10:15 PM Hostel Pod",
        podFee: 12,
        imageUrl:
          "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80",
      },
      {
        id: "fs_a2b_pongal",
        title: "A2B Mini Pongal & Vada Box",
        restaurantId: "rest_cbe_a2b",
        restaurantName: "A2B - Adyar Ananda Bhavan",
        isVeg: true,
        mrp: 135,
        salePrice: 75,
        discountPct: 44,
        prepTimestamp: "20:50 IST",
        consumeBy: "22:50 IST",
        packagingType: "Hot-held QSR · Tamper-sealed",
        traysRemaining: 4,
        totalTrays: 22,
        sellThroughPct: 82,
        linkedPodLabel: "10:15 PM Hostel Pod · ₹12 fee",
        podWindow: "10:15 PM Hostel Pod",
        podFee: 12,
        imageUrl:
          "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=400&q=80",
      },
    ];

    this.currentPhotoDrop = null;

    this.commuterWave = {
      stage: "T_MINUS_18_GPS_CHECK",
      busRoute: "Route 14 · Vadasithur → SECE Main Gate",
      anchorPoint: "Campus Main Gate / Bus Bay",
      scheduledArrival: "8:30 AM",
      liveEta: "8:30 AM",
      delayMinutes: 0,
      busProgressPct: 58,
      scholarsJoined: 4,
      scholarsCapacity: 4,
      podFee: 15,
      statusHeadline: "T-18 min GPS Check · Bus on schedule",
      statusDetail:
        "4/4 day scholars locked at T-35 min cutoff. Kitchen fires automatically when bus crosses Pollachi toll.",
      riderIdleTimeSec: 0,
      gatePhotoArtifact: null,
    };
  }

  getFlashStash(): FlashStashBox[] {
    return this.flashBoxes.map((b) => ({ ...b }));
  }

  reserveFlashStashBox(boxId: string): {
    box: FlashStashBox;
    boxes: FlashStashBox[];
  } {
    const box = this.flashBoxes.find((b) => b.id === boxId);
    if (!box) {
      throw new Error(`Flash-Stash box ${boxId} not found`);
    }
    if (box.traysRemaining <= 0) {
      throw new Error(`${box.title} is sold out for tonight`);
    }

    box.traysRemaining -= 1;
    const sold = box.totalTrays - box.traysRemaining;
    box.sellThroughPct = Math.round((sold / box.totalTrays) * 100);

    emitMcpLog({
      toolName: "campus_flash_stash_reserve",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 9,
      requestArgs: { boxId, linkedPodLabel: box.linkedPodLabel },
      responseSummary: `Reserved "${box.title}" (₹${box.salePrice}) into ${box.linkedPodLabel} · ${box.traysRemaining} left`,
      responsePayload: {
        boxId: box.id,
        traysRemaining: box.traysRemaining,
        sellThroughPct: box.sellThroughPct,
        consumeBy: box.consumeBy,
      },
      status: "success",
    });

    return { box: { ...box }, boxes: this.getFlashStash() };
  }

  dispatchPhotoDrop(params: {
    orderId?: string;
    orderTotal: number;
    dropPoint?: "Hostel Block B Reception" | "Campus Main Gate Table";
  }): PhotoDropArtifact {
    const orderId = params.orderId || "SWG-8421";
    const overCap = params.orderTotal > 250;
    const dropPoint = params.dropPoint || "Hostel Block B Reception";

    const artifact: PhotoDropArtifact = {
      orderId,
      orderTotal: params.orderTotal,
      handoffMode: overCap ? "OTP_REQUIRED" : "VERIFIED_PHOTO_DROP",
      ...(overCap ? { otp: "4829" } : {}),
      status: overCap ? "OTP_PENDING" : "DISPATCHED",
      dropPoint,
      gpsCoords: "10.8278° N, 77.0604° E",
      utcTimestamp: new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC",
      sealId: "SWG-SEAL-9042",
      photoUrl: SEALED_BAG_PHOTO,
      riderCycleTimeSec: 84,
    };

    this.currentPhotoDrop = artifact;

    emitMcpLog({
      toolName: "campus_photo_drop_dispatch",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 8,
      requestArgs: { orderId, orderTotal: params.orderTotal, dropPoint },
      responseSummary: overCap
        ? `₹250 Cap Triggered (₹${params.orderTotal} > ₹250) → OTP_REQUIRED (OTP: 4829)`
        : `Within ₹250 Cap (₹${params.orderTotal}) → VERIFIED_PHOTO_DROP authorized`,
      responsePayload: artifact,
      status: "success",
    });

    return artifact;
  }

  completePhotoDrop(params: {
    orderId?: string;
    orderTotal?: number;
    dropPoint?: "Hostel Block B Reception" | "Campus Main Gate Table";
  }): PhotoDropArtifact {
    const orderTotal = params.orderTotal ?? this.currentPhotoDrop?.orderTotal ?? 148;
    const overCap = orderTotal > 250;
    const dropPoint =
      params.dropPoint ??
      this.currentPhotoDrop?.dropPoint ??
      "Hostel Block B Reception";

    const artifact: PhotoDropArtifact = {
      orderId: params.orderId || this.currentPhotoDrop?.orderId || "SWG-8421",
      orderTotal,
      handoffMode: overCap ? "OTP_REQUIRED" : "VERIFIED_PHOTO_DROP",
      ...(overCap ? { otp: "4829" } : {}),
      status: "DELIVERED",
      dropPoint,
      gpsCoords: "10.8278° N, 77.0604° E",
      utcTimestamp: new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC",
      sealId: "SWG-SEAL-9042",
      photoUrl: SEALED_BAG_PHOTO,
      riderCycleTimeSec: 84,
    };

    this.currentPhotoDrop = artifact;

    emitMcpLog({
      toolName: "campus_verified_photo_drop",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 11,
      requestArgs: {
        orderId: artifact.orderId,
        dropPoint: artifact.dropPoint,
        sealId: artifact.sealId,
      },
      responseSummary: `Verified Photo Drop complete at ${artifact.dropPoint} (${artifact.riderCycleTimeSec}s handoff · ${artifact.sealId})`,
      responsePayload: artifact,
      status: "success",
    });

    return artifact;
  }

  getCommuterWave(): CommuterWaveState {
    return { ...this.commuterWave };
  }

  simulateCommuterWave(
    action:
      | "join_wave"
      | "delay_8m_prefire"
      | "delay_25m_prefire"
      | "fire_kitchen"
      | "delay_10m_postfire"
      | "reset"
  ): CommuterWaveState {
    if (action === "reset") {
      this.commuterWave = {
        stage: "T_MINUS_18_GPS_CHECK",
        busRoute: "Route 14 · Vadasithur → SECE Main Gate",
        anchorPoint: "Campus Main Gate / Bus Bay",
        scheduledArrival: "8:30 AM",
        liveEta: "8:30 AM",
        delayMinutes: 0,
        busProgressPct: 58,
        scholarsJoined: 4,
        scholarsCapacity: 4,
        podFee: 15,
        statusHeadline: "T-18 min GPS Check · Bus on schedule",
        statusDetail:
          "4/4 day scholars locked at T-35 min cutoff. Kitchen fires automatically when bus crosses Pollachi toll.",
        riderIdleTimeSec: 0,
        gatePhotoArtifact: null,
      };
    } else if (action === "join_wave") {
      this.commuterWave.stage = "T_MINUS_35_CUTOFF_LOCKED";
      this.commuterWave.scholarsJoined = 4;
      this.commuterWave.statusHeadline = "T-35 min Hard Cutoff Locked (4/4)";
      this.commuterWave.statusDetail =
        "Commuter Pod locked at ₹15 delivery fee. Waiting for T-18 min GPS check.";
    } else if (action === "delay_8m_prefire") {
      this.commuterWave.stage = "T_MINUS_18_GPS_CHECK";
      this.commuterWave.delayMinutes = 8;
      this.commuterWave.liveEta = "8:38 AM";
      this.commuterWave.busProgressPct = 42;
      this.commuterWave.statusHeadline =
        "Bus delayed +8m · Kitchen release shifted +8 mins";
      this.commuterWave.statusDetail =
        "T-18 min GPS gate held kitchen ticket so dosas & tiffin are not cooked early.";
    } else if (action === "delay_25m_prefire") {
      this.commuterWave.stage = "AUTO_CANCELLED_DELAY";
      this.commuterWave.delayMinutes = 25;
      this.commuterWave.liveEta = "8:55 AM";
      this.commuterWave.busProgressPct = 24;
      this.commuterWave.statusHeadline =
        "Delay >20m · Auto-cancelled at ₹0 (9:15 AM Pod offered)";
      this.commuterWave.statusDetail =
        "Hard Pre-Fire Delay Rule (>20m): ₹40 hold released, zero waste, shifted to 9:15 AM Wave.";
    } else if (action === "fire_kitchen") {
      this.commuterWave.stage = "KITCHEN_FIRED";
      this.commuterWave.busProgressPct = 76;
      this.commuterWave.statusHeadline =
        "Kitchen Fired · Rider en route to Campus Main Gate";
      this.commuterWave.statusDetail =
        "Bus crossed Pollachi toll at T-18m. Rider heading to fixed Main Gate Table anchor.";
    } else if (action === "delay_10m_postfire") {
      this.commuterWave.stage = "GATE_PHOTO_DROP_COMPLETE";
      this.commuterWave.delayMinutes = 10;
      this.commuterWave.liveEta = "8:40 AM";
      this.commuterWave.busProgressPct = 88;
      this.commuterWave.riderIdleTimeSec = 0;
      this.commuterWave.gatePhotoArtifact = this.completePhotoDrop({
        orderId: "SWG-9104",
        orderTotal: 149,
        dropPoint: "Campus Main Gate Table",
      });
      this.commuterWave.statusHeadline =
        "Post-Fire Delay → Gate Photo Drop Complete (0s rider wait)";
      this.commuterWave.statusDetail =
        "Rider dropped sealed bag at Campus Main Gate Table with GPS + UTC + Order-ID proof and departed immediately.";
    }

    emitMcpLog({
      toolName: "campus_commuter_wave_rule",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 10,
      requestArgs: { action, delayMinutes: this.commuterWave.delayMinutes },
      responseSummary: `${this.commuterWave.stage}: ${this.commuterWave.statusHeadline}`,
      responsePayload: this.commuterWave,
      status: "success",
    });

    return this.getCommuterWave();
  }
}

export const campusOperationsStore = new CampusOperationsStore();
