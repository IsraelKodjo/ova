"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, browserClient, message } from "@/lib/browser";
import template from "../../examples/nere.project.json";
export function NewProject() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function create() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ id: string }>("/api/projects", "POST", { document: template });
      router.push(`/projects/${result.id}`);
    } catch (error) {
      setError(message(error));
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="primary" onClick={create} disabled={busy}>
        {busy ? "Creating…" : "+ New production"}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
export function SignOut() {
  const router = useRouter();
  const [error, setError] = useState("");
  async function signOut() {
    const { error } = await browserClient().auth.signOut();
    if (error) {
      setError("Sign out failed. Try again.");
      return;
    }
    router.push("/login");
    router.refresh();
  }
  return (
    <>
      <button className="quiet" onClick={signOut}>
        Sign out
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
