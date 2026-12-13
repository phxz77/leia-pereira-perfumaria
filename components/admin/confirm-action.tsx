"use client";

import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/types";

/** Botão que pede confirmação antes de executar uma Server Action. */
export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel = "Confirmar",
  variant = "danger",
  action,
  onDone,
  children,
  triggerClassName,
  triggerLabel,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  confirmLabel?: string;
  variant?: "danger" | "bordo";
  action: () => Promise<ActionResult<unknown>>;
  onDone?: () => void;
  children?: ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName} aria-label={triggerLabel}>
        {trigger}
      </button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} title={title} description={description}>
        {children}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Voltar
          </Button>
          <Button
            type="button"
            variant={variant}
            loading={pending}
            onClick={() =>
              start(async () => {
                const res = await action();
                if (res.ok) {
                  if (res.message) toast.success(res.message);
                  setOpen(false);
                  onDone?.();
                } else {
                  toast.error(res.error);
                }
              })
            }
          >
            {confirmLabel}
          </Button>
        </div>
      </Modal>
    </>
  );
}
