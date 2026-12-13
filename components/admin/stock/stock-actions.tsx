"use client";

import { useActionState, useCallback, useState } from "react";
import { ArrowDownUp, Check } from "lucide-react";
import { registerStockMovement, setMinQuantity } from "@/app/admin/actions/stock";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useActionFeedback } from "@/hooks/use-action-feedback";

type StockProduct = { product_id: string; name: string; quantity: number; is_tracked: boolean };

const TYPES = [
  { value: "entrada", label: "Entrada", hint: "Soma a quantidade ao saldo (compra, reposição)." },
  { value: "saida", label: "Saída", hint: "Subtrai do saldo (retirada sem venda registrada)." },
  { value: "ajuste", label: "Ajuste manual", hint: "Define o saldo exato após contagem física." },
  { value: "perda", label: "Perda / avaria", hint: "Subtrai do saldo produtos danificados ou extraviados." },
] as const;

export function StockMovementButton({ product }: { product: StockProduct }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" icon={<ArrowDownUp className="size-3.5" />} onClick={() => setOpen(true)}>
        Movimentar
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Movimentar estoque"
        description={`${product.name} — saldo atual: ${product.is_tracked ? product.quantity : "não informado"}`}
      >
        {open && <MovementForm product={product} onDone={() => setOpen(false)} />}
      </Modal>
    </>
  );
}

function MovementForm({ product, onDone }: { product: StockProduct; onDone: () => void }) {
  const [state, action, pending] = useActionState(registerStockMovement, null);
  const [type, setType] = useState<(typeof TYPES)[number]["value"]>(product.is_tracked ? "entrada" : "ajuste");
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  useActionFeedback(state, useCallback(() => onDone(), [onDone]));
  const current = TYPES.find((t) => t.value === type)!;
  const decreases = type === "saida" || type === "perda";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="product_id" value={product.product_id} />
      {!product.is_tracked && (
        <p className="rounded-md bg-[#eef2fb] p-3 text-xs text-[#2b4a8b]">
          A quantidade deste produto ainda não foi informada. Use “Ajuste manual” com a contagem atual ou “Entrada” para iniciar o controle.
        </p>
      )}
      <Field label="Tipo de movimentação" name="type" error={errors?.type} hint={current.hint} required>
        <Select name="type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={type === "ajuste" ? "Quantidade contada (saldo final)" : "Quantidade"} name="quantity" error={errors?.quantity} required>
        <Input
          name="quantity"
          type="number"
          inputMode="numeric"
          min={type === "ajuste" ? 0 : 1}
          max={decreases && product.is_tracked ? product.quantity : 100000}
          required
          invalid={!!errors?.quantity}
        />
      </Field>
      <Field label="Observação" name="note" error={errors?.note} required={type === "ajuste" || type === "perda"} hint="Ex.: nota fiscal, fornecedor, motivo da perda.">
        <Textarea name="note" rows={2} maxLength={500} />
      </Field>
      {decreases && product.is_tracked && product.quantity === 0 && <p className="text-xs text-[#9b1c1c]">Saldo zerado: não há unidades para retirar.</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          Registrar
        </Button>
      </div>
    </form>
  );
}

export function MinQuantityForm({ productId, value }: { productId: string; value: number }) {
  const [state, action, pending] = useActionState(setMinQuantity, null);
  const [current, setCurrent] = useState(String(value));
  useActionFeedback(state);
  const dirty = current !== String(value);

  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="product_id" value={productId} />
      <label className="sr-only" htmlFor={`min-${productId}`}>
        Estoque mínimo
      </label>
      <input
        id={`min-${productId}`}
        name="min_quantity"
        type="number"
        min={0}
        max={100000}
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        className="field-input h-8 w-16 px-2 text-center text-xs"
      />
      {dirty && (
        <button
          type="submit"
          disabled={pending || current === ""}
          className="inline-flex size-8 items-center justify-center rounded bg-bordo text-champagne hover:bg-vinho disabled:opacity-50"
          aria-label="Salvar estoque mínimo"
        >
          <Check className="size-3.5" />
        </button>
      )}
    </form>
  );
}
