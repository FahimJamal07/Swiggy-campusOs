import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import type { DeadlineState } from "../types";

interface LockedDeadlineModalProps {
  deadline: DeadlineState;
  onResolve: (
    action: "order_anyway" | "smart_switch" | "cancel" | "timeout_auto_cancel",
    options?: { targetPodId?: string; confirmPriceChange?: boolean }
  ) => Promise<{
    requiresPriceConfirmation: boolean;
    oldItemPrice?: number;
    newItemPrice?: number;
    oldTotal?: number;
    newTotal?: number;
  }>;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export const LockedDeadlineModal: React.FC<LockedDeadlineModalProps> = ({
  deadline,
  onResolve,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((deadline.expiresAt - Date.now()) / 1000))
  );
  const [busy, setBusy] = useState(false);
  const [pendingPriceConfirm, setPendingPriceConfirm] = useState<{
    action: "smart_switch" | "order_anyway";
    oldItemPrice: number;
    newItemPrice: number;
    newTotal: number;
  } | null>(null);

  const autoCancelledRef = useRef(false);

  useEffect(() => {
    autoCancelledRef.current = false;
    setSecondsLeft(
      Math.max(0, Math.ceil((deadline.expiresAt - Date.now()) / 1000))
    );
  }, [deadline.expiresAt]);

  useEffect(() => {
    const id = setInterval(() => {
      const rem = Math.max(
        0,
        Math.ceil((deadline.expiresAt - Date.now()) / 1000)
      );
      setSecondsLeft(rem);
      if (rem === 0 && !autoCancelledRef.current) {
        autoCancelledRef.current = true;
        onResolve("timeout_auto_cancel");
      }
    }, 500);
    return () => clearInterval(id);
  }, [deadline.expiresAt, onResolve]);

  const handleAction = async (
    action: "order_anyway" | "smart_switch" | "cancel",
    confirmPriceChange = false
  ) => {
    setBusy(true);
    try {
      const res = await onResolve(action, {
        targetPodId: deadline.switchOption?.targetPodId,
        confirmPriceChange,
      });
      if (
        res.requiresPriceConfirmation &&
        (action === "smart_switch" || action === "order_anyway")
      ) {
        setPendingPriceConfirm({
          action,
          oldItemPrice: res.oldItemPrice ?? 130,
          newItemPrice: res.newItemPrice ?? 138,
          newTotal: res.newTotal ?? 156,
        });
      } else {
        setPendingPriceConfirm(null);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/65 flex items-end">
      <div className="w-full bg-white rounded-t-3xl px-4 pt-3 pb-5 space-y-3.5 shadow-2xl">
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto" />

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-extrabold text-[#1B1E24]">
            Pod cutoff in 3 mins
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E43B4F] text-[11px] font-extrabold">
            <Clock className="w-3 h-3" />
            {formatMMSS(secondsLeft)} Auto-Cancel
          </span>
        </div>

        {/* Exact Locked Headline */}
        <div className="space-y-1">
          <h2 className="text-[18px] font-extrabold text-[#1B1E24] leading-tight">
            Delivery is ₹{deadline.currentFee}. Your limit is ₹
            {deadline.feeLimit}.
          </h2>
        </div>

        {/* Live Price Re-Validation Banner if simulatePriceChange triggered */}
        {pendingPriceConfirm && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2">
            <div className="flex items-start gap-2 text-[11.5px] font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Price updated on Swiggy MCP: ₹
                {pendingPriceConfirm.oldItemPrice} → ₹
                {pendingPriceConfirm.newItemPrice} · New total ₹
                {pendingPriceConfirm.newTotal} — Confirm & Lock?
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction(pendingPriceConfirm.action, true)}
                className="flex-1 py-2 rounded-xl bg-[#1BA672] text-white text-[11.5px] font-extrabold"
              >
                Confirm & Lock
              </button>
              <button
                type="button"
                onClick={() => setPendingPriceConfirm(null)}
                className="px-3 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-[11.5px] font-bold"
              >
                Back
              </button>
            </div>
          </div>
        )}

        {/* Stacked Action Buttons */}
        <div className="space-y-2">
          {deadline.switchOption && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction("smart_switch")}
              className="w-full text-left p-3 rounded-2xl border-2 border-[#1BA672] bg-emerald-50/70 hover:bg-emerald-50 transition-colors"
            >
              <p className="text-[13px] font-extrabold text-[#1B1E24] leading-snug">
                Switch to {deadline.switchOption.dishName} on a Pod forming now
                — ₹{deadline.switchOption.projectedFee} delivery
              </p>
              <p className="text-[10.5px] font-semibold text-[#1BA672] mt-0.5">
                Matched via Taste Memory · Dorm-Ready · Live price check on tap
              </p>
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction("order_anyway")}
            className="w-full py-3 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-[#1B1E24] text-[13px] font-extrabold transition-colors"
          >
            Order anyway for ₹{deadline.currentFee}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction("cancel")}
            className="w-full py-2.5 rounded-2xl text-[#686B78] hover:text-[#1B1E24] text-[12.5px] font-bold transition-colors"
          >
            Cancel — you pay ₹0
          </button>
        </div>

        {/* Footer Micro-Note */}
        <p className="text-[10px] text-center text-[#686B78] leading-snug">
          No reply within 2:00 auto-cancels at ₹0. Prices re-validated live via
          Swiggy MCP on tap.
        </p>
      </div>
    </div>
  );
};
