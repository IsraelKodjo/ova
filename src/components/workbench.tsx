"use client";
import { GenerationHistory } from "./generation-history";
import { ProductionBible } from "./production-bible";
import { ShotSequence } from "./shot-sequence";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { type Production } from "@/domain/production";
import { usd } from "@/domain/records";
import { api } from "@/lib/browser";
import { AssetUpload } from "./asset-upload";
import { SignOut } from "./session-actions";

import { activeStates, type Workspace } from "./production-types";
import { useProduction } from "./use-production";

export function Workbench(
  props: { initial: Workspace; preview?: never } | { preview: Production; initial?: never },
) {
  const [tab, setTab] = useState<"shots" | "bible" | "history">("shots");
  const {
    data,
    draft,
    busy,
    notice,
    error,
    readOnly,
    projectId,
    dirty,
    reload,
    edit,
    perform,
    save,
    generate,
    setNotice,
  } = useProduction(props);
  const asset = (id: string | null) => data?.assets.find((a) => a.id === id);
  const refs = [
    ...draft.bible.character.reference_asset_ids,
    ...draft.bible.product.reference_asset_ids,
  ];
  const upload = (kind: "character" | "product" | "start_frame", position?: number) =>
    projectId && (
      <AssetUpload
        projectId={projectId}
        kind={kind}
        parentIds={kind === "start_frame" ? refs : []}
        onUploaded={async (id) => {
          await reload();
          edit((d) => {
            if (kind === "start_frame" && position) d.shots[position - 1].start_frame_asset_id = id;
            else if (kind !== "start_frame") d.bible[kind].reference_asset_ids = [id];
          });
          setNotice("Image verified. Save this revision to use it for generation.");
        }}
      />
    );

  return (
    <main className="studio">
      <header className="topbar">
        <Link href="/" className="logo">
          ova<span>●</span>
        </Link>
        <span className="crumb">
          Studio <span>/</span> Production
        </span>
        <span className="pill">{readOnly ? "Sample preview" : "Private studio"}</span>
        {!readOnly && <SignOut />}
      </header>
      {readOnly && (
        <div className="preview-banner">
          Explore a sample production. These are creative plans; references and videos have not been
          generated. <Link href="/">Setup status ↗</Link>
        </div>
      )}
      <section className="production-heading">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="eyebrow">
            PRODUCTION / {data ? `REVISION ${data.project.version}` : "CONCEPT"}
          </div>
          <h1
            style={{
              background: "linear-gradient(to right, #fff, #a1a1aa)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {draft.title}
          </h1>
          <p className="muted">{draft.context.message}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="heading-meta"
        >
          <span>{draft.context.target_duration_seconds}s</span>
          <span>9:16</span>
          <span>3 shots</span>
          <button className="primary" disabled={readOnly || !!busy || !dirty} onClick={save}>
            {busy === "save"
              ? "Saving…"
              : dirty
                ? "Save revision"
                : readOnly
                  ? "Preview mode"
                  : "All changes saved"}
          </button>
        </motion.div>
      </section>
      <div className="workspace-grid">
        <aside className="sidebar">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="eyebrow">CREATIVE FOUNDATION</div>
            <h2>
              A world that stays
              <br />
              with your story.
            </h2>
            <p className="muted small">
              Your character, product and visual rules are shared across all three shots.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className="reference-summary">
              <span className="reference-icon">A</span>
              <div>
                <small>CHARACTER</small>
                <strong>{draft.bible.character.name}</strong>
                <span className="small muted">
                  {draft.bible.character.reference_asset_ids.length
                    ? "Reference selected"
                    : "Reference needed"}
                </span>
              </div>
            </div>
            <div className="reference-summary">
              <span className="reference-icon bottle-icon">◒</span>
              <div>
                <small>PRODUCT</small>
                <strong>{draft.bible.product.name}</strong>
                <span className="small muted">
                  {draft.bible.product.reference_asset_ids.length
                    ? "Reference selected"
                    : "Reference needed"}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="palette">
              {draft.bible.visual_style.palette.map((color, i) => (
                <span key={i} style={{ backgroundColor: color }} title={color} />
              ))}
            </div>
            <p className="small muted">{draft.bible.visual_style.lighting}</p>
            <button className="quiet" onClick={() => setTab("bible")}>
              Open Production Bible →
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="budget"
          >
            <div className="eyebrow">SPRINT BUDGET</div>
            {data ? (
              <>
                <div className="budget-total">
                  {usd(data.budget.committed)} <small>/ {usd(data.budget.limit)}</small>
                </div>
                <meter min={0} max={data.budget.limit} value={data.budget.committed} />
                <p className="small muted">
                  Committed estimates · {usd(data.budget.protected)} held for finishing.
                </p>
                <p className="small muted">
                  Confirmed spend: {usd(data.budget.confirmed)}. Unreconciled requests remain
                  reserved.
                </p>
                <p className="small muted">
                  {data.jobs.length}
                  {data.jobs.length === 30 ? "+" : ""} attempts in recent history
                </p>
              </>
            ) : (
              <p className="small muted">$20 sprint limit. No generations in this sample.</p>
            )}
          </motion.div>
        </aside>
        <section className="workspace">
          <nav className="tabs" aria-label="Production sections">
            {(["shots", "bible", "history"] as const).map((t) => (
              <button key={t} className={tab === t ? "selected" : ""} onClick={() => setTab(t)}>
                {
                  {
                    shots: "Shot sequence",
                    bible: "Context & Bible",
                    history: "Generation history",
                  }[t]
                }
              </button>
            ))}
            {data && (
              <button
                className="sync"
                disabled={!!busy}
                onClick={() =>
                  perform("sync", async () => {
                    await Promise.all(
                      data.jobs
                        .filter((j) => activeStates.includes(j.state))
                        .map((j) => api(`/api/jobs/${j.id}/sync`, "POST")),
                    );
                    await reload();
                    setNotice("Status refreshed. No new generation submitted.");
                  })
                }
              >
                {busy === "sync" ? "Syncing…" : "↻ Sync"}
              </button>
            )}
          </nav>
          {error && (
            <p className="error callout" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="notice callout" role="status">
              {notice}
            </p>
          )}
          {dirty && (
            <p className="callout small">
              Unsaved changes. Save a revision before generating. Refreshing the page discards these
              edits.
            </p>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {tab === "shots" && (
                <ShotSequence
                  draft={draft}
                  data={data}
                  readOnly={readOnly}
                  edit={edit}
                  asset={asset}
                  upload={upload}
                  busy={busy}
                  dirty={dirty}
                  generate={generate}
                />
              )}
              {tab === "bible" && (
                <ProductionBible
                  draft={draft}
                  data={data}
                  readOnly={readOnly}
                  edit={edit}
                  asset={asset}
                  upload={upload}
                />
              )}
              {tab === "history" && <GenerationHistory data={data} asset={asset} />}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
      <footer className="studio-footer">
        <span>OVA · Private founder preview</span>
        <span>Creative control, from the first frame.</span>
      </footer>
    </main>
  );
}
