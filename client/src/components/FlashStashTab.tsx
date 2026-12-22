import React, { useState } from "react";
import { Clock, Info, ShieldCheck, Users, Zap } from "lucide-react";
import type { CampusContextId, FlashStashBox } from "../types";

export const FALLBACK_FLASH_BOXES: FlashStashBox[] = [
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

interface FlashStashTabProps {
  boxes: FlashStashBox[];
  contextId: CampusContextId;
  onReserveBox: (box: FlashStashBox) => Promise<void>;
}

function VegSquare({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border-[1.5px] shrink-0 ${
        isVeg ? "border-[#1BA672]" : "border-[#E43B4F]"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isVeg ? "bg-[#1BA672]" : "bg-[#E43B4F]"
        }`}
      />
    </span>
  );
}

export const FlashStashTab: React.FC<FlashStashTabProps> = ({
  boxes,
  contextId,
  onReserveBox,
}) => {
  const [reservingId, setReservingId] = useState<string | null>(null);
  const displayBoxes = boxes.length > 0 ? boxes : FALLBACK_FLASH_BOXES;

  const handleReserve = async (box: FlashStashBox) => {
    setReservingId(box.id);
    try {
      await onReserveBox(box);
    } finally {
      setReservingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Dark-Evening Hero Banner */}
      <div className="rounded-2xl bg-[#1B1E24] p-4 text-white shadow-md space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019]">
            <Zap className="w-3.5 h-3.5 text-[#FC8019]" />
            Campus Flash-Stash · 9:30–11:30 PM
          </span>
          <span className="text-[10px] font-bold text-emerald-400">
            40–50% OFF MRP
          </span>
        </div>
        <h2 className="text-[15px] font-extrabold leading-snug">
          Late-Night Bakery & QSR Surplus
        </h2>
        <p className="text-[11px] text-slate-300 leading-relaxed">
          40–50% off same-day bakery & QSR surplus · Routed strictly via Night
          Hostel Pod.
        </p>
      </div>

      {/* Preview Strip when not in 10:15 PM Exam Crunch */}
      {contextId !== "exam_crunch" && (
        <div className="rounded-xl bg-orange-50 border border-orange-200/80 px-3 py-2 flex items-center gap-2 text-[10.5px] font-bold text-[#1B1E24]">
          <Info className="w-3.5 h-3.5 text-[#FC8019] shrink-0" />
          <span>
            Opens nightly 9:30–11:30 PM · Previewing tonight's surplus trays
          </span>
        </div>
      )}

      {/* Compact FSSAI Safety Strip */}
      <div className="bg-white rounded-xl px-3 py-2 border border-slate-200/80 flex items-center gap-2 text-[10.5px] font-semibold text-[#1B1E24]">
        <ShieldCheck className="w-4 h-4 text-[#1BA672] shrink-0" />
        <span>Same-day sealed items only · Prep timestamped · 2-hr SLA</span>
      </div>

      {/* Flash-Stash Box Cards */}
      <div className="space-y-2.5">
        {displayBoxes.map((box) => {
          const soldOut = box.traysRemaining <= 0;
          const podLabel =
            box.podWindow && box.podFee
              ? `${box.podWindow} · ₹${box.podFee} fee`
              : box.linkedPodLabel;
          return (
            <div
              key={box.id}
              className="bg-white rounded-2xl p-3 border border-slate-200/70 shadow-sm space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <img
                  src={box.imageUrl}
                  alt={box.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <VegSquare isVeg={box.isVeg} />
                      <span className="text-[10px] font-bold text-[#686B78] truncate">
                        {box.restaurantName}
                      </span>
                    </div>
                    <span className="text-[10px] font-extrabold text-[#FC8019] shrink-0">
                      {box.traysRemaining} left · {box.sellThroughPct}% sold
                    </span>
                  </div>

                  <h3 className="text-[13px] font-extrabold text-[#1B1E24] mt-1 leading-snug">
                    {box.title}
                  </h3>

                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[13.5px] font-extrabold text-[#1B1E24]">
                      ₹{box.salePrice}
                    </span>
                    <span className="text-[11px] text-[#686B78] line-through">
                      ₹{box.mrp}
                    </span>
                    <span className="text-[10px] font-bold text-[#1BA672]">
                      {box.discountPct}% OFF
                    </span>
                  </div>
                </div>
              </div>

              {/* FSSAI Prep & Consume-By Metadata */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px] text-[#686B78] font-medium">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#686B78]" />
                  Prepped {box.prepTimestamp} · Eat by {box.consumeBy}
                </span>
                <span className="truncate">{box.packagingType}</span>
              </div>

              {/* Linked Night Pod + Reserve CTA */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#1B1E24]">
                  <Users className="w-3.5 h-3.5 text-[#1BA672]" />
                  {podLabel}
                </span>

                <button
                  type="button"
                  disabled={soldOut || reservingId === box.id}
                  onClick={() => handleReserve(box)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold uppercase transition-colors shrink-0 ${
                    soldOut
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "bg-[#1BA672] hover:bg-[#169162] text-white shadow-sm"
                  }`}
                >
                  {soldOut
                    ? "Sold Out"
                    : reservingId === box.id
                    ? "Reserving..."
                    : "ADD TO NIGHT POD"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
