// A rule written before one of its entry's origins was matched (a dump added later, as Plutonium's or DDB Importer's class
// compendium) names neither that origin nor why it leaves it: the ids gate fails on it (Ruling R5). Nobody read the rule against
// the new item, so the only honest statement a tool can make is that one: the origin is listed as uncovered, with a fixed
// reason. The rule changes, so its gates, review and play are stale at once, as for any edit; covering the origin is a redraft.
import { unaccountedOrigins } from "./identifiers.mjs";

export const LATE_ORIGIN = "matched after the rule was written: the rule was not read against this origin";

/**
 * The record with every unaccounted matched origin listed in `rule.uncovered`, or null when there is nothing to list.
 * A legacy rule is never touched (its gap is a note of the gates), nor is a record without a rule.
 * @param {object} record
 * @param {{legacy?: boolean}} [options]
 */
export function uncoverLateOrigins(record, { legacy = false } = {}) {
  if (!record?.rule || legacy) return null;
  const late = unaccountedOrigins(record);
  if (!late.length) return null;
  const uncovered = [...(Array.isArray(record.rule.uncovered) ? record.rule.uncovered : []),
    ...late.map((origin) => ({ origin, because: LATE_ORIGIN }))];
  return { ...record, rule: { ...record.rule, uncovered } };
}
