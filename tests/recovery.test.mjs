import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { testDatabase } from "./helpers/database.mjs";
import { recoverVideo } from "../src/server/recovery.ts";
import { falProvider } from "../src/server/providers/fal.ts";

test("recovery coordinates the real PostgreSQL lifecycle without another paid submission", async (t) => {
  const db = await testDatabase(t);
  const owner = randomUUID();
  await db.query("insert into auth.users(id) values($1)", [owner]);
  async function freshJob(state = "queued") {
    const id = randomUUID(),
      project = randomUUID(),
      request = randomUUID();
    await db.query(
      "insert into projects(id,owner_id,title,version) values($1,$2,'Recovery test',1)",
      [project, owner],
    );
    await db.query("insert into project_revisions(project_id,version,document) values($1,1,'{}')", [
      project,
    ]);
    await db.query(
      `insert into jobs(id,project_id,revision,position,idempotency_key,fingerprint,snapshot,model,state,request_id,reserved_microusd)
      values($1,$2,1,1,$3,'test','{"duration":5}','fal-ai/kling-video/v2.5-turbo/pro/image-to-video',$4,$5,350000)`,
      [id, project, randomUUID(), state, request],
    );
    const ticket = {
      requestId: request,
      statusUrl: `https://queue.fal.run/fal-ai/kling-video/requests/${request}/status`,
      resultUrl: `https://queue.fal.run/fal-ai/kling-video/requests/${request}`,
    };
    const row = async () => (await db.query("select * from jobs where id=$1", [id])).rows[0];
    const claim = async () =>
      (await db.query("select claim_job($1,$2) as job", [owner, id])).rows[0].job;
    const update =
      (lease) =>
      async ({ state, error, release }) =>
        (
          await db.query("select advance_generation($1,$2,$3,$4,$5) as ok", [
            id,
            lease,
            state ?? null,
            error ?? null,
            release,
          ])
        ).rows[0].ok;
    const finish = (lease) =>
      db
        .query("select complete_generation($1,$2,$3,1000,720,1280,5,'testhash') as ok", [
          id,
          lease,
          `${owner}/${project}/${id}/${lease}.mp4`,
        ])
        .then((r) => r.rows[0].ok);
    return { id, project, ticket, row, claim, update, finish };
  }
  function provider(resultStatus = 200, status = { status: "COMPLETED" }) {
    const calls = [];
    const api = falProvider("test-only", 70000, async (url, options) => {
      assert.equal(options.method, "GET", "Recovery must never submit a new generation");
      calls.push(url);
      return url.endsWith("/status")
        ? Response.json(status)
        : Response.json(
            resultStatus === 200
              ? { video: { url: "https://fal.media/result.mp4" } }
              : { detail: [{ type: "image_load_error" }] },
            { status: resultStatus },
          );
    });
    return { api, calls };
  }
  await t.test(
    "an interrupted copy resumes from saving after a new claim, keeping the request and budget",
    async () => {
      const j = await freshJob();
      const first = await j.claim();
      const p = provider();
      await assert.rejects(
        recoverVideo({
          state: first.state,
          ticket: j.ticket,
          provider: p.api,
          update: j.update(first.lease_token),
          persist: async () => {
            throw new Error("Storage unavailable");
          },
        }),
        /recovery is temporarily unavailable/,
      );
      let saved = await j.row();
      assert.equal(saved.state, "saving");
      assert.equal(saved.lease_token, null);
      assert.equal(saved.error_code, "recovery_pending");
      await db.query("update jobs set last_synced_at=now()-interval '10 seconds' where id=$1", [
        j.id,
      ]);
      const resumed = await j.claim();
      assert.notEqual(resumed.lease_token, first.lease_token);
      assert.deepEqual(
        await recoverVideo({
          state: resumed.state,
          ticket: j.ticket,
          provider: p.api,
          update: j.update(resumed.lease_token),
          persist: async () => j.finish(resumed.lease_token),
        }),
        { synced: true },
      );
      saved = await j.row();
      assert.equal(saved.state, "succeeded");
      assert.equal(saved.request_id, j.ticket.requestId);
      assert.equal(Number(saved.reserved_microusd), 350000);
      assert.equal(saved.actual_microusd, null);
      assert.equal(
        (await db.query("select count(*) as n from jobs where project_id=$1", [j.project])).rows[0]
          .n,
        1,
      );
      assert.equal(p.calls.filter((url) => url.endsWith("status")).length, 1);
      assert.equal(p.calls.length, 3);
      assert.equal(await j.claim(), null);
    },
  );
  await t.test(
    "a completed request returning 422 becomes failed and keeps its cost reservation",
    async () => {
      const j = await freshJob();
      const claimed = await j.claim();
      const p = provider(422);
      await recoverVideo({
        state: claimed.state,
        ticket: j.ticket,
        provider: p.api,
        update: j.update(claimed.lease_token),
        persist: async () => assert.fail("No media exists for a failed result"),
      });
      const saved = await j.row();
      assert.equal(saved.state, "failed");
      assert.equal(saved.error_code, "provider_failed_cost_unconfirmed");
      assert.equal(saved.actual_microusd, null);
      assert.equal(Number(saved.reserved_microusd), 350000);
      assert.equal(saved.lease_token, null);
    },
  );
  await t.test("an expired lease cannot update, fetch media or attach a result", async () => {
    const j = await freshJob("saving");
    const expired = await j.claim();
    const p = provider();
    await db.query("update jobs set leased_until=now()-interval '1 second' where id=$1", [j.id]);
    assert.deepEqual(
      await recoverVideo({
        state: "saving",
        ticket: j.ticket,
        provider: p.api,
        update: j.update(expired.lease_token),
        persist: async () => assert.fail("An expired worker must not copy media"),
      }),
      { synced: false },
    );
    assert.equal(p.calls.length, 0);
    assert.equal(await j.finish(expired.lease_token), false);
  });
  await t.test(
    "a transient result outage stays recoverable and does not become a failed generation",
    async () => {
      const j = await freshJob("saving");
      const claimed = await j.claim();
      const p = provider(503);
      await assert.rejects(
        recoverVideo({
          state: "saving",
          ticket: j.ticket,
          provider: p.api,
          update: j.update(claimed.lease_token),
          persist: async () => assert.fail("No result downloaded"),
        }),
        /recovery is temporarily unavailable/,
      );
      const saved = await j.row();
      assert.equal(saved.state, "saving");
      assert.equal(saved.error_code, "request_failed");
      assert.equal(saved.lease_token, null);
      assert.equal(saved.actual_microusd, null);
      assert.equal(p.calls.length, 1);
    },
  );
  await t.test("a replaced worker cannot mutate the winning attempt", async () => {
    const j = await freshJob("saving");
    const first = await j.claim();
    await db.query(
      "update jobs set leased_until=now()-interval '1 second',last_synced_at=now()-interval '10 seconds' where id=$1",
      [j.id],
    );
    const second = await j.claim();
    assert.notEqual(first.lease_token, second.lease_token);
    assert.equal(await j.update(first.lease_token)({ state: "failed", release: true }), false);
    assert.equal(await j.finish(first.lease_token), false);
    assert.equal(await j.finish(second.lease_token), true);
    assert.equal((await j.row()).state, "succeeded");
  });
  await t.test("a poll cannot move a running job backwards into the queue", async () => {
    const j = await freshJob("running");
    const claimed = await j.claim();
    const p = provider(200, { status: "IN_QUEUE" });
    await recoverVideo({
      state: "running",
      ticket: j.ticket,
      provider: p.api,
      update: j.update(claimed.lease_token),
      persist: async () => assert.fail("The result is not ready"),
    });
    assert.equal((await j.row()).state, "running");
  });
  await t.test(
    "old active jobs stay recoverable behind 30 newer failures and owner RLS remains enforced",
    async () => {
      const j = await freshJob("submission_unknown");
      await db.query(
        `insert into jobs(project_id,revision,position,idempotency_key,fingerprint,snapshot,model,state,reserved_microusd,actual_microusd,created_at)
      select $1,1,2,gen_random_uuid(),'test','{}','test','failed',350000,0,now()+n*interval '1 second' from generate_series(1,35) n`,
        [j.project],
      );
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
      await db.exec("set role authenticated");
      try {
        const jobs = (await db.query("select * from project_jobs($1)", [j.project])).rows;
        assert.equal(jobs.length, 31);
        assert.ok(jobs.some((job) => job.id === j.id));
        await assert.rejects(
          db.query("select advance_generation($1,$2,'failed',null,true)", [j.id, randomUUID()]),
          /permission denied/,
        );
      } finally {
        await db.exec("reset role");
      }
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [randomUUID()]);
      await db.exec("set role authenticated");
      try {
        assert.equal(
          (await db.query("select * from project_jobs($1)", [j.project])).rows.length,
          0,
        );
      } finally {
        await db.exec("reset role");
      }
    },
  );
});
