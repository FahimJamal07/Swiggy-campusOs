import type { Response } from "express";
import crypto from "node:crypto";
import type { McpLogEvent } from "./types.js";

const MAX_LOGS = 120;
const logs: McpLogEvent[] = [];
const sseClients = new Set<Response>();

export function emitMcpLog(
  event: Omit<McpLogEvent, "id" | "timestamp" | "server" | "layer"> & {
    server?: "mcp.swiggy.com/food" | "campusos-layer";
    layer?: "SWIGGY_MCP" | "CAMPUSOS_LAYER";
  }
): McpLogEvent {
  const layer =
    event.layer ??
    (event.server === "campusos-layer" ? "CAMPUSOS_LAYER" : "SWIGGY_MCP");
  const server =
    event.server ??
    (layer === "CAMPUSOS_LAYER" ? "campusos-layer" : "mcp.swiggy.com/food");

  const fullEvent: McpLogEvent = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...event,
    server,
    layer,
  };

  logs.unshift(fullEvent);
  if (logs.length > MAX_LOGS) {
    logs.length = MAX_LOGS;
  }

  const payload = `data: ${JSON.stringify(fullEvent)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }

  return fullEvent;
}

export function getMcpLogs(): McpLogEvent[] {
  return [...logs];
}

export function clearMcpLogs(): void {
  logs.length = 0;
}

export function addSseClient(res: Response): void {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Send initial snapshot so UI populates immediately
  res.write(
    `event: snapshot\ndata: ${JSON.stringify({ logs: getMcpLogs() })}\n\n`
  );

  sseClients.add(res);
  res.on("close", () => {
    sseClients.delete(res);
  });
}
