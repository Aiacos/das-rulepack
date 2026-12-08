import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-monster-foreman-rhahkzor-action-whirlwind-maul.json", { with: { type: "json" } })).default);
