import React from "react";
import {
  Camera,
  CheckCircle2,
  KeyRound,
  MapPin,
  ShieldCheck,
  WifiOff,
  X,
} from "lucide-react";
import type { PhotoDropArtifact } from "../types";

interface PhotoDropTrackerModalProps {
  artifact: PhotoDropArtifact;
  zeroSignalOffline: boolean;
  signalRestoredNotice: string | null;
  onDismissRestoredNotice: () => void;
  onCompleteDelivery?: () => Promise<void>;
  onClose: () => void;
}

export const PhotoDropTrackerModal: React.FC<PhotoDropTrackerModalProps> = ({
  artifact,
  zeroSignalOffline,
  signalRestoredNotice,
  onDismissRestoredNotice,
  onCompleteDelivery,
  onClose,
}) => {
  const isOtp = artifact.handoffMode === "OTP_REQUIRED";

  return (
    <div className="absolute inset-0 z-50 bg-[#F4F5F7] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="bg-white px-4 py-3 border-b border-slate-200/80 flex items-center justify-between shrink-0">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019]">
            Live Order Tracker · Order #{artifact.orderId}
          </span>
          <h2 className="text-[14px] font-extrabold text-[#1B1E24]">
            {isOtp
              ? `OTP Required: ${artifact.otp || "4829"}`
              : artifact.status === "DELIVERED"
              ? `Delivered via Verified Photo Drop · ${artifact.riderCycleTimeSec}s gate handoff`
              : "Dispatched · Verified Photo Drop"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-slate-100 text-[#686B78]"
          aria-label="Close tracker"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3">
        {/* Offline Queue Support Banner */}
        {zeroSignalOffline && (
          <div className="rounded-xl bg-[#1B1E24] text-white px-3.5 py-2.5 flex items-center gap-2.5 text-[11.5px] font-semibold shadow-sm">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span>No cellular signal — Delivery proof queued locally</span>
          </div>
        )}

        {/* Signal Restored Confirmation Banner */}
        {signalRestoredNotice && !zeroSignalOffline && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-bold text-[#1BA672]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{signalRestoredNotice}</span>
            </div>
            <button
              type="button"
              onClick={onDismissRestoredNotice}
              className="text-[#1BA672] hover:opacity-75"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Status Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isOtp ? (
                <KeyRound className="w-4 h-4 text-[#FC8019]" />
              ) : (
                <Camera className="w-4 h-4 text-[#1BA672]" />
              )}
              <span className="text-[12.5px] font-extrabold text-[#1B1E24]">
                {isOtp
                  ? "₹250 Unattended Cap Exceeded"
                  : "Unattended Verified Photo Drop"}
              </span>
            </div>
            <span className="text-[11.5px] font-extrabold text-[#1B1E24]">
              ₹{artifact.orderTotal}
            </span>
          </div>

          {isOtp ? (
            <div className="rounded-xl bg-orange-50 border border-orange-200 p-3 space-y-1">
              <p className="text-[11px] font-bold text-[#1B1E24]">
                Order total exceeds ₹250 pilot cap. Hand-to-hand OTP required:
              </p>
              <p className="text-[20px] font-black tracking-widest text-[#FF5200]">
                {artifact.otp || "4829"}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-[#686B78] font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#FF5200] shrink-0" />
              <span>Drop Point: {artifact.dropPoint}</span>
            </div>
          )}
        </div>

        {/* Stamped Photo Proof Card */}
        {!isOtp && (
          <div className="bg-white rounded-2xl p-3 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1B1E24]">
              <span>Forensic Photo Proof</span>
              <span className="text-[#1BA672]">Tamper-Sealed</span>
            </div>

            <div className="relative rounded-2xl overflow-hidden h-[220px] bg-slate-200">
              <img
                src={artifact.photoUrl}
                alt="Sealed Swiggy Paper Bag"
                className="w-full h-full object-cover"
              />
              {/* Dark translucent forensic strip at the bottom */}
              <div className="absolute inset-x-0 bottom-0 bg-black/80 backdrop-blur-sm px-3 py-2 text-white font-mono text-[9.5px] leading-relaxed">
                ORD #{artifact.orderId} · {artifact.gpsCoords} ·{" "}
                {artifact.utcTimestamp} · Seal #{artifact.sealId}
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl p-3 border border-slate-200/70 flex items-center gap-2 text-[10.5px] text-[#686B78] font-medium">
          <ShieldCheck className="w-4 h-4 text-[#1BA672] shrink-0" />
          <span>
            {isOtp
              ? "Orders above ₹250 automatically require 4-digit OTP verification."
              : "Photo Drop replaces 6-min hostel gate waiting with an 84s verifiable drop."}
          </span>
        </div>

        {onCompleteDelivery && artifact.status !== "DELIVERED" && !isOtp && (
          <button
            type="button"
            onClick={onCompleteDelivery}
            className="w-full py-2.5 rounded-xl bg-[#1BA672] text-white text-[12px] font-extrabold shadow-sm"
          >
            Simulate Rider Drop Completion
          </button>
        )}
      </div>
    </div>
  );
};
