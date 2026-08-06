-- Migration: add_cascade_deletes
-- Drop existing RESTRICT constraints and re-add with CASCADE on customer relations

ALTER TABLE "License"      DROP CONSTRAINT "License_customerId_fkey";
ALTER TABLE "RechargeCode" DROP CONSTRAINT "RechargeCode_customerId_fkey";
ALTER TABLE "Payment"      DROP CONSTRAINT "Payment_customerId_fkey";

ALTER TABLE "License"
  ADD CONSTRAINT "License_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RechargeCode"
  ADD CONSTRAINT "RechargeCode_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;