import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { testDatabase } from "./helpers/database.mjs";

const model = "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";
const original = JSON.parse(
  await readFile(new URL("../examples/nere.project.json", import.meta.url), "utf8"),
);

test("PostgreSQL ownership, revisions, admission and recovery", async (t) => {
  const db = await testDatabase(t);
  const owners = [randomUUID(), randomUUID()];
  for (const id of owners) await db.query("insert into auth.users(id) values($1)", [id]);
  async function save(owner, id, version, document) {
    return (
      await db.query("select to_jsonb(save_project($1,$2,$3,$4::jsonb)) as project", [
        owner,
        id,
        version,
        JSON.stringify(document),
      ])
    ).rows[0].project;
  }
  async function prepare(owner) {
    const id = randomUUID();
    const doc = structuredClone(original);
    await save(owner, id, 0, doc);
    const character = randomUUID(),
      product = randomUUID(),
      frame = randomUUID();
    for (const [asset, kind] of [
      [character, "character"],
      [product, "product"],
      [frame, "start_frame"],
    ]) {
      await db.query(
        "insert into assets(id,project_id,kind,path,status,source,content_type,parent_ids) values($1,$2,$3,$4,'ready','test fixture','image/png',$5)",
        [
          asset,
          id,
          kind,
          `${owner}/${id}/${asset}.png`,
          kind === "start_frame" ? [character, product] : [],
        ],
      );
    }
    doc.bible.character.reference_asset_ids = [character];
    doc.bible.product.reference_asset_ids = [product];
    for (const shot of doc.shots) shot.start_frame_asset_id = frame;
    await save(owner, id, 1, doc);
    return { id, doc, frame, character, product, owner };
  }
  const a = await prepare(owners[0]),
    b = await prepare(owners[1]);
  async function reserve(
    project,
    { key = randomUUID(), fingerprint = "revision-2-shot-1", cost = 350000, position = 1 } = {},
  ) {
    return (
      await db.query("select reserve_generation($1,$2,2,$3,$4,$5,$6::jsonb,$7,$8) as result", [
        project.owner,
        project.id,
        position,
        key,
        fingerprint,
        JSON.stringify({ production: project.doc, duration: 5 }),
        model,
        cost,
      ])
    ).rows[0].result;
  }
  await t.test(
    "a second owner cannot read projects, revisions, jobs or private files",
    async () => {
      await db.query(
        "insert into storage.objects(bucket_id,name) select 'production',path from assets",
      );
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owners[0]]);
      await db.exec("set role authenticated");
      try {
        assert.deepEqual((await db.query("select id from projects")).rows, [{ id: a.id }]);
        assert.equal(
          (await db.query("select * from project_revisions where project_id=$1", [b.id])).rows
            .length,
          0,
        );
        assert.equal(
          (await db.query("select * from assets where project_id=$1", [b.id])).rows.length,
          0,
        );
        assert.equal((await db.query("select * from storage.objects")).rows.length, 3);
        await assert.rejects(db.query("update projects set title='tampered'"), /permission denied/);
        await assert.rejects(
          db.query("select save_project($1,$2,2,$3::jsonb)", [
            owners[0],
            a.id,
            JSON.stringify(a.doc),
          ]),
          /permission denied/,
        );
        await assert.rejects(db.query("select * from sprint_budget"), /permission denied/);
      } finally {
        await db.exec("reset role");
      }
      await assert.rejects(save(owners[0], b.id, 2, b.doc), /OVA_ACCESS/);
    },
  );
  await t.test("revisions preserve the original and detect stale saves", async () => {
    const rows = (
      await db.query(
        "select version,document from project_revisions where project_id=$1 order by version",
        [a.id],
      )
    ).rows;
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0].document.bible.character.reference_asset_ids, []);
    await assert.rejects(save(a.owner, a.id, 1, a.doc), /OVA_CONFLICT/);
    const foreign = structuredClone(a.doc);
    foreign.bible.character.reference_asset_ids = [b.character];
    await assert.rejects(save(a.owner, a.id, 2, foreign), /OVA_ASSET/);
  });
  let job;
  await t.test(
    "submission replay reserves once; a changed payload or second active request fails",
    async () => {
      const key = randomUUID();
      const first = await reserve(a, { key });
      const replay = await reserve(a, { key });
      job = first.job;
      assert.equal(first.created, true);
      assert.equal(replay.created, false);
      assert.equal(replay.job.id, job.id);
      await assert.rejects(reserve(a, { key, fingerprint: "different" }), /OVA_KEY/);
      await assert.rejects(reserve(a), /OVA_ACTIVE/);
      assert.equal(
        Number((await db.query("select sum(reserved_microusd) as total from jobs")).rows[0].total),
        350000,
      );
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [b.owner]);
      await db.exec("set role authenticated");
      try {
        assert.equal((await db.query("select * from jobs")).rows.length, 0);
      } finally {
        await db.exec("reset role");
      }
    },
  );
  await t.test(
    "an unconfirmed submission never releases its reservation or admits another call",
    async () => {
      await db.query("update jobs set updated_at=now()-interval '2 minutes' where id=$1", [job.id]);
      await db.query("select claim_job($1,$2)", [a.owner, job.id]);
      assert.equal(
        (await db.query("select state from jobs where id=$1", [job.id])).rows[0].state,
        "submission_unknown",
      );
      await assert.rejects(reserve(a), /OVA_ACTIVE/);
      assert.equal((await db.query("select budget_status() as b")).rows[0].b.committed, 350000);
    },
  );
  await t.test(
    "a copy lease is exclusive and completion atomically attaches a private asset",
    async () => {
      await db.query("update jobs set state='queued', request_id='test-provider-id' where id=$1", [
        job.id,
      ]);
      await assert.rejects(db.query("select claim_job($1,$2)", [b.owner, job.id]), /OVA_ACCESS/);
      const claimed = (await db.query("select claim_job($1,$2) as job", [a.owner, job.id])).rows[0]
        .job;
      assert.ok(claimed.lease_token);
      assert.equal(
        (await db.query("select claim_job($1,$2) as job", [a.owner, job.id])).rows[0].job,
        null,
      );
      await db.query("update jobs set state='saving' where id=$1", [job.id]);
      const finish = async (lease) =>
        (
          await db.query("select complete_generation($1,$2,$3,1000,720,1280,5,'testhash') as ok", [
            job.id,
            lease,
            `${a.owner}/${a.id}/${job.id}.mp4`,
          ])
        ).rows[0].ok;
      assert.equal(await finish(randomUUID()), false);
      assert.equal(await finish(claimed.lease_token), true);
      assert.equal(await finish(claimed.lease_token), false);
      const result = (
        await db.query("select state,output_asset_id,actual_microusd from jobs where id=$1", [
          job.id,
        ])
      ).rows[0];
      assert.deepEqual(result, {
        state: "succeeded",
        output_asset_id: job.id,
        actual_microusd: null,
      });
    },
  );
  await t.test("mismatched reference lineage blocks generation", async () => {
    await db.query("update assets set parent_ids='{}' where id=$1", [b.frame]);
    await assert.rejects(reserve(b), /OVA_ASSET/);
    await db.query("update assets set parent_ids=$1 where id=$2", [
      [b.character, b.product],
      b.frame,
    ]);
  });
  await t.test(
    "concurrent admissions across owners cannot spend the same remaining budget",
    async () => {
      await db.query("update sprint_budget set external_microusd=16000000");
      // PGlite serializes its connection; both callers still exercise the real transactional SQL admission.
      const results = await Promise.allSettled([
        reserve(a, { cost: 500000 }),
        reserve(b, { cost: 500000 }),
      ]);
      assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
      const rejected = results.find((r) => r.status === "rejected");
      assert.match(rejected.reason.message, /OVA_BUDGET/);
      const budget = (await db.query("select budget_status() as b")).rows[0].b;
      assert.equal(budget.committed, 16850000);
      assert.equal(budget.limit, 20000000);
    },
  );
});
