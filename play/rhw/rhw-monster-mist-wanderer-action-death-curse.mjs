import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./rhw-monster-mist-wanderer-action-death-curse.json", { with: { type: "json" } })).default);
