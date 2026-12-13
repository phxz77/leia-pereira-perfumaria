"use client";

import { useActionState, useCallback, useState } from "react";
import { Award, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteBrand, saveBrand } from "@/app/admin/actions/taxonomy";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { TableWrap, Td, Th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import type { Brand } from "@/types";

export type BrandRow = Brand & { product_count: number };
const iconBtn = "inline-flex size-8 items-center justify-center rounded text-grafite-soft transition hover:bg-marfim hover:text-bordo";

export function BrandManager({ brands }: { brands: BrandRow[] }) {
  const [editing, setEditing] = useState<BrandRow | "new" | null>(null);

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button icon={<Plus className="size-4" />} onClick={() => setEditing("new")}>
          Nova marca
        </Button>
      </div>

      {brands.length === 0 ? (
        <EmptyState icon={<Award className="size-10" strokeWidth={1.2} />} title="Nenhuma marca" description="Cadastre as marcas para usar nos produtos e nos filtros do catálogo." />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <Th>Nome</Th>
              <Th>Slug</Th>
              <Th>Produtos</Th>
              <Th>Situação</Th>
              <Th className="text-right">Ações</Th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr key={b.id} className="hover:bg-marfim/50">
                <Td className="font-medium">{b.name}</Td>
                <Td className="text-xs text-grafite-soft">{b.slug}</Td>
                <Td className="tabular-nums">{b.product_count}</Td>
                <Td>
                  <Badge tone={b.is_active ? "success" : "neutral"}>{b.is_active ? "Ativa" : "Inativa"}</Badge>
                </Td>
                <Td className="text-right">
                  <button type="button" className={iconBtn} onClick={() => setEditing(b)} aria-label={`Editar ${b.name}`} title="Editar">
                    <Pencil className="size-4" />
                  </button>
                  <ConfirmAction
                    trigger={<Trash2 className="size-4" />}
                    triggerClassName={`${iconBtn} hover:text-[#9b1c1c]`}
                    triggerLabel={`Excluir ${b.name}`}
                    title="Excluir marca"
                    description={`A marca “${b.name}” será removida${b.product_count ? ` e ${b.product_count} produto(s) ficarão sem marca` : ""}.`}
                    confirmLabel="Excluir"
                    action={() => deleteBrand(b.id)}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Nova marca" : "Editar marca"}>
        {editing !== null && <BrandForm brand={editing === "new" ? null : editing} onSaved={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function BrandForm({ brand, onSaved }: { brand: BrandRow | null; onSaved: () => void }) {
  const [state, action, pending] = useActionState(saveBrand.bind(null, brand?.id ?? null), null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  useActionFeedback(state, useCallback(() => onSaved(), [onSaved]));

  return (
    <form action={action} className="space-y-4">
      <Field label="Nome" name="name" error={errors?.name} required>
        <Input name="name" defaultValue={brand?.name ?? ""} required maxLength={80} />
      </Field>
      <Field label="Slug" name="slug" error={errors?.slug} hint="Gerado a partir do nome se ficar em branco.">
        <Input name="slug" defaultValue={brand?.slug ?? ""} maxLength={80} />
      </Field>
      <Checkbox name="is_active" defaultChecked={brand?.is_active ?? true} label="Ativa" description="Marcas inativas não aparecem na vitrine de marcas." />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onSaved}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
