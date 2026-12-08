import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-feature-monk-warrior-of-mystic-brews-17-intoxicated-frenzy.json", { with: { type: "json" } })).default);
