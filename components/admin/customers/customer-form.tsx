"use client";

import { useActionState, useState } from "react";
import { UserPlus } from "lucide-react";
import { saveCustomer } from "@/app/admin/actions/customers";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { formatPhone } from "@/lib/utils/format";
import type { Customer } from "@/types";

export function CustomerForm({ customer, onCancel }: { customer?: Customer; onCancel?: () => void }) {
  const [state, action, pending] = useActionState(saveCustomer.bind(null, customer?.id ?? null), null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  useActionFeedback(state);

  return (
    <form action={action} className="space-y-4">
      <Field label="Nome" name="name" error={errors?.name} required>
        <Input name="name" defaultValue={customer?.name ?? ""} required maxLength={120} />
      </Field>
      <Field label="Telefone / WhatsApp" name="phone" error={errors?.phone} hint="DDD + número. Usado para vincular vendas ao cliente.">
        <Input name="phone" type="tel" inputMode="tel" defaultValue={customer?.phone ? formatPhone(customer.phone) : ""} placeholder="(00) 00000-0000" />
      </Field>
      <Field label="E-mail (opcional)" name="email" error={errors?.email}>
        <Input name="email" type="email" defaultValue={customer?.email ?? ""} maxLength={160} />
      </Field>
      <Field label="Observações" name="notes" error={errors?.notes}>
        <Textarea name="notes" rows={3} defaultValue={customer?.notes ?? ""} maxLength={2000} placeholder="Preferências olfativas, tamanhos, datas especiais…" />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" loading={pending}>
          {customer ? "Salvar alterações" : "Cadastrar cliente"}
        </Button>
      </div>
    </form>
  );
}

export function NewCustomerButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<UserPlus className="size-4" />} onClick={() => setOpen(true)}>
        Novo cliente
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Novo cliente">
        {open && <CustomerForm onCancel={() => setOpen(false)} />}
      </Modal>
    </>
  );
}
