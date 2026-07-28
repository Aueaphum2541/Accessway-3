import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { relative, resolve } from "node:path";

const source = resolve("out");
const target = resolve("dist");
const clientTarget = resolve("dist", "client");
const workerTarget = resolve("dist", "server", "index.js");
const hostingSource = resolve(".openai", "hosting.json");
const hostingTarget = resolve("dist", ".openai", "hosting.json");

if (!existsSync(source)) {
  throw new Error(`Static export not found at ${source}`);
}

if (existsSync(target)) {
  rmSync(target, { recursive: true, force: true });
}

mkdirSync(clientTarget, { recursive: true });
cpSync(source, clientTarget, { recursive: true });
mkdirSync(resolve(target, "server"), { recursive: true });
mkdirSync(resolve(target, ".openai"), { recursive: true });
cpSync(hostingSource, hostingTarget);

const assetFiles = [];
const pendingDirectories = [source];
while (pendingDirectories.length) {
  const directory = pendingDirectories.pop();
  for (const entry of readdirSync(directory)) {
    const filePath = resolve(directory, entry);
    if (statSync(filePath).isDirectory()) {
      pendingDirectories.push(filePath);
    } else {
      assetFiles.push(filePath);
    }
  }
}

const embeddedAssets = Object.fromEntries(
  assetFiles.map((filePath) => [
    `/${relative(source, filePath).replaceAll("\\", "/")}`,
    readFileSync(filePath).toString("base64"),
  ]),
);

const workerCode = `
const ASSETS = ${JSON.stringify(embeddedAssets)};
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2"
};
const SECURITY_HEADERS = {
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN"
};

function extension(pathname) {
  const index = pathname.lastIndexOf(".");
  return index >= 0 ? pathname.slice(index).toLowerCase() : "";
}

function assetPath(pathname) {
  if (pathname === "/") return "/index.html";
  if (pathname.endsWith("/")) return pathname + "index.html";
  if (ASSETS[pathname]) return pathname;
  if (!extension(pathname) && ASSETS[pathname + ".html"]) return pathname + ".html";
  return pathname;
}

function decodeAsset(encoded) {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }

    const url = new URL(request.url);
    let pathname = assetPath(url.pathname);
    let encoded = ASSETS[pathname];
    let status = 200;

    if (!encoded) {
      pathname = "/index.html";
      encoded = ASSETS[pathname];
      status = 200;
    }

    const headers = new Headers(SECURITY_HEADERS);
    headers.set("Content-Type", CONTENT_TYPES[extension(pathname)] || "application/octet-stream");
    headers.set(
      "Cache-Control",
      pathname.startsWith("/_next/static/")
        ? "public, max-age=31536000, immutable"
        : "no-cache"
    );

    return new Response(request.method === "HEAD" ? null : decodeAsset(encoded), {
      status,
      headers
    });
  }
};
`;

writeFileSync(workerTarget, workerCode);
console.log(`Prepared static deployment at ${target}`);
