import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./fraif-monster-karas-chembryl-bonus-withdraw.json", { with: { type: "json" } })).default);
