import type { ReactNode } from "react";
import type { Production } from "@/domain/production";
import type { Asset } from "@/domain/records";
import type { projectDetail } from "@/server/projects";

export type Workspace = Awaited<ReturnType<typeof projectDetail>>;
export type EditorProps = {
  draft: Production;
  data?: Workspace;
  readOnly: boolean;
  edit: (change: (draft: Production) => void) => void;
  asset: (id: string | null) => Asset | undefined;
  upload: (kind: "character" | "product" | "start_frame", position?: number) => ReactNode;
};
export const activeStates = ["submitting", "queued", "running", "saving"];
export const stateLabels: Record<string, string> = {
  submitting: "Submitting",
  submission_unknown: "Needs reconciliation",
  queued: "In queue",
  running: "Generating",
  saving: "Saving video",
  succeeded: "Ready",
  failed: "Failed · cost unconfirmed",
};
