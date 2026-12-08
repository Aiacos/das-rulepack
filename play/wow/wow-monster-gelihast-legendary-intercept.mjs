import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-monster-gelihast-legendary-intercept.json", { with: { type: "json" } })).default);
