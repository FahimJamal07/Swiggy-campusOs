import crypto from "node:crypto";

const SWIGGY_BASE = "https://mcp.swiggy.com";
const DEFAULT_REDIRECT_URI =
  process.env.OAUTH_REDIRECT_URI || "http://localhost:4000/auth/callback";

interface OAuthMetadata {
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint?: string;
}

interface PendingAuth {
  codeVerifier: string;
  state: string;
  createdAt: number;
}

interface TokenSet {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  scope: string | null;
}

class SwiggyOAuthManager {
  private metadata: OAuthMetadata | null = null;
  private clientId: string | null = null;
  private pending = new Map<string, PendingAuth>();
  private tokens: TokenSet | null = null;

  get redirectUri(): string {
    return DEFAULT_REDIRECT_URI;
  }

  isAuthenticated(): boolean {
    return Boolean(this.tokens && this.tokens.accessToken);
  }

  hasClientRegistration(): boolean {
    return Boolean(this.clientId);
  }

  getTokenInfo() {
    return {
      authenticated: this.isAuthenticated(),
      hasClientRegistration: this.hasClientRegistration(),
      expiresAt: this.tokens?.expiresAt ?? null,
      scope: this.tokens?.scope ?? null,
    };
  }

  private async getMetadata(): Promise<OAuthMetadata> {
    if (this.metadata) return this.metadata;

    try {
      const res = await fetch(
        `${SWIGGY_BASE}/.well-known/oauth-authorization-server`
      );
      if (res.ok) {
        const data = (await res.json()) as Partial<OAuthMetadata>;
        if (data.authorization_endpoint && data.token_endpoint) {
          this.metadata = {
            authorization_endpoint: data.authorization_endpoint,
            token_endpoint: data.token_endpoint,
            registration_endpoint:
              data.registration_endpoint || `${SWIGGY_BASE}/auth/register`,
          };
          return this.metadata;
        }
      }
    } catch {
      // Fallback to documented Swiggy OAuth endpoints
    }

    this.metadata = {
      authorization_endpoint: `${SWIGGY_BASE}/auth/authorize`,
      token_endpoint: `${SWIGGY_BASE}/auth/token`,
      registration_endpoint: `${SWIGGY_BASE}/auth/register`,
    };
    return this.metadata;
  }

  private async ensureClientRegistered(): Promise<string> {
    if (this.clientId) return this.clientId;

    const meta = await this.getMetadata();
    const regUrl =
      meta.registration_endpoint || `${SWIGGY_BASE}/auth/register`;

    const res = await fetch(regUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "Swiggy CampusOS Studio",
        redirect_uris: [this.redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        scope: "mcp:tools mcp:resources mcp:prompts",
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(
        `Dynamic Client Registration failed (${res.status}): ${errText}`
      );
    }

    const data = (await res.json()) as { client_id?: string };
    if (!data.client_id) {
      throw new Error("DCR response missing client_id");
    }

    this.clientId = data.client_id;
    return this.clientId;
  }

  async createAuthorizationUrl(): Promise<string> {
    const meta = await this.getMetadata();
    const clientId = await this.ensureClientRegistered();

    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto
      .createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
    const state = crypto.randomBytes(16).toString("base64url");

    this.pending.set(state, {
      codeVerifier,
      state,
      createdAt: Date.now(),
    });

    // Prune stale pending auths (>10 min)
    for (const [k, v] of this.pending.entries()) {
      if (Date.now() - v.createdAt > 10 * 60 * 1000) {
        this.pending.delete(k);
      }
    }

    const url = new URL(meta.authorization_endpoint);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", this.redirectUri);
    url.searchParams.set("code_challenge", codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("state", state);
    url.searchParams.set("scope", "mcp:tools mcp:resources mcp:prompts");

    return url.toString();
  }

  async handleCallback(code: string, state: string): Promise<void> {
    const entry = this.pending.get(state);
    if (!entry) {
      throw new Error("Invalid or expired OAuth state parameter");
    }
    this.pending.delete(state);

    const meta = await this.getMetadata();
    const res = await fetch(meta.token_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        code_verifier: entry.codeVerifier,
        redirect_uri: this.redirectUri,
        ...(this.clientId ? { client_id: this.clientId } : {}),
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => res.statusText);
      throw new Error(`Token exchange failed (${res.status}): ${errBody}`);
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };

    const expiresInMs = (data.expires_in ?? 432000) * 1000;
    this.tokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresAt: Date.now() + expiresInMs,
      scope: data.scope ?? "mcp:tools",
    };
  }

  async getValidAccessToken(): Promise<string | null> {
    if (!this.tokens) return null;

    // Proactively refresh if <= 60s remaining
    if (
      this.tokens.expiresAt - Date.now() <= 60_000 &&
      this.tokens.refreshToken
    ) {
      try {
        await this.refreshAccessToken();
      } catch {
        this.tokens = null;
        return null;
      }
    }

    return this.tokens?.accessToken ?? null;
  }

  async refreshAccessToken(): Promise<string> {
    if (!this.tokens?.refreshToken) {
      throw new Error("No refresh token available");
    }

    const meta = await this.getMetadata();
    const res = await fetch(meta.token_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: this.tokens.refreshToken,
      }),
    });

    if (!res.ok) {
      this.tokens = null;
      throw new Error(`Token refresh failed (${res.status})`);
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };

    const expiresInMs = (data.expires_in ?? 2592000) * 1000;
    this.tokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? this.tokens.refreshToken,
      expiresAt: Date.now() + expiresInMs,
      scope: data.scope ?? this.tokens.scope,
    };

    return this.tokens.accessToken;
  }

  async logout(): Promise<void> {
    const token = this.tokens?.accessToken;
    this.tokens = null;
    if (token) {
      try {
        await fetch(`${SWIGGY_BASE}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  }
}

export const swiggyOAuth = new SwiggyOAuthManager();
