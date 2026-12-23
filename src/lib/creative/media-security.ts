const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
]);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/,
  /^169\.254\.\d+\.\d+$/,
  /^0\.0\.0\.0$/,
  /^::1$/,
];

export function isPrivateOrInternalHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(normalized));
}

export interface ParsedYouTubeUrl {
  valid: boolean;
  videoId?: string;
  embedUrl?: string;
  canonicalWatchUrl?: string;
  error?: string;
}

/**
 * Strictly parses and validates YouTube URLs against approved hostnames.
 * Rejects lookalike domains, unsafe schemes, and malformed IDs.
 */
export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "Empty URL" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Only HTTPS YouTube URLs are allowed" };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return { valid: false, error: "Unsupported YouTube hostname" };
  }

  let videoId: string | null = null;
  if (host === "youtu.be") {
    videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (parsed.pathname.startsWith("/shorts/")) {
    videoId = parsed.pathname.split("/shorts/")[1]?.split("/")[0] ?? null;
  } else if (parsed.pathname.startsWith("/embed/")) {
    videoId = parsed.pathname.split("/embed/")[1]?.split("/")[0] ?? null;
  } else if (parsed.pathname === "/watch") {
    videoId = parsed.searchParams.get("v");
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
    return { valid: false, error: "Invalid YouTube video ID" };
  }

  return {
    valid: true,
    videoId,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    canonicalWatchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

/**
 * Validates that a media URL uses HTTPS (or safe relative /path) and does not target internal hosts.
 */
export function validateSafeMediaUrl(rawUrl: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "URL is required" };
  }

  // Allow safe root-relative public asset paths (e.g. /media/thumb.webp), reject protocol-relative //
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { valid: true, normalized: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Malformed media URL" };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Only HTTPS media URLs are permitted" };
  }

  if (isPrivateOrInternalHost(parsed.hostname)) {
    return { valid: false, error: "Internal or private hostnames are not permitted" };
  }

  return { valid: true, normalized: parsed.toString() };
}

export function validateSlug(slug: string): boolean {
  return typeof slug === "string" && slug.length >= 2 && slug.length <= 120 && SLUG_REGEX.test(slug);
}

/**
 * Ensures query parameters are plain strings to prevent MongoDB operator injection.
 */
export function sanitizeStringInput(value: unknown, maxLength = 300): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}
