"use server";

import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireRowAccess, requireWorkspaceAccess } from "@/lib/access";

export type Stage = { id: string; name: string; order: number; color: string | null };

/** New stages go last. */
export async function createStage(
  workspaceId: string,
  name: string,
): Promise<{ stage?: Stage; error?: string }> {
  await requireWorkspaceAccess(workspaceId);
  const { data: last } = await supabaseAdmin
    .from("stage")
    .select("order")
    .eq("workspace_id", workspaceId)
    .order("order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await supabaseAdmin
    .from("stage")
    .insert({ workspace_id: workspaceId, name: name.trim(), order: (last?.order ?? 0) + 1 })
    .select("id, name, order, color")
    .single();
  if (error) return { error: error.message };
  return { stage: data };
}

export async function updateStage(id: string, name: string): Promise<{ error?: string }> {
  await requireRowAccess("stage", id);
  const { error } = await supabaseAdmin.from("stage").update({ name: name.trim() }).eq("id", id);
  if (error) return { error: error.message };
  return {};
}

export async function deleteStage(id: string): Promise<{ error?: string }> {
  await requireRowAccess("stage", id);
  const { error } = await supabaseAdmin.from("stage").delete().eq("id", id);
  if (error?.code === "23503") return { error: "Hay gastos con esta etapa; cámbialos primero." };
  if (error) return { error: error.message };
  return {};
}
