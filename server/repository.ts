import { readFileSync } from "node:fs";
import { clean } from "./clean.ts";
export const dataset = clean(
  JSON.parse(readFileSync("service-usage.json", "utf8")),
);
