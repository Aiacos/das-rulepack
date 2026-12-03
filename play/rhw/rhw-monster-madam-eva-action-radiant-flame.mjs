import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./rhw-monster-madam-eva-action-radiant-flame.json", { with: { type: "json" } })).default);
