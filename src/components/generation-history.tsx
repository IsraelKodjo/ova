import { usd } from "@/domain/records";
import { stateLabels, type Workspace } from "./production-types";
import type { Asset } from "@/domain/records";
export function GenerationHistory({
  data,
  asset,
}: {
  data?: Workspace;
  asset: (id: string | null) => Asset | undefined;
}) {
  return (
    <div className="history">
      <h2>Every attempt, preserved.</h2>
      <p className="muted small">
        Latest 30 requests. Rejected or failed takes may still incur a cost.
      </p>
      {data?.jobs.length ? (
        data.jobs.map((job) => (
          <article className="history-row" key={job.id}>
            <div>
              <strong>
                Shot 0{job.position} · revision {job.revision}
              </strong>
              <p className="small muted">
                {new Date(job.created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
              </p>
              <code className="small">{job.request_id ?? job.id}</code>
            </div>
            <div>
              <span className={`status status-${job.state}`}>{stateLabels[job.state]}</span>
              <p className="small muted">
                Reserved {usd(job.reserved_microusd)} ·{" "}
                {job.actual_microusd === null
                  ? "cost unconfirmed"
                  : `${usd(job.actual_microusd)} confirmed`}
              </p>
              {job.error_code && (
                <p className="small error">{job.error_code.replaceAll("_", " ")}</p>
              )}
              {asset(job.output_asset_id)?.url && (
                <a href={asset(job.output_asset_id)!.url} target="_blank" rel="noreferrer">
                  Open saved clip ↗
                </a>
              )}
            </div>
          </article>
        ))
      ) : (
        <div className="empty">
          <h3>No generations yet.</h3>
          <p>Generated clips and their saved revisions will appear here.</p>
        </div>
      )}
    </div>
  );
}
