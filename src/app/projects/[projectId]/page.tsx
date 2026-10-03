import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { sessionClient } from "@/server/supabase";
import { hasSupabase } from "@/server/config";
import { projectDetail } from "@/server/projects";
import { AppError } from "@/server/http";
import { Workbench } from "@/components/workbench";
export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  if (!hasSupabase()) redirect("/");
  const { projectId } = await params;
  if (!z.uuid().safeParse(projectId).success) notFound();
  const db = await sessionClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/login");
  let initial;
  try {
    initial = await projectDetail(projectId, user.id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
  return <Workbench initial={initial} />;
}
