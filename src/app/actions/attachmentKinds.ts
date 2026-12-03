"use server";

import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireRowAccess, requireWorkspaceAccess } from "@/lib/access";
import { ATTACHMENT_KIND_LABELS } from "@/lib/expenseDocs";

// Document types a project adds on top of the fixed ones. An attachment's
// `kind` stores the custom type's id.

export type CustomKind = { id: string; name: string };

const isFixedName = (name: string) =>
  Object.values(ATTACHMENT_KIND_LABELS).some((l) => l.toLowerCase() === name.trim().toLowerCase());

const FIXED_ERROR = "Ese tipo ya viene incluido (es fijo); elígelo directamente en el selector.";

export async function getAttachmentKinds(workspaceId: string): Promise<CustomKind[]> {
  await requireWorkspaceAccess(workspaceId);
  const { data, error } = await supabaseAdmin
    .from("attachment_kind")
    .select("id, name")
    .eq("workspace_id", workspaceId)
    .order("name");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createAttachmentKind(
  workspaceId: string,
  name: string,
): Promise<{ item?: CustomKind; error?: string }> {
  await requireWorkspaceAccess(workspaceId);
  if (isFixedName(name)) return { error: FIXED_ERROR };
  const { data, error } = await supabaseAdmin
    .from("attachment_kind")
    .insert({ workspace_id: workspaceId, name: name.trim() })
    .select("id, name")
    .single();
  if (error?.code === "23505") return { error: "Ese tipo ya existe." };
  if (error) return { error: error.message };
  return { item: data };
}

export async function renameAttachmentKind(id: string, name: string): Promise<{ error?: string }> {
  await requireRowAccess("attachment_kind", id);
  if (isFixedName(name)) return { error: FIXED_ERROR };
  const { error } = await supabaseAdmin
    .from("attachment_kind")
    .update({ name: name.trim() })
    .eq("id", id);
  if (error?.code === "23505") return { error: "Ese tipo ya existe." };
  if (error) return { error: error.message };
  return {};
}

/** Its attachments go back to "Otro". */
export async function deleteAttachmentKind(id: string): Promise<{ error?: string }> {
  await requireRowAccess("attachment_kind", id);
  const reset = await supabaseAdmin
    .from("expense_attachment")
    .update({ kind: "otro" })
    .eq("kind", id);
  if (reset.error) return { error: reset.error.message };
  const { error } = await supabaseAdmin.from("attachment_kind").delete().eq("id", id);
  if (error) return { error: error.message };
  return {};
}
