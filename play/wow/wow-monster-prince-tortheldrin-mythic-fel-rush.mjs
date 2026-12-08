import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-monster-prince-tortheldrin-mythic-fel-rush.json", { with: { type: "json" } })).default);
