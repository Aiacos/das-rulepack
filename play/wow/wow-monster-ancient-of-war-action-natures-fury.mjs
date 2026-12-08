import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-monster-ancient-of-war-action-natures-fury.json", { with: { type: "json" } })).default);
