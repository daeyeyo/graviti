export type ArtistSlug = "tripleS" | "ARTMS" | "idntt" | (string & {});

export interface CosmoAuthConfig {
  bearerToken: string;
  apiBaseUrl: string;
}

export interface CosmoProfile {
  id: string;
  nickname: string;
  email?: string;
  address?: string;
  profileImageUrl?: string;
  comoBalance?: number;
  artistSlug?: ArtistSlug;
}

export type LiveRoomStatus = "live" | "ended" | "scheduled";

export interface LiveRoom {
  id: string;
  title: string;
  artist: ArtistSlug;
  memberName: string;
  thumbnailUrl?: string;
  hlsUrl: string;
  chatWsUrl?: string;
  viewerCount: number;
  status: LiveRoomStatus;
  startedAt: string;
}

export interface LiveStreamSource {
  id: string;
  url: string;
  title: string;
  artist?: ArtistSlug;
  roomId?: string;
  chatWsUrl?: string;
  useProxy: boolean;
  customHeaders?: Record<string, string>;
  isDemo?: boolean;
}

export interface LiveQualityLevel {
  index: number;
  height: number;
  width: number;
  bitrate: number;
  label: string;
}

export interface LiveChatMessage {
  id: string;
  author: string;
  handle?: string;
  avatarColor?: string;
  content: string;
  timestamp: string;
  isArtist: boolean;
  isPinned?: boolean;
  isSystem?: boolean;
}

export interface StreamPreset {
  id: string;
  name: string;
  url: string;
  artist?: ArtistSlug;
  roomId?: string;
  chatWsUrl?: string;
  useProxy: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface StreamHistoryEntry {
  id: string;
  title: string;
  url: string;
  artist?: ArtistSlug;
  roomId?: string;
  useProxy: boolean;
  lastPlayedAt: string;
}

export interface RecordedClip {
  id: string;
  filename: string;
  blobUrl: string;
  savedPath?: string;
  durationSec: number;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
  streamTitle: string;
}

export type TheaterLayoutMode = "portrait" | "theater";

export type VideoFitMode = "contain" | "cover";

export interface TheaterSettings {
  layoutMode: TheaterLayoutMode;
  useProxy: boolean;
  lowLatencyMode: boolean;
  showStats: boolean;
  chatOpen: boolean;
  sidebarCollapsed: boolean;
  volume: number;
  muted: boolean;
  videoFit: VideoFitMode;
}

/* -------------------------------------------------------------------------- */
/* Phase 2: Objekts Binder Types                                              */
/* -------------------------------------------------------------------------- */

export type ObjektClass =
  | "First"
  | "Special"
  | "Double"
  | "Premier"
  | "Welcome"
  | (string & {});

export type ObjektSeason =
  | "Atom01"
  | "Binary01"
  | "Cream01"
  | "Divine01"
  | "Ever01"
  | (string & {});

export type ObjektSortOrder = "newest" | "oldest" | "serial_asc";

export type ObjektLookupMode = "account" | "lookup";

export interface Objekt {
  tokenId: string;
  collectionId: string;
  artist: ArtistSlug;
  member: string;
  memberNo?: string;
  season: ObjektSeason;
  class: ObjektClass;
  collectionNo: string;
  serialNo: number;
  frontImageUrl: string;
  backImageUrl?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  transferable: boolean;
  mintedAt: string;
}

export interface ObjektFilter {
  artist?: ArtistSlug;
  member?: string;
  season?: ObjektSeason;
  class?: ObjektClass;
  transferableOnly?: boolean;
  sort?: ObjektSortOrder;
  search?: string;
  cursor?: string;
}

/* -------------------------------------------------------------------------- */
/* Phase 3: Gravity Voting, Grid & Activity Feed Types                        */
/* -------------------------------------------------------------------------- */

export type GravityType = "Event" | "Grand";

export interface GravityCandidate {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  accentColor?: string;
  voteCount: number;
  sharePercent?: number;
}

export interface GravityPoll {
  id: string;
  title: string;
  description?: string;
  artist: ArtistSlug;
  type: GravityType;
  status: "upcoming" | "live" | "ended";
  startsAt: string;
  endsAt: string;
  totalComoUsed: number;
  votesRevealed?: boolean;
  winnerCandidateId?: string;
  candidates: GravityCandidate[];
}

export interface GravityVoteReceipt {
  txHash: string;
  pollId: string;
  candidateId: string;
  comoSpent: number;
  votedAt: string;
}

export interface GridSlot {
  slotIndex: number;
  collectionNo: string;
  owned: boolean;
  tokenId?: string;
}

export interface GridEdition {
  id: string;
  artist: ArtistSlug;
  member: string;
  season: ObjektSeason;
  completedCount: number;
  totalSlots: number;
  rewardClaimed: boolean;
  slots: GridSlot[];
}

export interface ActivityEvent {
  id: string;
  kind: "mint" | "transfer" | "grid" | "gravity" | "live";
  title: string;
  description: string;
  artist?: ArtistSlug;
  timestamp: string;
  metadata?: Record<string, string | number | boolean>;
}
