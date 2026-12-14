import { writeFileSync } from "node:fs";
import { buildIcs } from "../src/lib/ics";
import { previewEvents } from "../src/lib/preview-data";

const site = "https://kkgkkei.github.io/aniclub";
writeFileSync("public/calendar.ics", buildIcs(previewEvents(), site));
console.log("wrote public/calendar.ics");
