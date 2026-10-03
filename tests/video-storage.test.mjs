import assert from "node:assert/strict";
import test from "node:test";
import { storeVideo } from "../src/server/video-storage.ts";

test("a lost upload reply is recovered without a second object or an overwrite", async () => {
  const objects = new Map();
  const bytes = Buffer.from("validated media test fixture");
  let interrupted = true;
  const storage = {
    async upload(path, data, options) {
      assert.equal(options.upsert, false);
      if (objects.has(path)) return { error: { statusCode: "409" } };
      objects.set(path, Buffer.from(data));
      if (interrupted) {
        interrupted = false;
        return { error: { statusCode: "503" } };
      }
      return { error: null };
    },
    async download(path) {
      return { data: new Blob([objects.get(path)]), error: null };
    },
  };
  await assert.rejects(storeVideo(storage, "owner/project/job", bytes), /temporarily unavailable/);
  const saved = await storeVideo(storage, "owner/project/job", bytes);
  assert.equal(objects.size, 1);
  assert.ok(saved.path.endsWith(`${saved.sha256}.mp4`));
  assert.deepEqual(objects.get(saved.path), bytes);
  assert.deepEqual(await storeVideo(storage, "owner/project/job", bytes), saved);
  assert.equal(objects.size, 1);
});

test("an existing object with different bytes is never overwritten or accepted", async () => {
  const bytes = Buffer.from("expected bytes");
  const storage = {
    async upload(_path, _bytes, options) {
      assert.equal(options.upsert, false);
      return { error: { statusCode: 409 } };
    },
    async download() {
      return { data: new Blob(["tampered bytes"]), error: null };
    },
  };
  await assert.rejects(storeVideo(storage, "owner/project/job", bytes), /could not be verified/);
});

test("a different result has a different private path and cannot overwrite the earlier result", async () => {
  const paths = [];
  const storage = {
    async upload(path, _data, options) {
      assert.equal(options.upsert, false);
      paths.push(path);
      return { error: null };
    },
    async download() {
      assert.fail("New objects do not need a recovery download");
    },
  };
  await storeVideo(storage, "owner/project/job", Buffer.from("first result"));
  await storeVideo(storage, "owner/project/job", Buffer.from("second result"));
  assert.notEqual(paths[0], paths[1]);
});
