import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./xmm-monster-roper-action-tentacle.json", { with: { type: "json" } })).default);
