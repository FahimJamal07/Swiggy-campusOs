import React, { useState } from "react";
import { Minus, Plus, ShieldCheck, X } from "lucide-react";
import type {
  CampusCartItem,
  CampusCartState,
  CampusPod,
  PaymentRail,
} from "../types";

interface SwiggyCartCheckoutSheetProps {
  cart: CampusCartState;
  targetPod: CampusPod | null;
  feeLimit: number;
  onChangeFeeLimit: (limit: number) => void;
  onUpdateCartItemQty: (item: CampusCartItem, delta: number) => void;
  onJoinPodCheckout: (paymentMethod: PaymentRail) => Promise<void>;
  onClose: () => void;
}

const FEE_LIMIT_OPTIONS = [15, 20, 25, 30];

export const SwiggyCartCheckoutSheet: React.FC<
  SwiggyCartCheckoutSheetProps
> = ({
  cart,
  targetPod,
  feeLimit,
  onChangeFeeLimit,
  onUpdateCartItemQty,
  onJoinPodCheckout,
  onClose,
}) => {
  const [deliveryMode, setDeliveryMode] = useState<"pod" | "solo">("pod");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentRail>("swiggy_money");
  const [submitting, setSubmitting] = useState(false);

  const projectedFee =
    deliveryMode === "pod" ? targetPod?.currentFee ?? 18 : 40;
  const maxHold = deliveryMode === "pod" ? 40 : 40;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onJoinPodCheckout(paymentMethod);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#F4F5F7] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b border-slate-200/80 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[14px] font-extrabold text-[#1B1E24]">
            {cart.restaurantName}
          </h2>
          <p className="text-[10.5px] text-[#686B78]">
            Hostel Block B · SECE Campus
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-slate-100 text-[#686B78]"
          aria-label="Close Cart"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Cards */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3 pb-24">
        {/* 1. Delivery Mode Toggle Card */}
        <div className="bg-white rounded-2xl p-3 border border-slate-200/70 space-y-2">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#686B78]">
            Delivery Mode
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDeliveryMode("pod")}
              className={`p-2.5 rounded-xl border text-left transition-colors ${
                deliveryMode === "pod"
                  ? "border-[#1BA672] bg-emerald-50/70"
                  : "border-slate-200 bg-white"
              }`}
            >
              <p className="text-[11.5px] font-extrabold text-[#1B1E24]">
                Campus Focus-Pod
              </p>
              <p className="text-[10.5px] font-bold text-[#1BA672]">
                Est. ₹15–₹18
              </p>
            </button>
            <button
              type="button"
              onClick={() => setDeliveryMode("solo")}
              className={`p-2.5 rounded-xl border text-left transition-colors ${
                deliveryMode === "solo"
                  ? "border-[#1B1E24] bg-slate-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <p className="text-[11.5px] font-extrabold text-[#1B1E24]">
                Standard Solo
              </p>
              <p className="text-[10.5px] font-bold text-[#686B78]">₹40 fee</p>
            </button>
          </div>
        </div>

        {/* 2. Items Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-2.5">
          {cart.items.map((item) => (
            <div
              key={item.menu_item_id}
              className="flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border-[1.5px] shrink-0 ${
                    item.is_veg !== false
                      ? "border-[#1BA672]"
                      : "border-[#E43B4F]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      item.is_veg !== false ? "bg-[#1BA672]" : "bg-[#E43B4F]"
                    }`}
                  />
                </span>
                <span className="text-[12px] font-bold text-[#1B1E24] truncate">
                  {item.name}
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="flex items-center gap-2 px-2 py-1 rounded-lg border border-slate-200 text-[#1BA672] font-extrabold text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => onUpdateCartItemQty(item, -1)}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateCartItemQty(item, 1)}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-[12px] font-extrabold text-[#1B1E24] w-11 text-right">
                  ₹{item.final_price ?? item.subtotal}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* 3. My Fee Limit Shield Card */}
        {deliveryMode === "pod" && (
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-extrabold text-[#1B1E24] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#FC8019]" />
                Max I'll pay for delivery
              </span>
              <span className="text-[12px] font-extrabold text-[#FC8019]">
                ₹{feeLimit}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {FEE_LIMIT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onChangeFeeLimit(opt)}
                  className={`py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors ${
                    feeLimit === opt
                      ? "bg-[#1B1E24] text-white border-[#1B1E24]"
                      : "bg-[#F4F5F7] text-[#686B78] border-transparent"
                  }`}
                >
                  ₹{opt}
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-[#686B78]">
              Auto-cancels at ₹0 if no reply in 2 mins.
            </p>
          </div>
        )}

        {/* 4. Payment Rail Card (Option B — Block-Max, Charge-Actual) */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-2">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#686B78]">
            Option B — Block-Max, Charge-Actual
          </div>
          {[
            {
              id: "swiggy_money" as PaymentRail,
              title: "Swiggy Money Wallet Lock (Recommended)",
              desc: "Holds ₹40 max, charges actual lower fee on Pod lock. Zero refunds.",
            },
            {
              id: "card_preauth" as PaymentRail,
              title: "Tokenized Card Pre-Auth",
              desc: "Pre-authorizes ₹40 max, captures final fee only.",
            },
            {
              id: "upi_pay_at_lock" as PaymentRail,
              title: "UPI (Pay at Pod Lock)",
              desc: "UPI does not support pre-auth holds; confirm & pay at the 3-min lock screen.",
            },
          ].map((rail) => {
            const active = paymentMethod === rail.id;
            return (
              <button
                key={rail.id}
                type="button"
                onClick={() => setPaymentMethod(rail.id)}
                className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-start gap-2.5 ${
                  active
                    ? "border-[#FC8019] bg-[#FFF3EC]/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    active ? "border-[#FC8019]" : "border-slate-300"
                  }`}
                >
                  {active && (
                    <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                  )}
                </span>
                <div>
                  <p className="text-[12px] font-extrabold text-[#1B1E24]">
                    {rail.title}
                  </p>
                  <p className="text-[10.5px] text-[#686B78] leading-snug mt-0.5">
                    {rail.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* 5. Bill Summary Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-1.5 text-[12px]">
          <div className="flex justify-between text-[#686B78]">
            <span>Item Total</span>
            <span>₹{cart.itemTotal}</span>
          </div>
          <div className="flex justify-between text-[#686B78]">
            <span>Max Delivery Hold</span>
            <span>₹{maxHold}</span>
          </div>
          <div className="flex justify-between text-[#1BA672] font-bold">
            <span>Projected Pod Fee</span>
            <span>₹{projectedFee}</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex justify-between text-[13.5px] font-extrabold text-[#1B1E24]">
            <span>Projected Total</span>
            <span>₹{cart.itemTotal + projectedFee}</span>
          </div>
        </div>
      </div>

      {/* Swiggy Green Sticky Footer Button */}
      <div className="bg-white border-t border-slate-200/80 p-3.5 shrink-0">
        <button
          type="button"
          disabled={submitting}
          onClick={handleConfirm}
          className="w-full py-3 rounded-2xl bg-[#1BA672] hover:bg-[#169162] text-white text-[13px] font-extrabold shadow-md disabled:opacity-50 transition-colors"
        >
          {submitting
            ? "Locking Hold..."
            : deliveryMode === "pod"
            ? paymentMethod === "upi_pay_at_lock"
              ? "Join Pod (Pay at 3-Min Lock)"
              : "Lock ₹40 Hold & Join Pod"
            : `Order Solo (₹${cart.itemTotal + 40})`}
        </button>
      </div>
    </div>
  );
};
