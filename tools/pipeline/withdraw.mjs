// Ruling R53: a drafted rule that waits in review-queue.json because a blind reviewer could not confirm it (the assertion
// vocabulary has no word for what it does, or the reviewers disagree) may be WITHDRAWN by an engineer: the record goes back
// to an unruled `entry` record and leaves the review queue, so that the entry can be written again as an engineered rule,
// whose evidence is a recorded live play (Rulings R43, R52) instead of a review. Nothing is accepted by this: a withdrawn
// rule ships nothing until its engineered successor is played. The withdrawn rule is not kept in the registry.
import { withoutRule } from "./draft.mjs";
import { stateOf } from "./registry.mjs";

export const isEngineerHandle = (v) => typeof v === "string" && /^engineer-[a-z0-9][a-z0-9-]{0,39}$/.test(v);

/**
 * @param {object} record            The record to withdraw the rule of.
 * @param {object[]} reviewQueue     The entries of review-queue.json.
 * @param {{legacy?: boolean}} [o]   `legacy`: the record is a legacy one (never withdrawn).
 * @returns {{ record: object, queue: object[], rule: object } | { problem: string }}
 */
export function withdrawRule(record, reviewQueue, { legacy = false } = {}) {
  if (!record?.rule) return { problem: "the record has no rule" };
  if (legacy) return { problem: "a legacy rule is never withdrawn" };
  if (record.rule.engineered) return { problem: "an engineered rule is proven by play, not withdrawn" };
  const state = stateOf(record);
  if (state === "reviewed" || state === "played") return { problem: `the rule is ${state}: it stands` };
  if (!reviewQueue.some((q) => q?.key === record.key)) return { problem: "the record is not in review-queue.json" };
  return { record: withoutRule(record), queue: reviewQueue.filter((q) => q?.key !== record.key), rule: record.rule };
}
