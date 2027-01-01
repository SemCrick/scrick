// Build: strip types from the engine into app/engine.js (browser-ready).
import { stripTypeScriptTypes } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync(new URL("./src/engine.ts", import.meta.url), "utf8");
const out = "// GENERATED from src/engine.ts by build.mjs — do not edit.\n" +
  stripTypeScriptTypes(src);
writeFileSync(new URL("./app/engine.js", import.meta.url), out);
console.log("app/engine.js written", out.length, "bytes");
