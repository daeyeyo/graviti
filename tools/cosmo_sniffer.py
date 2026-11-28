"""
Graviti COSMO Traffic Inspector (mitmproxy addon)

Usage:
    mitmdump -s tools/cosmo_sniffer.py
    mitmproxy -s tools/cosmo_sniffer.py

Captures active COSMO / Modhaus Authorization Bearer tokens, profile/wallet
endpoints, live room metadata, .m3u8 HLS stream URLs, and wss:// chat socket
URLs into tools/captured_session.json (gitignored) for 1-click import into
Graviti's AuthModal.
"""

from __future__ import annotations

import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from mitmproxy import ctx, http

OUTPUT_PATH = Path(__file__).resolve().parent / "captured_session.json"

TARGET_DOMAIN_KEYWORDS = ("cosmo.fans", "modhaus")
M3U8_REGEX = re.compile(r"https?://[^\s\"'<>]+\.m3u8(?:\?[^\s\"'<>]*)?", re.IGNORECASE)
WSS_REGEX = re.compile(r"wss?://[^\s\"'<>]+", re.IGNORECASE)

MAX_DISCOVERED_ENDPOINTS = 100
MAX_LIVE_ROOMS = 30


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def is_target_host(host: str) -> bool:
    lowered = host.lower().strip()
    return any(keyword in lowered for keyword in TARGET_DOMAIN_KEYWORDS)


def extract_strings_recursive(node: Any, out: list[str]) -> None:
    if isinstance(node, str):
        out.append(node)
    elif isinstance(node, dict):
        for value in node.values():
            extract_strings_recursive(value, out)
    elif isinstance(node, list):
        for item in node:
            extract_strings_recursive(item, out)


def extract_live_candidates(node: Any, results: list[dict[str, Any]]) -> None:
    if isinstance(node, dict):
        hls_url: str | None = None
        for key in ("hlsUrl", "streamUrl", "playbackUrl", "m3u8Url", "url"):
            val = node.get(key)
            if isinstance(val, str) and ".m3u8" in val.lower():
                hls_url = val
                break

        chat_ws_url: str | None = None
        for key in ("chatWsUrl", "wsUrl", "websocketUrl", "socketUrl", "chatUrl"):
            val = node.get(key)
            if isinstance(val, str) and val.lower().startswith(("ws://", "wss://")):
                chat_ws_url = val
                break

        room_id = node.get("roomId") or node.get("liveId") or node.get("id")
        if hls_url or chat_ws_url:
            results.append(
                {
                    "roomId": str(room_id) if room_id is not None else None,
                    "title": node.get("title") or node.get("name") or node.get("roomTitle"),
                    "artist": node.get("artist") or node.get("artistName") or node.get("artistSlug"),
                    "memberName": node.get("memberName") or node.get("member"),
                    "thumbnailUrl": node.get("thumbnailUrl") or node.get("thumbnail"),
                    "hlsUrl": hls_url,
                    "chatWsUrl": chat_ws_url,
                    "status": node.get("status"),
                }
            )

        for value in node.values():
            extract_live_candidates(value, results)
    elif isinstance(node, list):
        for item in node:
            extract_live_candidates(item, results)


class CosmoSniffer:
    """mitmproxy addon that extracts COSMO session tokens and live streams."""

    def __init__(self) -> None:
        self.session: dict[str, Any] = self._load_existing()

    def _load_existing(self) -> dict[str, Any]:
        default_state: dict[str, Any] = {
            "updatedAt": None,
            "apiBaseUrl": "https://api.cosmo.fans",
            "bearerToken": "",
            "profile": None,
            "latestStream": None,
            "liveRooms": [],
            "discoveredEndpoints": [],
        }
        if not OUTPUT_PATH.exists():
            return default_state
        try:
            loaded = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                default_state.update(loaded)
        except Exception:
            pass
        return default_state

    def _save(self) -> None:
        self.session["updatedAt"] = utc_now_iso()
        OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = OUTPUT_PATH.with_suffix(".json.tmp")
        tmp_path.write_text(
            json.dumps(self.session, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        os.replace(tmp_path, OUTPUT_PATH)

    def _record_endpoint(self, method: str, host: str, path: str, status: int) -> bool:
        endpoints: list[dict[str, Any]] = self.session.setdefault("discoveredEndpoints", [])
        clean_path = path.split("?")[0]
        entry = {"method": method, "host": host, "path": clean_path, "status": status}
        if entry in endpoints:
            return False
        endpoints.insert(0, entry)
        self.session["discoveredEndpoints"] = endpoints[:MAX_DISCOVERED_ENDPOINTS]
        return True

    def _upsert_live_room(self, room: dict[str, Any]) -> None:
        rooms: list[dict[str, Any]] = self.session.setdefault("liveRooms", [])
        key_url = room.get("hlsUrl")
        key_id = room.get("roomId")

        filtered = [
            existing
            for existing in rooms
            if not (
                (key_url and existing.get("hlsUrl") == key_url)
                or (key_id and existing.get("roomId") == key_id)
            )
        ]
        filtered.insert(0, room)
        self.session["liveRooms"] = filtered[:MAX_LIVE_ROOMS]

        if key_url:
            self.session["latestStream"] = {
                "url": key_url,
                "title": room.get("title")
                or (
                    f"{room['memberName']} Live"
                    if room.get("memberName")
                    else "Captured COSMO Live"
                ),
                "artist": room.get("artist"),
                "roomId": key_id,
                "chatWsUrl": room.get("chatWsUrl"),
                "capturedAt": utc_now_iso(),
            }

    def response(self, flow: http.HTTPFlow) -> None:
        host = flow.request.pretty_host
        if not is_target_host(host):
            return

        changed = False
        path = flow.request.path
        status = flow.response.status_code if flow.response else 0

        # 1. Extract Bearer token & API base URL
        auth_header = flow.request.headers.get("authorization", "")
        if auth_header.lower().startswith("bearer "):
            token = auth_header[7:].strip()
            if token and token != self.session.get("bearerToken"):
                self.session["bearerToken"] = token
                changed = True
                ctx.log.info(f"[cosmo_sniffer] Captured Bearer token ({len(token)} chars)")
            if "api." in host or "cosmo" in host:
                base_url = f"{flow.request.scheme}://{host}"
                if base_url != self.session.get("apiBaseUrl"):
                    self.session["apiBaseUrl"] = base_url
                    changed = True

        # 2. Record API endpoint summary
        if self._record_endpoint(flow.request.method, host, path, status):
            changed = True

        # 3. Inspect direct .m3u8 playlist URLs
        full_url = flow.request.pretty_url
        if ".m3u8" in full_url.lower():
            self._upsert_live_room(
                {
                    "roomId": None,
                    "title": path.split("/")[-1].split("?")[0] or "COSMO HLS Stream",
                    "artist": None,
                    "memberName": None,
                    "thumbnailUrl": None,
                    "hlsUrl": full_url,
                    "chatWsUrl": None,
                    "status": "live",
                }
            )
            changed = True
            ctx.log.info(f"[cosmo_sniffer] Captured direct .m3u8 URL: {full_url}")

        # 4. Inspect JSON response bodies for profile, wallet, .m3u8, and wss:// URLs
        if flow.response and flow.response.content:
            content_type = flow.response.headers.get("content-type", "").lower()
            if "json" in content_type or path.startswith(("/user", "/live", "/auth")):
                try:
                    raw_text = flow.response.get_text(strict=False)
                    payload = json.loads(raw_text)
                except Exception:
                    payload = None

                if payload is not None:
                    # Profile / wallet extraction
                    if any(seg in path.lower() for seg in ("/user/", "/me", "/profile", "/wallet")):
                        profile_obj = (
                            payload.get("profile")
                            or payload.get("user")
                            or payload.get("data")
                            or payload
                        )
                        if isinstance(profile_obj, dict) and any(
                            k in profile_obj for k in ("id", "nickname", "address", "walletAddress", "email")
                        ):
                            self.session["profile"] = {
                                "id": profile_obj.get("id"),
                                "nickname": profile_obj.get("nickname"),
                                "email": profile_obj.get("email"),
                                "address": profile_obj.get("address")
                                or profile_obj.get("walletAddress"),
                                "comoBalance": profile_obj.get("comoBalance"),
                                "endpoint": path.split("?")[0],
                            }
                            changed = True
                            ctx.log.info(
                                f"[cosmo_sniffer] Captured profile from {path.split('?')[0]}"
                            )

                    # Live rooms & structured stream fields
                    discovered_rooms: list[dict[str, Any]] = []
                    extract_live_candidates(payload, discovered_rooms)
                    for room in discovered_rooms:
                        self._upsert_live_room(room)
                        changed = True
                        ctx.log.info(
                            f"[cosmo_sniffer] Captured live metadata: hls={room.get('hlsUrl')} ws={room.get('chatWsUrl')}"
                        )

                    # Fallback regex scan across all JSON strings for .m3u8 or wss://
                    if not discovered_rooms:
                        strings: list[str] = []
                        extract_strings_recursive(payload, strings)
                        joined = "\n".join(strings)
                        m3u8_matches = M3U8_REGEX.findall(joined)
                        wss_matches = WSS_REGEX.findall(joined)
                        if m3u8_matches or wss_matches:
                            self._upsert_live_room(
                                {
                                    "roomId": None,
                                    "title": "Captured COSMO Stream",
                                    "artist": None,
                                    "memberName": None,
                                    "thumbnailUrl": None,
                                    "hlsUrl": m3u8_matches[0] if m3u8_matches else None,
                                    "chatWsUrl": wss_matches[0] if wss_matches else None,
                                    "status": "live",
                                }
                            )
                            changed = True
                            ctx.log.info(
                                f"[cosmo_sniffer] Regex-captured stream/socket from {path.split('?')[0]}"
                            )

        if changed:
            self._save()


addons = [CosmoSniffer()]
