import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Minus,
  Plus,
  Star,
  Users,
} from "lucide-react";
import type {
  CampusCartState,
  CampusMenuResponse,
  DormReadyTag,
  MostBoughtItem,
  ParsedMenuItem,
} from "../types";

interface RestaurantMenuScreenProps {
  menu: CampusMenuResponse;
  cart: CampusCartState | null;
  onBack: () => void;
  onUpdateItemQty: (item: ParsedMenuItem, delta: number) => void;
  onOpenRateModal: (dishId?: string) => void;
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

function formatDormMetadataLine(item: ParsedMenuItem): {
  text: string;
  isCaution: boolean;
} {
  if (
    item.dormReadyTags.includes("GRAVY_CAUTION") ||
    (item.needsPlate && !item.isDormReady)
  ) {
    return { text: "Needs Plate · Gravy packaging", isCaution: true };
  }

  const labels: string[] = [];
  const tagMap: Record<DormReadyTag, string | null> = {
    NO_PLATE: "No-Plate",
    SPILL_SAFE: "Spill-Safe",
    NO_MICROWAVE: "No-Microwave",
    CAMPUS_SPECIALITY: null,
    GRAVY_CAUTION: null,
  };

  for (const t of item.dormReadyTags) {
    const label = tagMap[t];
    if (label && !labels.includes(label)) labels.push(label);
  }

  return {
    text: labels.length > 0 ? labels.join(" · ") : "Dorm-Ready",
    isCaution: false,
  };
}

export const RestaurantMenuScreen: React.FC<RestaurantMenuScreenProps> = ({
  menu,
  cart,
  onBack,
  onUpdateItemQty,
  onOpenRateModal,
}) => {
  const [vegOnly, setVegOnly] = useState(false);
  const [dormReadyOnly, setDormReadyOnly] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    mostBought: true,
    fullMenu: true,
  });
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [expandedQuotes, setExpandedQuotes] = useState<Record<string, boolean>>(
    {}
  );
  const [expandedDescs, setExpandedDescs] = useState<Record<string, boolean>>(
    {}
  );
  const [highlightedDishId, setHighlightedDishId] = useState<string | null>(
    null
  );

  const dishRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const filterItems = <T extends ParsedMenuItem>(items: T[]): T[] =>
    items.filter((it) => {
      if (vegOnly && !it.isVeg) return false;
      if (dormReadyOnly && !it.isDormReady) return false;
      return true;
    });

  const getQtyInCart = (dishId: string) => {
    if (!cart || cart.restaurantId !== menu.restaurant.id) return 0;
    return (
      cart.items.find((ci) => ci.menu_item_id === dishId)?.quantity ?? 0
    );
  };

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const scrollToDish = (dishId: string) => {
    setOpenSections((prev) => ({ ...prev, fullMenu: true }));
    setHighlightedDishId(dishId);
    setTimeout(() => {
      const el = dishRefs.current[dishId];
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 60);
    setTimeout(() => setHighlightedDishId(null), 2200);
  };

  const reviews = menu.campusReviews ?? [];
  const whatsGood = menu.whatsGoodSummary;

  const getReviewCountForDish = (dishId: string) => {
    const count = reviews.filter((r) => r.dishId === dishId).length;
    return count > 0 ? count : 1;
  };

  const renderDishRow = (
    item: ParsedMenuItem,
    extra?: { mostBought?: MostBoughtItem }
  ) => {
    const qty = getQtyInCart(item.id);
    const isSpecial = item.dormReadyTags.includes("CAMPUS_SPECIALITY");
    const isHighlighted = highlightedDishId === item.id;
    const mb = extra?.mostBought;
    const meta = formatDormMetadataLine(item);
    const descKey = `${mb ? "mb" : "fm"}-${item.id}`;
    const isDescExpanded = Boolean(expandedDescs[descKey]);
    const hasLongDesc = item.description.length > 75;
    const dishReviewCount = getReviewCountForDish(item.id);

    // At most ONE concise badge beside Veg/Non-Veg square
    const singleBadge = isSpecial
      ? "Campus Speciality"
      : item.isBestseller
      ? "Bestseller"
      : null;

    return (
      <div
        key={descKey}
        ref={(el) => {
          if (!mb) dishRefs.current[item.id] = el;
        }}
        className={`py-3.5 border-b border-slate-100 last:border-b-0 flex items-start justify-between gap-3 rounded-xl transition-all ${
          isHighlighted
            ? "bg-orange-50/90 ring-2 ring-[#FC8019] px-2 -mx-2"
            : ""
        }`}
      >
        {/* Left Column */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <VegSquare isVeg={item.isVeg} />
            {singleBadge && (
              <span className="text-[10.5px] font-bold text-[#FC8019]">
                {singleBadge}
              </span>
            )}
          </div>

          <h4 className="text-[13.5px] font-extrabold text-[#1B1E24] mt-1 leading-snug">
            {item.name}
          </h4>

          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-[13px] font-extrabold text-[#1B1E24]">
              ₹{item.price}
            </span>
            <button
              type="button"
              onClick={() => onOpenRateModal(item.id)}
              className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#1BA672] hover:underline"
              title="Rate or view campus reviews for this dish"
            >
              <Star className="w-3 h-3 fill-[#1BA672]" />
              <span>{item.rating}</span>
              <span className="text-[#686B78] font-medium">
                ({dishReviewCount}{" "}
                {dishReviewCount === 1 ? "review" : "reviews"})
              </span>
            </button>
          </div>

          {mb && (
            <p className="text-[10px] font-semibold text-[#686B78] mt-0.5">
              Ordered by {mb.weeklyCampusOrders} students this week
            </p>
          )}

          {/* Single clean inline Dorm-Ready metadata line */}
          <p
            className={`text-[10.5px] font-semibold mt-1 ${
              meta.isCaution ? "text-amber-700" : "text-[#1BA672]"
            }`}
          >
            {meta.text}
          </p>

          {/* Swiggy-style Expandable ...more / less Description */}
          <div className="mt-1.5 text-[11px] text-[#686B78] leading-relaxed">
            {isDescExpanded || !hasLongDesc ? (
              <>
                <span>{item.description}</span>
                {hasLongDesc && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedDescs((prev) => ({
                        ...prev,
                        [descKey]: false,
                      }))
                    }
                    className="ml-1 font-semibold text-[#686B78] hover:text-[#1B1E24]"
                  >
                    less
                  </button>
                )}
              </>
            ) : (
              <>
                <span>{item.description.slice(0, 75).trimEnd()}</span>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedDescs((prev) => ({
                      ...prev,
                      [descKey]: true,
                    }))
                  }
                  className="ml-0.5 font-semibold text-[#686B78] hover:text-[#1B1E24]"
                >
                  ...more
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Column: 112x104 Image + Floating ADD / Stepper */}
        <div className="relative w-[112px] shrink-0 pb-3">
          <div className="w-[112px] h-[104px] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/60">
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          </div>

          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[88px]">
            {qty === 0 ? (
              <button
                type="button"
                onClick={() => onUpdateItemQty(item, 1)}
                className="w-full py-1.5 rounded-xl bg-white border border-slate-200 text-[#1BA672] font-extrabold text-[12px] uppercase shadow-md hover:bg-emerald-50 transition-colors"
              >
                ADD
              </button>
            ) : (
              <div className="w-full py-1 rounded-xl bg-[#1BA672] text-white font-extrabold text-[12px] shadow-md flex items-center justify-between px-2">
                <button
                  type="button"
                  onClick={() => onUpdateItemQty(item, -1)}
                  className="p-0.5 hover:bg-white/15 rounded"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => onUpdateItemQty(item, 1)}
                  className="p-0.5 hover:bg-white/15 rounded"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Exactly 2 deduplicated sections: Most Bought Here (top 3) + Full Menu (all items)
  const mostBoughtItems = filterItems((menu.mostBought ?? []).slice(0, 3));
  const fullMenuItems = filterItems(menu.sections.allItems);

  return (
    <div className="relative flex-1 flex flex-col bg-[#F4F5F7] overflow-hidden">
      {/* Sticky Top Bar */}
      <div className="bg-white px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 rounded-full hover:bg-slate-100 text-[#1B1E24]"
            aria-label="Back to feed"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-[13.5px] font-extrabold text-[#1B1E24] truncate">
            {menu.restaurant.name}
          </h2>
        </div>

        {/* Inline Veg-Only & Dorm-Ready Only Switches */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition-colors flex items-center gap-1 ${
              vegOnly
                ? "bg-[#1BA672] text-white border-[#1BA672]"
                : "bg-white text-[#686B78] border-slate-200"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                vegOnly ? "bg-white" : "bg-[#1BA672]"
              }`}
            />
            Veg
          </button>
          <button
            type="button"
            onClick={() => setDormReadyOnly((d) => !d)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition-colors ${
              dormReadyOnly
                ? "bg-[#FC8019] text-white border-[#FC8019]"
                : "bg-white text-[#686B78] border-slate-200"
            }`}
          >
            Dorm-Ready
          </button>
        </div>
      </div>

      {/* Scrollable Menu Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3.5 py-3 space-y-3 pb-28">
        {/* 1. Compact Swiggy-style Restaurant Summary Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#1BA672] text-white text-[10.5px] font-extrabold">
                <Star className="w-2.5 h-2.5 fill-white" />
                {menu.restaurant.avgRating ?? 4.5}
              </span>
              <span className="text-[11px] font-bold text-[#1B1E24] flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#686B78]" />
                {menu.restaurant.slaString || "20-25 mins"}
              </span>
              <span className="text-[11px] text-[#686B78]">
                · {menu.restaurant.costForTwoMessage || "₹300 for two"}
              </span>
            </div>
            <p className="text-[11px] text-[#686B78] mt-1">
              {menu.restaurant.cuisines?.join(", ") || "Campus Favorites"} ·{" "}
              {menu.restaurant.areaName || "Near SECE"}
            </p>
          </div>

          {/* Clean 2-part Campus Speciality Row (never truncates awkwardly) */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#FC8019]">
                CAMPUS SPECIALITY
              </div>
              <div className="text-[12.5px] font-extrabold text-[#1B1E24] leading-snug">
                {menu.restaurant.campusSpeciality.dishName}
              </div>
            </div>
            <span className="shrink-0 text-xs font-bold text-[#1B1E24] bg-[#FFF3EC] px-2 py-1 rounded-md">
              {menu.restaurant.campusSpeciality.reorderScore}% reorder
            </span>
          </div>

          {/* Open Pod Preview Banner */}
          <div className="rounded-xl bg-[#F4F5F7] px-2.5 py-1.5 flex items-center justify-between text-[10.5px]">
            <span className="font-bold text-[#1B1E24] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#1BA672]" />
              {menu.restaurant.activePodPreview.label}
            </span>
            <span className="text-[#1BA672] font-extrabold">JOIN POD</span>
          </div>
        </div>

        {/* 2. "What's Good Here" Card (Clean 1-line Header, Zero Clutter) */}
        <div className="bg-white rounded-2xl p-3.5 border border-[#E9EAEF] shadow-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-extrabold text-[#1B1E24]">
              What's Good Here
            </h3>
            <button
              type="button"
              onClick={() => setShowAllReviews((s) => !s)}
              className="text-[11px] font-extrabold text-[#FF5200] flex items-center shrink-0"
            >
              {showAllReviews ? "Compact" : `See all (${reviews.length})`}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Aggregated Takeaway Pill */}
          {whatsGood && (
            <div className="rounded-xl bg-[#F4F5F7] px-2.5 py-2 space-y-1">
              <p className="text-[11px] font-bold text-[#1B1E24] leading-snug">
                {whatsGood.headline}
              </p>
              {whatsGood.skipWarning && (
                <p className="text-[10px] font-semibold text-amber-700 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{whatsGood.skipWarning}</span>
                </p>
              )}
            </div>
          )}

          {/* Verified Student Review Cards */}
          <div
            className={
              showAllReviews
                ? "space-y-2.5"
                : "flex gap-2.5 overflow-x-auto no-scrollbar pb-1"
            }
          >
            {reviews.map((rev) => {
              const linkedDish = menu.sections.allItems.find(
                (i) => i.id === rev.dishId
              );
              const quoteExpanded = Boolean(expandedQuotes[rev.id]);
              const isLongQuote = rev.comment.length > 90;

              return (
                <div
                  key={rev.id}
                  className={`${
                    showAllReviews ? "w-full" : "w-[250px] shrink-0"
                  } bg-white border border-[#E9EAEF] rounded-2xl p-3 space-y-2`}
                >
                  {/* Top Row */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0 truncate">
                      <span className="text-[11.5px] font-extrabold text-[#1B1E24]">
                        {rev.studentName}
                      </span>
                      <span className="text-[10px] text-[#686B78] ml-1">
                        · {rev.campusTag}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#1BA672] text-white text-[9.5px] font-extrabold shrink-0">
                      <Star className="w-2.5 h-2.5 fill-white" />
                      {rev.rating.toFixed(1)}
                    </span>
                  </div>

                  {/* Dish Row */}
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollToDish(rev.dishId)}
                      className="px-2 py-0.5 rounded-lg bg-[#FFF3EC] text-[#FC8019] text-[10px] font-bold truncate max-w-[165px] hover:bg-orange-100 transition-colors text-left"
                      title="Jump to dish in menu"
                    >
                      Ordered: {rev.dishName.split(" (")[0]}
                    </button>
                    {linkedDish && (
                      <button
                        type="button"
                        onClick={() => onUpdateItemQty(linkedDish, 1)}
                        className="px-2 py-0.5 rounded-md border border-slate-200 text-[#1BA672] text-[9.5px] font-extrabold hover:bg-emerald-50 shrink-0"
                      >
                        + ADD
                      </button>
                    )}
                  </div>

                  {/* Clean Quote with optional more toggle */}
                  <div className="text-[11px] text-[#1B1E24] leading-relaxed">
                    {quoteExpanded || !isLongQuote ? (
                      <>
                        <span>"{rev.comment}"</span>
                        {isLongQuote && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedQuotes((prev) => ({
                                ...prev,
                                [rev.id]: false,
                              }))
                            }
                            className="ml-1 font-semibold text-[#686B78]"
                          >
                            less
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <span>"{rev.comment.slice(0, 88).trimEnd()}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedQuotes((prev) => ({
                              ...prev,
                              [rev.id]: true,
                            }))
                          }
                          className="ml-0.5 font-semibold text-[#686B78]"
                        >
                          ...more"
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-0.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onOpenRateModal()}
              className="text-[11.5px] font-extrabold text-[#FF5200] hover:underline"
            >
              + Rate a dish here
            </button>
            <span className="text-[9.5px] font-semibold text-[#686B78]">
              Updates Taste Memory live
            </span>
          </div>
        </div>

        {/* 3. Section 1: "Most Bought Here" (Top 2–3 bestsellers / campus specialities) */}
        {mostBoughtItems.length > 0 && (
          <div className="bg-white rounded-2xl px-3.5 py-3 border border-slate-200/70 shadow-sm">
            <button
              type="button"
              onClick={() => toggleSection("mostBought")}
              className="w-full flex items-center justify-between text-left"
            >
              <div>
                <h3 className="text-[14px] font-extrabold text-[#1B1E24] flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#FC8019]" />
                  Most Bought Here ({mostBoughtItems.length})
                </h3>
                <p className="text-[10.5px] font-semibold text-[#686B78]">
                  Popular on Swiggy & Campus
                </p>
              </div>
              {openSections.mostBought ? (
                <ChevronUp className="w-4 h-4 text-[#686B78]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#686B78]" />
              )}
            </button>
            {openSections.mostBought && (
              <div className="mt-1">
                {mostBoughtItems.map((mb) =>
                  renderDishRow(mb, { mostBought: mb })
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. Section 2: "Full Menu" (All items, filterable by Veg & Dorm-Ready) */}
        <div className="bg-white rounded-2xl px-3.5 py-2.5 border border-slate-200/70 shadow-sm">
          <button
            type="button"
            onClick={() => toggleSection("fullMenu")}
            className="w-full flex items-center justify-between py-1 text-left"
          >
            <span className="text-[14px] font-extrabold text-[#1B1E24]">
              Full Menu ({fullMenuItems.length})
            </span>
            {openSections.fullMenu ? (
              <ChevronUp className="w-4 h-4 text-[#686B78]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#686B78]" />
            )}
          </button>
          {openSections.fullMenu && (
            <div className="mt-1">
              {fullMenuItems.length === 0 ? (
                <p className="py-4 text-[11.5px] text-[#686B78] text-center">
                  No dishes match the active Veg / Dorm-Ready filters.
                </p>
              ) : (
                fullMenuItems.map((it) => renderDishRow(it))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
