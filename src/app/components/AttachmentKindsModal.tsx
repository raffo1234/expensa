"use client";

import { mutate } from "swr";
import NameListModal from "./NameListModal";
import { ATTACHMENT_KIND_LABELS } from "@/lib/expenseDocs";
import {
  createAttachmentKind,
  renameAttachmentKind,
  deleteAttachmentKind,
  type CustomKind,
} from "@/actions/attachmentKinds";

export const attachmentKindsKey = (workspaceId: string) => ["attachment-kinds", workspaceId];

/** The project's own document types, below the fixed ones (read-only). */
export default function AttachmentKindsModal({
  workspaceId,
  items,
  onUpdate,
}: {
  workspaceId: string;
  items: CustomKind[];
  onUpdate?: () => void;
}) {
  return (
    <NameListModal
      title="Tipos de documento"
      noun="tipo"
      placeholder="Ej: Cotización"
      items={items}
      fixed={Object.values(ATTACHMENT_KIND_LABELS)}
      create={(name) => createAttachmentKind(workspaceId, name)}
      rename={renameAttachmentKind}
      remove={deleteAttachmentKind}
      onUpdate={() => {
        mutate(attachmentKindsKey(workspaceId));
        onUpdate?.();
      }}
    />
  );
}
