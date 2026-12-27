import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parseReadyzUrl, summarizeReadiness } from "./lib/health.mjs";

const PORT = Number(process.env.PORT || 10000);
const SERVICE = "erimar-ubuntu-observer";
const COMMIT = process.env.RENDER_GIT_COMMIT || process.env.SOURCE_VERSION || "unknown";
const HTML_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), "public", "index.html");

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

function json(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept",
  });
  res.end(JSON.stringify(data));
}

function readinessTarget() {
  try {
    return { url: parseReadyzUrl(process.env.ERIMAR_UBUNTU_READYZ_URL), valid: true };
  } catch {
    return { url: null, valid: false };
  }
}

async function inspectUbuntu() {
  const target = readinessTarget();
  if (!target.valid) {
    return { state: "invalid_config", configured: false, ready: false, message: "La URL de readiness no cumple la política HTTPS pública." };
  }
  if (!target.url) {
    return { state: "not_configured", configured: false, ready: false, message: "Falta configurar ERIMAR_UBUNTU_READYZ_URL en Render." };
  }

  try {
    const response = await fetch(target.url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    const body = await response.json().catch(() => null);
    return {
      configured: true,
      ...summarizeReadiness({ statusCode: response.status, body }),
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return {
      state: "unreachable",
      configured: true,
      ready: false,
      message: "No fue posible consultar /readyz. Revisa DNS, TLS, firewall y servicio REA.",
      checkedAt: new Date().toISOString(),
    };
  }
}

const server = createServer(async (req, res) => {
  const method = req.method || "GET";
  const pathname = new URL(req.url || "/", "http://localhost").pathname;

  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Accept",
      "Cache-Control": "no-store",
    });
    return res.end();
  }

  if (method !== "GET") {
    return json(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
  }

  if (pathname === "/healthz") {
    const target = readinessTarget();
    return json(res, 200, {
      ok: true,
      service: SERVICE,
      role: "observer",
      commit: COMMIT,
      ubuntuProbeConfigured: Boolean(target.url),
      ubuntuProbeConfigValid: target.valid,
      writesPerformed: false,
      shellEnabled: false,
    });
  }

  if (pathname === "/api/status") {
    const ubuntu = await inspectUbuntu();
    return json(res, 200, {
      ok: true,
      service: SERVICE,
      role: "read_only_observer",
      commit: COMMIT,
      render: { state: "healthy", checkedAt: new Date().toISOString() },
      ubuntu,
      clients: {
        erimarPortableTerminal: "not_checked",
        somaxPortable: "not_checked",
        reaMcp: "not_checked",
      },
      writesPerformed: false,
    });
  }

  if (pathname === "/" || pathname === "/index.html") {
    try {
      const html = await readFile(HTML_PATH);
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https:; img-src 'self' data:",
      });
      return res.end(html);
    } catch {
      return json(res, 500, { ok: false, error: "HTML_NOT_AVAILABLE" });
    }
  }

  return json(res, 404, { ok: false, error: "NOT_FOUND" });
});

server.requestTimeout = 10_000;
server.headersTimeout = 12_000;
server.keepAliveTimeout = 5_000;
server.listen(PORT, "0.0.0.0", () => {
  process.stdout.write(JSON.stringify({ event: "observer_listening", service: SERVICE, port: PORT, commit: COMMIT }) + "\n");
});

const stop = () => server.close(() => process.exit(0));
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
