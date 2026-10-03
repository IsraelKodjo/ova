import Image from "next/image";
import { motion } from "framer-motion";
import { usd } from "@/domain/records";
import { Field } from "./production-fields";
import { activeStates, stateLabels, type EditorProps } from "./production-types";
export function ShotSequence({
  draft,
  data,
  readOnly,
  edit,
  asset,
  upload,
  busy,
  dirty,
  generate,
}: EditorProps & { busy: string; dirty: boolean; generate: (position: number) => Promise<void> }) {
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>Three moments. One identity.</h2>
          <p className="muted small">Approve a start frame, then bring each shot to life.</p>
        </div>
        <span className="small muted">
          {data?.generation ? "Kling 2.5 Turbo Pro" : "Generation not enabled"}
        </span>
      </div>
      <div className="shot-grid">
        {draft.shots.map((shot, index) => {
          const image = asset(shot.start_frame_asset_id);
          const jobs = data?.jobs.filter((j) => j.position === shot.position) ?? [];
          const latest = jobs[0];
          const output = asset(jobs.find((j) => j.state === "succeeded")?.output_asset_id ?? null);
          const pending = jobs.some(
            (j) => activeStates.includes(j.state) || j.state === "submission_unknown",
          );
          return (
            <motion.article
              className="shot-card"
              key={shot.position}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.15, ease: [0.23, 1, 0.32, 1] }}
              whileHover={{
                y: -5,
                boxShadow: "0 20px 40px -15px rgba(0,0,0,0.5), 0 0 15px rgba(225,91,58,0.1)",
              }}
            >
              <div className="shot-visual">
                <div className="shot-top">
                  <span>
                    0{shot.position} / {shot.title.toUpperCase()}
                  </span>
                  <span>{shot.duration_seconds}s</span>
                </div>
                {output?.url ? (
                  <video
                    src={output.url}
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={`Latest saved video for shot ${shot.position}`}
                  />
                ) : image?.url ? (
                  <Image
                    src={image.url}
                    alt={`Approved start frame for ${shot.title}`}
                    fill
                    unoptimized
                    sizes="(max-width: 760px) 100vw, 25vw"
                  />
                ) : (
                  <div className={`frame-placeholder frame-${shot.position}`}>
                    <div className="frame-line" />
                    <div className="frame-number">0{shot.position}</div>
                    <div className="frame-caption">
                      <span>
                        {shot.position === 1
                          ? "INTRODUCE"
                          : shot.position === 2
                            ? "CONNECT"
                            : "LEAVE AN IMPRESSION"}
                      </span>
                      <p>{shot.intent}</p>
                      <small>START FRAME NEEDED</small>
                    </div>
                  </div>
                )}
              </div>
              <div className="shot-body">
                <h3>{shot.title}</h3>
                <p className="small muted shot-action">{shot.action}</p>
                {latest && (
                  <span className={`status status-${latest.state}`}>
                    {stateLabels[latest.state]} · rev {latest.revision}
                  </span>
                )}
                <details>
                  <summary>
                    Shot specification <span>+</span>
                  </summary>
                  <div className="stack">
                    <Field
                      label="Title"
                      value={shot.title}
                      readOnly={readOnly}
                      onChange={(v) =>
                        edit((d) => {
                          d.shots[index].title = v;
                        })
                      }
                    />
                    <label>
                      Duration
                      <select
                        disabled={readOnly}
                        value={shot.duration_seconds}
                        onChange={(e) =>
                          edit((d) => {
                            d.shots[index].duration_seconds = Number(e.target.value) as 5 | 10;
                            d.context.target_duration_seconds = d.shots.reduce<number>(
                              (n, s) => n + s.duration_seconds,
                              0,
                            ) as 20 | 25 | 30;
                          })
                        }
                      >
                        <option value="5">5 seconds</option>
                        <option value="10">10 seconds</option>
                      </select>
                    </label>
                    {(["intent", "action", "camera", "motion_prompt"] as const).map((key) => (
                      <Field
                        key={key}
                        label={
                          key === "motion_prompt"
                            ? "Motion prompt"
                            : key[0].toUpperCase() + key.slice(1)
                        }
                        value={shot[key]}
                        readOnly={readOnly}
                        multiline
                        onChange={(v) =>
                          edit((d) => {
                            d.shots[index][key] = v;
                          })
                        }
                      />
                    ))}
                    <Field
                      label="Shot constraints · one per line"
                      value={shot.additional_constraints.join("\n")}
                      readOnly={readOnly}
                      multiline
                      onChange={(v) =>
                        edit((d) => {
                          d.shots[index].additional_constraints = v.split("\n");
                        })
                      }
                    />
                  </div>
                </details>
                {image && (
                  <p className="small muted">
                    Start frame verified · {image.width} × {image.height}
                  </p>
                )}
                {upload("start_frame", shot.position)}
                <button
                  className="generate"
                  disabled={
                    readOnly ||
                    !!busy ||
                    dirty ||
                    pending ||
                    !image ||
                    !data?.generation ||
                    !draft.bible.character.reference_asset_ids.length ||
                    !draft.bible.product.reference_asset_ids.length
                  }
                  onClick={() => generate(shot.position)}
                >
                  {busy === `shot-${shot.position}`
                    ? "Submitting…"
                    : pending
                      ? "Request in progress"
                      : "Generate shot"}
                  <span>
                    {data?.generation
                      ? usd(shot.duration_seconds * data.generation.microusdPerSecond)
                      : "—"}
                  </span>
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>
      <p className="sequence-note">
        01 Introduction <span>→</span> 02 Interaction <span>→</span> 03 Hero shot
      </p>
      <div className="next-step">
        <strong>Consistency starts before motion.</strong>
        <span className="muted small">
          Upload the character and product references in the Bible, then approve a composed 9:16
          start frame for each shot.
        </span>
      </div>
    </>
  );
}
