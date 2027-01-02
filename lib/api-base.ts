const REMOTE_API_BASE = "https://ai-edits1.vercel.app";

const PI_HOST = "jscaiedits7956.pinet.com";
const PREVIEW_HOST_PATTERN = /^demo-[a-z0-9]+\.vusercontent\.net$/;

// Pi's pinet.com entry serves the app from a v0 preview, which cannot run the
// real server code, so server calls made from there go straight to Vercel.
// Preview hostnames change with every version, hence the pattern.
export const fetchPhotoMap = (path: string) =>
  fetch(apiUrl(path)).then((response) => response.json() as Promise<Record<string, string>>);

export function apiUrl(path: string): string {
  if (typeof window === "undefined") return path;
  const host = window.location.hostname;
  return host === PI_HOST || PREVIEW_HOST_PATTERN.test(host) ? `${REMOTE_API_BASE}${path}` : path;
}
