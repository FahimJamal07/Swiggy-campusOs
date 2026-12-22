import React, { useState } from "react";
import {
  Activity,
  Bus,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  Radio,
  RefreshCw,
  RotateCcw,
  Terminal,
  Trash2,
  TrendingUp,
  UserPlus,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  CAMPUS_CONTEXTS,
  type AuthStatus,
  type CampusContextId,
  type McpLogEvent,
  type McpMode,
} from "../types";

interface McpInspectorPanelProps {
  authStatus: AuthStatus;
  logs: McpLogEvent[];
  activeContext: CampusContextId;
  onSelectContext: (ctx: CampusContextId) => void;
  onConnectOAuth: () => void;
  onLogout: () => void;
  onToggleMode: (mode: McpMode) => void;
  onPingMcp: () => void;
  onSimulatePostOrderRating: () => void;
  onTriggerDeadline: (opts: {
    forceNoSwitchOption: boolean;
    simulatePriceChange: boolean;
  }) => void;
  onSimulatePeerJoin: () => void;
  onLockAndCapture: () => void;
  onToggleOffPeak: () => void;
  offPeakMode: boolean;
  onResetDemo: () => void;
  onTriggerPhotoDropUnderCap: () => void;
  onTestOtpOverCap: () => void;
  zeroSignalOffline: boolean;
  onToggleZeroSignal: () => void;
  onSwitchBusMode: () => void;
  onCommuterAction: (
    action: "delay_8m_prefire" | "delay_25m_prefire" | "delay_10m_postfire"
  ) => void;
  onOpenUnitEconomicsRecap: () => void;
  onClearLogs: () => void;
  pinging: boolean;
}

export const McpInspectorPanel: React.FC<McpInspectorPanelProps> = ({
  authStatus,
  logs,
  activeContext,
  onSelectContext,
  onConnectOAuth,
  onLogout,
  onToggleMode,
  onPingMcp,
  onSimulatePostOrderRating,
  onTriggerDeadline,
  onSimulatePeerJoin,
  onLockAndCapture,
  onToggleOffPeak,
  offPeakMode,
  onResetDemo,
  onTriggerPhotoDropUnderCap,
  onTestOtpOverCap,
  zeroSignalOffline,
  onToggleZeroSignal,
  onSwitchBusMode,
  onCommuterAction,
  onOpenUnitEconomicsRecap,
  onClearLogs,
  pinging,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [noRealSwitch, setNoRealSwitch] = useState(false);
  const [simulatePriceChange, setSimulatePriceChange] = useState(false);

  const swiggyMcpCallCount = logs.filter(
    (l) => l.layer !== "CAMPUSOS_LAYER" && l.server !== "campusos-layer"
  ).length;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isLive = authStatus.mode === "LIVE_MCP";

  return (
    <div className="flex flex-col h-full bg-[#0F172A] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Header & Connection Bar */}
      <div className="p-4 border-b border-slate-800 bg-[#111827] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FC8019]/15 border border-[#FC8019]/30 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-[#FC8019]" />
            </div>
            <div>
              <h1 className="text-[14px] font-bold text-slate-100 tracking-tight">
                Swiggy MCP Tool-Call Inspector & Demo Director
              </h1>
              <p className="text-[11px] text-slate-400 font-mono">
                Streamable HTTP · POST https://mcp.swiggy.com/food
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Total Swiggy MCP + total calls counter */}
            <div className="px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#FC8019]" />
              <span>{swiggyMcpCallCount} SWIGGY MCP · {logs.length} total</span>
            </div>

            {/* LIVE / FALLBACK status pill */}
            <button
              type="button"
              onClick={() =>
                onToggleMode(isLive ? "SIMULATED_FALLBACK" : "LIVE_MCP")
              }
              title="Click to toggle between LIVE_MCP and SIMULATED_FALLBACK"
              className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide flex items-center gap-1.5 border transition-colors ${
                isLive
                  ? "bg-[#1BA672]/15 text-[#1BA672] border-[#1BA672]/40 hover:bg-[#1BA672]/25"
                  : "bg-amber-500/15 text-amber-400 border-amber-500/40 hover:bg-amber-500/25"
              }`}
            >
              <Radio className="w-3 h-3" />
              {isLive ? "LIVE SWIGGY MCP" : "SIMULATED MCP"}
            </button>
          </div>
        </div>

        {/* OAuth & Ping Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-2">
            {authStatus.authenticated ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1BA672]/15 border border-[#1BA672]/30 text-[#1BA672] text-[12px] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Swiggy OAuth Connected
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                  title="Disconnect Swiggy OAuth"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onConnectOAuth}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#FF5200] hover:opacity-95 text-white text-[12px] font-bold shadow-sm transition-opacity"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Connect Swiggy OAuth
              </button>
            )}

            <button
              type="button"
              onClick={onPingMcp}
              disabled={pinging}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-[12px] font-semibold disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-cyan-400 ${
                  pinging ? "animate-spin" : ""
                }`}
              />
              Ping Swiggy MCP (get_addresses / search_menu)
            </button>

            <button
              type="button"
              onClick={onSimulatePostOrderRating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 text-[12px] font-semibold transition-colors"
            >
              <Heart className="w-3.5 h-3.5" />
              Simulate 1-Tap Post-Order Rating
            </button>
          </div>

          <button
            type="button"
            onClick={onClearLogs}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Feed
          </button>
        </div>

        {/* Quick Context Switcher Bar */}
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#FC8019]" />
            Demo Context:
          </span>
          {(Object.keys(CAMPUS_CONTEXTS) as CampusContextId[]).map((id) => {
            const preset = CAMPUS_CONTEXTS[id];
            const selected = activeContext === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectContext(id)}
                className={`px-3 py-1.5 rounded-xl text-[11.5px] font-bold transition-all border ${
                  selected
                    ? "bg-[#FC8019]/20 text-[#FC8019] border-[#FC8019]/50 shadow-sm"
                    : "bg-slate-800/60 text-slate-300 border-slate-700/80 hover:bg-slate-800"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Focus-Pod Demo Controls Strip */}
        <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onTriggerDeadline({
                  forceNoSwitchOption: noRealSwitch,
                  simulatePriceChange,
                })
              }
              className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 text-[11px] font-bold transition-colors"
            >
              Trigger Deadline Screen (2:00 Timer)
            </button>

            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={noRealSwitch}
                onChange={(e) => setNoRealSwitch(e.target.checked)}
                className="rounded border-slate-600 bg-slate-800 text-[#FC8019]"
              />
              No Real Switch
            </label>

            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={simulatePriceChange}
                onChange={(e) => setSimulatePriceChange(e.target.checked)}
                className="rounded border-slate-600 bg-slate-800 text-[#FC8019]"
              />
              Simulate Price Change
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSimulatePeerJoin}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Simulate 2nd Student Joining Pod
            </button>

            <a
              href="/?tab=peer"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[11px] font-bold transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              Open 2nd Student Tab
            </a>

            <button
              type="button"
              onClick={onLockAndCapture}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FC8019]/15 hover:bg-[#FC8019]/25 text-[#FC8019] border border-[#FC8019]/35 text-[11px] font-bold transition-colors"
            >
              <Lock className="w-3 h-3" />
              Lock Pod & Capture Actual Fee
            </button>

            <button
              type="button"
              onClick={onToggleOffPeak}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors ${
                offPeakMode
                  ? "bg-amber-500/25 text-amber-300 border-amber-500/50"
                  : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
              }`}
            >
              {offPeakMode ? "Off-Peak: ON" : "Off-Peak: OFF"}
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-bold transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Demo State
            </button>
          </div>
        </div>

        {/* Photo Drop & Curfew Controls */}
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
            Photo Drop & Curfew:
          </span>
          <button
            type="button"
            onClick={onTriggerPhotoDropUnderCap}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold transition-colors"
          >
            <Camera className="w-3 h-3" />
            Trigger Rider Photo Drop (≤₹250)
          </button>
          <button
            type="button"
            onClick={onTestOtpOverCap}
            className="px-2.5 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/35 text-[11px] font-bold transition-colors"
          >
            Test ₹250+ OTP Cap
          </button>
          <button
            type="button"
            onClick={onToggleZeroSignal}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors ${
              zeroSignalOffline
                ? "bg-amber-500/25 text-amber-300 border-amber-500/50"
                : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
            }`}
          >
            <WifiOff className="w-3 h-3" />
            {zeroSignalOffline
              ? "Zero-Signal Lab: ON (Offline)"
              : "Zero-Signal Lab (Offline Queue)"}
          </button>
        </div>

        {/* Commuter Wave Controls */}
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          <span className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
            <Bus className="w-3 h-3 text-[#FC8019]" />
            Commuter Wave:
          </span>
          <button
            type="button"
            onClick={onSwitchBusMode}
            className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/35 text-[11px] font-bold transition-colors"
          >
            Switch to 8:30 AM Bus Mode
          </button>
          <button
            type="button"
            onClick={() => onCommuterAction("delay_8m_prefire")}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold transition-colors"
          >
            +8m Bus Delay (Shift Kitchen)
          </button>
          <button
            type="button"
            onClick={() => onCommuterAction("delay_25m_prefire")}
            className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 text-[11px] font-bold transition-colors"
          >
            +25m Delay (&gt;20m ₹0 Cancel)
          </button>
          <button
            type="button"
            onClick={() => onCommuterAction("delay_10m_postfire")}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold transition-colors"
          >
            Post-Fire Delay → Gate Photo Drop
          </button>
          <button
            type="button"
            onClick={onOpenUnitEconomicsRecap}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 border border-violet-500/40 text-[11px] font-bold transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Scene 7: Unit Economics Recap
          </button>
        </div>
      </div>

      {/* Live Scrollable JSON-RPC Feed */}
      <div className="flex-1 overflow-y-auto inspector-scroll p-4 space-y-2.5">
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-400">
            <Wifi className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-[13px] font-semibold text-slate-300">
              Waiting for Swiggy MCP tool calls...
            </p>
            <p className="text-[11.5px] text-slate-500 mt-1 max-w-sm">
              Click "Ping Swiggy MCP" or interact with the mobile app on the left
              to stream live JSON-RPC calls here.
            </p>
          </div>
        ) : (
          logs.map((log) => {
            const expanded = Boolean(expandedIds[log.id]);
            const logIsLive = log.mode === "LIVE_MCP";
            return (
              <div
                key={log.id}
                className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(log.id)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {expanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="font-mono text-[12px] font-bold text-cyan-300 truncate">
                      {log.toolName}
                    </span>
                    {log.layer === "CAMPUSOS_LAYER" ||
                    log.server === "campusos-layer" ? (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-violet-500/20 text-violet-300 border border-violet-500/35 shrink-0">
                        CAMPUSOS LAYER
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shrink-0">
                        SWIGGY MCP (mcp.swiggy.com/food)
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${
                        logIsLive
                          ? "bg-[#1BA672]/15 text-[#1BA672]"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {logIsLive ? "LIVE" : "SIMULATED"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 text-[11px] font-mono">
                    <span className="text-slate-400">{log.durationMs}ms</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        log.status === "success"
                          ? "bg-[#1BA672]"
                          : "bg-[#E43B4F]"
                      }`}
                    />
                  </div>
                </button>

                <div className="px-3.5 pb-2.5 text-[11.5px] text-slate-300 border-t border-slate-800/60 pt-2 flex items-center justify-between gap-2">
                  <span className="truncate">{log.responseSummary}</span>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                {expanded && (
                  <div className="px-3.5 pb-3 pt-1 space-y-2 border-t border-slate-800/60 bg-[#0B1120]">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                        Request Arguments ({log.server})
                      </div>
                      <pre className="text-[11px] font-mono text-emerald-300 bg-black/40 rounded-lg p-2.5 overflow-x-auto">
                        {JSON.stringify(log.requestArgs, null, 2)}
                      </pre>
                    </div>
                    {log.responsePayload !== undefined && (
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                          structuredContent / Response Payload
                        </div>
                        <pre className="text-[11px] font-mono text-slate-200 bg-black/40 rounded-lg p-2.5 overflow-x-auto max-h-60">
                          {JSON.stringify(log.responsePayload, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
