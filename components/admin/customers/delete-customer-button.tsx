"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { deleteCustomer } from "@/app/admin/actions/customers";
import { ConfirmAction } from "@/components/admin/confirm-action";

export function DeleteCustomerButton({ id, name, trigger }: { id: string; name: string; trigger: ReactNode }) {
  const router = useRouter();
  return (
    <ConfirmAction
      trigger={
        <span className="inline-flex items-center gap-1.5">
          {trigger} Excluir cliente
        </span>
      }
      triggerClassName="text-xs text-[#9b1c1c] hover:underline"
      title="Excluir cliente"
      description={`Os dados de “${name}” serão removidos. As vendas continuam registradas com o nome e telefone informados no pedido.`}
      confirmLabel="Excluir"
      action={() => deleteCustomer(id)}
      onDone={() => router.push("/admin/clientes")}
    />
  );
}
