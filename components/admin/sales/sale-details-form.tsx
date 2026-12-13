"use client";

import { useActionState } from "react";
import { updateSaleDetails } from "@/app/admin/actions/sales";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { PAYMENT_LABELS } from "@/lib/utils/format";
import type { PaymentMethod } from "@/types";

export function SaleDetailsForm({ saleId, paymentMethod, saleDate, notes }: { saleId: string; paymentMethod: PaymentMethod | null; saleDate: string; notes: string | null }) {
  const [state, action, pending] = useActionState(updateSaleDetails, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  useActionFeedback(state);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="sale_id" value={saleId} />
      <Field label="Forma de pagamento" name="payment_method" error={errors?.payment_method}>
        <Select name="payment_method" defaultValue={paymentMethod ?? ""}>
          <option value="">A definir</option>
          {Object.entries(PAYMENT_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Data da venda" name="sale_date" error={errors?.sale_date} required>
        <Input name="sale_date" type="datetime-local" defaultValue={saleDate} required />
      </Field>
      <Field label="Observações" name="notes" error={errors?.notes}>
        <Textarea name="notes" rows={3} defaultValue={notes ?? ""} maxLength={2000} />
      </Field>
      <Button type="submit" size="sm" variant="outline" loading={pending} className="w-full">
        Salvar dados
      </Button>
    </form>
  );
}
