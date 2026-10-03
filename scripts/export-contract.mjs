import { writeFileSync } from "node:fs";
import { format } from "prettier";
import { productionJsonSchema } from "./lib/contract.mjs";
writeFileSync(
  "contracts/production.schema.json",
  await format(JSON.stringify(productionJsonSchema()), { parser: "json" }),
);
