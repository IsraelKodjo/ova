import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { falProvider, queueUrl } from "../src/server/providers/fal.ts";
import { allowedMediaUrl, downloadVideo, inspectImage, inspectVideo } from "../src/server/media.ts";
import { generationConfiguration } from "../src/server/config.ts";
const input = {
  prompt: "Slow push in. Keep the product unchanged.",
  imageUrl: "https://example.invalid/approved.png",
  duration: 5,
};
const requestId = randomUUID();
const ticket = {
  requestId,
  statusUrl: `https://queue.fal.run/fal-ai/kling-video/requests/${requestId}/status`,
  resultUrl: `https://queue.fal.run/fal-ai/kling-video/requests/${requestId}`,
};

test("provider submits the supported shape once and keeps returned queue URLs", async () => {
  const calls = [];
  const provider = falProvider("test-only", 70000, async (url, options) => {
    calls.push([url, options]);
    return Response.json({
      request_id: requestId,
      status_url: ticket.statusUrl,
      response_url: ticket.resultUrl,
    });
  });
  assert.equal(provider.quote(input), 350000);
  assert.deepEqual(await provider.submit(input), ticket);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1].method, "POST");
  assert.deepEqual(JSON.parse(calls[0][1].body), {
    prompt: input.prompt,
    image_url: input.imageUrl,
    duration: "5",
  });
});
test("an ambiguous paid submission is never automatically repeated", async () => {
  let calls = 0;
  const provider = falProvider("test-only", 70000, async () => {
    calls++;
    throw new Error("Timeout after send");
  });
  await assert.rejects(provider.submit(input), (error) => error.code === "submission_unknown");
  assert.equal(calls, 1);
});
test("completed-with-error is a failure; reading status and result never POSTs", async () => {
  const calls = [];
  const provider = falProvider("test-only", 70000, async (url, options) => {
    calls.push(options.method);
    return Response.json(
      url.endsWith("status")
        ? { status: "COMPLETED", error: "generation failed" }
        : { video: { url: "https://v3.fal.media/files/clip.mp4" } },
    );
  });
  assert.equal(await provider.getStatus(ticket), "failed");
  assert.match(await provider.getResult(ticket), /fal.media/);
  assert.deepEqual(calls, ["GET", "GET"]);
});
test("provider and media hosts cannot be supplied as arbitrary destinations", async () => {
  for (const url of [
    "http://fal.media/file",
    "https://fal.media.evil.test/file",
    "https://localhost/file",
    "https://user:secret@fal.media/file",
    "https://127.0.0.1/file",
    "https://storage.googleapis.com/another-bucket/file.mp4",
    "https://storage.googleapis.com/falserverless-evil/file.mp4",
    "https://storage.googleapis.com/falserverless/../another-bucket/file.mp4",
  ])
    assert.throws(() => allowedMediaUrl(url));
  assert.throws(() => queueUrl("https://evil.test/fal-ai/kling-video/requests/x"));
  assert.equal(
    allowedMediaUrl("https://storage.googleapis.com/falserverless/model_tests/kling/clip.mp4"),
    "https://storage.googleapis.com/falserverless/model_tests/kling/clip.mp4",
  );
  let calls = 0;
  await assert.rejects(
    downloadVideo("https://fal.media/file", async () => {
      calls++;
      return new Response(null, {
        status: 302,
        headers: { location: "https://127.0.0.1/private" },
      });
    }),
  );
  assert.equal(calls, 1);
});
test("a structured queue error is terminal even without an error message", async () => {
  const provider = falProvider("test-only", 70000, async () =>
    Response.json({ status: "COMPLETED", error_type: "request_timeout" }),
  );
  assert.equal(await provider.getStatus(ticket), "failed");
});
test("media admission inspects bytes and the required vertical geometry", async () => {
  const image = await sharp({
    create: { width: 720, height: 1280, channels: 3, background: "#555555" },
  })
    .png()
    .toBuffer();
  assert.deepEqual(await inspectImage(image, true), {
    width: 720,
    height: 1280,
    content_type: "image/png",
  });
  const square = await sharp({
    create: { width: 512, height: 512, channels: 3, background: "#555555" },
  })
    .png()
    .toBuffer();
  await assert.rejects(inspectImage(square, true), /9:16/);
  await assert.rejects(inspectImage(Buffer.from("fake image"), false));
  assert.throws(() => inspectVideo(Buffer.from("not an MP4"), 5), /MP4/);
  await assert.rejects(
    downloadVideo(
      "https://fal.media/file",
      async () => new Response("oversized", { headers: { "content-length": "60000000" } }),
    ),
    /limit/,
  );
});
test("unverified or expired prices cannot enable paid generation", () => {
  const before = {
    key: process.env.FAL_KEY,
    price: process.env.FAL_KLING_USD_PER_SECOND,
    date: process.env.FAL_PRICE_VERIFIED_ON,
  };
  try {
    process.env.FAL_KEY = "test-only";
    process.env.FAL_KLING_USD_PER_SECOND = "0.07";
    process.env.FAL_PRICE_VERIFIED_ON = "2026-10-02";
    assert.equal(
      generationConfiguration(new Date("2026-10-02T10:00:00Z")).microusdPerSecond,
      70000,
    );
    assert.equal(generationConfiguration(new Date("2026-10-10T10:00:00Z")), null);
    process.env.FAL_KLING_USD_PER_SECOND = "NaN";
    assert.equal(generationConfiguration(), null);
  } finally {
    for (const [name, value] of [
      ["FAL_KEY", before.key],
      ["FAL_KLING_USD_PER_SECOND", before.price],
      ["FAL_PRICE_VERIFIED_ON", before.date],
    ]) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
