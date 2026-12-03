// ChameleonX: keeps the reason a conversion failed, so the results page can show it instead of
// only "Failed, check logs". Stored per output file ("<user>/<job>/<file>", the same path the
// results page links to) in an own table; rows older than 7 days are pruned on each insert.

import db from "../db/db";

db.exec(`
  CREATE TABLE IF NOT EXISTS cx_errors (
    output_path TEXT PRIMARY KEY,
    message TEXT NOT NULL,
    created TEXT NOT NULL
  )
`);

const MAX_LINES = 12;
const MAX_LENGTH = 4000;

/** Lines of tool banners that say nothing about the failure (ffmpeg prints them first). */
const NOISE = [/^ffmpeg version /, /^\s+built with /, /^\s+configuration: /, /^\s+lib\w+\s+\d+\./];

/**
 * The useful part of a converter error: the command that failed and the last lines of what the
 * tool printed (where the reason is). Converters reject with "error: Error: Command failed: <cmd>
 * \n<stderr>", some add "stderr: <stderr>" again.
 */
export function summarizeError(error: unknown): string {
  let text = error instanceof Error ? (error.stack ?? error.message) : String(error);
  const dup = text.indexOf("\nstderr: ");
  if (dup !== -1) text = text.slice(0, dup);
  text = text.replace(/^error: /, "").replace(/^Error: /, "");

  const lines = text
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== "" && !NOISE.some((re) => re.test(line)));
  const [first = "", ...rest] = lines;
  const tail = rest.slice(-MAX_LINES);
  const skipped = rest.length - tail.length;
  const summary = [first, ...(skipped > 0 ? ["…"] : []), ...tail].join("\n");
  return summary.length > MAX_LENGTH ? `…${summary.slice(-MAX_LENGTH)}` : summary;
}

const insert = db.query(
  "INSERT OR REPLACE INTO cx_errors (output_path, message, created) VALUES (?1, ?2, ?3)",
);
const prune = db.query("DELETE FROM cx_errors WHERE created < ?1");
const select = db.query("SELECT message FROM cx_errors WHERE output_path = ?1");

/** Remembers why `targetPath` (e.g. ./data/output/1/24/song.oma) could not be made. */
export function saveError(targetPath: string, error: unknown): void {
  try {
    // targetPath is <outputDir><user>/<job>/<file>
    const key = targetPath.split("/").slice(-3).join("/");
    const now = new Date();
    prune.run(new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString());
    insert.run(key, summarizeError(error), now.toISOString());
  } catch (e) {
    console.error("ChameleonX: could not store the conversion error", e);
  }
}

/** The stored reason for "<user>/<job>/<file>", if any. */
export function getError(outputPath: string): string | undefined {
  const row = select.get(outputPath) as { message: string } | null;
  return row?.message;
}
