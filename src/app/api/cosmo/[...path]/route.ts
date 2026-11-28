import { NextRequest, NextResponse } from "next/server";
import { isPrivateOrBlockedHost, validateHttpUrl } from "@/lib/urlSafety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_COSMO_API = "https://api.cosmo.fans";
const MOBILE_USER_AGENT = "COSMO/3.2.0 (iOS 18.0; Graviti-Client)";

const RELAY_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, x-cosmo-token, x-cosmo-base-url",
};

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function handleRelay(
  request: NextRequest,
  context: RouteContext,
  method: "GET" | "POST"
): Promise<NextResponse> {
  const { path: pathSegments } = await context.params;
  if (!pathSegments || pathSegments.length === 0) {
    return NextResponse.json(
      { error: "Missing COSMO API target path." },
      { status: 400, headers: RELAY_CORS_HEADERS }
    );
  }

  const rawBaseUrl =
    request.headers.get("x-cosmo-base-url")?.trim() || DEFAULT_COSMO_API;
  const parsedBase = validateHttpUrl(rawBaseUrl);
  if (!parsedBase) {
    return NextResponse.json(
      { error: "Invalid x-cosmo-base-url header. Must be http:// or https://." },
      { status: 400, headers: RELAY_CORS_HEADERS }
    );
  }

  if (isPrivateOrBlockedHost(parsedBase.hostname)) {
    return NextResponse.json(
      { error: "Blocked target host: private and loopback addresses are not permitted." },
      { status: 403, headers: RELAY_CORS_HEADERS }
    );
  }

  const normalizedBase = parsedBase.toString().replace(/\/+$/, "");
  const encodedPath = pathSegments.map((seg) => encodeURIComponent(seg)).join("/");
  const targetUrl = `${normalizedBase}/${encodedPath}${request.nextUrl.search}`;

  const upstreamHeaders = new Headers();
  upstreamHeaders.set("Accept", "application/json");
  upstreamHeaders.set("User-Agent", MOBILE_USER_AGENT);

  const tokenHeader =
    request.headers.get("x-cosmo-token")?.trim() ||
    request.headers.get("authorization")?.trim();
  if (tokenHeader) {
    upstreamHeaders.set(
      "Authorization",
      tokenHeader.startsWith("Bearer ") ? tokenHeader : `Bearer ${tokenHeader}`
    );
  }

  let body: string | undefined;
  if (method === "POST") {
    const contentType = request.headers.get("content-type");
    if (contentType) {
      upstreamHeaders.set("Content-Type", contentType);
    } else {
      upstreamHeaders.set("Content-Type", "application/json");
    }
    body = await request.text();
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body,
      redirect: "follow",
      cache: "no-store",
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown upstream error";
    return NextResponse.json(
      { error: `COSMO API relay network error: ${detail}` },
      { status: 502, headers: RELAY_CORS_HEADERS }
    );
  }

  const resolved = validateHttpUrl(upstream.url || targetUrl);
  if (!resolved || isPrivateOrBlockedHost(resolved.hostname)) {
    return NextResponse.json(
      { error: "Upstream redirect resolved to a blocked address." },
      { status: 403, headers: RELAY_CORS_HEADERS }
    );
  }

  const responseHeaders = new Headers(RELAY_CORS_HEADERS);
  const contentType = upstream.headers.get("content-type");
  if (contentType) {
    responseHeaders.set("Content-Type", contentType);
  }
  responseHeaders.set("Cache-Control", "no-store");

  if (upstream.status === 204) {
    return new NextResponse(null, { status: 204, headers: responseHeaders });
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, {
    status: 204,
    headers: RELAY_CORS_HEADERS,
  });
}

export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  return handleRelay(request, context, "GET");
}

export async function POST(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  return handleRelay(request, context, "POST");
}
