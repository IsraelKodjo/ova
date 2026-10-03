import { Field, AssetPreview } from "./production-fields";
import type { EditorProps } from "./production-types";
export function ProductionBible({ draft, readOnly, edit, asset, upload }: EditorProps) {
  return (
    <div className="bible-panel">
      <h2>Brand & project context</h2>
      <div className="form-grid">
        <Field
          label="Production title"
          value={draft.title}
          readOnly={readOnly}
          onChange={(v) =>
            edit((d) => {
              d.title = v;
            })
          }
        />
        {(["brand", "objective", "audience", "message", "tone"] as const).map((key) => (
          <Field
            key={key}
            label={key[0].toUpperCase() + key.slice(1)}
            value={draft.context[key]}
            readOnly={readOnly}
            multiline
            onChange={(v) =>
              edit((d) => {
                d.context[key] = v;
              })
            }
          />
        ))}
      </div>
      <h2>Production Bible</h2>
      <div className="entity-grid">
        {(["character", "product"] as const).map((kind) => (
          <div className="entity-card stack" key={kind}>
            <div className="eyebrow">{kind.toUpperCase()}</div>
            <AssetPreview asset={asset(draft.bible[kind].reference_asset_ids[0] ?? null)} />
            <Field
              label="Name"
              value={draft.bible[kind].name}
              readOnly={readOnly}
              onChange={(v) =>
                edit((d) => {
                  d.bible[kind].name = v;
                })
              }
            />
            <Field
              label="Identity & continuity"
              value={draft.bible[kind].description}
              multiline
              readOnly={readOnly}
              onChange={(v) =>
                edit((d) => {
                  d.bible[kind].description = v;
                })
              }
            />
            {upload(kind)}
          </div>
        ))}
      </div>
      <div className="stack">
        <Field
          label="Setting"
          value={draft.bible.setting}
          multiline
          readOnly={readOnly}
          onChange={(v) =>
            edit((d) => {
              d.bible.setting = v;
            })
          }
        />
        <Field
          label="Lighting"
          value={draft.bible.visual_style.lighting}
          multiline
          readOnly={readOnly}
          onChange={(v) =>
            edit((d) => {
              d.bible.visual_style.lighting = v;
            })
          }
        />
        <Field
          label="Camera language"
          value={draft.bible.visual_style.camera_language}
          multiline
          readOnly={readOnly}
          onChange={(v) =>
            edit((d) => {
              d.bible.visual_style.camera_language = v;
            })
          }
        />
        <Field
          label="Continuity rules · one per line"
          value={draft.bible.constraints.join("\n")}
          multiline
          readOnly={readOnly}
          onChange={(v) =>
            edit((d) => {
              d.bible.constraints = v.split("\n");
            })
          }
        />
      </div>
    </div>
  );
}
