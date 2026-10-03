import { z } from "zod";

const text = z.string().trim().min(1).max(2000);
const constraints = z
  .array(z.string().trim().min(1).max(300))
  .min(1)
  .max(12)
  .refine((items) => new Set(items).size === items.length, "Duplicate constraints");
const entity = z.strictObject({
  name: z.string().trim().min(1).max(120),
  description: text,
  reference_asset_ids: z
    .array(z.uuid())
    .max(4)
    .refine((ids) => new Set(ids).size === ids.length, "Duplicate references"),
});
const shot = z.strictObject({
  position: z.number().int().min(1).max(3),
  title: z.string().trim().min(1).max(80),
  duration_seconds: z.union([z.literal(5), z.literal(10)]),
  intent: text,
  action: text,
  camera: text,
  motion_prompt: z.string().trim().min(1).max(1000),
  additional_constraints: constraints,
  start_frame_asset_id: z.uuid().nullable(),
});

export const productionSchema = z
  .strictObject({
    schema_version: z.literal(1),
    title: z.string().trim().min(1).max(120),
    context: z.strictObject({
      brand: z.string().trim().min(1).max(120),
      objective: text,
      audience: text,
      message: text,
      tone: text,
      target_duration_seconds: z.union([z.literal(20), z.literal(25), z.literal(30)]),
    }),
    bible: z.strictObject({
      character: entity,
      product: entity,
      setting: text,
      visual_style: z.strictObject({
        palette: z
          .array(z.string().regex(/^#[0-9a-fA-F]{6}$/))
          .min(1)
          .max(6),
        lighting: text,
        camera_language: text,
        aspect_ratio: z.literal("9:16"),
      }),
      constraints,
    }),
    shots: z.tuple([
      shot.extend({ position: z.literal(1) }),
      shot.extend({ position: z.literal(2) }),
      shot.extend({ position: z.literal(3) }),
    ]),
  })
  .refine(
    (p) =>
      p.shots.reduce((sum, s) => sum + s.duration_seconds, 0) === p.context.target_duration_seconds,
    "Shot durations must equal the target duration.",
  );

export type Production = z.infer<typeof productionSchema>;
export type Shot = Production["shots"][number];

export function compilePrompt(production: Production, position: number) {
  const plan = production.shots.find((s) => s.position === position);
  if (!plan) throw new Error("Unknown shot");
  return [
    plan.motion_prompt,
    `Action: ${plan.action}`,
    `Camera: ${plan.camera}`,
    `Character: ${production.bible.character.description}`,
    `Product: ${production.bible.product.description}`,
    `Setting: ${production.bible.setting}`,
    `Lighting: ${production.bible.visual_style.lighting}`,
    `Camera language: ${production.bible.visual_style.camera_language}`,
    ...production.bible.constraints,
    ...plan.additional_constraints,
  ].join("\n");
}
