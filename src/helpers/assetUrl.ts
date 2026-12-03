// ChameleonX: cache-busting URLs for files in public/ (reverse proxies such as
// nginx-proxy-manager may cache .js/.css for hours). The hash is computed once per file.

import { readFileSync } from "node:fs";

import { version } from "../../package.json";

const cache = new Map<string, string>();

function fileHash(file: string): string {
  const cached = cache.get(file);
  if (cached) return cached;
  let hash = version;
  try {
    hash = Bun.hash(readFileSync(`./public/${file}`)).toString(36);
  } catch {
    // not built yet (dev mode serves generated.css from memory): fall back to the version
  }
  cache.set(file, hash);
  return hash;
}

export const assetUrl = (webroot: string, file: string) => `${webroot}/${file}?v=${fileHash(file)}`;

/**
 * Folder for a client bundle whose URL changes with its content: `${dir}/script.js` is served by
 * the /v/:hash/:file route in src/pages/root.tsx. (A "?v=" query would break upstream's test that
 * finds the bundles pages load.)
 */
export const scriptDir = (webroot: string, file: string) => `${webroot}/v/${fileHash(file)}`;
