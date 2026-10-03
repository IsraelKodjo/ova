import { productionSchema } from "../../src/domain/production.ts";

export function productionErrors(project) {
  const result = productionSchema.safeParse(project);
  return result.success
    ? []
    : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}
