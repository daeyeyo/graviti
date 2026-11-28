import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers":
    "Range, Authorization, x-cosmo-token, x-proxy-referer, x-proxy-origin",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Content-Type",
};

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "::1" ||
    host === "::" ||
    host === "0.0.0.0"
  ) {
    return true;
  }

  // IPv6 private / link-local / mapped IPv4
  if (host.includes(":")) {
    if (
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:")
    ) {
      return true;
    }
  }

  // IPv4 literal checks
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    const c = Number(ipv4Match[3]);
    const d = Number(ipv4Match[4]);
    if (
      [a, b, c, d].some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)
    ) {
      return true;
    }
    // 0.0.0.0/8, 127.0.0.0/8 (loopback), 10.0.0.0/8 (RFC1918)
    if (a === 0 || a === 127 || a === 10) return true;
    // 172.16.0.0/12 (RFC1918)
    if (a === 172 && b >= 16 && b <= 31) return true;
    // 192.168.0.0/16 (RFC1918)
    if (a === 192 && b === 168) return true;
    // 169.254.0.0/16 (link-local & cloud metadata)
    if (a === 169 && b === 254) return true;
    // 100.64.0.0/10 (CGNAT)
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  return false;
}

function validateTargetUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function toProxiedUrl(relativeOrAbsolute: string, baseUrl: string): string {
  try {
    const resolved = new URL(relativeOrAbsolute, baseUrl).toString();
    return `/api/proxy?url=${encodeURIComponent(resolved)}`;
  } catch {
    return relativeOrAbsolute;
  }
}

function rewriteHlsManifest(manifestText: string, baseUrl: string): string {
  const lines = manifestText.split(/\r?\n/);

  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      if (trimmed.startsWith("#")) {
        // Rewrite URI="..." attributes inside #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA, etc.
        return line.replace(/URI="([^"]+)"/gi, (_match, uriValue: string) => {
          return `URI="${toProxiedUrl(uriValue, baseUrl)}"`;
        });
      }

      return toProxiedUrl(trimmed, baseUrl);
    })
    .join("\n");
}

function isHlsManifest(
  contentType: string,
  resolvedUrl: string,
  sampleText?: string
): boolean {
  const ct = contentType.toLowerCase();
  if (
    ct.includes("application/vnd.apple.mpegurl") ||
    ct.includes("application/x-mpegurl") ||
    ct.includes("audio/mpegurl")
  ) {
    return true;
  }

  try {
    const pathname = new URL(resolvedUrl).pathname.toLowerCase();
    if (pathname.endsWith(".m3u8") || pathname.endsWith(".m3u")) {
      return true;
    }
  } catch {
    // ignore URL parse error
  }

  if (sampleText && sampleText.trimStart().startsWith("#EXTM3U")) {
    return true;
  }

  return false;
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const targetParam = request.nextUrl.searchParams.get("url");
  if (!targetParam) {
    return NextResponse.json(
      { error: "Missing required 'url' query parameter." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const targetUrl = validateTargetUrl(targetParam);
  if (!targetUrl) {
    return NextResponse.json(
      { error: "Invalid target URL. Only http:// and https:// URLs are supported." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (isPrivateOrBlockedHost(targetUrl.hostname)) {
    return NextResponse.json(
      { error: "Blocked target host: private and loopback addresses are not permitted." },
      { status: 403, headers: CORS_HEADERS }
    );
  }

  const upstreamHeaders = new Headers();
  upstreamHeaders.set(
    "User-Agent",
    "Graviti-COSMO-Client/0.1 (+https://github.com/graviti-client)"
  );

  const cosmoToken = request.headers.get("x-cosmo-token");
  if (cosmoToken) {
    upstreamHeaders.set(
      "Authorization",
      cosmoToken.startsWith("Bearer ") ? cosmoToken : `Bearer ${cosmoToken}`
    );
  }

  const proxyReferer = request.headers.get("x-proxy-referer");
  if (proxyReferer) {
    upstreamHeaders.set("Referer", proxyReferer);
  }

  const proxyOrigin = request.headers.get("x-proxy-origin");
  if (proxyOrigin) {
    upstreamHeaders.set("Origin", proxyOrigin);
  }

  const rangeHeader = request.headers.get("range");
  if (rangeHeader) {
    upstreamHeaders.set("Range", rangeHeader);
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl.toString(), {
      method: "GET",
      headers: upstreamHeaders,
      redirect: "follow",
      cache: "no-store",
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown fetch failure";
    return NextResponse.json(
      { error: `Failed to fetch upstream stream: ${detail}` },
      { status: 502, headers: CORS_HEADERS }
    );
  }

  const resolvedUrl = upstream.url || targetUrl.toString();
  const resolvedParsed = validateTargetUrl(resolvedUrl);
  if (!resolvedParsed || isPrivateOrBlockedHost(resolvedParsed.hostname)) {
    return NextResponse.json(
      { error: "Upstream redirect resolved to a blocked address." },
      { status: 403, headers: CORS_HEADERS }
    );
  }

  if (!upstream.ok && upstream.status !== 206) {
    return NextResponse.json(
      {
        error: `Upstream server responded with HTTP ${upstream.status}`,
        upstreamStatus: upstream.status,
      },
      { status: upstream.status, headers: CORS_HEADERS }
    );
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  const maybeManifest =
    isHlsManifest(contentType, resolvedUrl) ||
    contentType.toLowerCase().startsWith("text/");

  if (maybeManifest) {
    const text = await upstream.text();
    if (isHlsManifest(contentType, resolvedUrl, text)) {
      const rewritten = rewriteHlsManifest(text, resolvedUrl);
      return new NextResponse(rewritten, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": contentType || "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const responseHeaders = new Headers(CORS_HEADERS);
  responseHeaders.set(
    "Content-Type",
    contentType || "application/octet-stream"
  );
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) responseHeaders.set("Content-Length", contentLength);
  const contentRange = upstream.headers.get("content-range");
  if (contentRange) responseHeaders.set("Content-Range", contentRange);
  const acceptRanges = upstream.headers.get("accept-ranges");
  if (acceptRanges) responseHeaders.set("Accept-Ranges", acceptRanges);
  responseHeaders.set("Cache-Control", "no-store");

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
