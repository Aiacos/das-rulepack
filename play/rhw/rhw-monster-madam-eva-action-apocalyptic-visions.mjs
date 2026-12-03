import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./rhw-monster-madam-eva-action-apocalyptic-visions.json", { with: { type: "json" } })).default);
