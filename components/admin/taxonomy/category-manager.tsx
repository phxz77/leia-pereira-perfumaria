"use client";

import Image from "next/image";
import { useActionState, useCallback, useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { deleteCategory, saveCategory } from "@/app/admin/actions/taxonomy";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { TableWrap, Td, Th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import type { Category } from "@/types";

export type CategoryRow = Category & { product_count: number };
const iconBtn = "inline-flex size-8 items-center justify-center rounded text-grafite-soft transition hover:bg-marfim hover:text-bordo";

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button icon={<Plus className="size-4" />} onClick={() => setEditing("new")}>
          Nova categoria
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState icon={<Tags className="size-10" strokeWidth={1.2} />} title="Nenhuma categoria" description="Crie categorias para organizar o catálogo e o menu do site." />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <Th className="w-16">Imagem</Th>
              <Th>Nome</Th>
              <Th>Endereço</Th>
              <Th>Ordem</Th>
              <Th>Produtos</Th>
              <Th>Situação</Th>
              <Th className="text-right">Ações</Th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-marfim/50">
                <Td>
                  <div className="relative size-11 overflow-hidden rounded border border-linha bg-marfim">
                    {c.image_url && <Image src={c.image_url} alt="" fill sizes="44px" className="object-cover" />}
                  </div>
                </Td>
                <Td className="font-medium">{c.name}</Td>
                <Td className="text-xs text-grafite-soft">/perfumes?categoria={c.slug}</Td>
                <Td className="tabular-nums">{c.sort_order}</Td>
                <Td className="tabular-nums">{c.product_count}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={c.is_active ? "success" : "neutral"}>{c.is_active ? "Ativa" : "Inativa"}</Badge>
                    {c.show_in_menu && c.is_active && <Badge tone="gold">No menu</Badge>}
                  </div>
                </Td>
                <Td className="text-right">
                  <button type="button" className={iconBtn} onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`} title="Editar">
                    <Pencil className="size-4" />
                  </button>
                  <ConfirmAction
                    trigger={<Trash2 className="size-4" />}
                    triggerClassName={`${iconBtn} hover:text-[#9b1c1c]`}
                    triggerLabel={`Excluir ${c.name}`}
                    title="Excluir categoria"
                    description={`A categoria “${c.name}” será removida${c.product_count ? ` e desvinculada de ${c.product_count} produto(s)` : ""}. Os produtos não serão excluídos.`}
                    confirmLabel="Excluir"
                    action={() => deleteCategory(c.id)}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Nova categoria" : "Editar categoria"}>
        {editing !== null && <CategoryForm category={editing === "new" ? null : editing} onSaved={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function CategoryForm({ category, onSaved }: { category: CategoryRow | null; onSaved: () => void }) {
  const [state, action, pending] = useActionState(saveCategory.bind(null, category?.id ?? null), null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  useActionFeedback(state, useCallback(() => onSaved(), [onSaved]));

  return (
    <form action={action} className="space-y-4">
      <Field label="Nome" name="name" error={errors?.name} required>
        <Input name="name" defaultValue={category?.name ?? ""} required maxLength={60} />
      </Field>
      <Field label="Slug (endereço)" name="slug" error={errors?.slug} hint="Gerado a partir do nome se ficar em branco.">
        <Input name="slug" defaultValue={category?.slug ?? ""} maxLength={80} />
      </Field>
      <Field label="Descrição" name="description" error={errors?.description}>
        <Textarea name="description" rows={3} defaultValue={category?.description ?? ""} maxLength={500} />
      </Field>
      <Field label="Ordem de exibição" name="sort_order" error={errors?.sort_order} hint="Menor número aparece primeiro.">
        <Input name="sort_order" type="number" defaultValue={category?.sort_order ?? 0} />
      </Field>
      <Field label="Imagem (vitrine da página inicial)" name="image" error={errors?.image} hint="JPG, PNG, WEBP ou AVIF até 5 MB.">
        <Input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="h-auto py-2" />
      </Field>
      {category?.image_url && <Checkbox name="remove_image" label="Remover imagem atual" />}
      <div className="grid gap-2 sm:grid-cols-2">
        <Checkbox name="is_active" defaultChecked={category?.is_active ?? true} label="Ativa" />
        <Checkbox name="show_in_menu" defaultChecked={category?.show_in_menu ?? true} label="Exibir no menu" />
      </div>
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
