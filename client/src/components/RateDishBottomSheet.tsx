import React, { useState } from "react";
import { Check, ChevronDown, Heart, Star, ThumbsDown, X } from "lucide-react";
import type { DishSentiment, ParsedMenuItem } from "../types";

interface RateDishBottomSheetProps {
  restaurantId: string;
  restaurantName: string;
  menuItems: ParsedMenuItem[];
  initialDishId?: string;
  onClose: () => void;
  onSubmit: (payload: {
    restaurantId: string;
    dishId: string;
    dishName: string;
    rating: number;
    sentiment: DishSentiment;
    comment: string;
  }) => Promise<void>;
}

const STAR_LABELS: Record<number, string> = {
  1: "1★ Skip it",
  2: "2★ Below avg",
  3: "3★ Decent",
  4: "4★ Really good",
  5: "5★ Must order",
};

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

export const RateDishBottomSheet: React.FC<RateDishBottomSheetProps> = ({
  restaurantId,
  restaurantName,
  menuItems,
  initialDishId,
  onClose,
  onSubmit,
}) => {
  const [selectedDishId, setSelectedDishId] = useState<string>(
    initialDishId || menuItems[0]?.id || ""
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [sentiment, setSentiment] = useState<DishSentiment>("loved");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedDish =
    menuItems.find((m) => m.id === selectedDishId) ?? menuItems[0];

  const activeStars = hoverRating ?? rating;

  const handleStarClick = (star: number) => {
    setRating(star);
    setSentiment(star >= 4 ? "loved" : "meh");
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDish || rating < 1 || rating > 5) return;

    setSubmitting(true);
    try {
      await onSubmit({
        restaurantId,
        dishId: selectedDish.id,
        dishName: selectedDish.name,
        rating,
        sentiment,
        comment: comment.trim(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/55 flex items-end"
      onClick={onClose}
    >
      <form
        onSubmit={handleFormSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white rounded-t-3xl px-4 pt-3 pb-5 shadow-2xl space-y-3.5"
      >
        {/* Subtle Top Drag-Handle Pill */}
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-1" />

        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14.5px] font-extrabold text-[#1B1E24]">
              Rate a Dish · Verified Campus Review
            </h3>
            <p className="text-[11px] font-medium text-[#686B78]">
              {restaurantName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-slate-100 text-[#686B78]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Custom Swiggy Dish Picker Dropdown (no native <select>) */}
        <div className="relative">
          <label className="block text-[11px] font-bold text-[#686B78] mb-1.5">
            Select dish from Swiggy MCP menu
          </label>
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            className="w-full rounded-xl border border-[#E2E4EA] bg-white px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:border-[#FC8019] transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              {selectedDish && <VegSquare isVeg={selectedDish.isVeg} />}
              <span className="text-[12.5px] font-bold text-[#1B1E24] truncate">
                {selectedDish?.name || "Choose a dish"}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {selectedDish && (
                <span className="text-[12.5px] font-extrabold text-[#1B1E24]">
                  ₹{selectedDish.price}
                </span>
              )}
              <ChevronDown
                className={`w-4 h-4 text-[#686B78] transition-transform duration-200 ${
                  dropdownOpen ? "rotate-180 text-[#FC8019]" : ""
                }`}
              />
            </div>
          </button>

          {dropdownOpen && (
            <div className="absolute left-0 right-0 mt-1.5 rounded-2xl bg-white shadow-xl border border-[#ECEEF2] max-h-48 overflow-y-auto z-50 py-1">
              {menuItems.map((item) => {
                const isSelected = item.id === selectedDish?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedDishId(item.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors ${
                      isSelected
                        ? "bg-[#FFF3EC] text-[#FC8019] font-semibold"
                        : "text-[#1B1E24] hover:bg-[#FFF3EC] hover:text-[#FC8019]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <VegSquare isVeg={item.isVeg} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] truncate">{item.name}</p>
                        {item.isDormReady && (
                          <span className="inline-block text-[9px] font-bold text-[#1BA672] bg-emerald-50 px-1.5 py-0.2 rounded mt-0.5">
                            Dorm-Ready
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[12px] font-extrabold">
                        ₹{item.price}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#FC8019]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive 1–5 Star Rating Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-[#686B78]">
              Tap to rate (1–5 stars)
            </span>
            <span className="text-[11.5px] font-extrabold text-[#FC8019]">
              {STAR_LABELS[activeStars]}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= activeStars;
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() => handleStarClick(star)}
                  className="p-0.5 transition-transform active:scale-90"
                  aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      filled
                        ? "text-[#FC8019] fill-[#FC8019]"
                        : "text-slate-300 fill-slate-100"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Taste Memory Preference Toggle (Independent from star count) */}
        <div>
          <span className="block text-[10.5px] font-bold text-[#686B78] mb-1.5">
            Taste Memory Preference
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSentiment("loved")}
              className={`flex-1 py-2 rounded-xl border text-[12px] font-extrabold transition-colors flex items-center justify-center gap-1.5 ${
                sentiment === "loved"
                  ? "bg-rose-50 border-rose-300 text-rose-600"
                  : "bg-white border-slate-200 text-[#686B78]"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  sentiment === "loved" ? "fill-rose-500 text-rose-500" : ""
                }`}
              />
              Loved
            </button>
            <button
              type="button"
              onClick={() => setSentiment("meh")}
              className={`flex-1 py-2 rounded-xl border text-[12px] font-extrabold transition-colors flex items-center justify-center gap-1.5 ${
                sentiment === "meh"
                  ? "bg-slate-200 border-slate-400 text-[#1B1E24]"
                  : "bg-white border-slate-200 text-[#686B78]"
              }`}
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              Meh
            </button>
          </div>
        </div>

        {/* Optional 1-line verdict */}
        <div>
          <label className="block text-[10.5px] font-bold text-[#686B78] mb-1">
            1-line verdict (optional)
          </label>
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="e.g., Foil-packed & still hot at Hostel Block B!"
            className="w-full rounded-xl border border-[#E2E4EA] px-3 py-2 text-[12px] text-[#1B1E24] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FC8019]"
          />
        </div>

        {/* Primary #FC8019 CTA */}
        <button
          type="submit"
          disabled={submitting || !selectedDish || rating < 1}
          className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#e87212] text-white text-[13px] font-extrabold shadow-md disabled:opacity-50 transition-colors"
        >
          {submitting ? "Posting..." : "Post Verified Review"}
        </button>
      </form>
    </div>
  );
};
