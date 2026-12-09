// Where a file of DAS · Core lives in a clone of the engine.
//
// Up to 0.301.0 the engine's scripts were flat inside each layer (`core/content.mjs`, `adapter/facts.mjs`); since 0.302.0
// each layer is split into domain folders (`core/content/content.mjs`, `adapter/engine/facts.mjs`). Inside one layer a file
// name is still unique, so a path written the old way names one file of either layout: its layer and its file name.
import { existsSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";

const SCRIPTS = ["module", "scripts"];
const found = new Map();

function search(dir, name) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...search(join(dir, e.name), name));
    else if (e.name === name) out.push(join(dir, e.name));
  }
  return out;
}

/**
 * The absolute path of the engine file `rel` (relative to `module/scripts`, in either layout) in the clone `coreDir`.
 * A file that exists as written is returned as written. Otherwise the file of that name in the same layer is returned
 * when there is exactly one; with none, or several, the path as written is returned, so the caller's own check that the
 * file exists fails and names it.
 */
export function enginePath(coreDir, rel) {
  const direct = join(coreDir, ...SCRIPTS, rel);
  if (existsSync(direct)) return direct;
  const memo = `${coreDir}|${rel}`;
  if (found.has(memo)) return found.get(memo);
  const layer = join(coreDir, ...SCRIPTS, rel.split("/")[0]);
  const hits = rel.includes("/") && existsSync(layer) ? search(layer, basename(rel)) : [];
  const path = hits.length === 1 ? hits[0] : direct;
  if (hits.length === 1) found.set(memo, path);
  return path;
}

/** True when the clone holds the engine file `rel` (see enginePath). */
export const engineHas = (coreDir, rel) => existsSync(enginePath(coreDir, rel));
