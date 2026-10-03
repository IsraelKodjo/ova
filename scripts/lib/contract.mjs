import { z } from "zod";
import { productionSchema } from "../../src/domain/production.ts";

export function productionJsonSchema() {
  return {
    ...z.toJSONSchema(productionSchema, { target: "draft-2020-12", io: "input" }),
    title: "OVA production content v1",
    description:
      "Generated from src/domain/production.ts. Runtime validation also enforces total duration and unique references. Empty references are drafts only.",
  };
}
