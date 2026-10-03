import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabase } from "@/server/config";
import { sessionClient } from "@/server/supabase";
import { databaseError } from "@/server/http";
import { z } from "zod";
import { projectSchema } from "@/domain/records";
import { NewProject, SignOut } from "@/components/session-actions";
export const dynamic = "force-dynamic";
export default async function Home() {
  if (!hasSupabase())
    return (
      <main className="welcome">
        <Link href="/" className="logo">
          ova<span>●</span>
        </Link>
        <div className="eyebrow">PRIVATE PREVIEW · MILESTONE 01</div>
        <h1>
          One vision.
          <br />
          <em>Every frame.</em>
        </h1>
        <p className="lead">
          A shared creative foundation for your character, your product, and every shot that
          follows.
        </p>
        <div className="setup-note">
          <strong>Your workspace is ready to connect.</strong>
          <p>
            Connect Supabase to save productions and invite your first testers. Preview the NÉRÉ
            production while setup is in progress.
          </p>
        </div>
        <Link href="/preview" className="button primary">
          Explore the sample production <span>↗</span>
        </Link>
        <p className="muted small">
          Sample content only. No accounts, saved projects or generated videos in this preview.
        </p>
      </main>
    );
  const db = await sessionClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/login");
  const result = await db.from("projects").select("*").order("updated_at", { ascending: false });
  databaseError(result.error);
  const projects = z.array(projectSchema).parse(result.data);
  return (
    <main className="dashboard">
      <header className="topbar">
        <Link className="logo" href="/">
          ova<span>●</span>
        </Link>
        <span className="pill">Private studio</span>
        <SignOut />
      </header>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR STUDIO</div>
          <h1>Productions</h1>
          <p className="muted">Build the world once. Keep it in every shot.</p>
        </div>
        <NewProject />
      </div>
      <div className="project-grid">
        {projects.map((p) => (
          <Link className="project-tile" href={`/projects/${p.id}`} key={p.id}>
            <div className="tile-art">
              <span>OVA / PRODUCTION</span>
              <strong>{p.title.slice(0, 1)}</strong>
              <span>03 SHOTS · 9:16</span>
            </div>
            <h2>{p.title}</h2>
            <p className="muted">
              Revision {p.version} <span>↗</span>
            </p>
          </Link>
        ))}
      </div>
      {!projects.length && (
        <div className="empty">
          <h2>Your first production starts here.</h2>
          <p>Create a production using the NÉRÉ brief, then make it your own.</p>
        </div>
      )}
    </main>
  );
}
