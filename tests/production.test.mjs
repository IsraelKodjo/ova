import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { productionErrors } from "../scripts/lib/production.mjs";

const original = JSON.parse(
  readFileSync(new URL("../examples/nere.project.json", import.meta.url), "utf8"),
);

test("the editorial draft validates without inventing approved assets", () => {
  assert.deepEqual(productionErrors(original), []);
  assert.ok(original.shots.every((shot) => shot.start_frame_asset_id === null));
});

for (const [name, change] of [
  ["a missing shot", (p) => p.shots.pop()],
  [
    "duplicate positions",
    (p) => {
      p.shots[1].position = 1;
    },
  ],
  [
    "an unsupported duration",
    (p) => {
      p.shots[1].duration_seconds = 8;
    },
  ],
  [
    "a mismatched total duration",
    (p) => {
      p.context.target_duration_seconds = 25;
    },
  ],
  [
    "a remote URL instead of an owned asset identifier",
    (p) => {
      p.shots[0].start_frame_asset_id = "https://example.com/image.png";
    },
  ],
  [
    "provider-controlled fields inserted into editorial data",
    (p) => {
      p.shots[0].endpoint = "arbitrary-model";
    },
  ],
]) {
  test(`rejects ${name}`, () => {
    const project = structuredClone(original);
    change(project);
    assert.ok(productionErrors(project).length > 0);
  });
}
