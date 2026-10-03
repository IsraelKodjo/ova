"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { productionSchema, type Production } from "@/domain/production";
import { api, message } from "@/lib/browser";
import { activeStates, type Workspace } from "./production-types";
export function useProduction(props: { initial?: Workspace; preview?: Production }) {
  const [data, setData] = useState(props.initial);
  const [draft, setDraft] = useState<Production>(() =>
    productionSchema.parse(props.initial?.document ?? props.preview),
  );
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const requestKeys = useRef<Record<number, string>>({});
  const readOnly = !data;
  const projectId = data?.project.id;
  const dirty = !!data && JSON.stringify(draft) !== JSON.stringify(data.document);
  const activeIds =
    data?.jobs
      .filter((j) => activeStates.includes(j.state))
      .map((j) => j.id)
      .join(",") ?? "";
  const reload = useCallback(async () => {
    if (!projectId) return;
    const next = await api<Workspace>(`/api/projects/${projectId}`);
    setData(next);
    return next;
  }, [projectId]);

  useEffect(() => {
    if (!activeIds) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const sync = async () => {
      try {
        await Promise.all(activeIds.split(",").map((id) => api(`/api/jobs/${id}/sync`, "POST")));
        if (!stopped) await reload();
      } catch (error) {
        if (!stopped) setError(message(error));
      }
      if (!stopped) timer = setTimeout(sync, 10_000);
    };
    timer = setTimeout(sync, 5000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [activeIds, reload]);

  function edit(change: (value: Production) => void) {
    setDraft((previous) => {
      const next = structuredClone(previous);
      change(next);
      return next;
    });
    setNotice("");
  }
  async function perform(label: string, work: () => Promise<void>) {
    setBusy(label);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy("");
    }
  }
  async function save() {
    if (!data) return;
    await perform("save", async () => {
      const parsed = productionSchema.safeParse(draft);
      if (!parsed.success)
        throw new Error(
          parsed.error.issues
            .map((i) => `${i.path.join(".") || "Production"}: ${i.message}`)
            .join(" · "),
        );
      const next = await api<Workspace>(`/api/projects/${projectId}`, "PUT", {
        expectedVersion: data.project.version,
        document: parsed.data,
      });
      setData(next);
      setDraft(next.document);
      requestKeys.current = {};
      setNotice(`Revision ${next.project.version} saved.`);
    });
  }
  async function generate(position: number) {
    if (!data || dirty) return;
    await perform(`shot-${position}`, async () => {
      requestKeys.current[position] ??= crypto.randomUUID();
      const result = await api<{ state: string }>(
        `/api/projects/${projectId}/generations`,
        "POST",
        { version: data.project.version, position, key: requestKeys.current[position] },
      );
      delete requestKeys.current[position];
      await reload();
      setNotice(
        result.state === "submission_unknown"
          ? "Submission is unconfirmed. Your host must reconcile the request in fal before another attempt."
          : "Request recorded. You can leave and return to this production.",
      );
    });
  }

  return {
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
  };
}
