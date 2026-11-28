import type {
  ActivityEvent,
  ArtistSlug,
  CosmoAuthConfig,
  CosmoProfile,
  GravityCandidate,
  GravityPoll,
  GravityType,
  GravityVoteReceipt,
  GridEdition,
  LiveChatMessage,
  LiveRoom,
  LiveRoomStatus,
  Objekt,
  ObjektFilter,
  StreamPreset,
} from "@/types/cosmo";

export const DEFAULT_COSMO_API_BASE_URL = "https://api.cosmo.fans";

export const DEMO_STREAMS: StreamPreset[] = [
  {
    id: "demo-mux-bunny",
    name: "Demo: Mux Adaptive HLS (1080p Multi-Bitrate)",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    artist: "tripleS",
    useProxy: true,
    isDemo: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "demo-apple-fmp4",
    name: "Demo: Apple fMP4 Multi-Track HLS",
    url: "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    artist: "ARTMS",
    useProxy: true,
    isDemo: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export class CosmoApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "COSMO_API_ERROR") {
    super(message);
    this.name = "CosmoApiError";
    this.status = status;
    this.code = code;
  }
}

export interface CosmoClientConfig extends Partial<CosmoAuthConfig> {
  useRelay?: boolean;
}

interface RawApiErrorPayload {
  message?: string;
  error?: string;
  code?: string;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(record: UnknownRecord, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }
  return undefined;
}

function readNumber(record: UnknownRecord, ...keys: string[]): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }
  return undefined;
}

function readBoolean(record: UnknownRecord, ...keys: string[]): boolean | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "boolean") {
      return value;
    }
  }
  return undefined;
}

function normalizeObjekt(raw: unknown): Objekt {
  const root = isRecord(raw) ? raw : {};
  const inner = (isRecord(root.objekt) && root.objekt) || root;

  const tokenId =
    readString(inner, "tokenId", "id") ??
    String(readNumber(inner, "tokenId", "id") ?? "0");
  const serialNo =
    readNumber(inner, "serialNo", "objektNo", "tokenNo") ?? 0;

  return {
    tokenId,
    collectionId:
      readString(inner, "collectionId", "slug") ?? `col-${tokenId}`,
    artist:
      readString(inner, "artist", "artists", "artistName") ?? "tripleS",
    member: readString(inner, "member", "memberName") ?? "Unknown",
    memberNo: readString(inner, "memberNo", "memberCode"),
    season: readString(inner, "season", "seasonName") ?? "Atom01",
    class: readString(inner, "class", "className") ?? "First",
    collectionNo: readString(inner, "collectionNo", "collection") ?? "101Z",
    serialNo,
    frontImageUrl:
      readString(inner, "frontImageUrl", "frontImage", "thumbnailImage") ?? "",
    backImageUrl: readString(inner, "backImageUrl", "backImage"),
    accentColor: readString(inner, "accentColor"),
    backgroundColor: readString(inner, "backgroundColor"),
    textColor: readString(inner, "textColor"),
    transferable:
      readBoolean(inner, "transferable", "isTransferable") ?? true,
    mintedAt:
      readString(inner, "mintedAt", "receivedAt", "createdAt") ??
      new Date().toISOString(),
  };
}

function normalizeProfile(raw: unknown): CosmoProfile {
  const root = isRecord(raw) ? raw : {};
  const inner =
    (isRecord(root.profile) && root.profile) ||
    (isRecord(root.user) && root.user) ||
    (isRecord(root.data) && root.data) ||
    root;

  return {
    id: readString(inner, "id", "userId") ?? "unknown",
    nickname: readString(inner, "nickname", "username", "name") ?? "COSMO User",
    email: readString(inner, "email"),
    address: readString(inner, "address", "walletAddress"),
    profileImageUrl: readString(inner, "profileImageUrl", "avatarUrl", "imageUrl"),
    comoBalance: readNumber(inner, "comoBalance", "como"),
    artistSlug: readString(inner, "artistSlug", "artist"),
  };
}

function normalizeLiveRoom(raw: unknown): LiveRoom {
  const root = isRecord(raw) ? raw : {};
  const inner =
    (isRecord(root.room) && root.room) ||
    (isRecord(root.data) && root.data) ||
    root;

  const rawStatus = readString(inner, "status");
  const status: LiveRoomStatus =
    rawStatus === "ended" || rawStatus === "scheduled" ? rawStatus : "live";

  const memberName =
    readString(inner, "memberName", "member", "hostName") ?? "COSMO Artist";
  const artist = readString(inner, "artist", "artistName", "artistSlug") ?? "tripleS";

  return {
    id: readString(inner, "id", "roomId", "liveId") ?? "",
    title: readString(inner, "title", "name", "roomTitle") ?? `${memberName} Live`,
    artist,
    memberName,
    thumbnailUrl: readString(inner, "thumbnailUrl", "thumbnail", "imageUrl"),
    hlsUrl:
      readString(inner, "hlsUrl", "streamUrl", "playbackUrl", "m3u8Url", "url") ??
      "",
    chatWsUrl: readString(
      inner,
      "chatWsUrl",
      "wsUrl",
      "websocketUrl",
      "socketUrl",
      "chatUrl"
    ),
    viewerCount: readNumber(inner, "viewerCount", "viewers", "watchingCount") ?? 0,
    status,
    startedAt:
      readString(inner, "startedAt", "createdAt") ?? new Date().toISOString(),
  };
}

function normalizeGravityCandidate(raw: unknown): GravityCandidate {
  const inner = isRecord(raw) ? raw : {};
  return {
    id: readString(inner, "id", "candidateId") ?? "",
    title: readString(inner, "title", "name", "label") ?? "Candidate",
    description: readString(inner, "description", "subtitle"),
    imageUrl: readString(inner, "imageUrl", "image", "thumbnailUrl"),
    accentColor: readString(inner, "accentColor"),
    voteCount: readNumber(inner, "voteCount", "votes", "comoUsed", "vote") ?? 0,
    sharePercent: readNumber(inner, "sharePercent", "percentage", "share"),
  };
}

function normalizeGravityPoll(raw: unknown): GravityPoll {
  const root = isRecord(raw) ? raw : {};
  const inner =
    (isRecord(root.poll) && root.poll) ||
    (isRecord(root.gravity) && root.gravity) ||
    (isRecord(root.data) && root.data) ||
    root;

  const rawType = readString(inner, "type", "gravityType");
  const type: GravityType =
    rawType?.toLowerCase() === "grand" ? "Grand" : "Event";

  const rawStatus = readString(inner, "status");
  const status: GravityPoll["status"] =
    rawStatus === "ended" || rawStatus === "upcoming" ? rawStatus : "live";

  const rawCandidates = Array.isArray(inner.candidates)
    ? inner.candidates
    : Array.isArray(inner.choices)
      ? inner.choices
      : [];

  const candidates = rawCandidates.map(normalizeGravityCandidate);
  const summedVotes = candidates.reduce((acc, c) => acc + c.voteCount, 0);
  const totalComoUsed =
    readNumber(inner, "totalComoUsed", "totalVotes", "totalComo") ??
    summedVotes;

  const withShares = candidates.map((c) => ({
    ...c,
    sharePercent:
      c.sharePercent ??
      (totalComoUsed > 0
        ? Number(((c.voteCount / totalComoUsed) * 100).toFixed(1))
        : 0),
  }));

  return {
    id: readString(inner, "id", "pollId", "gravityId") ?? "",
    title: readString(inner, "title", "name") ?? "Gravity Poll",
    description: readString(inner, "description", "summary"),
    artist: readString(inner, "artist", "artistName", "artistSlug") ?? "tripleS",
    type,
    status,
    startsAt: readString(inner, "startsAt", "startDate") ?? new Date().toISOString(),
    endsAt: readString(inner, "endsAt", "endDate") ?? new Date().toISOString(),
    totalComoUsed,
    votesRevealed: readBoolean(inner, "votesRevealed", "isRevealed") ?? true,
    winnerCandidateId: readString(inner, "winnerCandidateId", "winnerId"),
    candidates: withShares,
  };
}

function normalizeComoBalance(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!isRecord(item)) continue;
      const artist = readString(item, "artist", "artistSlug", "name");
      const amount = readNumber(item, "amount", "balance", "como");
      if (artist && amount !== undefined) {
        result[artist] = amount;
      }
    }
    return result;
  }

  if (isRecord(raw)) {
    const nested =
      (isRecord(raw.balanceByArtist) && raw.balanceByArtist) ||
      (isRecord(raw.balances) && raw.balances) ||
      (Array.isArray(raw.balances) ? raw.balances : null) ||
      (Array.isArray(raw.data) ? raw.data : null);

    if (Array.isArray(nested)) {
      return normalizeComoBalance(nested);
    }

    const source = isRecord(nested) ? nested : raw;
    for (const [key, val] of Object.entries(source)) {
      if (typeof val === "number" && Number.isFinite(val)) {
        result[key] = val;
      }
    }
  }

  return result;
}

export class CosmoClient {
  private readonly baseUrl: string;
  private readonly bearerToken: string;
  private readonly useRelay: boolean;

  constructor(config: CosmoClientConfig = {}) {
    const rawBase = config.apiBaseUrl?.trim() || DEFAULT_COSMO_API_BASE_URL;
    this.baseUrl = rawBase.replace(/\/+$/, "");
    this.bearerToken = config.bearerToken?.trim() ?? "";
    this.useRelay = config.useRelay ?? typeof window !== "undefined";
  }

  public hasToken(): boolean {
    return this.bearerToken.length > 0;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  private buildTargetUrl(path: string): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    if (this.useRelay) {
      return `/api/cosmo${normalizedPath}`;
    }
    return `${this.baseUrl}${normalizedPath}`;
  }

  private async request<T>(
    path: string,
    init: RequestInit & { requireAuth?: boolean } = {}
  ): Promise<T> {
    const { requireAuth = true, headers, ...rest } = init;

    if (requireAuth && !this.bearerToken) {
      throw new CosmoApiError(
        "COSMO Bearer Token is required. Connect your token in the header settings.",
        401,
        "MISSING_TOKEN"
      );
    }

    const requestHeaders = new Headers(headers);
    if (!requestHeaders.has("Accept")) {
      requestHeaders.set("Accept", "application/json");
    }

    const normalizedToken = this.bearerToken
      ? this.bearerToken.startsWith("Bearer ")
        ? this.bearerToken
        : `Bearer ${this.bearerToken}`
      : "";

    if (this.useRelay) {
      requestHeaders.set("x-cosmo-base-url", this.baseUrl);
      if (normalizedToken) {
        requestHeaders.set("x-cosmo-token", normalizedToken);
      }
    } else if (normalizedToken) {
      requestHeaders.set("Authorization", normalizedToken);
    }

    const targetUrl = this.buildTargetUrl(path);

    let response: Response;
    try {
      response = await fetch(targetUrl, {
        ...rest,
        headers: requestHeaders,
      });
    } catch (err) {
      throw new CosmoApiError(
        err instanceof Error
          ? `Network error contacting COSMO API: ${err.message}`
          : "Network error contacting COSMO API",
        0,
        "NETWORK_ERROR"
      );
    }

    if (!response.ok) {
      let message = `COSMO API request failed (${response.status})`;
      let code = "HTTP_ERROR";
      try {
        const body = (await response.json()) as RawApiErrorPayload;
        if (body.message) message = body.message;
        else if (body.error) message = body.error;
        if (body.code) code = body.code;
      } catch {
        // Response body was not JSON; retain HTTP status message.
      }
      throw new CosmoApiError(message, response.status, code);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  /* ------------------------------------------------------------------------ */
  /* Auth Module                                                              */
  /* ------------------------------------------------------------------------ */

  public readonly auth = {
    getProfile: async (signal?: AbortSignal): Promise<CosmoProfile> => {
      const raw = await this.request<unknown>("/user/v1/me", { signal });
      return normalizeProfile(raw);
    },

    verifyToken: async (
      signal?: AbortSignal
    ): Promise<{ valid: boolean; profile?: CosmoProfile; error?: string }> => {
      if (!this.bearerToken) {
        return { valid: false, error: "No Bearer Token provided." };
      }
      try {
        const raw = await this.request<unknown>("/user/v1/me", { signal });
        return { valid: true, profile: normalizeProfile(raw) };
      } catch (err) {
        const message =
          err instanceof CosmoApiError
            ? err.message
            : "Unable to verify COSMO token.";
        return { valid: false, error: message };
      }
    },
  };

  /* ------------------------------------------------------------------------ */
  /* Phase 1: Live Theater Module                                             */
  /* ------------------------------------------------------------------------ */

  public readonly live = {
    listActiveRooms: async (
      artist?: ArtistSlug,
      signal?: AbortSignal
    ): Promise<LiveRoom[]> => {
      const qs = artist ? `?artist=${encodeURIComponent(artist)}` : "";
      const data = await this.request<unknown>(`/live/v1/rooms${qs}`, {
        signal,
      });

      if (Array.isArray(data)) {
        return data.map(normalizeLiveRoom);
      }
      if (isRecord(data)) {
        const list =
          (Array.isArray(data.rooms) && data.rooms) ||
          (Array.isArray(data.liveRooms) && data.liveRooms) ||
          (Array.isArray(data.items) && data.items) ||
          (Array.isArray(data.data) && data.data) ||
          [];
        return list.map(normalizeLiveRoom);
      }
      return [];
    },

    getRoom: async (roomId: string, signal?: AbortSignal): Promise<LiveRoom> => {
      const cleanId = roomId.trim();
      if (!cleanId) {
        throw new CosmoApiError("Room ID cannot be empty.", 400, "INVALID_ROOM");
      }
      const raw = await this.request<unknown>(
        `/live/v1/rooms/${encodeURIComponent(cleanId)}`,
        { signal }
      );
      const normalized = normalizeLiveRoom(raw);
      return {
        ...normalized,
        id: normalized.id || cleanId,
      };
    },

    getChatMessages: async (
      roomId: string,
      cursor?: string,
      signal?: AbortSignal
    ): Promise<{ messages: LiveChatMessage[]; nextCursor?: string }> => {
      const params = new URLSearchParams();
      if (cursor) params.set("cursor", cursor);
      const query = params.toString() ? `?${params.toString()}` : "";
      return this.request<{ messages: LiveChatMessage[]; nextCursor?: string }>(
        `/live/v1/rooms/${encodeURIComponent(roomId)}/messages${query}`,
        { signal }
      );
    },

    sendChatMessage: async (
      roomId: string,
      content: string,
      signal?: AbortSignal
    ): Promise<LiveChatMessage> => {
      return this.request<LiveChatMessage>(
        `/live/v1/rooms/${encodeURIComponent(roomId)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
          signal,
        }
      );
    },
  };

  /* ------------------------------------------------------------------------ */
  /* Phase 2: Objekts Binder Adapter                                          */
  /* ------------------------------------------------------------------------ */

  public readonly objekts = {
    listOwned: async (
      filter: ObjektFilter = {},
      signal?: AbortSignal
    ): Promise<{ objekts: Objekt[]; nextCursor?: string; address?: string }> => {
      const params = new URLSearchParams();
      if (filter.artist) params.set("artist", filter.artist);
      if (filter.member) params.set("member", filter.member);
      if (filter.season) params.set("season", filter.season);
      if (filter.class) params.set("class", filter.class);
      if (filter.transferableOnly) params.set("transferable", "true");
      if (filter.sort) params.set("sort", filter.sort);
      if (filter.cursor) params.set("cursor", filter.cursor);
      const qs = params.toString() ? `?${params.toString()}` : "";

      let addressPath = "";
      try {
        const profile = await this.auth.getProfile(signal);
        if (profile.address) {
          addressPath = `/${encodeURIComponent(profile.address)}`;
        }
      } catch {
        // Fallback to /objekt/v1/ownedBy without explicit address segment
      }

      const raw = await this.request<unknown>(
        `/objekt/v1/ownedBy${addressPath}${qs}`,
        { signal }
      );

      if (Array.isArray(raw)) {
        return { objekts: raw.map(normalizeObjekt) };
      }
      if (isRecord(raw)) {
        const list =
          (Array.isArray(raw.objekts) && raw.objekts) ||
          (Array.isArray(raw.items) && raw.items) ||
          (Array.isArray(raw.data) && raw.data) ||
          [];
        return {
          objekts: list.map(normalizeObjekt),
          nextCursor: readString(raw, "nextCursor", "nextStartAfter"),
          address: addressPath ? addressPath.slice(1) : undefined,
        };
      }
      return { objekts: [] };
    },

    lookupByAddressOrId: async (
      addressOrId: string,
      filter: ObjektFilter = {},
      signal?: AbortSignal
    ): Promise<{
      objekts: Objekt[];
      resolvedAddress: string;
      nickname?: string;
      nextCursor?: string;
    }> => {
      const clean = addressOrId.trim();
      if (!clean) {
        throw new CosmoApiError(
          "Enter a COSMO nickname or 0x wallet address.",
          400,
          "INVALID_LOOKUP"
        );
      }

      const isWalletAddress = /^0x[a-fA-F0-9]{40}$/.test(clean);
      let resolvedAddress = clean;
      let nickname: string | undefined;

      if (!isWalletAddress) {
        const userRaw = await this.request<unknown>(
          `/user/v1/by-nickname/${encodeURIComponent(clean)}`,
          { requireAuth: false, signal }
        );
        const profile = normalizeProfile(userRaw);
        if (!profile.address) {
          throw new CosmoApiError(
            `No wallet address found for COSMO ID "${clean}".`,
            404,
            "ADDRESS_NOT_FOUND"
          );
        }
        resolvedAddress = profile.address;
        nickname = profile.nickname || clean;
      }

      const params = new URLSearchParams();
      if (filter.artist) params.set("artist", filter.artist);
      if (filter.member) params.set("member", filter.member);
      if (filter.season) params.set("season", filter.season);
      if (filter.class) params.set("class", filter.class);
      if (filter.transferableOnly) params.set("transferable", "true");
      if (filter.sort) params.set("sort", filter.sort);
      if (filter.cursor) params.set("cursor", filter.cursor);
      const qs = params.toString() ? `?${params.toString()}` : "";

      const raw = await this.request<unknown>(
        `/objekt/v1/ownedBy/${encodeURIComponent(resolvedAddress)}${qs}`,
        { requireAuth: false, signal }
      );

      if (Array.isArray(raw)) {
        return {
          objekts: raw.map(normalizeObjekt),
          resolvedAddress,
          nickname,
        };
      }
      if (isRecord(raw)) {
        const list =
          (Array.isArray(raw.objekts) && raw.objekts) ||
          (Array.isArray(raw.items) && raw.items) ||
          (Array.isArray(raw.data) && raw.data) ||
          [];
        return {
          objekts: list.map(normalizeObjekt),
          resolvedAddress,
          nickname,
          nextCursor: readString(raw, "nextCursor", "nextStartAfter"),
        };
      }
      return { objekts: [], resolvedAddress, nickname };
    },

    getById: async (tokenId: string, signal?: AbortSignal): Promise<Objekt> => {
      const raw = await this.request<unknown>(
        `/objekt/v1/token/${encodeURIComponent(tokenId)}`,
        { signal }
      );
      return normalizeObjekt(raw);
    },
  };

  /* ------------------------------------------------------------------------ */
  /* Phase 3: Gravity Voting Adapter                                          */
  /* ------------------------------------------------------------------------ */

  public readonly gravity = {
    listPolls: async (
      artist?: ArtistSlug,
      signal?: AbortSignal
    ): Promise<GravityPoll[]> => {
      const qs = artist ? `?artist=${encodeURIComponent(artist)}` : "";
      const data = await this.request<unknown>(`/gravity/v1/polls${qs}`, {
        signal,
      });
      if (Array.isArray(data)) {
        return data.map(normalizeGravityPoll);
      }
      if (isRecord(data)) {
        const list =
          (Array.isArray(data.polls) && data.polls) ||
          (Array.isArray(data.items) && data.items) ||
          (Array.isArray(data.data) && data.data) ||
          [];
        return list.map(normalizeGravityPoll);
      }
      return [];
    },

    getPoll: async (pollId: string, signal?: AbortSignal): Promise<GravityPoll> => {
      const raw = await this.request<unknown>(
        `/gravity/v1/polls/${encodeURIComponent(pollId)}`,
        { signal }
      );
      return normalizeGravityPoll(raw);
    },

    getComoBalance: async (
      signal?: AbortSignal
    ): Promise<{ balanceByArtist: Record<string, number> }> => {
      const raw = await this.request<unknown>("/como/v1/balance", { signal });
      return { balanceByArtist: normalizeComoBalance(raw) };
    },

    castVote: async (
      pollId: string,
      candidateId: string,
      comoAmount: number,
      signal?: AbortSignal
    ): Promise<GravityVoteReceipt> => {
      const raw = await this.request<unknown>(
        `/gravity/v1/polls/${encodeURIComponent(pollId)}/vote`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId, amount: comoAmount }),
          signal,
        }
      );

      const rec = isRecord(raw) ? raw : {};
      return {
        txHash:
          readString(rec, "txHash", "transactionHash", "hash") ??
          `0x${Date.now().toString(16)}`,
        pollId: readString(rec, "pollId") ?? pollId,
        candidateId: readString(rec, "candidateId") ?? candidateId,
        comoSpent: readNumber(rec, "comoSpent", "amount") ?? comoAmount,
        votedAt: readString(rec, "votedAt", "createdAt") ?? new Date().toISOString(),
      };
    },
  };

  /* ------------------------------------------------------------------------ */
  /* Future Modules: Grid & Activity Feed Adapters                            */
  /* ------------------------------------------------------------------------ */

  public readonly grid = {
    listEditions: async (
      artist?: ArtistSlug,
      signal?: AbortSignal
    ): Promise<GridEdition[]> => {
      const qs = artist ? `?artist=${encodeURIComponent(artist)}` : "";
      return this.request<GridEdition[]>(`/grid/v1/editions${qs}`, { signal });
    },
  };

  public readonly activity = {
    listFeed: async (
      cursor?: string,
      signal?: AbortSignal
    ): Promise<{ events: ActivityEvent[]; nextCursor?: string }> => {
      const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
      return this.request<{ events: ActivityEvent[]; nextCursor?: string }>(
        `/activity/v1/feed${qs}`,
        { signal }
      );
    },
  };
}

export function createCosmoClient(
  config: CosmoClientConfig = {}
): CosmoClient {
  return new CosmoClient(config);
}
