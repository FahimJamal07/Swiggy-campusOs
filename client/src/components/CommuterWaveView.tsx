import React from "react";
import {
  AlertCircle,
  Bus,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import type { CommuterWaveState, PhotoDropArtifact } from "../types";

interface CommuterWaveViewProps {
  wave: CommuterWaveState | null;
  onOpenPhotoArtifact?: (artifact: PhotoDropArtifact) => void;
}

export const CommuterWaveView: React.FC<CommuterWaveViewProps> = ({
  wave,
  onOpenPhotoArtifact,
}) => {
  if (!wave) {
    return (
      <div className="py-8 text-center text-[12px] text-[#686B78]">
        Loading Commuter Wave...
      </div>
    );
  }

  const isCancelled = wave.stage === "AUTO_CANCELLED_DELAY";
  const isGateDrop = wave.stage === "GATE_PHOTO_DROP_COMPLETE";

  return (
    <div className="space-y-3">
      {/* Schematic SVG Route Header */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              Day-Scholar Commuter Wave
            </span>
            <h3 className="text-[13.5px] font-extrabold text-[#1B1E24]">
              {wave.busRoute}
            </h3>
          </div>
          <span className="px-2 py-1 rounded-full bg-emerald-50 text-[#1BA672] text-[10px] font-extrabold shrink-0">
            {wave.scholarsJoined}/{wave.scholarsCapacity} Day Scholars · ₹
            {wave.podFee} fee
          </span>
        </div>

        {/* Clean SVG Schematic Route */}
        <div className="rounded-xl bg-[#F4F5F7] p-3 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] font-bold text-[#1B1E24]">
            <span className="flex items-center gap-1">
              <Bus className="w-3.5 h-3.5 text-[#FC8019]" />
              Live ETA: {wave.liveEta}
              {wave.delayMinutes > 0 && (
                <span className="text-[#E43B4F]">
                  (+{wave.delayMinutes}m)
                </span>
              )}
            </span>
            <span className="flex items-center gap-1 text-[#1BA672]">
              <MapPin className="w-3.5 h-3.5" />
              {wave.anchorPoint}
            </span>
          </div>

          <svg
            viewBox="0 0 300 36"
            className="w-full h-9 overflow-visible"
            aria-label="Bus progress to Campus Main Gate"
          >
            {/* Base track */}
            <line
              x1="14"
              y1="18"
              x2="286"
              y2="18"
              stroke="#D1D5DB"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Active progress */}
            <line
              x1="14"
              y1="18"
              x2={14 + (272 * wave.busProgressPct) / 100}
              y2="18"
              stroke={isCancelled ? "#E43B4F" : "#FC8019"}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Start node */}
            <circle cx="14" cy="18" r="5" fill="#686B78" />
            {/* Moving bus indicator */}
            <circle
              cx={14 + (272 * wave.busProgressPct) / 100}
              cy="18"
              r="7"
              fill={isCancelled ? "#E43B4F" : "#FC8019"}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            {/* Fixed Campus Main Gate Anchor */}
            <circle
              cx="286"
              cy="18"
              r="7"
              fill="#1BA672"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </svg>

          <div className="flex justify-between text-[9.5px] font-semibold text-[#686B78]">
            <span>Vadasithur Pickup</span>
            <span>Fixed Anchor (Never a moving pin)</span>
          </div>
        </div>

        {/* Dynamic Status Banner */}
        <div
          className={`rounded-xl p-2.5 border text-[11px] space-y-0.5 ${
            isCancelled
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : isGateDrop
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-orange-50/70 border-orange-200 text-[#1B1E24]"
          }`}
        >
          <div className="font-extrabold flex items-center gap-1.5">
            {isCancelled ? (
              <AlertCircle className="w-3.5 h-3.5 text-[#E43B4F] shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1BA672] shrink-0" />
            )}
            <span>{wave.statusHeadline}</span>
          </div>
          <p className="text-[10.5px] opacity-85 leading-snug">
            {wave.statusDetail}
          </p>
        </div>

        {wave.gatePhotoArtifact && onOpenPhotoArtifact && (
          <button
            type="button"
            onClick={() => onOpenPhotoArtifact(wave.gatePhotoArtifact!)}
            className="w-full py-2 rounded-xl bg-[#1BA672] text-white text-[11.5px] font-extrabold flex items-center justify-center gap-1.5"
          >
            <Camera className="w-3.5 h-3.5" />
            View Gate Photo Drop Proof (0s rider wait)
          </button>
        )}
      </div>

      {/* Two-Stage Trigger Timeline Card */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5">
        <h4 className="text-[12.5px] font-extrabold text-[#1B1E24]">
          Two-Stage Trigger Timeline
        </h4>

        <div className="space-y-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
            <Users className="w-4 h-4 text-[#1BA672] shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-[#1B1E24]">
                Stage 1 · T-35 min Hard Cutoff
              </p>
              <p className="text-[#686B78] text-[10.5px]">
                Locked — prevents low-AOV solo burn
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-[#1B1E24]">
                Stage 2 · T-18 min GPS Kitchen Fire
              </p>
              <p className="text-[#686B78] text-[10.5px]">
                Dynamic — tracks live bus ETA before firing kitchen
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
            <Camera className="w-4 h-4 text-[#1BA672] shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-[#1B1E24]">
                Fallback · Gate Photo Drop
              </p>
              <p className="text-[#686B78] text-[10.5px]">
                Zero rider idle time if bus delays post-fire
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
