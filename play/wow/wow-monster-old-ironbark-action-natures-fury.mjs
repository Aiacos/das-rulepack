import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-monster-old-ironbark-action-natures-fury.json", { with: { type: "json" } })).default);
