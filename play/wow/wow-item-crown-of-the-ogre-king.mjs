import { scenario } from "../lib/steps.mjs";
export default scenario((await import("./wow-item-crown-of-the-ogre-king.json", { with: { type: "json" } })).default);
