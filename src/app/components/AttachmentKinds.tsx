"use client";

import { useInvalidateExpenseLists } from "@/hooks/useInvalidateExpenseLists";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import toast from "react-hot-toast";
import { SELECT_CLASS } from "@/constants";
import { setAttachmentKind } from "@/actions/expenses";
import { getAttachmentKinds, type CustomKind } from "@/actions/attachmentKinds";
import {
  ATTACHMENT_KINDS,
  ATTACHMENT_KIND_LABELS,
  docsStatus,
  isAttachmentKind,
  kindLabel,
} from "@/lib/expenseDocs";
import { useGlobalState } from "@/lib/globalState";
import DocsStatusBadge from "./DocsStatusBadge";
import GearButton from "./GearButton";
import AttachmentKindsModal, { attachmentKindsKey } from "./AttachmentKindsModal";

// Optimistic attachment types for the expense detail: a change shows at once
// (in the select AND in the documents notice), is saved in the background, and is
// rolled back with an error message if saving fails. No waiting states.

/** Fixed key or custom type id, by attachment id. */
type Kinds = Record<string, string>;

const KindsContext = createContext<{
  kinds: Kinds;
  setKind: (id: string, kind: string) => void;
  custom: CustomKind[];
  workspaceId: string;
} | null>(null);

function useKinds() {
  const ctx = useContext(KindsContext);
  if (!ctx) throw new Error("AttachmentKinds components need <AttachmentKindsProvider>");
  return ctx;
}

export function AttachmentKindsProvider({
  initial,
  workspaceId,
  initialCustom,
  children,
}: {
  /** Types as stored, by attachment id (from the server render). */
  initial: Kinds;
  workspaceId: string;
  /** The project's own types (from the server render). */
  initialCustom: CustomKind[];
  children: ReactNode;
}) {
  const router = useRouter();
  const invalidateLists = useInvalidateExpenseLists();
  const [kinds, setKinds] = useState(initial);
  // Server data first; refetched only when the types modal changes them.
  const { data: custom = initialCustom } = useSWR(
    attachmentKindsKey(workspaceId),
    ([, wid]: string[]) => getAttachmentKinds(wid),
    { fallbackData: initialCustom, revalidateOnMount: false, revalidateOnFocus: false },
  );

  // When the page refreshes from the server, its data is the source of truth.
  const serverKey = JSON.stringify(initial);
  useEffect(() => {
    setKinds(JSON.parse(serverKey) as Kinds);
  }, [serverKey]);

  const setKind = (id: string, kind: string) => {
    const previous = kinds[id];
    if (previous === kind) return;

    setKinds((k) => ({ ...k, [id]: kind })); // instant
    toast.success(`Adjunto marcado como «${kindLabel(kind, custom)}»`);

    setAttachmentKind(id, kind)
      .then(({ error }) => {
        if (error) throw new Error(error);
        invalidateLists(); // lists show the new documents status when reopened
        router.refresh(); // keeps the rest of the page in sync, in the background
      })
      .catch(() => {
        // Roll back, unless the user already picked something else meanwhile.
        setKinds((k) => (k[id] === kind ? { ...k, [id]: previous } : k));
        toast.error("No se pudo guardar el tipo del adjunto. Se restauró el anterior.");
      });
  };

  return (
    <KindsContext.Provider value={{ kinds, setKind, custom, workspaceId }}>
      {children}
    </KindsContext.Provider>
  );
}

/** What this file is (factura, guía de remisión...). Changes apply at once. */
export function AttachmentKindSelect({ attachmentId }: { attachmentId: string }) {
  const { kinds, setKind, custom, workspaceId } = useKinds();
  const router = useRouter();
  const { setModalContent, setModalOpen } = useGlobalState();
  const kind = kinds[attachmentId] ?? "otro";
  const known = isAttachmentKind(kind) || custom.some((c) => c.id === kind);
  return (
    <div className="flex items-center gap-2">
      <select
        value={known ? kind : "otro"}
        onChange={(e) => setKind(attachmentId, e.target.value)}
        aria-label="Tipo de adjunto"
        className={SELECT_CLASS}
      >
        {ATTACHMENT_KINDS.map((k) => (
          <option key={k} value={k}>
            {ATTACHMENT_KIND_LABELS[k]}
          </option>
        ))}
        {custom.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <GearButton
        label="Gestionar tipos de documento"
        onClick={() => {
          setModalContent(
            // A deleted type turns its attachments into "Otro": refresh to show it.
            <AttachmentKindsModal
              workspaceId={workspaceId}
              items={custom}
              onUpdate={() => router.refresh()}
            />,
          );
          setModalOpen(true);
        }}
      />
    </div>
  );
}

/** The type as text, for view-only screens. */
export function AttachmentKindLabel({ attachmentId }: { attachmentId: string }) {
  const { kinds, custom } = useKinds();
  return <>{kindLabel(kinds[attachmentId] ?? "otro", custom)}</>;
}

/** Spanish list: "A", "A y B", "A, B y C". */
const listOf = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;

/**
 * Which required documents (factura, guía, comprobante) this invoice still
 * lacks, following the attachment types as they change.
 */
export function DocsNotice({
  invoice,
  readOnly = false,
}: {
  /** Invoice fields that decide whether the documents rule applies. */
  invoice: Parameters<typeof docsStatus>[0];
  /** View-only screens state the fact without asking to upload. */
  readOnly?: boolean;
}) {
  const { kinds } = useKinds();
  const status = docsStatus(invoice, Object.values(kinds));
  if (status.state !== "pending") return null;
  const names = listOf(status.missing.map((k) => ATTACHMENT_KIND_LABELS[k].toLowerCase()));
  return (
    <div
      role="status"
      className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      <DocsStatusBadge status={status} />
      <span>
        {readOnly
          ? `Esta factura aún no tiene: ${names}.`
          : `Falta adjuntar: ${names}. Súbelo aquí o, si ya está entre los adjuntos, cambia su tipo.`}
      </span>
    </div>
  );
}
