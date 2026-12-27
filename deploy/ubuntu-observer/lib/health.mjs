import { isIP } from "node:net";

export function parseReadyzUrl(raw) {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("ERIMAR_UBUNTU_READYZ_URL must be a valid URL.");
  }

  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/readyz" ||
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    isIP(host)
  ) {
    throw new Error("ERIMAR_UBUNTU_READYZ_URL must be a public HTTPS hostname ending exactly in /readyz.");
  }

  return url.toString();
}

export function summarizeReadiness({ statusCode, body }) {
  const payload = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const ready = statusCode >= 200 && statusCode < 300 && (
    payload.ok === true ||
    payload.ready === true ||
    payload.status === "ready"
  );

  return {
    state: ready ? "ready" : "unready",
    httpStatus: statusCode,
    service: typeof payload.service === "string" ? payload.service.slice(0, 80) : null,
    ready,
  };
}
