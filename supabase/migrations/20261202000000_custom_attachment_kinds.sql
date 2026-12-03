-- Document types each project adds on top of the fixed ones (factura,
-- guia_remision, comprobante_pago, otro). expense_attachment.kind holds
-- either a fixed key or the id of one of these rows; deleting a row sets its
-- attachments back to 'otro' (done by the app).
CREATE TABLE IF NOT EXISTS "public"."attachment_kind" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "public"."workspace"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE ("workspace_id", "name")
);
-- Only the server (service role) reads it.
ALTER TABLE "public"."attachment_kind" ENABLE ROW LEVEL SECURITY;

-- kind is no longer limited to the fixed keys.
ALTER TABLE "public"."expense_attachment"
  DROP CONSTRAINT IF EXISTS "expense_attachment_kind_check";

-- The API must see the new table right away.
NOTIFY pgrst, 'reload schema';

SELECT
  to_regclass('public.attachment_kind') AS attachment_kind_table,
  (SELECT count(*) FROM pg_constraint
   WHERE conrelid = 'public.expense_attachment'::regclass
     AND conname = 'expense_attachment_kind_check') AS kind_checks_left; -- expect 0
