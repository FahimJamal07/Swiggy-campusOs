import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import type { CampusPod, PaymentRail, PodsSnapshot } from "../types";

interface CampusPodsTabProps {
  snapshot: PodsSnapshot | null;
  feeLimit: number;
  onChangeFeeLimit: (limit: number) => void;
  onJoinPod: (pod: CampusPod, paymentMethod: PaymentRail) => Promise<void>;
  isPeerMode?: boolean;
}

const FEE_LIMIT_OPTIONS = [15, 20, 25, 30];

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const CampusPodsTab: React.FC<CampusPodsTabProps> = ({
  snapshot,
  feeLimit,
  onChangeFeeLimit,
  onJoinPod,
  isPeerMode = false,
}) => {
  const [tick, setTick] = useState(0);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  if (!snapshot) {
    return (
      <div className="py-8 text-center text-[12px] text-[#686B78]">
        Loading Campus Focus-Pods...
      </div>
    );
  }

  const { pods, offPeakMode, wallet, activePodId } = snapshot;
  const activePod = pods.find((p) => p.id === activePodId) ?? null;

  const handleJoin = async (pod: CampusPod) => {
    setJoiningId(pod.id);
    try {
      await onJoinPod(pod, wallet.paymentMethod || "swiggy_money");
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Bar: Campus Pods · Hostel Block B + My Fee Limit + Wallet */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-extrabold text-[#1B1E24]">
              Campus Pods · Hostel Block B
            </h2>
            <p className="text-[10.5px] text-[#686B78]">
              {isPeerMode
                ? "Peer Student View (Tab 2 · Real-time SSE)"
                : "Option-B Block-Max · Pay actual lowered fee"}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#1B1E24]">
              <Wallet className="w-3.5 h-3.5 text-[#FC8019]" />
              <span>₹{wallet.balance} avail</span>
            </div>
            <p className="text-[9.5px] font-semibold text-[#686B78]">
              ₹{wallet.lockedHold} locked
            </p>
          </div>
        </div>

        {/* Inline My Fee Limit Segmented Pills */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#1B1E24]">
            My Fee Limit
          </span>
          <div className="flex items-center gap-1">
            {FEE_LIMIT_OPTIONS.map((opt) => {
              const selected = feeLimit === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onChangeFeeLimit(opt)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold transition-colors ${
                    selected
                      ? "bg-[#1B1E24] text-white"
                      : "bg-[#F4F5F7] text-[#686B78] hover:text-[#1B1E24]"
                  }`}
                >
                  ₹{opt}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Post-Join Live Pod Tracker */}
      {activePod && (
        <div className="bg-white rounded-2xl p-3.5 border border-[#1BA672]/40 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#1BA672] animate-pulse" />
              <span className="text-[12.5px] font-extrabold text-[#1B1E24]">
                Your Active Pod · {activePod.windowLabel}
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-[#1BA672]">
              Live Fee ₹{activePod.currentFee}
            </span>
          </div>

          {/* Live Member Avatars */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {activePod.members.map((m) => (
              <div
                key={m.id}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#F4F5F7] text-[10.5px] font-bold text-[#1B1E24]"
              >
                <span className="w-4 h-4 rounded-full bg-[#1B1E24] text-white text-[9px] flex items-center justify-center font-extrabold">
                  {m.name.charAt(0).toUpperCase()}
                </span>
                <span>{m.name}</span>
              </div>
            ))}
          </div>

          {/* Live Fee Drop Progress */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-bold text-[#686B78]">
              <span>
                {activePod.members.length}/{activePod.targetCount} joined
              </span>
              <span>Solo ₹40 → Current ₹{activePod.currentFee}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#F4F5F7] overflow-hidden">
              <div
                className="h-full bg-[#1BA672] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    (activePod.members.length / activePod.targetCount) * 100
                  )}%`,
                }}
              />
            </div>
          </div>

          {wallet.pendingUpiConfirmation && activePod.status !== "LOCKED" && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[10.5px] font-semibold text-amber-800">
              UPI Pay-at-Lock selected: confirm & pay ₹{activePod.currentFee}{" "}
              at the 3-min lock screen (no pre-auth hold).
            </div>
          )}

          {/* Block-Max Capture Receipt when LOCKED */}
          {activePod.status === "LOCKED" && activePod.captureReceipt && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#1BA672] text-[11.5px] font-extrabold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Authorized ₹{activePod.captureReceipt.authorizedMax} · Charged
                  ₹{activePod.captureReceipt.capturedFee} · ₹
                  {activePod.captureReceipt.releasedHold} Hold Released
                  Instantly
                </span>
              </div>
              <p className="text-[10px] font-semibold text-[#1BA672]">
                No refund needed — only the final Pod fee was captured.
              </p>
              <div className="pt-1 border-t border-emerald-200/70 flex items-center gap-1.5 text-[10px] font-bold text-[#1B1E24]">
                <Lock className="w-3 h-3 text-[#686B78]" />
                <span>Pod locked at cutoff — cancellation closed</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Off-Peak Graceful Fallback vs Live Pods */}
      {offPeakMode ? (
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 text-center space-y-2 shadow-sm">
          <Clock className="w-6 h-6 text-[#686B78] mx-auto" />
          <h3 className="text-[13.5px] font-extrabold text-[#1B1E24]">
            No active Pod right now
          </h3>
          <p className="text-[11px] text-[#686B78] leading-relaxed">
            Off-peak window in Kinathukadavu — Standard Delivery ₹40 applies.
            Next Campus Pod opens at 7:30 PM.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pods.map((pod) => {
            const remaining = Math.max(0, pod.cutoffSecondsRemaining - tick);
            const needed = Math.max(0, pod.targetCount - pod.members.length);
            const isJoined = activePodId === pod.id;
            const isLocked = pod.status === "LOCKED";
            const progressPct = Math.min(
              100,
              (pod.members.length / pod.targetCount) * 100
            );

            return (
              <div
                key={pod.id}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#FC8019]">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        {pod.windowLabel} ·{" "}
                        {isLocked
                          ? "Locked at cutoff"
                          : `Cutoff in ${formatTimer(remaining)}`}
                      </span>
                    </div>
                    <h3 className="text-[13.5px] font-extrabold text-[#1B1E24] mt-0.5 truncate">
                      {pod.restaurantName}
                    </h3>
                    <p className="text-[10.5px] text-[#686B78]">
                      {pod.zoneLabel}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[14px] font-extrabold text-[#1B1E24]">
                      ₹{pod.currentFee}
                    </div>
                    <div className="text-[10.5px] text-[#686B78] line-through">
                      ₹40
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] font-bold">
                    <span className="text-[#1B1E24] flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#1BA672]" />
                      {pod.members.length}/{pod.targetCount} joined
                    </span>
                    <span className="text-[#1BA672]">
                      {needed > 0
                        ? `${needed} more for ₹${pod.nextTierFee} fee`
                        : "Lowest ₹15 tier unlocked"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#F4F5F7] overflow-hidden">
                    <div
                      className="h-full bg-[#FC8019] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Top Taste-Memory Dish + Join CTA */}
                <div className="pt-1 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-[#686B78]">
                      Top Taste-Memory dish
                    </p>
                    <p className="text-[11.5px] font-bold text-[#1B1E24] truncate">
                      {pod.topDishName.split(" (")[0]} · ₹{pod.topDishPrice}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isLocked || joiningId === pod.id}
                    onClick={() => handleJoin(pod)}
                    className={`px-3.5 py-2 rounded-xl text-[11.5px] font-extrabold shrink-0 transition-colors ${
                      isLocked
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                        : isJoined
                        ? "bg-[#1BA672] text-white"
                        : "bg-[#FC8019] hover:bg-[#e87212] text-white shadow-sm"
                    }`}
                  >
                    {isLocked
                      ? "Locked"
                      : isJoined
                      ? "Joined"
                      : joiningId === pod.id
                      ? "Joining..."
                      : "Join Pod"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reassurance Footer */}
      <div className="flex items-center gap-1.5 px-1 text-[10px] font-medium text-[#686B78]">
        <ShieldCheck className="w-3.5 h-3.5 text-[#1BA672] shrink-0" />
        <span>
          Block-Max holds ₹40 max and captures only the final lowered Pod fee.
        </span>
      </div>
    </div>
  );
};
