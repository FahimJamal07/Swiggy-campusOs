import type { Response } from "express";
import { emitMcpLog } from "./eventBus.js";
import { pickFoodImage } from "./campusEnrichment.js";

export type PaymentRail =
  | "swiggy_money"
  | "card_preauth"
  | "upi_pay_at_lock";

export type PodStatus = "FORMING" | "LOCKED";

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
  status: PodStatus;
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

export const FEE_CURVE = [
  { orders: 1, fee: 40, label: "1 order = ₹40" },
  { orders: 2, fee: 28, label: "2 orders = ₹28" },
  { orders: 3, fee: 18, label: "3 orders = ₹18" },
  { orders: 4, fee: 15, label: "4–6 orders = ₹15" },
];

export function computePodFee(memberCount: number): number {
  if (memberCount <= 1) return 40;
  if (memberCount === 2) return 28;
  if (memberCount === 3) return 18;
  return 15;
}

class FocusPodStore {
  private pods: CampusPod[] = [];
  private wallet: WalletState = {
    balance: 500,
    lockedHold: 0,
    authorizedMax: 0,
    capturedFee: null,
    releasedHold: null,
    paymentMethod: "swiggy_money",
    pendingUpiConfirmation: false,
  };
  private offPeakMode = false;
  private activePodId: string | null = null;
  private activeDeadline: DeadlineState | null = null;
  private sseClients = new Set<Response>();
  private cutoffBaseTime = Date.now();

  constructor() {
    this.reset();
  }

  reset(): void {
    this.cutoffBaseTime = Date.now();
    this.offPeakMode = false;
    this.activePodId = null;
    this.activeDeadline = null;
    this.wallet = {
      balance: 500,
      lockedHold: 0,
      authorizedMax: 0,
      capturedFee: null,
      releasedHold: null,
      paymentMethod: "swiggy_money",
      pendingUpiConfirmation: false,
    };

    this.pods = [
      {
        id: "pod-forming-chicken-rice",
        name: "1:10 PM Hostel Block B Pod",
        windowLabel: "1:10 PM Drop",
        zoneLabel: "4–6 order bag cap · Same zone",
        bagCap: 6,
        restaurantId: "rest_cbe_kovai_wok",
        restaurantName: "Kovai Wok & Fried Rice Co.",
        topDishId: "item_101",
        topDishName: "Chicken Fried Rice (Wok Tossed)",
        topDishPrice: 130,
        imageUrl: pickFoodImage("Chicken Fried Rice"),
        targetCount: 4,
        currentFee: 18,
        nextTierFee: 15,
        status: "FORMING",
        cutoffSecondsRemaining: 192,
        members: [
          {
            id: "mem_1",
            name: "Arjun",
            dishName: "Chicken Fried Rice",
            dishPrice: 130,
            joinedAt: new Date(Date.now() - 320_000).toISOString(),
          },
          {
            id: "mem_2",
            name: "Priya",
            dishName: "Paneer Schezwan Rice",
            dishPrice: 145,
            joinedAt: new Date(Date.now() - 210_000).toISOString(),
          },
          {
            id: "mem_3",
            name: "Karthik",
            dishName: "Chicken Fried Rice",
            dishPrice: 130,
            joinedAt: new Date(Date.now() - 95_000).toISOString(),
          },
        ],
      },
      {
        id: "pod-short-biryani",
        name: "1:10 PM Hostel Block B Pod",
        windowLabel: "1:10 PM Drop",
        zoneLabel: "4–6 order bag cap · Same zone",
        bagCap: 6,
        restaurantId: "rest_cbe_ss_hyderabad",
        restaurantName: "SS Hyderabad Biryani",
        topDishId: "item_102",
        topDishName: "Hyderabadi Chicken Dum Biryani",
        topDishPrice: 259,
        imageUrl: pickFoodImage("Biryani"),
        targetCount: 4,
        currentFee: 40,
        nextTierFee: 28,
        status: "FORMING",
        cutoffSecondsRemaining: 180,
        members: [
          {
            id: "mem_b1",
            name: "Rohan",
            dishName: "Chicken Dum Biryani",
            dishPrice: 259,
            joinedAt: new Date(Date.now() - 180_000).toISOString(),
          },
        ],
      },
    ];

    this.broadcast("demo_reset", this.getSnapshot());
  }

  getSnapshot() {
    const elapsed = Math.floor((Date.now() - this.cutoffBaseTime) / 1000);
    const podsWithLiveTimer = this.pods.map((p) => ({
      ...p,
      cutoffSecondsRemaining:
        p.status === "LOCKED"
          ? 0
          : Math.max(15, p.cutoffSecondsRemaining - elapsed),
    }));

    return {
      pods: podsWithLiveTimer,
      feeCurve: FEE_CURVE,
      offPeakMode: this.offPeakMode,
      wallet: { ...this.wallet },
      activePodId: this.activePodId,
      activeDeadline: this.activeDeadline ? { ...this.activeDeadline } : null,
    };
  }

  addSseClient(res: Response): void {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    res.write(
      `event: snapshot\ndata: ${JSON.stringify(this.getSnapshot())}\n\n`
    );

    this.sseClients.add(res);
    res.on("close", () => {
      this.sseClients.delete(res);
    });
  }

  public broadcast(eventType: string, payload: unknown): void {
    const msg = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of this.sseClients) {
      try {
        res.write(msg);
      } catch {
        this.sseClients.delete(res);
      }
    }
  }

  setOffPeakMode(enabled: boolean) {
    this.offPeakMode = enabled;
    this.broadcast("pod_update", this.getSnapshot());
    emitMcpLog({
      toolName: "campus_pod_offpeak_toggle",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 6,
      requestArgs: { offPeakMode: enabled },
      responseSummary: enabled
        ? "Off-Peak Mode enabled: No active Pod, showing ₹40 Standard Delivery fallback"
        : "Off-Peak Mode disabled: Live Campus Pods restored",
      status: "success",
    });
    return this.getSnapshot();
  }

  joinPod(params: {
    podId: string;
    studentName: string;
    feeLimit: number;
    paymentMethod: PaymentRail;
    cartItem?: { name?: string; price?: number };
    isPeer?: boolean;
  }) {
    const pod = this.pods.find((p) => p.id === params.podId);
    if (!pod) {
      throw new Error(`Pod ${params.podId} not found`);
    }
    if (pod.status === "LOCKED") {
      throw new Error("Pod is already locked at cutoff");
    }
    if (pod.members.length >= pod.bagCap) {
      throw new Error(`Pod bag cap (${pod.bagCap}) reached`);
    }

    const memberName = params.studentName.trim() || "You";
    const alreadyIn = pod.members.some(
      (m) => m.name.toLowerCase() === memberName.toLowerCase()
    );

    if (!alreadyIn) {
      pod.members.push({
        id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: memberName,
        dishName: params.cartItem?.name || pod.topDishName.split(" (")[0],
        dishPrice: params.cartItem?.price ?? pod.topDishPrice,
        joinedAt: new Date().toISOString(),
      });
    }

    pod.currentFee = computePodFee(pod.members.length);
    pod.nextTierFee = computePodFee(pod.members.length + 1);

    // Only update primary student's wallet & activePodId when not peer simulation
    if (!params.isPeer) {
      this.activePodId = pod.id;
      this.wallet.paymentMethod = params.paymentMethod;
      this.wallet.capturedFee = null;
      this.wallet.releasedHold = null;

      if (params.paymentMethod === "upi_pay_at_lock") {
        // Explicit UPI pre-auth limitation in India
        this.wallet.lockedHold = 0;
        this.wallet.authorizedMax = 0;
        this.wallet.balance = 500;
        this.wallet.pendingUpiConfirmation = true;
      } else {
        // Option-B Block-Max, Charge-Actual: hold ₹40 max
        this.wallet.lockedHold = 40;
        this.wallet.authorizedMax = 40;
        this.wallet.balance =
          params.paymentMethod === "swiggy_money" ? 460 : 500;
        this.wallet.pendingUpiConfirmation = false;
      }
    }

    emitMcpLog({
      toolName: "campus_pod_join",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 12,
      requestArgs: {
        podId: pod.id,
        studentName: memberName,
        paymentMethod: params.paymentMethod,
        feeLimit: params.feeLimit,
      },
      responseSummary: `${memberName} joined ${pod.name} (${pod.members.length}/${pod.targetCount}) · Live fee → ₹${pod.currentFee}`,
      responsePayload: {
        podId: pod.id,
        memberCount: pod.members.length,
        currentFee: pod.currentFee,
        wallet: this.wallet,
      },
      status: "success",
    });

    const snap = this.getSnapshot();
    this.broadcast("pod_update", snap);
    return snap;
  }

  triggerDeadline(params: {
    podId: string;
    feeLimit?: number;
    forceNoSwitchOption?: boolean;
    simulatePriceChange?: boolean;
  }) {
    const pod = this.pods.find((p) => p.id === params.podId) ?? this.pods[1];
    const feeLimit = params.feeLimit ?? 25;

    // Ensure student has a ₹40 hold for the deadline demonstration if none set
    if (this.wallet.lockedHold === 0 && !this.wallet.pendingUpiConfirmation) {
      this.wallet.lockedHold = 40;
      this.wallet.authorizedMax = 40;
      this.wallet.balance = 460;
    }
    this.activePodId = pod.id;

    let switchOption: SmartSwitchOption | null = null;
    if (!params.forceNoSwitchOption) {
      const candidate = this.pods.find(
        (p) =>
          p.id !== pod.id &&
          p.status === "FORMING" &&
          p.currentFee <= feeLimit &&
          p.members.length < p.bagCap
      );
      if (candidate) {
        switchOption = {
          targetPodId: candidate.id,
          dishId: candidate.topDishId,
          dishName: candidate.topDishName.split(" (")[0],
          restaurantId: candidate.restaurantId,
          restaurantName: candidate.restaurantName,
          itemPrice: candidate.topDishPrice,
          projectedFee: candidate.currentFee,
        };
      }
    }

    this.activeDeadline = {
      active: true,
      podId: pod.id,
      currentFee: pod.currentFee,
      feeLimit,
      deadlineSeconds: 120,
      expiresAt: Date.now() + 120_000,
      simulatePriceChange: Boolean(params.simulatePriceChange),
      switchOption,
    };

    emitMcpLog({
      toolName: "campus_pod_deadline_triggered",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 10,
      requestArgs: {
        podId: pod.id,
        currentFee: pod.currentFee,
        feeLimit,
        forceNoSwitchOption: Boolean(params.forceNoSwitchOption),
        simulatePriceChange: Boolean(params.simulatePriceChange),
      },
      responseSummary: `Deadline 02:00 started: Delivery ₹${pod.currentFee} > limit ₹${feeLimit} · Switch: ${
        switchOption ? `${switchOption.dishName} @ ₹${switchOption.projectedFee}` : "NONE"
      }`,
      responsePayload: this.activeDeadline,
      status: "success",
    });

    const snap = this.getSnapshot();
    this.broadcast("deadline_triggered", snap);
    return snap;
  }

  resolveDeadline(params: {
    podId: string;
    action: "order_anyway" | "smart_switch" | "cancel" | "timeout_auto_cancel";
    targetPodId?: string;
    confirmPriceChange?: boolean;
  }) {
    const deadline = this.activeDeadline;

    if (
      (params.action === "smart_switch" || params.action === "order_anyway") &&
      deadline?.simulatePriceChange &&
      !params.confirmPriceChange
    ) {
      const basePrice =
        params.action === "smart_switch" && deadline.switchOption
          ? deadline.switchOption.itemPrice
          : 259;
      const newPrice = basePrice + 8;
      const fee =
        params.action === "smart_switch" && deadline.switchOption
          ? deadline.switchOption.projectedFee
          : deadline.currentFee;

      return {
        requiresPriceConfirmation: true,
        oldItemPrice: basePrice,
        newItemPrice: newPrice,
        oldTotal: basePrice + fee,
        newTotal: newPrice + fee,
        snapshot: this.getSnapshot(),
      };
    }

    if (params.action === "smart_switch") {
      const targetId =
        params.targetPodId || deadline?.switchOption?.targetPodId;
      const targetPod =
        this.pods.find((p) => p.id === targetId) ?? this.pods[0];

      // Remove "You" from old pod if present
      const oldPod = this.pods.find((p) => p.id === params.podId);
      if (oldPod) {
        oldPod.members = oldPod.members.filter(
          (m) => m.name.toLowerCase() !== "you"
        );
        oldPod.currentFee = computePodFee(oldPod.members.length);
      }

      this.joinPod({
        podId: targetPod.id,
        studentName: "You",
        feeLimit: deadline?.feeLimit ?? 25,
        paymentMethod: this.wallet.paymentMethod,
        cartItem: {
          name: targetPod.topDishName.split(" (")[0],
          price: deadline?.simulatePriceChange
            ? targetPod.topDishPrice + 8
            : targetPod.topDishPrice,
        },
      });
      this.activeDeadline = null;
    } else if (params.action === "order_anyway") {
      this.activePodId = params.podId;
      this.activeDeadline = null;
    } else {
      // cancel or timeout_auto_cancel -> release ₹40 hold completely
      const oldPod = this.pods.find((p) => p.id === params.podId);
      if (oldPod) {
        oldPod.members = oldPod.members.filter(
          (m) => m.name.toLowerCase() !== "you"
        );
        oldPod.currentFee = computePodFee(oldPod.members.length);
      }
      this.wallet.lockedHold = 0;
      this.wallet.authorizedMax = 0;
      this.wallet.balance = 500;
      this.wallet.capturedFee = 0;
      this.wallet.releasedHold = 40;
      this.wallet.pendingUpiConfirmation = false;
      this.activePodId = null;
      this.activeDeadline = null;
    }

    emitMcpLog({
      toolName: `campus_pod_deadline_${params.action}`,
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 11,
      requestArgs: params,
      responseSummary:
        params.action === "cancel" || params.action === "timeout_auto_cancel"
          ? `Deadline resolved (${params.action}): ₹40 hold released · ₹0 charged`
          : `Deadline resolved (${params.action}): Active Pod → ${this.activePodId}`,
      status: "success",
    });

    const snap = this.getSnapshot();
    this.broadcast("pod_update", snap);
    return { requiresPriceConfirmation: false, snapshot: snap };
  }

  lockAndCapture(podId: string) {
    const pod =
      this.pods.find((p) => p.id === podId) ??
      this.pods.find((p) => p.id === this.activePodId) ??
      this.pods[0];

    pod.status = "LOCKED";
    pod.cutoffSecondsRemaining = 0;

    const authorizedMax =
      this.wallet.authorizedMax > 0 ? this.wallet.authorizedMax : 40;
    const capturedFee = pod.currentFee;
    const releasedHold = Math.max(0, authorizedMax - capturedFee);

    pod.captureReceipt = {
      authorizedMax,
      capturedFee,
      releasedHold,
      lockedAt: new Date().toISOString(),
    };

    this.wallet.lockedHold = 0;
    this.wallet.capturedFee = capturedFee;
    this.wallet.releasedHold = releasedHold;
    this.wallet.balance = 500 - capturedFee;
    this.wallet.pendingUpiConfirmation = false;
    this.activeDeadline = null;

    emitMcpLog({
      toolName: "campus_pod_lock_and_capture",
      server: "campusos-layer",
      layer: "CAMPUSOS_LAYER",
      mode: "LIVE_MCP",
      durationMs: 14,
      requestArgs: { podId: pod.id },
      responseSummary: `Pod locked at cutoff: Authorized ₹${authorizedMax} · Charged ₹${capturedFee} · Released ₹${releasedHold} instantly`,
      responsePayload: {
        podId: pod.id,
        captureReceipt: pod.captureReceipt,
        wallet: this.wallet,
      },
      status: "success",
    });

    const snap = this.getSnapshot();
    this.broadcast("pod_locked", snap);
    return snap;
  }
}

export const focusPodStore = new FocusPodStore();
