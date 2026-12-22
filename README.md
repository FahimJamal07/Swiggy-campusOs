# Swiggy CampusOS (Food for Thought 2.0)

Full-stack TypeScript prototype for **Swiggy CampusOS**, featuring a split-screen **390×844 Swiggy Food Mobile UI** and a live **Swiggy MCP Tool-Call Inspector & Demo Director** connected to `https://mcp.swiggy.com/food` via OAuth 2.1 + PKCE and Streamable HTTP.

## Architecture
- **`server/`** (`http://localhost:4000`): Express + TypeScript + `@modelcontextprotocol/sdk` Streamable HTTP client with OAuth 2.1 + PKCE + Dynamic Client Registration, `LIVE_MCP` / `SIMULATED_FALLBACK` resilience, real-time SSE streams (`/api/mcp/stream`, `/api/campus/pods/stream`), and CampusOS enrichment layers:
  - **Pillar 1**: Campus Focus-Pods, My Fee Limit, Option-B Block-Max Payment, Locked Deadline Screen + Smart Switch, Multi-Tab SSE Sync
  - **Pillar 2**: Taste Memory (`get_food_orders`), Campus Shop Specialities, Dorm-Ready MCP Menu Parser, Most Bought Here, Verified Campus Reviews
  - **Pillar 3**: Campus Flash-Stash (9:30–11:30 PM surplus trays with FSSAI metadata)
  - **Pillar 4**: Verified Photo Drop + ₹250 Unattended Cap + Offline Queue
  - **Commuter Wave Intercept**: 8:30 AM Day-Scholar Bus GPS-gated kitchen release & Gate Photo Drop fallback
- **`client/`** (`http://localhost:5173`): React + Vite + Tailwind CSS + Lucide icons.

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

2. **Optional environment config**:
   Copy `server/.env.example` to `server/.env` if you want to customize `PORT` or campus coordinates.

3. **Run both server and client**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

4. **Typecheck & Build**:
   ```bash
   npm run typecheck
   npm run build
   ```
