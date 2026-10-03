"use client";
import { useState } from "react";
import { api, browserClient, message } from "@/lib/browser";
export function AssetUpload({
  projectId,
  kind,
  parentIds,
  onUploaded,
}: {
  projectId: string;
  kind: "character" | "product" | "start_frame";
  parentIds: string[];
  onUploaded: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    try {
      if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024)
        throw new Error("Choose an image under 10 MB.");
      const endpoint = `/api/projects/${projectId}/assets`;
      const prepared = await api<{ id: string; path: string; token: string }>(endpoint, "POST", {
        kind,
        contentType: file.type,
        bytes: file.size,
        source: form.get("source"),
        parentIds,
        approved: true,
      });
      const stored = await browserClient()
        .storage.from("production")
        .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
      if (stored.error) throw new Error("Upload failed. Check your connection and try again.");
      await api(`${endpoint}/${prepared.id}`, "POST");
      await onUploaded(prepared.id);
      setOpen(false);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }
  if (!open)
    return (
      <button className="quiet upload-button" onClick={() => setOpen(true)}>
        + Upload {kind === "start_frame" ? "start frame" : "reference"}
      </button>
    );
  return (
    <form className="upload-form stack" onSubmit={upload}>
      <label>
        Image · JPEG / PNG / WebP
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          disabled={busy}
        />
      </label>
      <label>
        Source / generation record
        <input
          name="source"
          placeholder="Tool, prompt or source reference"
          minLength={3}
          maxLength={500}
          required
          disabled={busy}
        />
      </label>
      <label className="checkbox">
        <input type="checkbox" required disabled={busy} />
        <span>
          {kind === "start_frame"
            ? "I approve this 9:16 frame: it shows the selected character and product consistently."
            : "I have the rights to use this reference in this production."}
        </span>
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {busy ? "Verifying…" : "Upload & verify"}
        </button>
        <button type="button" className="quiet" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
