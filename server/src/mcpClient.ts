import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { emitMcpLog } from "./eventBus.js";
import { swiggyOAuth } from "./oauth.js";
import type { McpMode } from "./types.js";

const SWIGGY_MCP_URL =
  process.env.SWIGGY_MCP_URL || "https://mcp.swiggy.com/food";
const UPSTREAM_TIMEOUT_MS = 12_000;

/**
 * Parses Swiggy MCP CallToolResult per official docs:
 * https://mcp.swiggy.com/builders/docs/build/read-tool-results.md
 * Prefers `structuredContent`, falling back to JSON envelope in `content`.
 */
export function readToolData(result: CallToolResult): unknown {
  const structured = result.structuredContent as Record<string, unknown> | undefined;
  const block = result.content?.find((b) => b.type === "text");
  const text = block && block.type === "text" ? block.text : undefined;

  let envelope: Record<string, unknown> | undefined;
  try {
    envelope = text ? (JSON.parse(text) as Record<string, unknown>) : undefined;
  } catch {
    // Prose summary — not machine-readable JSON
  }

  const failed = (p: Record<string, unknown> | undefined) =>
    p?.success === false && p?.error != null;

  if (result.isError || failed(structured) || failed(envelope)) {
    const errorObj = (structured?.error ?? envelope?.error) as
      | { message?: string }
      | string
      | undefined;
    const msg =
      typeof errorObj === "string"
        ? errorObj
        : errorObj?.message ?? text ?? "Swiggy MCP tool call failed";
    throw new Error(msg);
  }

  if (structured && Object.keys(structured).length > 0) {
    return structured;
  }

  if (envelope && typeof envelope === "object") {
    const { success: _s, message: _m, data, ...siblings } = envelope;
    if (data === undefined) return siblings;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return { ...siblings, ...(data as Record<string, unknown>) };
    }
    return data;
  }

  throw new Error("Tool result has no machine-readable payload");
}

class SwiggyMcpService {
  private mode: McpMode = "LIVE_MCP";
  private autoFallback = true;

  getMode(): McpMode {
    return this.mode;
  }

  setMode(mode: McpMode): void {
    this.mode = mode;
  }

  getAutoFallback(): boolean {
    return this.autoFallback;
  }

  setAutoFallback(enabled: boolean): void {
    this.autoFallback = enabled;
  }

  private async invokeLiveTool(
    toolName: string,
    args: Record<string, unknown>,
    allowGuest: boolean
  ): Promise<unknown> {
    let token = await swiggyOAuth.getValidAccessToken();
    if (!token && !allowGuest) {
      throw new Error(
        "Not signed into Swiggy OAuth. Click 'Connect Swiggy OAuth' or switch to SIMULATED_FALLBACK."
      );
    }

    const executeWithToken = async (bearer: string | null) => {
      const headers: Record<string, string> = {};
      if (bearer) {
        headers.Authorization = `Bearer ${bearer}`;
      }

      const transport = new StreamableHTTPClientTransport(
        new URL(SWIGGY_MCP_URL),
        {
          requestInit: {
            headers,
          },
        }
      );

      const client = new Client({
        name: "swiggy-campusos",
        version: "1.0.0",
      });

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

      try {
        await Promise.race([
          client.connect(transport),
          new Promise((_, reject) =>
            controller.signal.addEventListener("abort", () =>
              reject(new Error(`Swiggy MCP timeout after ${UPSTREAM_TIMEOUT_MS}ms`))
            )
          ),
        ]);

        const result = (await Promise.race([
          client.callTool({ name: toolName, arguments: args }),
          new Promise((_, reject) =>
            controller.signal.addEventListener("abort", () =>
              reject(new Error(`Swiggy MCP tool timeout after ${UPSTREAM_TIMEOUT_MS}ms`))
            )
          ),
        ])) as CallToolResult;

        return readToolData(result);
      } finally {
        clearTimeout(timer);
        await transport.close().catch(() => {});
      }
    };

    try {
      return await executeWithToken(token);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      if (
        token &&
        (errMsg.includes("401") || errMsg.includes("-32001"))
      ) {
        try {
          const refreshed = await swiggyOAuth.refreshAccessToken();
          return await executeWithToken(refreshed);
        } catch {
          throw err;
        }
      }
      throw err;
    }
  }

  /**
   * Executes a Swiggy Food MCP tool with:
   * 1. LIVE_MCP attempt when mode === "LIVE_MCP"
   * 2. Resilient fallback to `simulatedFn` if mode === "SIMULATED_FALLBACK" or autoFallback is enabled
   * 3. Emits a structured McpLogEvent to the live stream
   */
  async callFoodTool<T>(options: {
    toolName: string;
    args: Record<string, unknown>;
    allowGuest?: boolean;
    summarize: (data: T) => string;
    simulatedFn: () => T;
  }): Promise<{ data: T; mode: McpMode; durationMs: number; fallbackReason?: string }> {
    // Safety guard: NEVER allow place_food_order during demos
    if (options.toolName === "place_food_order") {
      throw new Error(
        "Safety guard: place_food_order is disabled in CampusOS Demo Studio."
      );
    }

    const start = Date.now();

    if (this.mode === "LIVE_MCP") {
      try {
        const liveData = (await this.invokeLiveTool(
          options.toolName,
          options.args,
          Boolean(options.allowGuest)
        )) as T;
        const durationMs = Date.now() - start;

        emitMcpLog({
          toolName: options.toolName,
          mode: "LIVE_MCP",
          durationMs,
          requestArgs: options.args,
          responseSummary: options.summarize(liveData),
          responsePayload: liveData,
          status: "success",
        });

        return { data: liveData, mode: "LIVE_MCP", durationMs };
      } catch (err: unknown) {
        const reason = err instanceof Error ? err.message : String(err);

        if (!this.autoFallback) {
          const durationMs = Date.now() - start;
          emitMcpLog({
            toolName: options.toolName,
            mode: "LIVE_MCP",
            durationMs,
            requestArgs: options.args,
            responseSummary: `Error: ${reason}`,
            status: "error",
            errorMessage: reason,
          });
          throw err;
        }

        // Fall back to simulated Coimbatore/SECE campus data
        const simStart = Date.now();
        const simData = options.simulatedFn();
        const durationMs = Date.now() - simStart;

        emitMcpLog({
          toolName: options.toolName,
          mode: "SIMULATED_FALLBACK",
          durationMs,
          requestArgs: options.args,
          responseSummary: `${options.summarize(simData)} (Fallback: ${reason})`,
          responsePayload: simData,
          status: "success",
        });

        return {
          data: simData,
          mode: "SIMULATED_FALLBACK",
          durationMs,
          fallbackReason: reason,
        };
      }
    }

    // Explicit SIMULATED_FALLBACK mode
    const simData = options.simulatedFn();
    const durationMs = Math.max(12, Date.now() - start + 28);

    emitMcpLog({
      toolName: options.toolName,
      mode: "SIMULATED_FALLBACK",
      durationMs,
      requestArgs: options.args,
      responseSummary: options.summarize(simData),
      responsePayload: simData,
      status: "success",
    });

    return { data: simData, mode: "SIMULATED_FALLBACK", durationMs };
  }
}

export const swiggyMcp = new SwiggyMcpService();
