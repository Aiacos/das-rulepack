import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./rhw-monster-ramya-vasavadan-legendary-words-of-silence.json", { with: { type: "json" } })).default);
