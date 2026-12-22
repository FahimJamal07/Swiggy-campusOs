import React from "react";
import {
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import type {
  SwiggyFoodOrder,
  TasteMemoryItem,
  WalletState,
} from "../types";

interface AccountTabProps {
  feeLimit: number;
  wallet: WalletState | null;
  tasteMemory: TasteMemoryItem[];
  orders: SwiggyFoodOrder[];
}

export const AccountTab: React.FC<AccountTabProps> = ({
  feeLimit,
  wallet,
  tasteMemory,
  orders,
}) => {
  const balance = wallet?.balance ?? 500;
  const lockedHold = wallet?.lockedHold ?? 0;
  const capturedFee = wallet?.capturedFee;
  const authorizedMax = wallet?.authorizedMax || 40;

  return (
    <div className="space-y-3">
      {/* 1. Student Profile Header */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#1B1E24] text-white flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[14px] font-extrabold text-[#1B1E24]">
                  Fahim
                </h2>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1BA672]">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Student
                </span>
              </div>
              <p className="text-[11px] text-[#686B78] leading-snug">
                Hostel Block B · Sri Eshwar College of Engineering
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-[#FFF3EC] border border-[#FC8019]/30 text-[#FC8019] text-[10.5px] font-extrabold shrink-0">
            Fee Limit: ≤ ₹{feeLimit}
          </span>
        </div>
      </div>

      {/* 2. Swiggy Money Wallet Card */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-extrabold text-[#1B1E24] flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#FC8019]" />
            Swiggy Money Wallet
          </span>
          <span className="text-[13px] font-extrabold text-[#1B1E24]">
            ₹{balance} avail
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-[#F4F5F7]">
            <p className="text-[#686B78] font-medium">Active Block-Max Hold</p>
            <p className="text-[13px] font-extrabold text-[#1B1E24] mt-0.5">
              ₹{lockedHold}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F4F5F7]">
            <p className="text-[#686B78] font-medium">Settlement Rule</p>
            <p className="text-[11.5px] font-extrabold text-[#1BA672] mt-0.5">
              Charge-Actual Only
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-[10.5px] font-bold text-[#1BA672] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>
            {capturedFee !== null && capturedFee !== undefined
              ? `Last Capture: Authorized ₹${authorizedMax} · Charged ₹${capturedFee} · ₹0 refund needed`
              : "Last Capture: Authorized ₹40 · Charged ₹15 · ₹0 refund needed"}
          </span>
        </div>
      </div>

      {/* 3. My Taste Memory Summary */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-extrabold text-[#1B1E24]">
            My Taste Memory
          </h3>
          <span className="text-[10px] font-bold text-[#686B78]">
            {orders.length} past orders synced
          </span>
        </div>

        <div className="space-y-1.5">
          {tasteMemory.slice(0, 3).map((tm) => (
            <div
              key={tm.dishId}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#F4F5F7]"
            >
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-[#1B1E24] truncate">
                  {tm.dishName}
                </p>
                <p className="text-[10px] text-[#686B78] truncate">
                  {tm.restaurantName}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-extrabold text-[#FC8019] shrink-0">
                {tm.campusReorderScore}% reorder
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Unit Economics & Ecosystem Impact Card (Scene 7 Recap) */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-extrabold text-[#1B1E24] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#1BA672]" />
            Unit Economics & Ecosystem Impact
          </h3>
          <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#FC8019]">
            Scene 7
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-[#F4F5F7] space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#686B78]">
              Solo Student Order
            </p>
            <p className="text-[11.5px] font-extrabold text-[#1B1E24]">
              ₹120 AOV · ₹35 fee
            </p>
            <p className="text-[10.5px] font-semibold text-[#686B78]">
              +₹4 to +₹9 contribution/trip
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#1BA672]">
              4-Student Campus Pod
            </p>
            <p className="text-[11.5px] font-extrabold text-[#1B1E24]">
              ₹480 GMV · ₹15 fee/student
            </p>
            <p className="text-[10.5px] font-extrabold text-[#1BA672]">
              +₹81 to +₹91/trip (+₹20+/order)
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#1B1E24] text-white p-2.5 space-y-0.5">
          <p className="text-[10.5px] font-extrabold text-[#FC8019]">
            Zero-Fee Exam Promo
          </p>
          <p className="text-[10.5px] text-slate-200 leading-snug">
            Still +₹21 to +₹31/trip positive (₹96 restaurant commission covers
            ₹65–₹75 batched rider payout).
          </p>
        </div>
      </div>
    </div>
  );
};
