"use client";

import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Ban, CheckCircle2, Clock, PackageCheck, RotateCcw } from "lucide-react";
import { setSaleStatus } from "@/app/admin/actions/sales";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { SALE_STATUS_LABELS } from "@/lib/utils/format";
import type { SaleStatus } from "@/types";

const TRANSITIONS: Record<SaleStatus, SaleStatus[]> = {
  em_atendimento: ["aguardando_pagamento", "confirmada", "concluida"],
  aguardando_pagamento: ["em_atendimento", "confirmada", "concluida"],
  confirmada: ["concluida"],
  concluida: [],
  cancelada: [],
};

const ICONS: Partial<Record<SaleStatus, ReactNode>> = {
  em_atendimento: <RotateCcw className="size-3.5" />,
  aguardando_pagamento: <Clock className="size-3.5" />,
  confirmada: <CheckCircle2 className="size-3.5" />,
  concluida: <PackageCheck className="size-3.5" />,
};

export function SaleStatusActions({ saleId, status, stockApplied }: { saleId: string; status: SaleStatus; stockApplied: boolean }) {
  const [pending, start] = useTransition();
  const [target, setTarget] = useState<SaleStatus | null>(null);
  const [reason, setReason] = useState("");
  const [restock, setRestock] = useState(true);

  if (status === "cancelada") return null;

  const run = (next: SaleStatus) =>
    start(async () => {
      const res = await setSaleStatus({ sale_id: saleId, status: next, restock, reason: reason || null });
      if (res.ok) {
        toast.success(res.message);
        setTarget(null);
        setReason("");
      } else toast.error(res.error);
    });

  const deducts = (s: SaleStatus | null) => (s === "confirmada" || s === "concluida") && !stockApplied;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {TRANSITIONS[status].map((s) => (
          <Button key={s} size="sm" variant={s === "confirmada" || s === "concluida" ? "bordo" : "outline"} icon={ICONS[s]} disabled={pending} onClick={() => setTarget(s)}>
            {SALE_STATUS_LABELS[s]}
          </Button>
        ))}
        <Button size="sm" variant="danger" icon={<Ban className="size-3.5" />} disabled={pending} onClick={() => setTarget("cancelada")}>
          Cancelar venda
        </Button>
      </div>

      <Modal
        open={target !== null}
        onClose={() => !pending && setTarget(null)}
        title={target === "cancelada" ? "Cancelar venda" : `Alterar para “${target ? SALE_STATUS_LABELS[target] : ""}”`}
        description={
          target === "cancelada"
            ? "O cancelamento é definitivo e a venda deixa de contar no faturamento."
            : deducts(target)
              ? "O estoque dos produtos será baixado agora. Depois disso os itens não poderão ser alterados."
              : undefined
        }
      >
        {target === "cancelada" && (
          <div className="space-y-4">
            <Field label="Motivo (opcional)" name="cancel_reason">
              <Textarea name="cancel_reason" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            {stockApplied && (
              <Checkbox
                name="restock"
                checked={restock}
                onChange={(e) => setRestock(e.target.checked)}
                label="Devolver os produtos ao estoque"
                description="Desmarque se os produtos não retornaram (ex.: já foram entregues e não devolvidos)."
              />
            )}
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setTarget(null)} disabled={pending}>
            Voltar
          </Button>
          <Button type="button" variant={target === "cancelada" ? "danger" : "bordo"} loading={pending} onClick={() => target && run(target)}>
            Confirmar
          </Button>
        </div>
      </Modal>
    </>
  );
}
