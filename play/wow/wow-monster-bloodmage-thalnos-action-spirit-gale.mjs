import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-monster-bloodmage-thalnos-action-spirit-gale.json", { with: { type: "json" } })).default);
