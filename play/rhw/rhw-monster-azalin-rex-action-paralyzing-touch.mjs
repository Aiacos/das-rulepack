import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./rhw-monster-azalin-rex-action-paralyzing-touch.json", { with: { type: "json" } })).default);
