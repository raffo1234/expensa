UPDATE "public"."expense_attachment"
SET "kind" = 'otro'
WHERE "kind" NOT IN ('factura', 'guia_remision', 'comprobante_pago', 'otro');

ALTER TABLE "public"."expense_attachment"
  DROP CONSTRAINT IF EXISTS "expense_attachment_kind_check",
  ADD CONSTRAINT "expense_attachment_kind_check"
    CHECK ("kind" IN ('factura', 'guia_remision', 'comprobante_pago', 'otro'));

DROP TABLE IF EXISTS "public"."attachment_kind";
